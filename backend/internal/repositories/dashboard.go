package repositories

import (
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
	"gorm.io/gorm"
)

type DashboardRepository struct {
	db *gorm.DB
}

func NewDashboardRepository(db *gorm.DB) *DashboardRepository {
	return &DashboardRepository{db: db}
}

type TrendPoint struct {
	Date   string          `json:"date"`
	Orders int64           `json:"orders"`
	Sales  decimal.Decimal `json:"sales"`
}

type LabelValue struct {
	Label string `json:"label"`
	Value int64  `json:"value"`
}

type TopProduct struct {
	Name     string          `json:"name"`
	Quantity decimal.Decimal `json:"quantity"`
	Sales    decimal.Decimal `json:"sales"`
}

type Dashboard struct {
	TotalProducts        int64            `json:"total_products"`
	TotalCategories      int64            `json:"total_categories"`
	TotalCustomers       int64            `json:"total_customers"`
	TotalOrders          int64            `json:"total_orders"`
	PendingOrders        int64            `json:"pending_orders"`
	ConfirmedOrders      int64            `json:"confirmed_orders"`
	ProcessingOrders     int64            `json:"processing_orders"`
	ReadyOrders          int64            `json:"ready_orders"`
	DeliveredOrders      int64            `json:"delivered_orders"`
	CancelledOrders      int64            `json:"cancelled_orders"`
	LowStockCount        int64            `json:"low_stock_count"`
	EstimatedSales       decimal.Decimal  `json:"estimated_sales"`
	OrdersToday          int64            `json:"orders_today"`
	StatusDistribution   []LabelValue     `json:"status_distribution"`
	CategoryDistribution []LabelValue     `json:"category_distribution"`
	OrderTrend           []TrendPoint     `json:"order_trend"`
	TopProducts          []TopProduct     `json:"top_products"`
	LowStockProducts     []models.Product `json:"low_stock_products"`
	RecentOrders         []models.Order   `json:"recent_orders"`
}

func (r *DashboardRepository) GetDashboard() (*Dashboard, error) {
	d := &Dashboard{
		StatusDistribution:   make([]LabelValue, 0),
		CategoryDistribution: make([]LabelValue, 0),
		OrderTrend:           make([]TrendPoint, 0),
		TopProducts:          make([]TopProduct, 0),
		LowStockProducts:     make([]models.Product, 0),
		RecentOrders:         make([]models.Order, 0),
	}

	if err := r.db.Model(&models.Product{}).Where("is_active = ?", true).Count(&d.TotalProducts).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Category{}).Where("is_active = ?", true).Count(&d.TotalCategories).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Customer{}).Count(&d.TotalCustomers).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Order{}).Count(&d.TotalOrders).Error; err != nil {
		return nil, err
	}

	statusCounts := map[string]int64{}
	var statusRows []struct {
		Status string
		Total  int64
	}
	if err := r.db.Model(&models.Order{}).Select("status, COUNT(*) AS total").Group("status").Scan(&statusRows).Error; err != nil {
		return nil, err
	}
	for _, row := range statusRows {
		statusCounts[row.Status] = row.Total
	}
	d.PendingOrders = statusCounts[models.OrderPending]
	d.ConfirmedOrders = statusCounts[models.OrderConfirmed]
	d.ProcessingOrders = statusCounts[models.OrderProcessing]
	d.ReadyOrders = statusCounts[models.OrderReadyForDelivery]
	d.DeliveredOrders = statusCounts[models.OrderDelivered]
	d.CancelledOrders = statusCounts[models.OrderCancelled]

	statusLabels := []struct {
		key   string
		label string
	}{
		{models.OrderPending, "Pending"},
		{models.OrderConfirmed, "Confirmed"},
		{models.OrderProcessing, "Processing"},
		{models.OrderReadyForDelivery, "Ready for delivery"},
		{models.OrderDelivered, "Delivered"},
		{models.OrderCancelled, "Cancelled"},
	}
	for _, s := range statusLabels {
		d.StatusDistribution = append(d.StatusDistribution, LabelValue{Label: s.label, Value: statusCounts[s.key]})
	}

	if err := r.db.Model(&models.Order{}).
		Where("status <> ?", models.OrderCancelled).
		Select("COALESCE(SUM(total),0)").
		Scan(&d.EstimatedSales).Error; err != nil {
		return nil, err
	}

	startOfToday := time.Now().UTC().Truncate(24 * time.Hour)
	if err := r.db.Model(&models.Order{}).Where("created_at >= ?", startOfToday).Count(&d.OrdersToday).Error; err != nil {
		return nil, err
	}

	if err := r.db.Model(&models.Product{}).
		Where("is_active = ? AND low_stock_threshold > 0 AND stock_quantity <= low_stock_threshold", true).
		Count(&d.LowStockCount).Error; err != nil {
		return nil, err
	}
	if err := r.db.Preload("Category").Preload("Images").
		Where("is_active = ? AND low_stock_threshold > 0 AND stock_quantity <= low_stock_threshold", true).
		Order("stock_quantity ASC").Limit(8).Find(&d.LowStockProducts).Error; err != nil {
		return nil, err
	}
	for i := range d.LowStockProducts {
		d.LowStockProducts[i].ComputePublicFields()
	}

	categoryRows := []struct {
		Name  string
		Total int64
	}{}
	if err := r.db.Table("categories").
		Select("categories.name AS name, COUNT(products.id) AS total").
		Joins("LEFT JOIN products ON products.category_id = categories.id AND products.deleted_at IS NULL AND products.is_active = 1").
		Where("categories.deleted_at IS NULL AND categories.is_active = 1").
		Group("categories.id, categories.name").
		Order("total DESC").
		Scan(&categoryRows).Error; err != nil {
		return nil, err
	}
	for _, row := range categoryRows {
		d.CategoryDistribution = append(d.CategoryDistribution, LabelValue{Label: row.Name, Value: row.Total})
	}

	start := time.Now().UTC().AddDate(0, 0, -13).Truncate(24 * time.Hour)
	trendRows := []struct {
		Day    string
		Orders int64
		Sales  decimal.Decimal
	}{}
	if err := r.db.Model(&models.Order{}).
		Select("DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status <> ? THEN total ELSE 0 END),0) AS sales", models.OrderCancelled).
		Where("created_at >= ?", start).
		Group("day").
		Order("day ASC").
		Scan(&trendRows).Error; err != nil {
		return nil, err
	}
	byDay := map[string]TrendPoint{}
	for _, row := range trendRows {
		byDay[row.Day] = TrendPoint{Date: row.Day, Orders: row.Orders, Sales: row.Sales}
	}
	for i := 0; i < 14; i++ {
		day := start.AddDate(0, 0, i).Format("2006-01-02")
		point, ok := byDay[day]
		if !ok {
			point = TrendPoint{Date: day, Sales: decimal.Zero}
		}
		d.OrderTrend = append(d.OrderTrend, point)
	}

	if err := r.db.Table("order_items").
		Select("order_items.product_name AS name, SUM(order_items.quantity) AS quantity, SUM(order_items.line_total) AS sales").
		Joins("JOIN orders ON orders.id = order_items.order_id").
		Where("orders.status <> ?", models.OrderCancelled).
		Group("order_items.product_name").
		Order("sales DESC").
		Limit(5).
		Scan(&d.TopProducts).Error; err != nil {
		return nil, err
	}

	if err := r.db.Preload("Customer").Order("created_at DESC").Limit(6).Find(&d.RecentOrders).Error; err != nil {
		return nil, err
	}

	return d, nil
}
