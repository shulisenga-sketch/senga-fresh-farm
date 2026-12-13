package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
	"github.com/shopspring/decimal"
)

func (h *Handler) ListProducts(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	filter := repositories.ProductFilter{
		Page:         page,
		PerPage:      perPage,
		Search:       c.Query("search"),
		CategorySlug: c.Query("category"),
		ProductType:  c.Query("type"),
		Sort:         c.Query("sort"),
		InStock:      c.Query("in_stock") == "true",
	}
	if featured, exists := utils.QueryBool(c, "featured"); exists {
		filter.Featured = &featured
	}
	active := true
	filter.Active = &active
	products, total, err := h.Catalog.ListProducts(filter)
	if err != nil {
		serviceError(c, err)
		return
	}
	setPublicCache(c, 30)
	utils.Paginated(c, "Products loaded successfully.", products, page, perPage, total)
}

func (h *Handler) GetProduct(c *gin.Context) {
	product, err := h.Catalog.GetProduct(c.Param("id"), true)
	if err != nil {
		utils.Error(c, http.StatusNotFound, "not_found", "Product not found.")
		return
	}
	setPublicCache(c, 30)
	utils.Success(c, http.StatusOK, "Product loaded successfully.", product)
}

func (h *Handler) FeaturedProducts(c *gin.Context) {
	limit := 8
	if raw := c.Query("limit"); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil {
			limit = n
		}
	}
	products, err := h.Catalog.FeaturedProducts(limit)
	if err != nil {
		serviceError(c, err)
		return
	}
	setPublicCache(c, 60)
	utils.Success(c, http.StatusOK, "Featured products loaded successfully.", products)
}

func (h *Handler) ListCategories(c *gin.Context) {
	categories, counts, err := h.Catalog.ListCategories(true)
	if err != nil {
		serviceError(c, err)
		return
	}
	_ = counts
	setPublicCache(c, 60)
	utils.Success(c, http.StatusOK, "Categories loaded successfully.", categories)
}

func (h *Handler) PublicSettings(c *gin.Context) {
	setting, err := h.Catalog.GetSettings()
	if err != nil {
		serviceError(c, err)
		return
	}
	setPublicCache(c, 120)
	utils.Success(c, http.StatusOK, "Business settings loaded successfully.", setting)
}

func (h *Handler) ListTestimonials(c *gin.Context) {
	items, err := h.Catalog.ListTestimonials(true, 12)
	if err != nil {
		serviceError(c, err)
		return
	}
	setPublicCache(c, 120)
	utils.Success(c, http.StatusOK, "Testimonials loaded successfully.", items)
}

type contactInput struct {
	FullName string `json:"full_name"`
	Phone    string `json:"phone"`
	Email    string `json:"email"`
	Message  string `json:"message"`
}

func (h *Handler) CreateContactMessage(c *gin.Context) {
	var input contactInput
	if !bindJSON(c, &input) {
		return
	}
	if err := h.Catalog.CreateContactMessage(input.FullName, input.Phone, input.Email, input.Message); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Thank you. Your message has been received and our team will get back to you.", gin.H{"received": true})
}

func (h *Handler) CreateOrder(c *gin.Context) {
	var input services.CheckoutInput
	if !bindJSON(c, &input) {
		return
	}
	order, err := h.Orders.CreateWebsiteOrder(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Your order has been placed successfully.", order)
}

type trackInput struct {
	Reference string `json:"reference"`
	Phone     string `json:"phone"`
}

func (h *Handler) TrackOrder(c *gin.Context) {
	var input trackInput
	if !bindJSON(c, &input) {
		return
	}
	order, err := h.Orders.Track(input.Reference, input.Phone)
	if err != nil {
		utils.Error(c, http.StatusNotFound, "order_not_found", "No order matches that reference and phone number. Please check your details and try again.")
		return
	}
	utils.Success(c, http.StatusOK, "Order loaded successfully.", order)
}

func (h *Handler) PublicProductAnimals(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if _, err := h.Catalog.GetProduct(strconv.FormatUint(uint64(id), 10), true); err != nil {
		utils.Error(c, http.StatusNotFound, "not_found", "Product not found.")
		return
	}
	animals, err := h.Inventory.ListAnimals(id, models.AnimalAvailable, "", true)
	if err != nil {
		serviceError(c, err)
		return
	}
	setPublicCache(c, 30)
	utils.Success(c, http.StatusOK, "Available animals loaded successfully.", animals)
}

func (h *Handler) EstimateOrder(c *gin.Context) {
	var input services.CheckoutInput
	if !bindJSON(c, &input) {
		return
	}
	if len(input.Items) == 0 {
		utils.ValidationError(c, "Add at least one product to your cart.")
		return
	}
	// Estimation is intentionally read-only; authoritative totals are recalculated on submit.
	subtotal := decimal.Zero
	lines := []gin.H{}
	for _, item := range input.Items {
		product, err := h.Catalog.GetProduct(strconv.FormatUint(uint64(item.ProductID), 10), true)
		if err != nil {
			utils.ValidationError(c, "One of the products in your cart is no longer available.")
			return
		}
		unit, line, err := services.PriceProduct(product, item.Quantity, item.PurchaseType)
		if err != nil {
			serviceError(c, err)
			return
		}
		subtotal = subtotal.Add(line)
		lines = append(lines, gin.H{
			"product_id":    product.ID,
			"unit_price":    unit,
			"line_total":    line,
			"purchase_type": item.PurchaseType,
		})
	}
	setting, _ := h.Catalog.GetSettings()
	delivery := decimal.Zero
	if setting != nil {
		delivery = services.CalculateDeliveryFee(subtotal, input.DeliveryMethod, setting, nil)
	}
	utils.Success(c, http.StatusOK, "Estimated total calculated.", gin.H{
		"items":        lines,
		"subtotal":     subtotal.Round(2),
		"delivery_fee": delivery,
		"total":        subtotal.Add(delivery).Round(2),
	})
}
