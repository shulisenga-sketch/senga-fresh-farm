package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/database"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/handlers"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/routes"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/storage"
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
	if cfg.AutoMigrate {
		if err := database.Migrate(db); err != nil {
			log.Fatalf("migration error: %v", err)
		}
	}

	userRepo := repositories.NewUserRepository(db)
	catalogRepo := repositories.NewCatalogRepository(db)
	orderRepo := repositories.NewOrderRepository(db)
	dashboardRepo := repositories.NewDashboardRepository(db)
	livestockRepo := repositories.NewLivestockRepository(db)

	authService := services.NewAuthService(userRepo, cfg.JWTSecret, cfg.JWTExpiry)
	catalogService := services.NewCatalogService(catalogRepo)
	orderService := services.NewOrderService(orderRepo, catalogRepo)
	inventoryService := services.NewInventoryService(orderRepo, catalogRepo, livestockRepo)
	dashboardService := services.NewDashboardService(dashboardRepo)
	expenseService := services.NewExpenseService(db)
	storageService := storage.New(cfg.Storage)

	h := &handlers.Handler{
		Auth:      authService,
		Catalog:   catalogService,
		Orders:    orderService,
		Inventory: inventoryService,
		Dashboard: dashboardService,
		Expenses:  expenseService,
		Storage:   storageService,
		Config:    cfg,
		DB:        db,
	}

	router := routes.Setup(cfg, h)
	server := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      45 * time.Second,
		IdleTimeout:       90 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}

	go func() {
		log.Printf("SENGA FRESH FARM API listening on port %s (%s)", cfg.Port, cfg.AppEnv)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("shutting down server...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(ctx); err != nil {
		log.Printf("shutdown error: %v", err)
	}
	log.Println("server stopped")
}
