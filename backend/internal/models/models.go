package models

import (
	"time"

	"github.com/shopspring/decimal"
	"gorm.io/gorm"
)

const (
	RoleAdmin   = "admin"
	RoleManager = "manager"

	ProductTypeProduce   = "produce"
	ProductTypeLivestock = "livestock"

	PurchaseRetail    = "retail"
	PurchaseWholesale = "wholesale"
	PurchaseMixed     = "mixed"

	OrderPending          = "pending"
	OrderConfirmed        = "confirmed"
	OrderProcessing       = "processing"
	OrderReadyForDelivery = "ready_for_delivery"
	OrderDelivered        = "delivered"
	OrderCancelled        = "cancelled"

	SourceWebsite  = "website"
	SourceWhatsApp = "whatsapp"
	SourceManual   = "manual"

	DeliveryMethodDelivery = "delivery"
	DeliveryMethodPickup   = "pickup"

	MovementSale         = "sale"
	MovementRestock      = "restock"
	MovementAdjustment   = "adjustment"
	MovementCancellation = "cancellation"
	MovementOrder        = "manual_order"

	AnimalAvailable = "available"
	AnimalReserved  = "reserved"
	AnimalSold      = "sold"
)

var OrderStatuses = []string{
	OrderPending,
	OrderConfirmed,
	OrderProcessing,
	OrderReadyForDelivery,
	OrderDelivered,
	OrderCancelled,
}

func IsValidOrderStatus(status string) bool {
	for _, s := range OrderStatuses {
		if s == status {
			return true
		}
	}
	return false
}

type Role struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:50;uniqueIndex;not null" json:"name"`
	Label     string    `gorm:"size:100;not null" json:"label"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type User struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	FullName     string         `gorm:"size:150;not null" json:"full_name"`
	Email        string         `gorm:"size:191;uniqueIndex;not null" json:"email"`
	PasswordHash string         `gorm:"size:255;not null" json:"-"`
	RoleID       uint           `gorm:"not null" json:"role_id"`
	Role         Role           `gorm:"foreignKey:RoleID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"role"`
	IsActive     bool           `gorm:"not null;default:true" json:"is_active"`
	LastLoginAt  *time.Time     `json:"last_login_at,omitempty"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

type Category struct {
	ID            uint           `gorm:"primaryKey" json:"id"`
	Name          string         `gorm:"size:120;not null" json:"name"`
	NameSW        string         `gorm:"size:120" json:"name_sw"`
	Slug          string         `gorm:"size:150;uniqueIndex;not null" json:"slug"`
	Description   string         `gorm:"type:text" json:"description"`
	DescriptionSW string         `gorm:"type:text" json:"description_sw"`
	ImageURL      string         `gorm:"size:500" json:"image_url"`
	IsActive      bool           `gorm:"not null;default:true;index" json:"is_active"`
	SortOrder     int            `gorm:"not null;default:0" json:"sort_order"`
	ProductCount  int64          `gorm:"-" json:"product_count"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
	Products      []Product      `gorm:"foreignKey:CategoryID" json:"-"`
}

