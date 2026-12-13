package repositories

import (
	"fmt"
	"strings"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type OrderRepository struct {
	db *gorm.DB
}

func NewOrderRepository(db *gorm.DB) *OrderRepository {
	return &OrderRepository{db: db}
}

type OrderFilter struct {
	Page    int
	PerPage int
	Search  string
	Status  string
	Source  string
	From    *time.Time
	To      *time.Time
	Sort    string
}

func (r *OrderRepository) ListOrders(filter OrderFilter) ([]models.Order, int64, error) {
	query := r.db.Model(&models.Order{}).Preload("Customer")
	if filter.Search != "" {
		search := "%" + strings.TrimSpace(filter.Search) + "%"
		query = query.Where(
			"reference LIKE ? OR customer_id IN (?)",
			search,
			r.db.Model(&models.Customer{}).Select("id").Where("full_name LIKE ? OR phone LIKE ?", search, search),
		)
	}
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}
	if filter.Source != "" {
		query = query.Where("source = ?", filter.Source)
	}
	if filter.From != nil {
		query = query.Where("created_at >= ?", *filter.From)
	}
	if filter.To != nil {
		query = query.Where("created_at < ?", filter.To.AddDate(0, 0, 1))
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	switch filter.Sort {
	case "oldest":
		query = query.Order("created_at ASC")
	case "total_desc":
		query = query.Order("total DESC")
	default:
		query = query.Order("created_at DESC")
	}
	page := filter.Page
	if page < 1 {
		page = 1
	}
	perPage := filter.PerPage
	if perPage < 1 {
		perPage = 20
	}
	if perPage > 100 {
		perPage = 100
	}
	var orders []models.Order
	err := query.Offset((page - 1) * perPage).Limit(perPage).Find(&orders).Error
	return orders, total, err
}

func (r *OrderRepository) GetOrder(id uint) (*models.Order, error) {
	var order models.Order
	err := r.db.
		Preload("Customer").
		Preload("Items").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_status_histories.created_at ASC")
		}).
		First(&order, id).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *OrderRepository) GetOrderByReference(reference string) (*models.Order, error) {
	var order models.Order
	err := r.db.
		Preload("Customer").
		Preload("Items").
		Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_status_histories.created_at ASC")
		}).
		Where("reference = ?", reference).
		First(&order).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

func (r *OrderRepository) UpdateStatus(orderID uint, status, note string, userID *uint) (*models.Order, error) {
	var result *models.Order
	err := r.db.Transaction(func(tx *gorm.DB) error {
		var order models.Order
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Preload("Items").First(&order, orderID).Error; err != nil {
			return err
		}
		if order.Status == status {
			return fmt.Errorf("order is already in that status")
		}
		if order.Status == models.OrderCancelled {
			return fmt.Errorf("a cancelled order cannot be moved to another status")
		}
		if !models.IsValidOrderStatus(status) {
			return fmt.Errorf("invalid order status")
		}

		previous := order.Status
		if err := tx.Model(&order).Updates(map[string]any{
			"status":     status,
			"updated_at": time.Now().UTC(),
		}).Error; err != nil {
			return err
		}

		historyNote := note
		if historyNote == "" {
			historyNote = fmt.Sprintf("Status changed from %s to %s", previous, status)
		}
		history := models.OrderStatusHistory{
			OrderID:   order.ID,
			Status:    status,
			Note:      historyNote,
			ChangedBy: userID,
		}
		if err := tx.Create(&history).Error; err != nil {
			return err
		}

		if status == models.OrderCancelled {
			for _, item := range order.Items {
				var product models.Product
				if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&product, item.ProductID).Error; err != nil {
					continue
				}
				before := product.StockQuantity
				after := before.Add(item.Quantity)
				if err := tx.Model(&product).Update("stock_quantity", after).Error; err != nil {
					return err
				}
				movement := models.InventoryMovement{
					ProductID:      product.ID,
					Type:           models.MovementCancellation,
					QuantityChange: item.Quantity,
					QuantityBefore: before,
					QuantityAfter:  after,
					Reference:      order.Reference,
					Note:           "Stock restored after order cancellation",
					CreatedByID:    userID,
				}
				if err := tx.Create(&movement).Error; err != nil {
					return err
				}
			}
		}

		var fresh models.Order
		if err := tx.Preload("Customer").Preload("Items").Preload("StatusHistory", func(db *gorm.DB) *gorm.DB {
			return db.Order("order_status_histories.created_at ASC")
		}).First(&fresh, orderID).Error; err != nil {
			return err
		}
		result = &fresh
		return nil
	})
	if err != nil {
		return nil, err
	}
	return result, nil
}

