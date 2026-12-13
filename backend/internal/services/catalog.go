package services

import (
	"crypto/rand"
	"errors"
	"fmt"
	"math/big"
	"net/mail"
	"strings"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/utils"
	"github.com/shopspring/decimal"
)

var (
	ErrNotFound     = errors.New("record not found")
	ErrValidation   = errors.New("validation failed")
	ErrConflict     = errors.New("conflict")
	ErrUnauthorized = errors.New("unauthorized")
)

type CatalogService struct {
	catalog *repositories.CatalogRepository
}

func NewCatalogService(catalog *repositories.CatalogRepository) *CatalogService {
	return &CatalogService{catalog: catalog}
}

type ImageInput struct {
	ImageURL  string `json:"image_url"`
	AltText   string `json:"alt_text"`
	IsPrimary bool   `json:"is_primary"`
	SortOrder int    `json:"sort_order"`
}

type ProductInput struct {
	CategoryID        uint             `json:"category_id"`
	Name              string           `json:"name"`
	NameSW            string           `json:"name_sw"`
	Slug              string           `json:"slug"`
	SKU               string           `json:"sku"`
	ShortDescription  string           `json:"short_description"`
	Description       string           `json:"description"`
	DescriptionSW     string           `json:"description_sw"`
	ProductType       string           `json:"product_type"`
	RetailPrice       decimal.Decimal  `json:"retail_price"`
	WholesalePrice    *decimal.Decimal `json:"wholesale_price"`
	WholesaleEnabled  *bool            `json:"wholesale_enabled"`
	MinWholesaleQty   decimal.Decimal  `json:"min_wholesale_qty"`
	Unit              string           `json:"unit"`
	StockQuantity     decimal.Decimal  `json:"stock_quantity"`
	LowStockThreshold decimal.Decimal  `json:"low_stock_threshold"`
	IsActive          *bool            `json:"is_active"`
	IsFeatured        *bool            `json:"is_featured"`
	Breed             string           `json:"breed"`
	AgeMonths         *int             `json:"age_months"`
	Gender            string           `json:"gender"`
	WeightKG          *decimal.Decimal `json:"weight_kg"`
	HealthInfo        string           `json:"health_info"`
	HarvestInfo       string           `json:"harvest_info"`
	ProduceType       string           `json:"produce_type"`
	Images            []ImageInput     `json:"images"`
}

type CategoryInput struct {
	Name          string `json:"name"`
	NameSW        string `json:"name_sw"`
	Slug          string `json:"slug"`
	Description   string `json:"description"`
	DescriptionSW string `json:"description_sw"`
	ImageURL      string `json:"image_url"`
	IsActive      *bool  `json:"is_active"`
	SortOrder     int    `json:"sort_order"`
}

func (s *CatalogService) ListProducts(filter repositories.ProductFilter) ([]models.Product, int64, error) {
	return s.catalog.ListProducts(filter)
}

func (s *CatalogService) GetProduct(identifier string, publicOnly bool) (*models.Product, error) {
	product, err := s.catalog.GetProduct(identifier, publicOnly)
	if err != nil {
		return nil, ErrNotFound
	}
	return product, nil
}

func (s *CatalogService) FeaturedProducts(limit int) ([]models.Product, error) {
	return s.catalog.FeaturedProducts(limit)
}

func (s *CatalogService) ListCategories(activeOnly bool) ([]models.Category, map[uint]int64, error) {
	categories, _, err := s.catalog.ListCategories(repositories.CategoryFilter{ActiveOnly: activeOnly, PerPage: 100}, false)
	if err != nil {
		return nil, nil, err
	}
	counts, err := s.catalog.CategoryProductCounts()
	if err != nil {
		return nil, nil, err
	}
	for i := range categories {
		categories[i].ProductCount = counts[categories[i].ID]
	}
	return categories, counts, nil
}

