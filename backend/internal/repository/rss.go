package repository

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"encoding/xml"
	"errors"
	"fmt"
	"html"
	"io"
	"log"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"sync"
	"time"

	"dayline/internal/domain"
)

type source struct{ Name, Topic, URL, Category string }

type rssItem struct {
	Title      string   `xml:"title"`
	Link       string   `xml:"link"`
	Date       string   `xml:"pubDate"`
	Categories []string `xml:"category"`
}

var sources = []source{
	{"Хабр", "tech", "https://habr.com/ru/rss/news/?fl=ru", ""},
	{"N + 1", "science", "https://nplus1.ru/rss", ""},
	{"Ведомости", "business", "https://www.vedomosti.ru/rss/rubric/business", ""},
	{"Спорт-Экспресс", "sport", "https://www.sport-express.ru/services/materials/news/se/", ""},
	{"Интерфакс", "society", "https://www.interfax.ru/rss", "!Спорт"},
}

type NewsRepository interface {
	Batch() domain.NewsBatch
	Topics() []string
	Offline() bool
}

type RSS struct {
	client   *http.Client
	offline  bool
	snapshot domain.NewsBatch
	mu       sync.Mutex
	current  domain.NewsBatch
	expires  time.Time
}

var _ NewsRepository = (*RSS)(nil)

func NewRSS(archive []byte, offline bool) (*RSS, error) {
	repo := &RSS{
		offline: offline,
		client: &http.Client{Timeout: 6 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 4 || req.URL.Scheme != "https" || req.URL.Host != via[0].URL.Host {
				return http.ErrUseLastResponse
			}
			return nil
		}},
	}
	if !offline {
		return repo, nil
	}
	if err := json.Unmarshal(archive, &repo.snapshot); err != nil {
		return nil, err
	}
	for i := range repo.snapshot.Articles {
		repo.snapshot.Articles[i].Archived = true
	}
	return repo, nil
}

func (*RSS) Topics() []string {
	topics := make([]string, 0, len(sources))
	for _, feed := range sources {
		topics = append(topics, feed.Topic)
	}
	return topics
}

func (s *RSS) Offline() bool { return s.offline }

func fetchRSS(client *http.Client, feedURL string) ([]rssItem, error) {
	request, err := http.NewRequest(http.MethodGet, feedURL, nil)
	if err != nil {
		return nil, err
	}
	request.Header.Set("User-Agent", "Dayline/1.0 RSS reader")
	response, err := client.Do(request)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d", response.StatusCode)
	}
	const maxFeedBytes = 4 << 20
	body, err := io.ReadAll(io.LimitReader(response.Body, maxFeedBytes+1))
	if err != nil {
		return nil, err
	}
	if len(body) > maxFeedBytes {
		return nil, errors.New("RSS response too large")
	}
	var rss struct {
		XMLName xml.Name  `xml:"rss"`
		Items   []rssItem `xml:"channel>item"`
	}
	if err := xml.Unmarshal(bytes.TrimPrefix(body, []byte("\ufeff")), &rss); err != nil {
		return nil, err
	}
	if len(rss.Items) == 0 {
		return nil, errors.New("empty RSS channel")
	}
	return rss.Items, nil
}

func articlesFor(items []rssItem, feed source) ([]domain.Article, error) {
	var articles []domain.Article
	seen := make(map[string]bool)
	category, excluded := strings.CutPrefix(feed.Category, "!")
	for _, entry := range items {
		if category != "" && slices.Contains(entry.Categories, category) == excluded {
			continue
		}
		title := strings.Join(strings.Fields(html.UnescapeString(entry.Title)), " ")
		link, err := url.Parse(strings.TrimSpace(entry.Link))
		if err != nil || link.Scheme != "https" && link.Scheme != "http" || link.Hostname() == "" || link.User != nil || title == "" {
			continue
		}
		link.Fragment = ""
		href := link.String()
		if seen[href] {
			continue
		}
		seen[href] = true
		var published time.Time
		for _, layout := range []string{time.RFC1123Z, time.RFC1123, time.RFC3339, time.RFC822Z, "Mon, 2 Jan 2006 15:04:05 -0700"} {
			published, err = time.Parse(layout, strings.TrimSpace(entry.Date))
			if err == nil {
				break
			}
		}
		digest := sha256.Sum256([]byte(href))
		articles = append(articles, domain.Article{
			ID: hex.EncodeToString(digest[:16]), Title: title, Source: feed.Name,
			Topic: feed.Topic, URL: href, Published: published,
		})
		if len(articles) == 10 {
			break
		}
	}
	if len(articles) == 0 && feed.Category == "" {
		return nil, errors.New("no usable RSS items")
	}
	return articles, nil
}

func (s *RSS) fetchLive() domain.NewsBatch {
	type result struct {
		items []rssItem
		err   error
	}
	requests := make(map[string]chan result)
	for _, feed := range sources {
		if _, requested := requests[feed.URL]; requested {
			continue
		}
		out := make(chan result, 1)
		requests[feed.URL] = out
		go func() {
			items, err := fetchRSS(s.client, feed.URL)
			out <- result{items, err}
		}()
	}
	batch := domain.NewsBatch{Articles: []domain.Article{}}
	seen := make(map[string]bool)
	responses := make(map[string]result)
	for _, feed := range sources {
		fetched, received := responses[feed.URL]
		if !received {
			fetched = <-requests[feed.URL]
			responses[feed.URL] = fetched
		}
		var articles []domain.Article
		err := fetched.err
		if err == nil {
			articles, err = articlesFor(fetched.items, feed)
		}
		if err != nil {
			log.Printf("RSS %s (%s): %v", feed.Name, feed.Topic, err)
			batch.Unavailable = append(batch.Unavailable, feed.Topic)
			for _, item := range s.current.Articles {
				if item.Topic == feed.Topic {
					item.Archived = true
					articles = append(articles, item)
				}
			}
		}
		for _, item := range articles {
			if !seen[item.ID] {
				batch.Articles = append(batch.Articles, item)
				seen[item.ID] = true
			}
		}
	}
	batch.CapturedAt = time.Now().UTC()
	return batch
}

func (s *RSS) Capture() domain.NewsBatch {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.fetchLive()
}

func (s *RSS) Batch() domain.NewsBatch {
	if s.offline {
		return s.snapshot
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if time.Now().Before(s.expires) {
		return s.current
	}
	s.current = s.fetchLive()
	ttl := 10 * time.Minute
	if len(s.current.Unavailable) != 0 {
		ttl = 20 * time.Second
	}
	s.expires = time.Now().Add(ttl)
	return s.current
}
