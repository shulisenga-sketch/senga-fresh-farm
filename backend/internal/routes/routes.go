package routes

import (
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/handlers"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/middleware"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
)

func Setup(cfg *config.Config, h *handlers.Handler) *gin.Engine {
	if cfg.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery())
	router.MaxMultipartMemory = 8 << 20

	_ = router.SetTrustedProxies(cfg.TrustedProxies)

	corsConfig := cors.Config{
		AllowMethods:     []string{http.MethodGet, http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete, http.MethodOptions},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Requested-With"},
		ExposeHeaders:    []string{"Content-Length", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"},
		AllowCredentials: false,
		MaxAge:           12 * time.Hour,
	}
	if len(cfg.CORSAllowedOrigins) == 1 && cfg.CORSAllowedOrigins[0] == "*" {
		corsConfig.AllowAllOrigins = true
	} else {
		corsConfig.AllowOrigins = cfg.CORSAllowedOrigins
	}
	router.Use(cors.New(corsConfig))
	router.Use(middleware.SecurityHeaders(cfg.IsProduction()))

	router.GET("/health", h.Health)
	router.HEAD("/health", h.Health)
	router.Static("/uploads", "./uploads")

	api := router.Group("/api/v1")

	generalLimiter := middleware.NewRateLimiter("general", 300, time.Minute)
	loginLimiter := middleware.NewRateLimiter("login", 10, 15*time.Minute)
	orderLimiter := middleware.NewRateLimiter("order", 20, time.Hour)
	trackLimiter := middleware.NewRateLimiter("track", 40, 15*time.Minute)
	contactLimiter := middleware.NewRateLimiter("contact", 10, time.Hour)

	public := api.Group("")
	public.Use(generalLimiter.Middleware())
	{
		public.GET("/products", h.ListProducts)
		public.GET("/products/:id", h.GetProduct)
		public.GET("/products/:id/animals", h.PublicProductAnimals)
		public.GET("/featured-products", h.FeaturedProducts)
		public.GET("/categories", h.ListCategories)
		public.GET("/settings/public", h.PublicSettings)
		public.GET("/testimonials", h.ListTestimonials)
		public.POST("/orders/estimate", orderLimiter.Middleware(), h.EstimateOrder)
		public.POST("/orders", orderLimiter.Middleware(), h.CreateOrder)
		public.POST("/orders/track", trackLimiter.Middleware(), h.TrackOrder)
		public.POST("/contact", contactLimiter.Middleware(), h.CreateContactMessage)
	}

	auth := api.Group("/admin/auth")
	auth.POST("/login", loginLimiter.Middleware(), h.AdminLogin)

	admin := api.Group("/admin")
	admin.Use(middleware.Auth(h.Auth))
	{
		admin.POST("/auth/logout", h.AdminLogout)
		admin.GET("/auth/me", h.AdminMe)

		admin.GET("/dashboard", h.AdminDashboard)

		admin.GET("/products", h.AdminListProducts)
		admin.GET("/products/:id", h.AdminGetProduct)
		admin.POST("/products", h.AdminCreateProduct)
		admin.PUT("/products/:id", h.AdminUpdateProduct)
		admin.DELETE("/products/:id", h.AdminDeleteProduct)

		admin.GET("/categories", h.AdminListCategories)
		admin.POST("/categories", h.AdminCreateCategory)
		admin.PUT("/categories/:id", h.AdminUpdateCategory)
		admin.DELETE("/categories/:id", h.AdminDeleteCategory)

		admin.GET("/orders", h.AdminListOrders)
		admin.GET("/orders/:id", h.AdminGetOrder)
		admin.POST("/orders", h.AdminCreateOrder)
		admin.PUT("/orders/:id/status", h.AdminUpdateOrderStatus)
		admin.PUT("/orders/:id/notes", h.AdminUpdateOrderNotes)

		admin.GET("/customers", h.AdminListCustomers)
		admin.GET("/customers/:id", h.AdminGetCustomer)

		admin.GET("/inventory", h.AdminInventory)
		admin.POST("/inventory/adjustments", h.AdminAdjustInventory)
		admin.GET("/inventory/movements", h.AdminInventoryMovements)

		admin.GET("/expense-categories", h.AdminExpenseCategories)
		admin.POST("/expense-categories", h.AdminCreateExpenseCategory)
		admin.GET("/expenses", h.AdminExpenses)
		admin.POST("/expenses", h.AdminCreateExpense)
		admin.DELETE("/expenses/:id", h.AdminDeleteExpense)
		admin.GET("/reports", h.AdminReports)

		admin.GET("/livestock", h.AdminListLivestock)
		admin.POST("/livestock", h.AdminCreateLivestock)
		admin.PUT("/livestock/:id", h.AdminUpdateLivestock)
		admin.DELETE("/livestock/:id", h.AdminDeleteLivestock)

		admin.GET("/settings", h.AdminSettings)
		admin.PUT("/settings", h.AdminUpdateSettings)

		admin.GET("/testimonials", h.AdminListTestimonials)
		admin.POST("/testimonials", h.AdminCreateTestimonial)
		admin.PUT("/testimonials/:id", h.AdminUpdateTestimonial)
		admin.DELETE("/testimonials/:id", h.AdminDeleteTestimonial)

		admin.GET("/contact-messages", h.AdminContactMessages)
		admin.PUT("/contact-messages/:id/read", h.AdminMarkContactRead)

		admin.POST("/uploads", h.AdminUploadImage)
	}

	router.NoRoute(func(c *gin.Context) {
		utils.Error(c, http.StatusNotFound, "not_found", "The requested endpoint does not exist.")
	})

	return router
}