func (s *CatalogService) CreateProduct(input ProductInput) (*models.Product, error) {
	if err := validateProductInput(input); err != nil {
		return nil, err
	}
	if _, err := s.catalog.GetCategory(fmt.Sprint(input.CategoryID), false); err != nil {
		return nil, fmt.Errorf("category not found")
	}
	product := &models.Product{}
	if err := s.applyProductInput(product, input, true); err != nil {
		return nil, err
	}
	images := buildImages(input.Images, input.Name)
	if err := s.catalog.CreateProduct(product, images); err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "duplicate") {
			return nil, fmt.Errorf("product slug or SKU already exists")
		}
		return nil, err
	}
	return s.GetProduct(fmt.Sprint(product.ID), false)
}

func (s *CatalogService) UpdateProduct(id uint, input ProductInput) (*models.Product, error) {
	if err := validateProductInput(input); err != nil {
		return nil, err
	}
	product, err := s.catalog.GetProduct(fmt.Sprint(id), false)
	if err != nil {
		return nil, ErrNotFound
	}
	if input.CategoryID > 0 {
		if _, err := s.catalog.GetCategory(fmt.Sprint(input.CategoryID), false); err != nil {
			return nil, fmt.Errorf("category not found")
		}
	}
	if err := s.applyProductInput(product, input, false); err != nil {
		return nil, err
	}
	var images []models.ProductImage
	if input.Images != nil {
		images = buildImages(input.Images, input.Name)
	}
	if err := s.catalog.UpdateProduct(product, images); err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "duplicate") {
			return nil, fmt.Errorf("product slug or SKU already exists")
		}
		return nil, err
	}
	return s.GetProduct(fmt.Sprint(id), false)
}

func (s *CatalogService) DeleteProduct(id uint) error {
	return s.catalog.DeleteProduct(id)
}

func (s *CatalogService) CreateCategory(input CategoryInput) (*models.Category, error) {
	if strings.TrimSpace(input.Name) == "" {
		return nil, fmt.Errorf("category name is required")
	}
	if len(input.Name) > 120 {
		return nil, fmt.Errorf("category name is too long")
	}
	slug := utils.Slugify(input.Slug)
	if slug == "" {
		slug = utils.Slugify(input.Name)
	}
	if slug == "" {
		return nil, fmt.Errorf("a valid category slug is required")
	}
	exists, err := s.catalog.CategorySlugExists(slug, 0)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, fmt.Errorf("category slug already exists")
	}
	category := &models.Category{
		Name:          strings.TrimSpace(input.Name),
		NameSW:        strings.TrimSpace(input.NameSW),
		Slug:          slug,
		Description:   strings.TrimSpace(input.Description),
		DescriptionSW: strings.TrimSpace(input.DescriptionSW),
		ImageURL:      strings.TrimSpace(input.ImageURL),
		IsActive:      true,
		SortOrder:     input.SortOrder,
	}
	if input.IsActive != nil {
		category.IsActive = *input.IsActive
	}
	if err := s.catalog.CreateCategory(category); err != nil {
		return nil, err
	}
	return category, nil
}

func (s *CatalogService) UpdateCategory(id uint, input CategoryInput) (*models.Category, error) {
	category, err := s.catalog.GetCategory(fmt.Sprint(id), false)
	if err != nil {
		return nil, ErrNotFound
	}
	if strings.TrimSpace(input.Name) == "" {
		return nil, fmt.Errorf("category name is required")
	}
	slug := utils.Slugify(input.Slug)
	if slug == "" {
		slug = utils.Slugify(input.Name)
	}
	exists, err := s.catalog.CategorySlugExists(slug, id)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, fmt.Errorf("category slug already exists")
	}
	category.Name = strings.TrimSpace(input.Name)
	category.NameSW = strings.TrimSpace(input.NameSW)
	category.Slug = slug
	category.Description = strings.TrimSpace(input.Description)
	category.DescriptionSW = strings.TrimSpace(input.DescriptionSW)
	category.ImageURL = strings.TrimSpace(input.ImageURL)
	category.SortOrder = input.SortOrder
	if input.IsActive != nil {
		category.IsActive = *input.IsActive
	}
	if err := s.catalog.UpdateCategory(category); err != nil {
		return nil, err
	}
	return category, nil
}

