package services

import (
	"errors"
	"fmt"
	"net/mail"
	"sort"
	"strings"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
	"github.com/shopspring/decimal"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type OrderService struct {
	orders  *repositories.OrderRepository
	catalog *repositories.CatalogRepository
}

func NewOrderService(orders *repositories.OrderRepository, catalog *repositories.CatalogRepository) *OrderService {
	return &OrderService{orders: orders, catalog: catalog}
}

type OrderItemInput struct {
	ProductID    uint            `json:"product_id"`
	Quantity     decimal.Decimal `json:"quantity"`
	PurchaseType string          `json:"purchase_type"`
}

type CheckoutInput struct {
	FullName         string           `json:"full_name"`
	Phone            string           `json:"phone"`
	Email            string           `json:"email"`
	DeliveryLocation string           `json:"delivery_location"`
	DeliveryAddress  string           `json:"delivery_address"`
	DeliveryMethod   string           `json:"delivery_method"`
	Notes            string           `json:"notes"`
	Items            []OrderItemInput `json:"items"`
}

type TrackingOrder struct {
	Reference        string                  `json:"reference"`
	CreatedAt        time.Time               `json:"created_at"`
	UpdatedAt        time.Time               `json:"updated_at"`
	Status           string                  `json:"status"`
	PurchaseType     string                  `json:"purchase_type"`
	Subtotal         decimal.Decimal         `json:"subtotal"`
	DeliveryFee      decimal.Decimal         `json:"delivery_fee"`
	Total            decimal.Decimal         `json:"total"`
	Currency         string                  `json:"currency"`
	DeliveryMethod   string                  `json:"delivery_method"`
	DeliveryLocation string                  `json:"delivery_location"`
	DeliveryAddress  string                  `json:"delivery_address"`
	CustomerName     string                  `json:"customer_name"`
	CustomerPhone    string                  `json:"customer_phone"`
	Items            []models.OrderItem      `json:"items"`
	StatusHistory    []TrackingStatusHistory `json:"status_history"`
}

type TrackingStatusHistory struct {
	Status    string    `json:"status"`
	Note      string    `json:"note"`
	CreatedAt time.Time `json:"created_at"`
}

func (s *OrderService) CreateWebsiteOrder(input CheckoutInput) (*TrackingOrder, error) {
	return s.createOrder(input, models.SourceWebsite, models.OrderPending, nil, nil)
}

func (s *OrderService) CreateManualOrder(input CheckoutInput, source string, initialStatus string, deliveryFeeOverride *decimal.Decimal, userID *uint) (*models.Order, error) {
	if source != models.SourceWhatsApp && source != models.SourceManual {
		return nil, fmt.Errorf("manual order source must be whatsapp or manual")
	}
	if initialStatus == "" {
		initialStatus = models.OrderPending
	}
	if !models.IsValidOrderStatus(initialStatus) || initialStatus == models.OrderCancelled {
		return nil, fmt.Errorf("invalid initial order status")
	}
	if deliveryFeeOverride != nil && deliveryFeeOverride.IsNegative() {
		return nil, fmt.Errorf("delivery fee cannot be negative")
	}
	result, err := s.createOrder(input, source, initialStatus, deliveryFeeOverride, userID)
	if err != nil {
		return nil, err
	}
	order, err := s.orders.GetOrderByReference(result.Reference)
	if err != nil {
		return nil, err
	}
	return order, nil
}

func (s *OrderService) createOrder(input CheckoutInput, source, initialStatus string, deliveryFeeOverride *decimal.Decimal, userID *uint) (*TrackingOrder, error) {
	if err := validateCheckoutInput(&input); err != nil {
		return nil, err
	}
	items := mergeOrderItems(input.Items)
	if len(items) == 0 {
		return nil, fmt.Errorf("your cart is empty")
	}
	if len(items) > 50 {
		return nil, fmt.Errorf("an order cannot contain more than 50 line items")
	}

	setting, err := s.catalog.GetSettings()
	if err != nil {
		return nil, fmt.Errorf("the business is not accepting orders right now")
	}

	var result *TrackingOrder
	err = s.orders.DB().Transaction(func(tx *gorm.DB) error {
		requiredByProduct := map[uint]decimal.Decimal{}
		type pricedLine struct {
			item  OrderItemInput
			unit  decimal.Decimal
			total decimal.Decimal
			stock decimal.Decimal
		}
		lines := make([]pricedLine, 0, len(items))
		productIDs := make([]uint, 0, len(items))
		seen := map[uint]bool{}
		for _, item := range items {
			if !seen[item.ProductID] {
				seen[item.ProductID] = true
				productIDs = append(productIDs, item.ProductID)
			}
		}
		sort.Slice(productIDs, func(i, j int) bool { return productIDs[i] < productIDs[j] })

		products := make(map[uint]*models.Product, len(productIDs))
		for _, id := range productIDs {
			var product models.Product
			err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
				Preload("Category").
				First(&product, id).Error
			if err != nil {
				return fmt.Errorf("one of the products in your cart is no longer available")
			}
			if !product.IsActive || product.Category == nil || !product.Category.IsActive {
				return fmt.Errorf("%s is no longer available", product.Name)
			}
			products[id] = &product
		}

		for _, item := range items {
			product := products[item.ProductID]
			unit, lineTotal, err := PriceProduct(product, item.Quantity, item.PurchaseType)
			if err != nil {
				return err
			}
			requiredByProduct[product.ID] = requiredByProduct[product.ID].Add(item.Quantity)
			lines = append(lines, pricedLine{item: item, unit: unit, total: lineTotal, stock: item.Quantity})
		}

		for _, product := range products {
			required := requiredByProduct[product.ID]
			if product.StockQuantity.LessThan(required) {
				if !product.StockQuantity.IsPositive() {
					return fmt.Errorf("%s is currently out of stock", product.Name)
				}
				return fmt.Errorf("only %s %s of %s is available", product.StockQuantity.StringFixed(0), product.Unit, product.Name)
			}
		}

		phone, _ := utils.NormalizeTanzanianPhone(input.Phone)
		var customer models.Customer
		findErr := tx.Where("phone = ?", phone).First(&customer).Error
		if errors.Is(findErr, gorm.ErrRecordNotFound) {
			customer = models.Customer{
				FullName: input.FullName,
				Phone:    phone,
				Email:    input.Email,
				Location: input.DeliveryLocation,
				Address:  input.DeliveryAddress,
			}
			if err := tx.Create(&customer).Error; err != nil {
				return fmt.Errorf("could not save customer details")
			}
		} else if findErr != nil {
			return findErr
		} else {
			customer.FullName = input.FullName
			if input.Email != "" {
				customer.Email = input.Email
			}
			customer.Location = input.DeliveryLocation
			if input.DeliveryAddress != "" {
				customer.Address = input.DeliveryAddress
			}
			if err := tx.Save(&customer).Error; err != nil {
				return fmt.Errorf("could not update customer details")
			}
		}

		var subtotal decimal.Decimal
		for _, line := range lines {
			subtotal = subtotal.Add(line.total)
		}
		subtotal = subtotal.Round(2)
		deliveryFee := CalculateDeliveryFee(subtotal, input.DeliveryMethod, setting, deliveryFeeOverride)
		total := subtotal.Add(deliveryFee).Round(2)

		reference := ""
		for attempts := 0; attempts < 8; attempts++ {
			candidate := utils.GenerateOrderReference()
			var count int64
			if err := tx.Model(&models.Order{}).Where("reference = ?", candidate).Count(&count).Error; err != nil {
				return err
			}
			if count == 0 {
				reference = candidate
				break
			}
		}
		if reference == "" {
			return fmt.Errorf("could not generate an order reference; please try again")
		}

		order := models.Order{
			Reference:        reference,
			CustomerID:       customer.ID,
			PurchaseType:     DetermineOrderPurchaseType(items),
			Status:           initialStatus,
			Source:           source,
			Subtotal:         subtotal,
			DeliveryFee:      deliveryFee,
			Total:            total,
			Currency:         setting.Currency,
			DeliveryMethod:   input.DeliveryMethod,
			DeliveryLocation: input.DeliveryLocation,
			DeliveryAddress:  input.DeliveryAddress,
			Notes:            input.Notes,
			CreatedByID:      userID,
		}
		if err := tx.Create(&order).Error; err != nil {
			return err
		}

		for _, line := range lines {
			product := products[line.item.ProductID]
			item := models.OrderItem{
				OrderID:      order.ID,
				ProductID:    product.ID,
				ProductName:  product.Name,
				SKU:          product.SKU,
				Unit:         product.Unit,
				PurchaseType: line.item.PurchaseType,
				Quantity:     line.item.Quantity,
				UnitPrice:    line.unit,
				LineTotal:    line.total,
			}
			if err := tx.Create(&item).Error; err != nil {
				return err
			}
		}

		note := "Order placed through the website"
		if source == models.SourceWhatsApp {
			note = "Order recorded from a WhatsApp enquiry"
		} else if source == models.SourceManual {
			note = "Order recorded manually by the business"
		}
		history := models.OrderStatusHistory{
			OrderID:   order.ID,
			Status:    initialStatus,
			Note:      note,
			ChangedBy: userID,
		}
		if err := tx.Create(&history).Error; err != nil {
			return err
		}

		for _, product := range products {
			required := requiredByProduct[product.ID]
			before := product.StockQuantity
			after := before.Sub(required)
			if err := tx.Model(product).Update("stock_quantity", after).Error; err != nil {
				return err
			}
			movementType := models.MovementSale
			note := "Stock deducted for website order"
			if source != models.SourceWebsite {
				movementType = models.MovementOrder
				note = "Stock deducted for manually recorded order"
			}
			movement := models.InventoryMovement{
				ProductID:      product.ID,
				Type:           movementType,
				QuantityChange: required.Neg(),
				QuantityBefore: before,
				QuantityAfter:  after,
				Reference:      order.Reference,
				Note:           note,
				CreatedByID:    userID,
			}
			if err := tx.Create(&movement).Error; err != nil {
				return err
			}
		}

		var full models.Order
		if err := tx.
			Preload("Customer").
			Preload("Items").
			Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
				return db.Order("order_status_histories.created_at ASC")
			}).
			First(&full, order.ID).Error; err != nil {
			return err
		}
		result = toTrackingOrder(&full)
		return nil
	})
	if err != nil {
		return nil, err
	}
	return result, nil
}

