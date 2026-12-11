package service

import (
	"errors"
	"hash/fnv"
	"math/rand/v2"
	"time"

	"dayline/internal/domain"
)

var affirmations = [...]string{
	"Мне не нужно сделать всё. Достаточно начать с важного.",
	"Я могу двигаться в своём темпе.",
	"Маленькие шаги тоже меняют направление.",
	"Я оставляю место для паузы и для нового.",
	"Мой день может стать лучше с одного простого решения.",
	"Я замечаю то, что уже получается.",
	"Я могу изменить план, даже если день уже начался.",
	"Я выбираю то, чему хочу уделить внимание.",
}

var horoscopes = [...]string{
	"Оставьте в расписании свободное окно. Оно пригодится для неожиданной идеи или спокойной прогулки.",
	"Начните с дела, которое всё время откладывали. Сделайте только первый шаг и посмотрите, хватит ли этого на сегодня.",
	"В разговоре задайте ещё один вопрос, прежде чем делать вывод. Ответ может изменить ваш взгляд на ситуацию.",
	"Если планы разойдутся с реальностью, выберите одно важное дело и перенесите остальное без чувства вины.",
	"Смените обстановку хотя бы ненадолго. Необычный маршрут может подсказать решение давнего вопроса.",
	"Пересмотрите список обещаний. Возможно, от одного пункта уже пора отказаться.",
	"Поделитесь идеей с близким человеком. Пока будете её объяснять, сами услышите в ней что-то новое.",
	"Выберите занятие, результат которого можно увидеть к вечеру. Так проще заметить, как продвинулся день.",
}

var tarot = [...]domain.TarotCard{
	{Name: "Солнце", Mark: "☉", Text: "Заметьте простую радость, которую легко пропустить в спешке."},
	{Name: "Луна", Mark: "☾", Text: "Когда не всё ясно, можно взять паузу и вернуться к вопросу позже."},
	{Name: "Звезда", Mark: "✧", Text: "Вспомните, что вдохновило вас начать. Это поможет выбрать следующий шаг."},
	{Name: "Маг", Mark: "✦", Text: "Оглядитесь: для небольшого эксперимента у вас, скорее всего, уже всё есть."},
	{Name: "Колесница", Mark: "◎", Text: "Выберите направление на сегодня и освободите для него время."},
	{Name: "Мир", Mark: "◇", Text: "Закройте одно небольшое дело и отведите минуту, чтобы заметить результат."},
	{Name: "Сила", Mark: "✶", Text: "Попробуйте решить сложный вопрос спокойным разговором."},
	{Name: "Умеренность", Mark: "∞", Text: "Чередуйте усилие и отдых, чтобы сохранить силы до вечера."},
}

func dailyIndex(key string, size int) int {
	hash := fnv.New32a()
	_, _ = hash.Write([]byte(key))
	return int(hash.Sum32() % uint32(size))
}

func DayInfo(input domain.DayRequest, now time.Time) (domain.Day, error) {
	today, todayErr := time.Parse(domain.DateLayout, input.Today)
	day, dayErr := time.Parse(domain.DateLayout, input.Day)
	serverToday := now.UTC().Truncate(24 * time.Hour)
	if todayErr != nil || dayErr != nil || day.Year() < 1900 || today.Before(serverToday.AddDate(0, 0, -1)) || today.After(serverToday.AddDate(0, 0, 1)) {
		return domain.Day{}, errors.New("проверьте выбранный день и дату на устройстве")
	}
	result := domain.Day{Affirmation: affirmations[dailyIndex(input.Day, len(affirmations))]}
	if input.Birthday != "" {
		birth, err := time.Parse(domain.DateLayout, input.Birthday)
		if err != nil || birth.Year() < 1900 || birth.After(today) {
			return domain.Day{}, errors.New("введите дату рождения с 1900 года по сегодняшний день")
		}
		profile := domain.BirthdayInfo(birth, today)
		result.ProfileInfo = &profile
		result.Horoscope = horoscopes[dailyIndex(input.Day+profile.Sign, len(horoscopes))]
	}
	return result, nil
}

func DrawTarot() domain.TarotCard { return tarot[rand.IntN(len(tarot))] }

func RollDice() int { return rand.IntN(6) + 1 }