func (s *CatalogService) DeleteCategory(id uint) error {
	category, err := s.catalog.GetCategory(fmt.Sprint(id), false)
	if err != nil {
		return ErrNotFound
	}
	hasProducts, err := s.catalog.CategoryHasProducts(category.ID)
	if err != nil {
		return err
	}
	if hasProducts {
		return fmt.Errorf("this category still has products; move or delete them first")
	}
	return s.catalog.DeleteCategory(id)
}

func (s *CatalogService) GetSettings() (*models.BusinessSetting, error) {
	setting, err := s.catalog.GetSettings()
	if err != nil {
		return nil, fmt.Errorf("business settings are not configured")
	}
	return setting, nil
}

type SettingsInput struct {
	BusinessName        *string          `json:"business_name"`
	Tagline             *string          `json:"tagline"`
	Description         *string          `json:"description"`
	AboutStory          *string          `json:"about_story"`
	Mission             *string          `json:"mission"`
	Vision              *string          `json:"vision"`
	CoreValues          *string          `json:"core_values"`
	LogoURL             *string          `json:"logo_url"`
	Phone               *string          `json:"phone"`
	WhatsApp            *string          `json:"whatsapp"`
	Email               *string          `json:"email"`
	Location            *string          `json:"location"`
	Address             *string          `json:"address"`
	GoogleMapsURL       *string          `json:"google_maps_url"`
	FacebookURL         *string          `json:"facebook_url"`
	InstagramURL        *string          `json:"instagram_url"`
	TikTokURL           *string          `json:"tiktok_url"`
	WorkingHours        *string          `json:"working_hours"`
	DeliveryInfo        *string          `json:"delivery_info"`
	DeliveryFee         *decimal.Decimal `json:"delivery_fee"`
	FreeDeliveryMinimum *decimal.Decimal `json:"free_delivery_minimum"`
	Currency            *string          `json:"currency"`
	DefaultLanguage     *string          `json:"default_language"`
	HeroImageURL        *string          `json:"hero_image_url"`
	AboutImageURL       *string          `json:"about_image_url"`
}