func (r *OrderRepository) UpdateInternalNotes(orderID uint, notes string) error {
	result := r.db.Model(&models.Order{}).Where("id = ?", orderID).Update("internal_notes", notes)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *OrderRepository) ListCustomers(page, perPage int, search string) ([]models.Customer, int64, error) {
	query := r.db.Model(&models.Customer{})
	if search != "" {
		like := "%" + strings.TrimSpace(search) + "%"
		query = query.Where("full_name LIKE ? OR phone LIKE ? OR email LIKE ? OR location LIKE ?", like, like, like, like)
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	page = max(page, 1)
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	var customers []models.Customer
	err := query.Order("created_at DESC").Offset((page - 1) * perPage).Limit(perPage).Find(&customers).Error
	return customers, total, err
}

func (r *OrderRepository) GetCustomerWithOrders(id uint) (*models.Customer, error) {
	var customer models.Customer
	err := r.db.
		Preload("Orders", func(db *gorm.DB) *gorm.DB {
			return db.Order("orders.created_at DESC")
		}).
		First(&customer, id).Error
	if err != nil {
		return nil, err
	}
	return &customer, nil
}

func (r *OrderRepository) CustomerOrderSummary(customerIDs []uint) (map[uint]struct {
	Count int64
	Total decimal.Decimal
}, error) {
	type row struct {
		CustomerID uint
		Count      int64
		Total      decimal.Decimal
	}
	var rows []row
	err := r.db.Model(&models.Order{}).
		Select("customer_id, COUNT(*) AS count, COALESCE(SUM(total),0) AS total").
		Where("customer_id IN ?", customerIDs).
		Group("customer_id").
		Scan(&rows).Error
	result := make(map[uint]struct {
		Count int64
		Total decimal.Decimal
	}, len(rows))
	for _, item := range rows {
		result[item.CustomerID] = struct {
			Count int64
			Total decimal.Decimal
		}{Count: item.Count, Total: item.Total}
	}
	return result, err
}

type InventoryFilter struct {
	Page            int
	PerPage         int
	Search          string
	LowStockOnly    bool
	IncludeInactive bool
}

func (r *OrderRepository) ListInventory(filter InventoryFilter) ([]models.Product, int64, error) {
	query := r.db.Model(&models.Product{}).Preload("Category")
	if filter.Search != "" {
		like := "%" + strings.TrimSpace(filter.Search) + "%"
		query = query.Where("name LIKE ? OR sku LIKE ?", like, like)
	}
	if !filter.IncludeInactive {
		query = query.Where("is_active = ?", true)
	}
	if filter.LowStockOnly {
		query = query.Where("low_stock_threshold > 0 AND stock_quantity <= low_stock_threshold")
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	page := max(filter.Page, 1)
	perPage := filter.PerPage
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	var products []models.Product
	err := query.Order("stock_quantity ASC, name ASC").Offset((page - 1) * perPage).Limit(perPage).Find(&products).Error
	for i := range products {
		products[i].ComputePublicFields()
	}
	return products, total, err
}

func (r *OrderRepository) AdjustInventory(productID uint, change decimal.Decimal, note string, userID *uint) (*models.InventoryMovement, error) {
	var movement *models.InventoryMovement
	err := r.db.Transaction(func(tx *gorm.DB) error {
		var product models.Product
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&product, productID).Error; err != nil {
			return err
		}
		before := product.StockQuantity
		after := before.Add(change)
		if after.IsNegative() {
			return fmt.Errorf("stock cannot become negative")
		}
		if err := tx.Model(&product).Update("stock_quantity", after).Error; err != nil {
			return err
		}
		item := models.InventoryMovement{
			ProductID:      product.ID,
			Type:           models.MovementAdjustment,
			QuantityChange: change,
			QuantityBefore: before,
			QuantityAfter:  after,
			Reference:      fmt.Sprintf("ADJ-%d", time.Now().Unix()),
			Note:           note,
			CreatedByID:    userID,
		}
		if err := tx.Create(&item).Error; err != nil {
			return err
		}
		movement = &item
		return nil
	})
	return movement, err
}

func (r *OrderRepository) ListMovements(page, perPage int, productID uint, movementType string) ([]models.InventoryMovement, int64, error) {
	query := r.db.Model(&models.InventoryMovement{}).Preload("Product", func(db *gorm.DB) *gorm.DB {
		return db.Select("id, name, unit, sku")
	})
	if productID > 0 {
		query = query.Where("product_id = ?", productID)
	}
	if movementType != "" {
		query = query.Where("type = ?", movementType)
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	page = max(page, 1)
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	var movements []models.InventoryMovement
	err := query.Order("created_at DESC").Offset((page - 1) * perPage).Limit(perPage).Find(&movements).Error
	return movements, total, err
}

func (r *OrderRepository) Save(order *models.Order) error {
	return r.db.Save(order).Error
}

func (r *OrderRepository) DB() *gorm.DB {
	return r.db
}
