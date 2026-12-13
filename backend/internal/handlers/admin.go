package handlers

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/middleware"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/services"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
	"github.com/shopspring/decimal"
)

func (h *Handler) AdminListOrders(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	from, err := parseDate(c.Query("from"), false)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the start date.")
		return
	}
	to, err := parseDate(c.Query("to"), false)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the end date.")
		return
	}
	filter := repositories.OrderFilter{
		Page:    page,
		PerPage: perPage,
		Search:  c.Query("search"),
		Status:  c.Query("status"),
		Source:  c.Query("source"),
		From:    from,
		To:      to,
		Sort:    c.Query("sort"),
	}
	orders, total, err := h.Orders.ListOrders(filter)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Orders loaded successfully.", orders, page, perPage, total)
}

func (h *Handler) AdminGetOrder(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	order, err := h.Orders.GetOrder(id)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Order loaded successfully.", order)
}

type statusUpdateInput struct {
	Status string `json:"status"`
	Note   string `json:"note"`
}

func (h *Handler) AdminUpdateOrderStatus(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input statusUpdateInput
	if !bindJSON(c, &input) {
		return
	}
	user := middleware.CurrentUser(c)
	var userID *uint
	if user != nil {
		userID = &user.ID
	}
	order, err := h.Orders.UpdateStatus(id, input.Status, input.Note, userID)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Order status updated successfully.", order)
}

type notesInput struct {
	Notes string `json:"notes"`
}

func (h *Handler) AdminUpdateOrderNotes(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input notesInput
	if !bindJSON(c, &input) {
		return
	}
	order, err := h.Orders.UpdateInternalNotes(id, input.Notes)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Internal notes saved successfully.", order)
}

type manualOrderInput struct {
	services.CheckoutInput
	Source      string           `json:"source"`
	Status      string           `json:"status"`
	DeliveryFee *decimal.Decimal `json:"delivery_fee"`
}

func (h *Handler) AdminCreateOrder(c *gin.Context) {
	var input manualOrderInput
	if !bindJSON(c, &input) {
		return
	}
	user := middleware.CurrentUser(c)
	var userID *uint
	if user != nil {
		userID = &user.ID
	}
	if input.Source == "" {
		input.Source = models.SourceWhatsApp
	}
	if input.DeliveryMethod == "" {
		input.DeliveryMethod = models.DeliveryMethodDelivery
	}
	order, err := h.Orders.CreateManualOrder(input.CheckoutInput, input.Source, input.Status, input.DeliveryFee, userID)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Order recorded successfully.", order)
}

func (h *Handler) AdminDashboard(c *gin.Context) {
	dashboard, err := h.Dashboard.Get()
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Dashboard loaded successfully.", dashboard)
}

func (h *Handler) AdminListCustomers(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	customers, total, err := h.Orders.ListCustomers(page, perPage, c.Query("search"))
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Customers loaded successfully.", customers, page, perPage, total)
}

func (h *Handler) AdminGetCustomer(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	customer, err := h.Orders.GetCustomer(id)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Customer loaded successfully.", customer)
}

type inventoryAdjustmentInput struct {
	ProductID      uint            `json:"product_id"`
	QuantityChange decimal.Decimal `json:"quantity_change"`
	Note           string          `json:"note"`
}

func (h *Handler) AdminInventory(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	filter := repositories.InventoryFilter{
		Page:            page,
		PerPage:         perPage,
		Search:          c.Query("search"),
		LowStockOnly:    c.Query("low_stock") == "true",
		IncludeInactive: c.Query("include_inactive") == "true",
	}
	products, total, err := h.Inventory.List(filter)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Inventory loaded successfully.", products, page, perPage, total)
}

func (h *Handler) AdminAdjustInventory(c *gin.Context) {
	var input inventoryAdjustmentInput
	if !bindJSON(c, &input) {
		return
	}
	user := middleware.CurrentUser(c)
	var userID *uint
	if user != nil {
		userID = &user.ID
	}
	movement, err := h.Inventory.Adjust(input.ProductID, input.QuantityChange, input.Note, userID)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Stock adjusted successfully.", movement)
}

func (h *Handler) AdminInventoryMovements(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	productID := uint(0)
	if c.Query("product_id") != "" {
		id, ok := parseIDQuery(c, "product_id")
		if !ok {
			return
		}
		productID = id
	}
	movements, total, err := h.Inventory.ListMovements(page, perPage, productID, c.Query("type"))
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Stock movements loaded successfully.", movements, page, perPage, total)
}

func (h *Handler) AdminListLivestock(c *gin.Context) {
	productID := uint(0)
	if c.Query("product_id") != "" {
		id, ok := parseIDQuery(c, "product_id")
		if !ok {
			return
		}
		productID = id
	}
	records, err := h.Inventory.ListAnimals(productID, c.Query("status"), c.Query("search"), false)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Livestock records loaded successfully.", records)
}