type Product struct {
	ID                uint              `gorm:"primaryKey" json:"id"`
	CategoryID        uint              `gorm:"not null;index" json:"category_id"`
	Category          *Category         `gorm:"foreignKey:CategoryID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"category,omitempty"`
	Name              string            `gorm:"size:180;not null" json:"name"`
	NameSW            string            `gorm:"size:180" json:"name_sw"`
	Slug              string            `gorm:"size:200;uniqueIndex;not null" json:"slug"`
	SKU               string            `gorm:"size:80;uniqueIndex" json:"sku"`
	ShortDescription  string            `gorm:"size:300" json:"short_description"`
	Description       string            `gorm:"type:text" json:"description"`
	DescriptionSW     string            `gorm:"type:text" json:"description_sw"`
	ProductType       string            `gorm:"size:30;not null;default:produce;index" json:"product_type"`
	RetailPrice       decimal.Decimal   `gorm:"type:decimal(14,2);not null;default:0" json:"retail_price"`
	WholesalePrice    *decimal.Decimal  `gorm:"type:decimal(14,2)" json:"wholesale_price"`
	WholesaleEnabled  bool              `gorm:"not null;default:false" json:"wholesale_enabled"`
	MinWholesaleQty   decimal.Decimal   `gorm:"type:decimal(12,2);not null;default:0" json:"min_wholesale_qty"`
	Unit              string            `gorm:"size:40;not null;default:kg" json:"unit"`
	StockQuantity     decimal.Decimal   `gorm:"type:decimal(12,2);not null;default:0" json:"stock_quantity"`
	LowStockThreshold decimal.Decimal   `gorm:"type:decimal(12,2);not null;default:0" json:"low_stock_threshold"`
	IsActive          bool              `gorm:"not null;default:true;index" json:"is_active"`
	IsFeatured        bool              `gorm:"not null;default:false;index" json:"is_featured"`
	Breed             string            `gorm:"size:120" json:"breed,omitempty"`
	AgeMonths         *int              `json:"age_months,omitempty"`
	Gender            string            `gorm:"size:30" json:"gender,omitempty"`
	WeightKG          *decimal.Decimal  `gorm:"type:decimal(10,2)" json:"weight_kg,omitempty"`
	HealthInfo        string            `gorm:"type:text" json:"health_info,omitempty"`
	HarvestInfo       string            `gorm:"size:255" json:"harvest_info,omitempty"`
	ProduceType       string            `gorm:"size:120" json:"produce_type,omitempty"`
	CreatedAt         time.Time         `json:"created_at"`
	UpdatedAt         time.Time         `json:"updated_at"`
	DeletedAt         gorm.DeletedAt    `gorm:"index" json:"-"`
	Images            []ProductImage    `gorm:"foreignKey:ProductID" json:"images,omitempty"`
	LivestockRecords  []LivestockRecord `gorm:"foreignKey:ProductID" json:"livestock_records,omitempty"`
	PrimaryImage      string            `gorm:"-" json:"primary_image"`
	Availability      string            `gorm:"-" json:"availability"`
}

func (p *Product) ComputePublicFields() {
	p.PrimaryImage = ""
	for _, img := range p.Images {
		if img.IsPrimary {
			p.PrimaryImage = img.ImageURL
			break
		}
	}
	if p.PrimaryImage == "" && len(p.Images) > 0 {
		p.PrimaryImage = p.Images[0].ImageURL
	}
	switch {
	case !p.IsActive:
		p.Availability = "unavailable"
	case p.StockQuantity.LessThanOrEqual(decimal.Zero):
		p.Availability = "out_of_stock"
	case p.LowStockThreshold.GreaterThan(decimal.Zero) && p.StockQuantity.LessThanOrEqual(p.LowStockThreshold):
		p.Availability = "low_stock"
	default:
		p.Availability = "in_stock"
	}
}

type ProductImage struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	ProductID uint      `gorm:"not null;index" json:"product_id"`
	ImageURL  string    `gorm:"size:700;not null" json:"image_url"`
	AltText   string    `gorm:"size:255" json:"alt_text"`
	IsPrimary bool      `gorm:"not null;default:false" json:"is_primary"`
	SortOrder int       `gorm:"not null;default:0" json:"sort_order"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Customer struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	FullName  string    `gorm:"size:150;not null" json:"full_name"`
	Phone     string    `gorm:"size:30;uniqueIndex;not null" json:"phone"`
	Email     string    `gorm:"size:191" json:"email"`
	Location  string    `gorm:"size:255" json:"location"`
	Address   string    `gorm:"size:500" json:"address"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
	Orders    []Order   `gorm:"foreignKey:CustomerID" json:"orders,omitempty"`
}

type Order struct {
	ID               uint                 `gorm:"primaryKey" json:"id"`
	Reference        string               `gorm:"size:40;uniqueIndex;not null" json:"reference"`
	CustomerID       uint                 `gorm:"not null;index" json:"customer_id"`
	Customer         Customer             `gorm:"foreignKey:CustomerID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"customer"`
	PurchaseType     string               `gorm:"size:20;not null" json:"purchase_type"`
	Status           string               `gorm:"size:40;not null;default:pending;index" json:"status"`
	Source           string               `gorm:"size:20;not null;default:website;index" json:"source"`
	Subtotal         decimal.Decimal      `gorm:"type:decimal(14,2);not null;default:0" json:"subtotal"`
	DeliveryFee      decimal.Decimal      `gorm:"type:decimal(14,2);not null;default:0" json:"delivery_fee"`
	Total            decimal.Decimal      `gorm:"type:decimal(14,2);not null;default:0" json:"total"`
	Currency         string               `gorm:"size:10;not null;default:TZS" json:"currency"`
	DeliveryMethod   string               `gorm:"size:20;not null;default:delivery" json:"delivery_method"`
	DeliveryLocation string               `gorm:"size:255" json:"delivery_location"`
	DeliveryAddress  string               `gorm:"size:500" json:"delivery_address"`
	Notes            string               `gorm:"type:text" json:"notes"`
	InternalNotes    string               `gorm:"type:text" json:"internal_notes,omitempty"`
	CreatedByID      *uint                `json:"created_by_id,omitempty"`
	CreatedAt        time.Time            `json:"created_at"`
	UpdatedAt        time.Time            `json:"updated_at"`
	Items            []OrderItem          `gorm:"foreignKey:OrderID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"items"`
	StatusHistory    []OrderStatusHistory `gorm:"foreignKey:OrderID" json:"status_history,omitempty"`
}

