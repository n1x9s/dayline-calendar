package repository

import (
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestFeedParsesBOMAndSkipsUnsupportedLinks(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte("\ufeff" + `<rss><channel>
			<item><title>Первая &amp;amp; вторая</title><link>https://example.com/1#fragment</link><pubDate>Fri, 11 Dec 2026 12:00:00 +0300</pubDate><category>Спорт</category></item>
			<item><title>Дубликат</title><link>https://example.com/1</link><category>Спорт</category></item>
			<item><title>Чужая тема</title><link>https://example.com/2</link></item>
			<item><title>Без HTTP</title><link>mailto:news@example.com</link><category>Спорт</category></item>
		</channel></rss>`))
	}))
	defer server.Close()
	items, err := fetchRSS(server.Client(), server.URL)
	if err != nil {
		t.Fatal(err)
	}
	got, err := articlesFor(items, source{Name: "Источник", Topic: "sport", Category: "Спорт"})
	if err != nil || len(got) != 1 {
		t.Fatalf("unexpected RSS result: %v, %v", got, err)
	}
	item := got[0]
	if item.Title != "Первая & вторая" || item.URL != "https://example.com/1" || item.Published.UTC().Hour() != 9 {
		t.Fatalf("unexpected article: %+v", item)
	}
}

type testTransport func(*http.Request) (*http.Response, error)

func (fn testTransport) RoundTrip(request *http.Request) (*http.Response, error) {
	return fn(request)
}

func TestLiveFeedNeverSubstitutesBundledSnapshot(t *testing.T) {
	archive := []byte(`{"articles":[{"id":"bundled","topic":"science"}]}`)
	live, err := NewRSS(archive, false)
	if err != nil {
		t.Fatal(err)
	}
	live.client.Transport = testTransport(func(request *http.Request) (*http.Response, error) {
		if request.URL.Host == "habr.com" {
			return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader(
				`<rss><channel><item><title>Статья</title><link>https://habr.com/ru/news/1/</link></item></channel></rss>`,
			))}, nil
		}
		return nil, errors.New("source unavailable")
	})
	batch := live.Batch()
	if len(batch.Articles) != 1 || batch.Articles[0].Topic != "tech" || batch.Articles[0].Archived {
		t.Fatalf("expected only the article from RSS, got %+v", batch.Articles)
	}

	live.expires = time.Time{}
	live.client.Transport = testTransport(func(*http.Request) (*http.Response, error) {
		return nil, errors.New("source unavailable")
	})
	batch = live.Batch()
	if len(batch.Articles) != 1 || batch.Articles[0].Topic != "tech" || !batch.Articles[0].Archived {
		t.Fatalf("expected only the live article marked as cached, got %+v", batch.Articles)
	}

	offline, err := NewRSS(archive, true)
	if err != nil {
		t.Fatal(err)
	}
	batch = offline.Batch()
	if len(batch.Articles) != 1 || batch.Articles[0].ID != "bundled" || !batch.Articles[0].Archived {
		t.Fatalf("expected snapshot only in offline mode, got %+v", batch.Articles)
	}
}