func (s *CatalogService) UpdateSettings(input SettingsInput) (*models.BusinessSetting, error) {
	setting, err := s.GetSettings()
	if err != nil {
		return nil, err
	}
	applyString := func(dst *string, src *string) {
		if src != nil {
			*dst = strings.TrimSpace(*src)
		}
	}
	applyString(&setting.BusinessName, input.BusinessName)
	applyString(&setting.Tagline, input.Tagline)
	applyString(&setting.Description, input.Description)
	applyString(&setting.AboutStory, input.AboutStory)
	applyString(&setting.Mission, input.Mission)
	applyString(&setting.Vision, input.Vision)
	applyString(&setting.CoreValues, input.CoreValues)
	applyString(&setting.LogoURL, input.LogoURL)
	applyString(&setting.Phone, input.Phone)
	applyString(&setting.WhatsApp, input.WhatsApp)
	applyString(&setting.Email, input.Email)
	applyString(&setting.Location, input.Location)
	applyString(&setting.Address, input.Address)
	applyString(&setting.GoogleMapsURL, input.GoogleMapsURL)
	applyString(&setting.FacebookURL, input.FacebookURL)
	applyString(&setting.InstagramURL, input.InstagramURL)
	applyString(&setting.TikTokURL, input.TikTokURL)
	applyString(&setting.WorkingHours, input.WorkingHours)
	applyString(&setting.DeliveryInfo, input.DeliveryInfo)
	applyString(&setting.Currency, input.Currency)
	applyString(&setting.DefaultLanguage, input.DefaultLanguage)
	applyString(&setting.HeroImageURL, input.HeroImageURL)
	applyString(&setting.AboutImageURL, input.AboutImageURL)
	if input.DeliveryFee != nil {
		if input.DeliveryFee.IsNegative() {
			return nil, fmt.Errorf("delivery fee cannot be negative")
		}
		setting.DeliveryFee = *input.DeliveryFee
	}
	if input.FreeDeliveryMinimum != nil {
		if input.FreeDeliveryMinimum.IsNegative() {
			return nil, fmt.Errorf("free delivery minimum cannot be negative")
		}
		setting.FreeDeliveryMinimum = *input.FreeDeliveryMinimum
	}
	if setting.BusinessName == "" {
		return nil, fmt.Errorf("business name is required")
	}
	if setting.DefaultLanguage != "en" && setting.DefaultLanguage != "sw" {
		return nil, fmt.Errorf("default language must be en or sw")
	}
	if setting.Email != "" {
		if _, err := mail.ParseAddress(setting.Email); err != nil {
			return nil, fmt.Errorf("enter a valid email address")
		}
	}
	for _, urlField := range []string{setting.GoogleMapsURL, setting.FacebookURL, setting.InstagramURL, setting.TikTokURL} {
		if urlField != "" && !strings.HasPrefix(urlField, "http://") && !strings.HasPrefix(urlField, "https://") {
			return nil, fmt.Errorf("social and map links must start with http:// or https://")
		}
	}
	// Image fields may be absolute URLs or site-relative paths such as /logo.svg.
	for _, imageField := range []string{setting.HeroImageURL, setting.AboutImageURL, setting.LogoURL} {
		if imageField != "" && !strings.HasPrefix(imageField, "http://") && !strings.HasPrefix(imageField, "https://") && !strings.HasPrefix(imageField, "/") {
			return nil, fmt.Errorf("image fields must start with http://, https:// or /")
		}
	}
	if err := s.catalog.SaveSettings(setting); err != nil {
		return nil, err
	}
	return setting, nil
}

func (s *CatalogService) ListTestimonials(publicOnly bool, limit int) ([]models.Testimonial, error) {
	return s.catalog.ListTestimonials(publicOnly, limit)
}

type TestimonialInput struct {
	CustomerName string `json:"customer_name"`
	Location     string `json:"location"`
	Quote        string `json:"quote"`
	QuoteSW      string `json:"quote_sw"`
	Rating       int    `json:"rating"`
	IsPublished  *bool  `json:"is_published"`
	SortOrder    int    `json:"sort_order"`
}

