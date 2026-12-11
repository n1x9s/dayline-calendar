package service

import (
	"testing"
	"time"

	"dayline/internal/domain"
)

type fixedNews struct{ batch domain.NewsBatch }

func (f fixedNews) Batch() domain.NewsBatch { return f.batch }
func (fixedNews) Topics() []string          { return []string{"tech", "science"} }
func (fixedNews) Offline() bool             { return true }

func TestRecommendExplainsReorderAndReset(t *testing.T) {
	now := time.Date(2026, 12, 11, 12, 0, 0, 0, time.UTC)
	news := NewNews(fixedNews{domain.NewsBatch{CapturedAt: now, Articles: []domain.Article{
		{ID: "fresh", Topic: "tech", Published: now},
		{ID: "yesterday", Topic: "science", Published: now.Add(-time.Hour * 25)},
	}}})
	if got := news.Recommend(domain.Preferences{}).Articles[0]; got.ID != "fresh" || got.Score != 6 {
		t.Fatalf("initial leader: %+v", got)
	}
	input := domain.Preferences{Reactions: map[string]domain.Reaction{"yesterday": {Topic: "science", Value: 1}}}
	result := news.Recommend(input)
	if got := result.Articles[0]; got.ID != "yesterday" || got.Feedback != 4 || got.Score != 9 {
		t.Fatalf("leader after reaction: %+v", got)
	}
	input.Reactions["yesterday"] = domain.Reaction{Topic: "science", Value: -1}
	if got := news.Recommend(input); got.Weights["science"] != -4 || got.Articles[0].ID != "fresh" {
		t.Fatalf("replacement should reverse the same vote: %+v", got)
	}
	input.Interests = []string{"science"}
	input.Reactions = nil
	if got := news.Recommend(input).Articles[0]; got.ID != "yesterday" || got.Interest != 10 || got.Feedback != 0 {
		t.Fatalf("after reset, interest alone should rank science first: %+v", got)
	}
}

func TestRecommendCapsWeightAndIgnoresUnknownSignals(t *testing.T) {
	news := NewNews(fixedNews{})
	input := domain.Preferences{Reactions: map[string]domain.Reaction{
		"one": {Topic: "tech", Value: 1}, "two": {Topic: "tech", Value: 1},
		"three": {Topic: "tech", Value: 1}, "four": {Topic: "tech", Value: 1},
		"bad": {Topic: "science", Value: 5}, "unknown": {Topic: "sports", Value: 1},
	}}
	got := news.Recommend(input)
	if got.Weights["tech"] != 12 || got.Weights["science"] != 0 || len(got.Weights) != 2 {
		t.Fatalf("unexpected weights: %v", got.Weights)
	}
}