type OrderItem struct {
	ID           uint            `gorm:"primaryKey" json:"id"`
	OrderID      uint            `gorm:"not null;index" json:"order_id"`
	ProductID    uint            `gorm:"not null;index" json:"product_id"`
	ProductName  string          `gorm:"size:180;not null" json:"product_name"`
	SKU          string          `gorm:"size:80" json:"sku"`
	Unit         string          `gorm:"size:40;not null" json:"unit"`
	PurchaseType string          `gorm:"size:20;not null" json:"purchase_type"`
	Quantity     decimal.Decimal `gorm:"type:decimal(12,2);not null" json:"quantity"`
	UnitPrice    decimal.Decimal `gorm:"type:decimal(14,2);not null" json:"unit_price"`
	LineTotal    decimal.Decimal `gorm:"type:decimal(14,2);not null" json:"line_total"`
	CreatedAt    time.Time       `json:"created_at"`
}

type OrderStatusHistory struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	OrderID   uint      `gorm:"not null;index" json:"order_id"`
	Status    string    `gorm:"size:40;not null" json:"status"`
	Note      string    `gorm:"type:text" json:"note"`
	ChangedBy *uint     `json:"changed_by,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type InventoryMovement struct {
	ID             uint            `gorm:"primaryKey" json:"id"`
	ProductID      uint            `gorm:"not null;index" json:"product_id"`
	Product        *Product        `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	Type           string          `gorm:"size:30;not null;index" json:"type"`
	QuantityChange decimal.Decimal `gorm:"type:decimal(12,2);not null" json:"quantity_change"`
	QuantityBefore decimal.Decimal `gorm:"type:decimal(12,2);not null" json:"quantity_before"`
	QuantityAfter  decimal.Decimal `gorm:"type:decimal(12,2);not null" json:"quantity_after"`
	Reference      string          `gorm:"size:80;index" json:"reference"`
	Note           string          `gorm:"type:text" json:"note"`
	CreatedByID    *uint           `json:"created_by_id,omitempty"`
	CreatedBy      *User           `gorm:"foreignKey:CreatedByID" json:"created_by,omitempty"`
	CreatedAt      time.Time       `json:"created_at"`
}

type LivestockRecord struct {
	ID           uint             `gorm:"primaryKey" json:"id"`
	ProductID    uint             `gorm:"not null;index" json:"product_id"`
	TagNumber    string           `gorm:"size:80;uniqueIndex;not null" json:"tag_number"`
	Breed        string           `gorm:"size:120" json:"breed"`
	Gender       string           `gorm:"size:30" json:"gender"`
	AgeMonths    *int             `json:"age_months,omitempty"`
	WeightKG     *decimal.Decimal `gorm:"type:decimal(10,2)" json:"weight_kg,omitempty"`
	HealthStatus string           `gorm:"size:120" json:"health_status"`
	HealthNotes  string           `gorm:"type:text" json:"health_notes"`
	Price        *decimal.Decimal `gorm:"type:decimal(14,2)" json:"price,omitempty"`
	Status       string           `gorm:"size:30;not null;default:available;index" json:"status"`
	CreatedAt    time.Time        `json:"created_at"`
	UpdatedAt    time.Time        `json:"updated_at"`
}