func (s *CatalogService) CreateTestimonial(input TestimonialInput) (*models.Testimonial, error) {
	if strings.TrimSpace(input.CustomerName) == "" || strings.TrimSpace(input.Quote) == "" {
		return nil, fmt.Errorf("customer name and testimonial are required")
	}
	item := &models.Testimonial{
		CustomerName: strings.TrimSpace(input.CustomerName),
		Location:     strings.TrimSpace(input.Location),
		Quote:        strings.TrimSpace(input.Quote),
		QuoteSW:      strings.TrimSpace(input.QuoteSW),
		Rating:       input.Rating,
		IsPublished:  false,
		SortOrder:    input.SortOrder,
	}
	if item.Rating < 1 || item.Rating > 5 {
		item.Rating = 5
	}
	if input.IsPublished != nil {
		item.IsPublished = *input.IsPublished
	}
	if err := s.catalog.CreateTestimonial(item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *CatalogService) UpdateTestimonial(id uint, input TestimonialInput) (*models.Testimonial, error) {
	item, err := s.catalog.GetTestimonial(id)
	if err != nil {
		return nil, ErrNotFound
	}
	if strings.TrimSpace(input.CustomerName) == "" || strings.TrimSpace(input.Quote) == "" {
		return nil, fmt.Errorf("customer name and testimonial are required")
	}
	item.CustomerName = strings.TrimSpace(input.CustomerName)
	item.Location = strings.TrimSpace(input.Location)
	item.Quote = strings.TrimSpace(input.Quote)
	item.QuoteSW = strings.TrimSpace(input.QuoteSW)
	item.Rating = input.Rating
	if item.Rating < 1 || item.Rating > 5 {
		item.Rating = 5
	}
	item.SortOrder = input.SortOrder
	if input.IsPublished != nil {
		item.IsPublished = *input.IsPublished
	}
	if err := s.catalog.UpdateTestimonial(item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *CatalogService) DeleteTestimonial(id uint) error {
	return s.catalog.DeleteTestimonial(id)
}

func (s *CatalogService) CreateContactMessage(name, phone, email, message string) error {
	if strings.TrimSpace(name) == "" || strings.TrimSpace(message) == "" {
		return fmt.Errorf("name and message are required")
	}
	normalized, err := utils.NormalizeTanzanianPhone(phone)
	if err != nil {
		return err
	}
	if len(message) > 5000 {
		return fmt.Errorf("message is too long")
	}
	if email != "" {
		if _, err := mail.ParseAddress(email); err != nil {
			return fmt.Errorf("enter a valid email address")
		}
	}
	return s.catalog.CreateContactMessage(&models.ContactMessage{
		FullName: strings.TrimSpace(name),
		Phone:    normalized,
		Email:    strings.TrimSpace(email),
		Message:  strings.TrimSpace(message),
	})
}

func (s *CatalogService) ListContactMessages(page, perPage int) ([]models.ContactMessage, int64, error) {
	return s.catalog.ListContactMessages(page, perPage)
}

func (s *CatalogService) MarkContactRead(id uint) error {
	return s.catalog.MarkContactRead(id)
}

func validateProductInput(input ProductInput) error {
	if strings.TrimSpace(input.Name) == "" {
		return fmt.Errorf("product name is required")
	}
	if len(input.Name) > 180 {
		return fmt.Errorf("product name is too long")
	}
	if input.CategoryID == 0 {
		return fmt.Errorf("category is required")
	}
	if input.ProductType != "" && input.ProductType != models.ProductTypeProduce && input.ProductType != models.ProductTypeLivestock {
		return fmt.Errorf("product type must be produce or livestock")
	}
	if input.RetailPrice.IsNegative() {
		return fmt.Errorf("retail price cannot be negative")
	}
	if input.WholesalePrice != nil && input.WholesalePrice.IsNegative() {
		return fmt.Errorf("wholesale price cannot be negative")
	}
	if input.MinWholesaleQty.IsNegative() {
		return fmt.Errorf("minimum wholesale quantity cannot be negative")
	}
	if input.StockQuantity.IsNegative() {
		return fmt.Errorf("stock quantity cannot be negative")
	}
	if input.LowStockThreshold.IsNegative() {
		return fmt.Errorf("low stock threshold cannot be negative")
	}
	wholesaleEnabled := input.WholesaleEnabled != nil && *input.WholesaleEnabled
	if wholesaleEnabled {
		if input.WholesalePrice == nil {
			return fmt.Errorf("a wholesale price is required when wholesale sales are enabled")
		}
		if input.MinWholesaleQty.LessThanOrEqual(decimal.Zero) {
			return fmt.Errorf("minimum wholesale quantity must be greater than zero")
		}
	}
	if input.WeightKG != nil && input.WeightKG.IsNegative() {
		return fmt.Errorf("weight cannot be negative")
	}
	return nil
}

func (s *CatalogService) applyProductInput(product *models.Product, input ProductInput, creating bool) error {
	slug := utils.Slugify(input.Slug)
	if slug == "" {
		slug = utils.Slugify(input.Name)
	}
	if slug == "" {
		return fmt.Errorf("a valid product slug is required")
	}
	exists, err := s.catalog.UnscopedSlugExists(slug, product.ID)
	if err != nil {
		return err
	}
	if exists {
		slug = uniqueSlug(slug)
	}
	product.CategoryID = input.CategoryID
	product.Name = strings.TrimSpace(input.Name)
	product.NameSW = strings.TrimSpace(input.NameSW)
	product.Slug = slug
	product.SKU = strings.TrimSpace(input.SKU)
	if product.SKU == "" {
		product.SKU = generateSKU(input.Name)
	}
	product.ShortDescription = strings.TrimSpace(input.ShortDescription)
	product.Description = strings.TrimSpace(input.Description)
	product.DescriptionSW = strings.TrimSpace(input.DescriptionSW)
	product.ProductType = input.ProductType
	if product.ProductType == "" {
		product.ProductType = models.ProductTypeProduce
	}
	product.RetailPrice = input.RetailPrice
	product.WholesalePrice = input.WholesalePrice
	product.WholesaleEnabled = input.WholesaleEnabled != nil && *input.WholesaleEnabled
	product.MinWholesaleQty = input.MinWholesaleQty
	product.Unit = strings.TrimSpace(input.Unit)
	if product.Unit == "" {
		product.Unit = "kg"
	}
	product.StockQuantity = input.StockQuantity
	product.LowStockThreshold = input.LowStockThreshold
	if input.IsActive != nil {
		product.IsActive = *input.IsActive
	} else if creating {
		product.IsActive = true
	}
	if input.IsFeatured != nil {
		product.IsFeatured = *input.IsFeatured
	}
	product.Breed = strings.TrimSpace(input.Breed)
	product.AgeMonths = input.AgeMonths
	product.Gender = strings.TrimSpace(input.Gender)
	product.WeightKG = input.WeightKG
	product.HealthInfo = strings.TrimSpace(input.HealthInfo)
	product.HarvestInfo = strings.TrimSpace(input.HarvestInfo)
	product.ProduceType = strings.TrimSpace(input.ProduceType)
	return nil
}

func buildImages(inputs []ImageInput, fallbackAlt string) []models.ProductImage {
	images := make([]models.ProductImage, 0, len(inputs))
	hasPrimary := false
	for i, input := range inputs {
		url := strings.TrimSpace(input.ImageURL)
		if url == "" {
			continue
		}
		isPrimary := input.IsPrimary && !hasPrimary
		if isPrimary {
			hasPrimary = true
		}
		images = append(images, models.ProductImage{
			ImageURL:  url,
			AltText:   strings.TrimSpace(input.AltText),
			IsPrimary: isPrimary,
			SortOrder: input.SortOrder,
		})
		if input.SortOrder == 0 {
			images[len(images)-1].SortOrder = i
		}
	}
	if len(images) > 0 && !hasPrimary {
		images[0].IsPrimary = true
	}
	for i := range images {
		if images[i].AltText == "" {
			images[i].AltText = fallbackAlt
		}
	}
	return images
}

func uniqueSlug(base string) string {
	n, err := rand.Int(rand.Reader, big.NewInt(999999))
	suffix := fmt.Sprintf("%06d", time.Now().UnixNano()%999999)
	if err == nil {
		suffix = fmt.Sprintf("%06d", n.Int64())
	}
	return base + "-" + suffix
}

func generateSKU(name string) string {
	base := strings.ToUpper(utils.Slugify(name))
	if len(base) > 18 {
		base = base[:18]
	}
	if base == "" {
		base = "PRODUCT"
	}
	n, err := rand.Int(rand.Reader, big.NewInt(99999))
	suffix := "00000"
	if err == nil {
		suffix = fmt.Sprintf("%05d", n.Int64())
	}
	return "SFF-" + base + "-" + suffix
}
