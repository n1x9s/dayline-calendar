package repository

import (
	"net/http"
	"net/http/httptest"
	"testing"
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