type BusinessSetting struct {
	ID                  uint            `gorm:"primaryKey" json:"id"`
	BusinessName        string          `gorm:"size:150;not null;default:SENGA FRESH FARM" json:"business_name"`
	Tagline             string          `gorm:"size:255" json:"tagline"`
	Description         string          `gorm:"type:text" json:"description"`
	AboutStory          string          `gorm:"type:text" json:"about_story"`
	Mission             string          `gorm:"type:text" json:"mission"`
	Vision              string          `gorm:"type:text" json:"vision"`
	CoreValues          string          `gorm:"type:text" json:"core_values"`
	LogoURL             string          `gorm:"size:500" json:"logo_url"`
	Phone               string          `gorm:"size:30" json:"phone"`
	WhatsApp            string          `gorm:"size:30" json:"whatsapp"`
	Email               string          `gorm:"size:191" json:"email"`
	Location            string          `gorm:"size:255" json:"location"`
	Address             string          `gorm:"size:500" json:"address"`
	GoogleMapsURL       string          `gorm:"size:700" json:"google_maps_url"`
	FacebookURL         string          `gorm:"size:500" json:"facebook_url"`
	InstagramURL        string          `gorm:"size:500" json:"instagram_url"`
	TikTokURL           string          `gorm:"size:500" json:"tiktok_url"`
	WorkingHours        string          `gorm:"size:255" json:"working_hours"`
	DeliveryInfo        string          `gorm:"type:text" json:"delivery_info"`
	DeliveryFee         decimal.Decimal `gorm:"type:decimal(14,2);not null;default:0" json:"delivery_fee"`
	FreeDeliveryMinimum decimal.Decimal `gorm:"type:decimal(14,2);not null;default:0" json:"free_delivery_minimum"`
	Currency            string          `gorm:"size:10;not null;default:TZS" json:"currency"`
	DefaultLanguage     string          `gorm:"size:5;not null;default:en" json:"default_language"`
	HeroImageURL        string          `gorm:"size:700" json:"hero_image_url"`
	AboutImageURL       string          `gorm:"size:700" json:"about_image_url"`
	CreatedAt           time.Time       `json:"created_at"`
	UpdatedAt           time.Time       `json:"updated_at"`
}

type Testimonial struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	CustomerName string         `gorm:"size:150;not null" json:"customer_name"`
	Location     string         `gorm:"size:150" json:"location"`
	Quote        string         `gorm:"type:text;not null" json:"quote"`
	QuoteSW      string         `gorm:"type:text" json:"quote_sw"`
	Rating       int            `gorm:"not null;default:5" json:"rating"`
	IsPublished  bool           `gorm:"not null;default:false;index" json:"is_published"`
	SortOrder    int            `gorm:"not null;default:0" json:"sort_order"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

type ExpenseCategory struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"size:150;not null" json:"name"`
	NameSW    string         `gorm:"size:150" json:"name_sw"`
	Slug      string         `gorm:"size:180;uniqueIndex;not null" json:"slug"`
	Color     string         `gorm:"size:20;not null;default:#174D32" json:"color"`
	IsActive  bool           `gorm:"not null;default:true;index" json:"is_active"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

type Expense struct {
	ID            uint             `gorm:"primaryKey" json:"id"`
	CategoryID    uint             `gorm:"not null;index" json:"category_id"`
	Category      *ExpenseCategory `gorm:"foreignKey:CategoryID" json:"category,omitempty"`
	ProductID     *uint            `gorm:"index" json:"product_id,omitempty"`
	Product       *Product         `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	Title         string           `gorm:"size:180;not null" json:"title"`
	Description   string           `gorm:"type:text" json:"description"`
	Amount        decimal.Decimal  `gorm:"type:decimal(14,2);not null" json:"amount"`
	Quantity      decimal.Decimal  `gorm:"type:decimal(12,2);not null;default:0" json:"quantity"`
	Unit          string           `gorm:"size:40" json:"unit"`
	Vendor        string           `gorm:"size:180" json:"vendor"`
	PaymentMethod string           `gorm:"size:50" json:"payment_method"`
	Reference     string           `gorm:"size:100" json:"reference"`
	ReceiptURL    string           `gorm:"size:700" json:"receipt_url"`
	ExpenseDate   time.Time        `gorm:"not null;index" json:"expense_date"`
	CreatedByID   *uint            `json:"created_by_id,omitempty"`
	CreatedBy     *User            `gorm:"foreignKey:CreatedByID" json:"created_by,omitempty"`
	CreatedAt     time.Time        `json:"created_at"`
	UpdatedAt     time.Time        `json:"updated_at"`
	DeletedAt     gorm.DeletedAt   `gorm:"index" json:"-"`
}

type ContactMessage struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	FullName  string    `gorm:"size:150;not null" json:"full_name"`
	Phone     string    `gorm:"size:30;not null" json:"phone"`
	Email     string    `gorm:"size:191" json:"email"`
	Message   string    `gorm:"type:text;not null" json:"message"`
	IsRead    bool      `gorm:"not null;default:false;index" json:"is_read"`
	CreatedAt time.Time `json:"created_at"`
}