func (s *OrderService) Track(reference, phone string) (*TrackingOrder, error) {
	reference = strings.ToUpper(strings.TrimSpace(reference))
	if reference == "" {
		return nil, fmt.Errorf("order reference is required")
	}
	normalized, err := utils.NormalizeTanzanianPhone(phone)
	if err != nil {
		return nil, err
	}
	order, err := s.orders.GetOrderByReference(reference)
	if err != nil || order.Customer.Phone != normalized {
		return nil, fmt.Errorf("no order matches that reference and phone number")
	}
	return toTrackingOrder(order), nil
}

func (s *OrderService) GetOrder(id uint) (*models.Order, error) {
	order, err := s.orders.GetOrder(id)
	if err != nil {
		return nil, ErrNotFound
	}
	return order, nil
}

func (s *OrderService) ListOrders(filter repositories.OrderFilter) ([]models.Order, int64, error) {
	return s.orders.ListOrders(filter)
}

func (s *OrderService) UpdateStatus(id uint, status, note string, userID *uint) (*models.Order, error) {
	if !models.IsValidOrderStatus(status) {
		return nil, fmt.Errorf("invalid order status")
	}
	if len(note) > 2000 {
		return nil, fmt.Errorf("status note is too long")
	}
	order, err := s.orders.UpdateStatus(id, status, strings.TrimSpace(note), userID)
	if err != nil {
		return nil, err
	}
	return order, nil
}

