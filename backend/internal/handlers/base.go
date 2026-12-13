package handlers

import (
	"context"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/storage"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
	"gorm.io/gorm"
)

var processStartedAt = time.Now()

type Handler struct {
	Auth      *services.AuthService
	Catalog   *services.CatalogService
	Orders    *services.OrderService
	Inventory *services.InventoryService
	Dashboard *services.DashboardService
	Expenses  *services.ExpenseService
	Storage   *storage.Service
	Config    *config.Config
	DB        *gorm.DB
}

// Health reports whether the API can serve traffic and reach MySQL. Managed
// platforms use this endpoint to decide when a new release is ready.
func (h *Handler) Health(c *gin.Context) {
	databaseStatus := "ok"
	status := http.StatusOK
	message := "ok"

	var sqlDB *sql.DB
	var err error
	if h.DB == nil {
		err = errors.New("database is not configured")
	} else {
		sqlDB, err = h.DB.DB()
	}
	if err != nil {
		databaseStatus = "unavailable"
		status = http.StatusServiceUnavailable
		message = "degraded"
	} else {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		if err := sqlDB.PingContext(ctx); err != nil {
			databaseStatus = "unavailable"
			status = http.StatusServiceUnavailable
			message = "degraded"
		}
	}

	c.JSON(status, gin.H{
		"status":         message,
		"service":        "senga-fresh-farm-api",
		"database":       databaseStatus,
		"uptime_seconds": int64(time.Since(processStartedAt).Seconds()),
		"time":           time.Now().UTC(),
	})
}

func parseID(c *gin.Context) (uint, bool) {
	value, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || value == 0 {
		utils.Error(c, http.StatusBadRequest, "invalid_id", "A valid record ID is required.")
		return 0, false
	}
	return uint(value), true
}

func bindJSON(c *gin.Context, target any) bool {
	if err := c.ShouldBindJSON(target); err != nil {
		utils.ValidationError(c, "Please check the submitted information and try again.")
		return false
	}
	return true
}

func serviceError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, services.ErrNotFound):
		utils.Error(c, http.StatusNotFound, "not_found", "The requested record was not found.")
	case errors.Is(err, services.ErrUnauthorized):
		utils.Error(c, http.StatusUnauthorized, "unauthorized", "Authentication is required.")
	case errors.Is(err, services.ErrConflict):
		utils.Error(c, http.StatusConflict, "conflict", err.Error())
	default:
		if err != nil {
			log.Printf("request error: %v", err)
		}
		utils.Error(c, http.StatusBadRequest, "request_failed", err.Error())
	}
}

func setPublicCache(c *gin.Context, seconds int) {
	c.Header("Cache-Control", "public, max-age="+strconv.Itoa(seconds)+", stale-while-revalidate=120")
}

func parseDate(value string, endOfDay bool) (*time.Time, error) {
	if strings.TrimSpace(value) == "" {
		return nil, nil
	}
	t, err := time.Parse("2006-01-02", value)
	if err != nil {
		return nil, err
	}
	if endOfDay {
		t = t.AddDate(0, 0, 1)
	}
	return &t, nil
}
