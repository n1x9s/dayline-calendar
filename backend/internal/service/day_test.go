package service

import (
	"testing"
	"time"

	"dayline/internal/domain"
)

func TestDayInfoValidatesBirthdayAndUsesCurrentAge(t *testing.T) {
	now := time.Date(2026, 2, 28, 12, 0, 0, 0, time.UTC)
	request := domain.DayRequest{Today: "2026-02-28", Day: "2020-03-01", Birthday: "2000-02-29"}
	info, err := DayInfo(request, now)
	if err != nil || info.ProfileInfo == nil || info.Age != 25 || info.Sign != "Рыбы" || info.Horoscope == "" {
		t.Fatalf("unexpected result: %+v, %v", info, err)
	}
	again, err := DayInfo(request, now)
	if err != nil || again.Horoscope != info.Horoscope || again.Affirmation != info.Affirmation {
		t.Fatal("same date and sign must produce the same content")
	}
	for _, invalid := range []string{"2026-03-01", "2025-02-29", "1899-12-31", "28.02.2000"} {
		request.Birthday = invalid
		if _, err := DayInfo(request, now); err == nil {
			t.Errorf("accepted invalid birthday %s", invalid)
		}
	}
}