func (s *OrderService) UpdateInternalNotes(id uint, notes string) (*models.Order, error) {
	if len(notes) > 5000 {
		return nil, fmt.Errorf("internal notes are too long")
	}
	if err := s.orders.UpdateInternalNotes(id, strings.TrimSpace(notes)); err != nil {
		return nil, err
	}
	return s.GetOrder(id)
}

func (s *OrderService) ListCustomers(page, perPage int, search string) ([]models.Customer, int64, error) {
	return s.orders.ListCustomers(page, perPage, search)
}

func (s *OrderService) GetCustomer(id uint) (*models.Customer, error) {
	customer, err := s.orders.GetCustomerWithOrders(id)
	if err != nil {
		return nil, ErrNotFound
	}
	return customer, nil
}

func validateCheckoutInput(input *CheckoutInput) error {
	input.FullName = strings.TrimSpace(input.FullName)
	input.Phone = strings.TrimSpace(input.Phone)
	input.Email = strings.TrimSpace(input.Email)
	input.DeliveryLocation = strings.TrimSpace(input.DeliveryLocation)
	input.DeliveryAddress = strings.TrimSpace(input.DeliveryAddress)
	input.Notes = strings.TrimSpace(input.Notes)
	input.DeliveryMethod = strings.TrimSpace(input.DeliveryMethod)

	if input.FullName == "" {
		return fmt.Errorf("full name is required")
	}
	if len(input.FullName) < 2 || len(input.FullName) > 150 {
		return fmt.Errorf("enter a valid full name")
	}
	if _, err := utils.NormalizeTanzanianPhone(input.Phone); err != nil {
		return err
	}
	if input.Email != "" {
		if _, err := mail.ParseAddress(input.Email); err != nil {
			return fmt.Errorf("enter a valid email address or leave it blank")
		}
	}
	if input.DeliveryLocation == "" {
		return fmt.Errorf("delivery location is required")
	}
	if input.DeliveryMethod == "" {
		input.DeliveryMethod = models.DeliveryMethodDelivery
	}
	if input.DeliveryMethod != models.DeliveryMethodDelivery && input.DeliveryMethod != models.DeliveryMethodPickup {
		return fmt.Errorf("delivery method must be delivery or pickup")
	}
	if input.DeliveryMethod == models.DeliveryMethodDelivery && input.DeliveryAddress == "" {
		return fmt.Errorf("a delivery address or landmark is required for delivery")
	}
	if len(input.Notes) > 2000 {
		return fmt.Errorf("order notes are too long")
	}
	if len(input.Items) == 0 {
		return fmt.Errorf("your cart is empty")
	}
	for _, item := range input.Items {
		if item.ProductID == 0 {
			return fmt.Errorf("invalid product in cart")
		}
		if item.Quantity.LessThanOrEqual(decimal.Zero) {
			return fmt.Errorf("quantities must be greater than zero")
		}
		if item.PurchaseType != models.PurchaseRetail && item.PurchaseType != models.PurchaseWholesale {
			return fmt.Errorf("select retail or wholesale for every item")
		}
	}
	return nil
}

