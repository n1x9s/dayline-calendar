package service

import (
	"slices"
	"strings"
	"time"

	"dayline/internal/domain"
	"dayline/internal/repository"
)

type News struct {
	repo repository.NewsRepository
}

func NewNews(repo repository.NewsRepository) News {
	return News{repo: repo}
}

func (s News) Recommend(input domain.Preferences) domain.NewsResult {
	batch := s.repo.Batch()
	result := domain.NewsResult{
		Articles: make([]domain.RankedArticle, 0, len(batch.Articles)),
		Weights:  make(map[string]int), CapturedAt: batch.CapturedAt,
		Offline: s.repo.Offline(), Unavailable: batch.Unavailable,
	}
	for _, topic := range s.repo.Topics() {
		result.Weights[topic] = 0
	}
	for _, vote := range input.Reactions {
		if _, known := result.Weights[vote.Topic]; known && (vote.Value == 1 || vote.Value == -1) {
			result.Weights[vote.Topic] += vote.Value
		}
	}
	for topic, net := range result.Weights {
		result.Weights[topic] = max(-12, min(12, 4*net))
	}
	for _, article := range batch.Articles {
		item := domain.RankedArticle{Article: article, Feedback: result.Weights[article.Topic]}
		if !article.Published.IsZero() {
			age := max(0, batch.CapturedAt.Sub(article.Published))
			item.Freshness = max(0, 6-int(age/(24*time.Hour)))
		}
		if slices.Contains(input.Interests, article.Topic) {
			item.Interest = 10
		}
		item.Score = item.Freshness + item.Interest + item.Feedback
		result.Articles = append(result.Articles, item)
	}
	slices.SortFunc(result.Articles, func(left, right domain.RankedArticle) int {
		if left.Score != right.Score {
			return right.Score - left.Score
		}
		if order := right.Published.Compare(left.Published); order != 0 {
			return order
		}
		return strings.Compare(left.ID, right.ID)
	})
	return result
}