func (h *Handler) AdminCreateLivestock(c *gin.Context) {
	var input services.LivestockInput
	if !bindJSON(c, &input) {
		return
	}
	record, err := h.Inventory.CreateAnimal(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Animal record created successfully.", record)
}

func (h *Handler) AdminUpdateLivestock(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input services.LivestockInput
	if !bindJSON(c, &input) {
		return
	}
	record, err := h.Inventory.UpdateAnimal(id, input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Animal record updated successfully.", record)
}

func (h *Handler) AdminDeleteLivestock(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Inventory.DeleteAnimal(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Animal record deleted successfully.", gin.H{"deleted": true})
}

func (h *Handler) AdminSettings(c *gin.Context) {
	setting, err := h.Catalog.GetSettings()
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Business settings loaded successfully.", setting)
}

func (h *Handler) AdminUpdateSettings(c *gin.Context) {
	var input services.SettingsInput
	if !bindJSON(c, &input) {
		return
	}
	setting, err := h.Catalog.UpdateSettings(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Business settings updated successfully.", setting)
}

func (h *Handler) AdminListTestimonials(c *gin.Context) {
	items, err := h.Catalog.ListTestimonials(false, 100)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Testimonials loaded successfully.", items)
}

func (h *Handler) AdminCreateTestimonial(c *gin.Context) {
	var input services.TestimonialInput
	if !bindJSON(c, &input) {
		return
	}
	item, err := h.Catalog.CreateTestimonial(input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Testimonial created successfully.", item)
}

func (h *Handler) AdminUpdateTestimonial(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var input services.TestimonialInput
	if !bindJSON(c, &input) {
		return
	}
	item, err := h.Catalog.UpdateTestimonial(id, input)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Testimonial updated successfully.", item)
}

func (h *Handler) AdminDeleteTestimonial(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Catalog.DeleteTestimonial(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Testimonial deleted successfully.", gin.H{"deleted": true})
}

func (h *Handler) AdminContactMessages(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	messages, total, err := h.Catalog.ListContactMessages(page, perPage)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Contact messages loaded successfully.", messages, page, perPage, total)
}

func (h *Handler) AdminMarkContactRead(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Catalog.MarkContactRead(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Message marked as read.", gin.H{"read": true})
}

type expenseCategoryInput struct {
	Name   string `json:"name"`
	NameSW string `json:"name_sw"`
	Slug   string `json:"slug"`
	Color  string `json:"color"`
}

func (h *Handler) AdminExpenseCategories(c *gin.Context) {
	items, err := h.Expenses.ListCategories()
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Expense categories loaded successfully.", items)
}

func (h *Handler) AdminCreateExpenseCategory(c *gin.Context) {
	var input expenseCategoryInput
	if !bindJSON(c, &input) {
		return
	}
	slug := input.Slug
	if slug == "" {
		slug = strings.ToLower(strings.TrimSpace(input.Name))
		slug = strings.NewReplacer(" ", "-", "&", "and", "/", "-").Replace(slug)
	}
	item, err := h.Expenses.CreateCategory(models.ExpenseCategory{
		Name: input.Name, NameSW: input.NameSW, Slug: slug, Color: input.Color,
	})
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Expense category created successfully.", item)
}

type expenseInput struct {
	CategoryID    uint            `json:"category_id"`
	ProductID     *uint           `json:"product_id"`
	Title         string          `json:"title"`
	Description   string          `json:"description"`
	Amount        decimal.Decimal `json:"amount"`
	Quantity      decimal.Decimal `json:"quantity"`
	Unit          string          `json:"unit"`
	Vendor        string          `json:"vendor"`
	PaymentMethod string          `json:"payment_method"`
	Reference     string          `json:"reference"`
	ReceiptURL    string          `json:"receipt_url"`
	ExpenseDate   string          `json:"expense_date"`
}

func (h *Handler) AdminExpenses(c *gin.Context) {
	page, perPage := utils.ParsePagination(c)
	categoryID, _ := parseIDQuery(c, "category_id")
	productID, _ := parseIDQuery(c, "product_id")
	from, err := parseDate(c.Query("from"), false)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the start date.")
		return
	}
	to, err := parseDate(c.Query("to"), true)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the end date.")
		return
	}
	items, total, err := h.Expenses.List(services.ExpenseFilter{
		Page: page, PerPage: perPage, Search: c.Query("search"),
		CategoryID: categoryID, ProductID: productID, From: from, To: to,
	})
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Paginated(c, "Expenses loaded successfully.", items, page, perPage, total)
}

func (h *Handler) AdminCreateExpense(c *gin.Context) {
	var input expenseInput
	if !bindJSON(c, &input) {
		return
	}
	expenseDate := time.Now().UTC()
	if strings.TrimSpace(input.ExpenseDate) != "" {
		parsed, err := time.Parse("2006-01-02", input.ExpenseDate)
		if err != nil {
			utils.ValidationError(c, "Use YYYY-MM-DD for the expense date.")
			return
		}
		expenseDate = parsed
	}
	user := middleware.CurrentUser(c)
	var userID *uint
	if user != nil {
		userID = &user.ID
	}
	item, err := h.Expenses.Create(models.Expense{
		CategoryID: input.CategoryID, ProductID: input.ProductID, Title: input.Title,
		Description: input.Description, Amount: input.Amount, Quantity: input.Quantity,
		Unit: input.Unit, Vendor: input.Vendor, PaymentMethod: input.PaymentMethod,
		Reference: input.Reference, ReceiptURL: input.ReceiptURL, ExpenseDate: expenseDate,
	}, userID)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusCreated, "Expense recorded successfully.", item)
}

func (h *Handler) AdminDeleteExpense(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	if err := h.Expenses.Delete(id); err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Expense deleted successfully.", gin.H{"deleted": true})
}

func (h *Handler) AdminReports(c *gin.Context) {
	from, err := parseDate(c.Query("from"), false)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the start date.")
		return
	}
	to, err := parseDate(c.Query("to"), true)
	if err != nil {
		utils.ValidationError(c, "Use YYYY-MM-DD for the end date.")
		return
	}
	report, err := h.Expenses.Report(from, to)
	if err != nil {
		serviceError(c, err)
		return
	}
	utils.Success(c, http.StatusOK, "Report loaded successfully.", report)
}

func parseIDQuery(c *gin.Context, key string) (uint, bool) {
	value := c.Query(key)
	if value == "" {
		return 0, false
	}
	id, err := strconv.ParseUint(value, 10, 64)
	if err != nil || id == 0 {
		utils.ValidationError(c, "A valid ID is required.")
		return 0, false
	}
	return uint(id), true
}
