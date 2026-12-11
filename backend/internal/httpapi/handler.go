package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"time"

	"dayline/internal/domain"
	"dayline/internal/service"
)

func Handler(web fs.FS, news service.News) http.Handler {
	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServer(http.FS(web)))
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		respond(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("POST /api/day", handleDay)
	mux.HandleFunc("POST /api/draw", handleDraw)
	mux.HandleFunc("POST /api/news", func(w http.ResponseWriter, r *http.Request) {
		var input domain.Preferences
		if readJSON(w, r, &input) {
			respond(w, http.StatusOK, news.Recommend(input))
		}
	})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
		mux.ServeHTTP(w, r)
	})
}

func handleDay(w http.ResponseWriter, r *http.Request) {
	var input domain.DayRequest
	if !readJSON(w, r, &input) {
		return
	}
	result, err := service.DayInfo(input, time.Now())
	if err != nil {
		badRequest(w, err.Error())
		return
	}
	respond(w, http.StatusOK, result)
}

func handleDraw(w http.ResponseWriter, r *http.Request) {
	var input struct{ Kind string }
	if !readJSON(w, r, &input) {
		return
	}
	switch input.Kind {
	case "tarot":
		respond(w, http.StatusOK, service.DrawTarot())
	case "dice":
		respond(w, http.StatusOK, map[string]int{"value": service.RollDice()})
	default:
		badRequest(w, "Выберите карту или кубик.")
	}
}

func respond(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func badRequest(w http.ResponseWriter, message string) {
	respond(w, http.StatusBadRequest, map[string]string{"error": message})
}

func readJSON[T any](w http.ResponseWriter, r *http.Request, destination *T) bool {
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 512<<10))
	decoder.DisallowUnknownFields()
	var input *T
	err := decoder.Decode(&input)
	message := "Не удалось прочитать запрос."
	if err == nil && input != nil {
		err = decoder.Decode(new(json.RawMessage))
		if errors.Is(err, io.EOF) {
			*destination = *input
			return true
		}
		message = "Запрос должен содержать один JSON-объект."
	}
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		respond(w, http.StatusRequestEntityTooLarge, map[string]string{"error": "Запрос слишком большой."})
	} else {
		badRequest(w, message)
	}
	return false
}
