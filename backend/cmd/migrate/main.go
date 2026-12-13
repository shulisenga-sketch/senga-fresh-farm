package main

import (
	"log"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/database"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("configuration error: %v", err)
	}
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}
	if err := database.Migrate(db); err != nil {
		log.Fatalf("migration error: %v", err)
	}
	log.Println("migration command finished successfully")
}
