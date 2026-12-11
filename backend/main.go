package main

import (
	"embed"
	"encoding/json"
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"time"

	"dayline/internal/httpapi"
	"dayline/internal/repository"
	"dayline/internal/service"
)

//go:embed web data/news.json
var assets embed.FS

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "HTTP address")
	offline := flag.Bool("offline", os.Getenv("NEWS_OFFLINE") == "1", "show the bundled RSS snapshot")
	capture := flag.String("capture", "", "write a fresh RSS snapshot to this file and exit")
	flag.Parse()

	useArchive := *offline && *capture == ""
	var archive []byte
	if useArchive {
		var err error
		archive, err = assets.ReadFile("data/news.json")
		if err != nil {
			log.Fatal(err)
		}
	}
	repo, err := repository.NewRSS(archive, useArchive)
	if err != nil {
		log.Fatal(err)
	}
	if *capture != "" {
		batch := repo.Capture()
		if len(batch.Articles) == 0 || len(batch.Unavailable) != 0 {
			log.Fatalf("snapshot not written: unavailable sources: %v", batch.Unavailable)
		}
		data, err := json.MarshalIndent(batch, "", "  ")
		if err != nil {
			log.Fatal(err)
		}
		if err := os.WriteFile(*capture, append(data, '\n'), 0644); err != nil {
			log.Fatal(err)
		}
		return
	}

	web, err := fs.Sub(assets, "web")
	if err != nil {
		log.Fatal(err)
	}
	server := http.Server{
		Addr:              *addr,
		Handler:           httpapi.Handler(web, service.NewNews(repo)),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       time.Minute,
	}
	log.Printf("ДЕНЬ / http://%s", *addr)
	log.Fatal(server.ListenAndServe())
}
