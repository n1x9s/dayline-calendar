package domain

import "time"

const DateLayout = "2006-01-02"

type DayRequest struct {
	Day      string `json:"day"`
	Today    string `json:"today"`
	Birthday string `json:"birthday"`
}

type Day struct {
	Affirmation string `json:"affirmation"`
	Horoscope   string `json:"horoscope,omitempty"`
	*ProfileInfo
}

type ProfileInfo struct {
	Age   int    `json:"age"`
	Sign  string `json:"sign"`
	Glyph string `json:"glyph"`
}

type TarotCard struct {
	Name string `json:"name"`
	Mark string `json:"mark"`
	Text string `json:"text"`
}

var zodiac = [...]string{
	"Козерог", "Водолей", "Рыбы", "Овен", "Телец", "Близнецы",
	"Рак", "Лев", "Дева", "Весы", "Скорпион", "Стрелец",
}

var zodiacGlyph = [...]string{"♑", "♒", "♓", "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐"}
var zodiacBoundary = [...]int{20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22}

func BirthdayInfo(birth, today time.Time) ProfileInfo {
	age := today.Year() - birth.Year()
	if today.Month() < birth.Month() || today.Month() == birth.Month() && today.Day() < birth.Day() {
		age--
	}
	sign := int(birth.Month()) - 1
	if birth.Day() >= zodiacBoundary[sign] {
		sign = (sign + 1) % len(zodiac)
	}
	return ProfileInfo{Age: age, Sign: zodiac[sign], Glyph: zodiacGlyph[sign]}
}
