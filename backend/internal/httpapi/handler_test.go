package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"dayline/internal/service"
)

func TestDrawRequiresOneJSONObject(t *testing.T) {
	handler := Handler(fstest.MapFS{}, service.News{})
	for _, test := range []struct {
		name   string
		body   string
		status int
	}{
		{"valid", `{"kind":"dice"}`, http.StatusOK},
		{"null", `null`, http.StatusBadRequest},
		{"array", `[]`, http.StatusBadRequest},
		{"unknown field", `{"kind":"dice","other":true}`, http.StatusBadRequest},
		{"extra object", `{"kind":"dice"}{}`, http.StatusBadRequest},
		{"oversized object", `{"kind":"` + strings.Repeat("d", 512<<10) + `"}`, http.StatusRequestEntityTooLarge},
		{"oversized trailing data", `{"kind":"dice"}` + strings.Repeat(" ", 512<<10), http.StatusRequestEntityTooLarge},
	} {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodPost, "/api/draw", strings.NewReader(test.body))
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, request)
			if response.Code != test.status {
				t.Fatalf("got status %d, want %d: %s", response.Code, test.status, response.Body)
			}
		})
	}

	nullNews := httptest.NewRequest(http.MethodPost, "/api/news", strings.NewReader("null"))
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, nullNews)
	if response.Code != http.StatusBadRequest {
		t.Fatalf("got status %d for null news input, want 400", response.Code)
	}
}
