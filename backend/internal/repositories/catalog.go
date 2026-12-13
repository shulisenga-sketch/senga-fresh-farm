package repositories

import (
	"strconv"
	"strings"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"gorm.io/gorm"
)

type CatalogRepository struct {
	db *gorm.DB
}

func NewCatalogRepository(db *gorm.DB) *CatalogRepository {
	return &CatalogRepository{db: db}
}

type ProductFilter struct {
	Page         int
	PerPage      int
	Search       string
	CategorySlug string
	CategoryID   uint
	Featured     *bool
	Active       *bool
	ProductType  string
	Sort         string
	InStock      bool
}

type CategoryFilter struct {
	Page       int
	PerPage    int
	Search     string
	ActiveOnly bool
}

func (r *CatalogRepository) ListProducts(filter ProductFilter) ([]models.Product, int64, error) {
	query := r.db.Model(&models.Product{}).
		Preload("Category").
		Preload("Images", func(db *gorm.DB) *gorm.DB {
			return db.Order("product_images.is_primary DESC, product_images.sort_order ASC, product_images.id ASC")
		})

	if filter.Search != "" {
		search := "%" + strings.TrimSpace(filter.Search) + "%"
		query = query.Where("name LIKE ? OR name_sw LIKE ? OR sku LIKE ? OR short_description LIKE ?", search, search, search, search)
	}
	if filter.CategorySlug != "" {
		query = query.Where("category_id IN (?)", r.db.Model(&models.Category{}).Select("id").Where("slug = ?", filter.CategorySlug))
	}
	if filter.CategoryID > 0 {
		query = query.Where("category_id = ?", filter.CategoryID)
	}
	if filter.Featured != nil {
		query = query.Where("is_featured = ?", *filter.Featured)
	}
	if filter.Active != nil {
		query = query.Where("is_active = ?", *filter.Active)
		if *filter.Active {
			query = query.Where("category_id IN (?)", r.db.Model(&models.Category{}).Select("id").Where("is_active = ?", true))
		}
	}
	if filter.ProductType != "" {
		query = query.Where("product_type = ?", filter.ProductType)
	}
	if filter.InStock {
		query = query.Where("stock_quantity > 0")
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	switch filter.Sort {
	case "price_asc":
		query = query.Order("retail_price ASC")
	case "price_desc":
		query = query.Order("retail_price DESC")
	case "name_asc":
		query = query.Order("name ASC")
	case "featured":
		query = query.Order("is_featured DESC, created_at DESC")
	default:
		query = query.Order("is_featured DESC, created_at DESC")
	}

	page := filter.Page
	if page < 1 {
		page = 1
	}
	perPage := filter.PerPage
	if perPage < 1 {
		perPage = 12
	}
	offset := (page - 1) * perPage

	var products []models.Product
	if err := query.Offset(offset).Limit(perPage).Find(&products).Error; err != nil {
		return nil, 0, err
	}
	for i := range products {
		products[i].ComputePublicFields()
	}
	return products, total, nil
}

func (r *CatalogRepository) GetProduct(identifier string, publicOnly bool) (*models.Product, error) {
	query := r.db.
		Preload("Category").
		Preload("Images", func(db *gorm.DB) *gorm.DB {
			return db.Order("product_images.is_primary DESC, product_images.sort_order ASC, product_images.id ASC")
		}).
		Preload("LivestockRecords", func(db *gorm.DB) *gorm.DB {
			return db.Where("status = ?", models.AnimalAvailable).Order("tag_number ASC")
		})

	if id, err := strconv.ParseUint(identifier, 10, 64); err == nil {
		query = query.Where("id = ?", id)
	} else {
		query = query.Where("slug = ?", identifier)
	}
	if publicOnly {
		query = query.Where("is_active = ?", true).
			Where("category_id IN (?)", r.db.Model(&models.Category{}).Select("id").Where("is_active = ?", true))
	}

	var product models.Product
	if err := query.First(&product).Error; err != nil {
		return nil, err
	}
	product.ComputePublicFields()
	return &product, nil
}

func (r *CatalogRepository) FeaturedProducts(limit int) ([]models.Product, error) {
	if limit <= 0 || limit > 24 {
		limit = 8
	}
	var products []models.Product
	err := r.db.
		Preload("Category").
		Preload("Images", func(db *gorm.DB) *gorm.DB {
			return db.Order("product_images.is_primary DESC, product_images.sort_order ASC")
		}).
		Where("is_active = ? AND is_featured = ? AND stock_quantity > 0", true, true).
		Where("category_id IN (?)", r.db.Model(&models.Category{}).Select("id").Where("is_active = ?", true)).
		Order("created_at DESC").
		Limit(limit).
		Find(&products).Error
	for i := range products {
		products[i].ComputePublicFields()
	}
	return products, err
}

func (r *CatalogRepository) CreateProduct(product *models.Product, images []models.ProductImage) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(product).Error; err != nil {
			return err
		}
		for i := range images {
			images[i].ProductID = product.ID
			if err := tx.Create(&images[i]).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *CatalogRepository) UpdateProduct(product *models.Product, images []models.ProductImage) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(product).Error; err != nil {
			return err
		}
		if images != nil {
			if err := tx.Where("product_id = ?", product.ID).Delete(&models.ProductImage{}).Error; err != nil {
				return err
			}
			for i := range images {
				images[i].ID = 0
				images[i].ProductID = product.ID
				if err := tx.Create(&images[i]).Error; err != nil {
					return err
				}
			}
		}
		return nil
	})
}

func (r *CatalogRepository) DeleteProduct(id uint) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		var product models.Product
		if err := tx.First(&product, id).Error; err != nil {
			return err
		}
		if err := tx.Where("product_id = ?", id).Delete(&models.ProductImage{}).Error; err != nil {
			return err
		}
		return tx.Delete(&product).Error
	})
}

