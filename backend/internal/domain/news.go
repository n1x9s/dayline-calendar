package domain

import "time"

type Article struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Source    string    `json:"source"`
	Topic     string    `json:"topic"`
	URL       string    `json:"url"`
	Published time.Time `json:"published"`
	Archived  bool      `json:"archived,omitempty"`
}

type NewsBatch struct {
	Articles    []Article `json:"articles"`
	CapturedAt  time.Time `json:"capturedAt"`
	Unavailable []string  `json:"unavailable,omitempty"`
}

type Reaction struct {
	Topic string `json:"topic"`
	Value int    `json:"value"`
}

type Preferences struct {
	Interests []string            `json:"interests"`
	Reactions map[string]Reaction `json:"reactions"`
}

type RankedArticle struct {
	Article
	Freshness int `json:"freshness"`
	Interest  int `json:"interest"`
	Feedback  int `json:"feedback"`
	Score     int `json:"score"`
}

type NewsResult struct {
	Articles    []RankedArticle `json:"articles"`
	Weights     map[string]int  `json:"weights"`
	Offline     bool            `json:"offline"`
	CapturedAt  time.Time       `json:"capturedAt"`
	Unavailable []string        `json:"unavailable"`
}