func mergeOrderItems(items []OrderItemInput) []OrderItemInput {
	keyed := map[string]OrderItemInput{}
	order := []string{}
	for _, item := range items {
		key := fmt.Sprintf("%d:%s", item.ProductID, item.PurchaseType)
		if existing, ok := keyed[key]; ok {
			existing.Quantity = existing.Quantity.Add(item.Quantity)
			keyed[key] = existing
		} else {
			keyed[key] = item
			order = append(order, key)
		}
	}
	result := make([]OrderItemInput, 0, len(order))
	for _, key := range order {
		result = append(result, keyed[key])
	}
	return result
}

func toTrackingOrder(order *models.Order) *TrackingOrder {
	history := make([]TrackingStatusHistory, 0, len(order.StatusHistory))
	for _, item := range order.StatusHistory {
		history = append(history, TrackingStatusHistory{
			Status:    item.Status,
			Note:      item.Note,
			CreatedAt: item.CreatedAt,
		})
	}
	return &TrackingOrder{
		Reference:        order.Reference,
		CreatedAt:        order.CreatedAt,
		UpdatedAt:        order.UpdatedAt,
		Status:           order.Status,
		PurchaseType:     order.PurchaseType,
		Subtotal:         order.Subtotal,
		DeliveryFee:      order.DeliveryFee,
		Total:            order.Total,
		Currency:         order.Currency,
		DeliveryMethod:   order.DeliveryMethod,
		DeliveryLocation: order.DeliveryLocation,
		DeliveryAddress:  order.DeliveryAddress,
		CustomerName:     order.Customer.FullName,
		CustomerPhone:    maskPhone(order.Customer.Phone),
		Items:            order.Items,
		StatusHistory:    history,
	}
}

func maskPhone(phone string) string {
	if len(phone) < 7 {
		return "***"
	}
	return phone[:4] + strings.Repeat("*", len(phone)-7) + phone[len(phone)-3:]
}