func (r *CatalogRepository) ListCategories(filter CategoryFilter, withCounts bool) ([]models.Category, int64, error) {
	query := r.db.Model(&models.Category{})
	if filter.Search != "" {
		search := "%" + strings.TrimSpace(filter.Search) + "%"
		query = query.Where("name LIKE ? OR name_sw LIKE ?", search, search)
	}
	if filter.ActiveOnly {
		query = query.Where("is_active = ?", true)
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	page := filter.Page
	if page < 1 {
		page = 1
	}
	perPage := filter.PerPage
	if perPage < 1 {
		perPage = 50
	}
	var categories []models.Category
	if err := query.Order("sort_order ASC, name ASC").Offset((page - 1) * perPage).Limit(perPage).Find(&categories).Error; err != nil {
		return nil, 0, err
	}
	return categories, total, nil
}

func (r *CatalogRepository) CategoryProductCounts() (map[uint]int64, error) {
	type countRow struct {
		CategoryID uint
		Total      int64
	}
	var rows []countRow
	err := r.db.Model(&models.Product{}).
		Select("category_id, COUNT(*) AS total").
		Where("is_active = ?", true).
		Group("category_id").
		Scan(&rows).Error
	counts := make(map[uint]int64, len(rows))
	for _, row := range rows {
		counts[row.CategoryID] = row.Total
	}
	return counts, err
}

func (r *CatalogRepository) GetCategory(identifier string, publicOnly bool) (*models.Category, error) {
	query := r.db
	if id, err := strconv.ParseUint(identifier, 10, 64); err == nil {
		query = query.Where("id = ?", id)
	} else {
		query = query.Where("slug = ?", identifier)
	}
	if publicOnly {
		query = query.Where("is_active = ?", true)
	}
	var category models.Category
	if err := query.First(&category).Error; err != nil {
		return nil, err
	}
	return &category, nil
}

func (r *CatalogRepository) FindCategoryBySlug(slug string) (*models.Category, error) {
	var category models.Category
	if err := r.db.Where("slug = ?", slug).First(&category).Error; err != nil {
		return nil, err
	}
	return &category, nil
}

func (r *CatalogRepository) CreateCategory(category *models.Category) error {
	return r.db.Create(category).Error
}

func (r *CatalogRepository) UpdateCategory(category *models.Category) error {
	return r.db.Save(category).Error
}

func (r *CatalogRepository) CategoryHasProducts(id uint) (bool, error) {
	var count int64
	err := r.db.Model(&models.Product{}).Where("category_id = ?", id).Count(&count).Error
	return count > 0, err
}

func (r *CatalogRepository) DeleteCategory(id uint) error {
	return r.db.Delete(&models.Category{}, id).Error
}

func (r *CatalogRepository) UnscopedSlugExists(slug string, excludeID uint) (bool, error) {
	var count int64
	query := r.db.Unscoped().Model(&models.Product{}).Where("slug = ?", slug)
	if excludeID > 0 {
		query = query.Where("id <> ?", excludeID)
	}
	err := query.Count(&count).Error
	return count > 0, err
}

func (r *CatalogRepository) CategorySlugExists(slug string, excludeID uint) (bool, error) {
	var count int64
	query := r.db.Unscoped().Model(&models.Category{}).Where("slug = ?", slug)
	if excludeID > 0 {
		query = query.Where("id <> ?", excludeID)
	}
	err := query.Count(&count).Error
	return count > 0, err
}

func (r *CatalogRepository) GetSettings() (*models.BusinessSetting, error) {
	var setting models.BusinessSetting
	if err := r.db.Order("id ASC").First(&setting).Error; err != nil {
		return nil, err
	}
	return &setting, nil
}

func (r *CatalogRepository) SaveSettings(setting *models.BusinessSetting) error {
	return r.db.Save(setting).Error
}

func (r *CatalogRepository) ListTestimonials(publicOnly bool, limit int) ([]models.Testimonial, error) {
	query := r.db.Model(&models.Testimonial{})
	if publicOnly {
		query = query.Where("is_published = ? AND quote <> ''", true)
	}
	if limit <= 0 || limit > 50 {
		limit = 20
	}
	var testimonials []models.Testimonial
	err := query.Order("sort_order ASC, created_at DESC").Limit(limit).Find(&testimonials).Error
	return testimonials, err
}

func (r *CatalogRepository) GetTestimonial(id uint) (*models.Testimonial, error) {
	var item models.Testimonial
	if err := r.db.First(&item, id).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *CatalogRepository) CreateTestimonial(item *models.Testimonial) error {
	return r.db.Create(item).Error
}

func (r *CatalogRepository) UpdateTestimonial(item *models.Testimonial) error {
	return r.db.Save(item).Error
}

func (r *CatalogRepository) DeleteTestimonial(id uint) error {
	return r.db.Delete(&models.Testimonial{}, id).Error
}

func (r *CatalogRepository) CreateContactMessage(message *models.ContactMessage) error {
	return r.db.Create(message).Error
}

func (r *CatalogRepository) ListContactMessages(page, perPage int) ([]models.ContactMessage, int64, error) {
	var total int64
	if err := r.db.Model(&models.ContactMessage{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var messages []models.ContactMessage
	err := r.db.Order("created_at DESC").Offset((page - 1) * perPage).Limit(perPage).Find(&messages).Error
	return messages, total, err
}

func (r *CatalogRepository) MarkContactRead(id uint) error {
	result := r.db.Model(&models.ContactMessage{}).Where("id = ?", id).Update("is_read", true)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *CatalogRepository) DB() *gorm.DB {
	return r.db
}
