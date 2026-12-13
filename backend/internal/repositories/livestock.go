package repositories

import (
	"strings"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"gorm.io/gorm"
)

type LivestockRepository struct {
	db *gorm.DB
}

func NewLivestockRepository(db *gorm.DB) *LivestockRepository {
	return &LivestockRepository{db: db}
}

func (r *LivestockRepository) List(productID uint, status, search string, publicOnly bool) ([]models.LivestockRecord, error) {
	query := r.db.Model(&models.LivestockRecord{})
	if productID > 0 {
		query = query.Where("product_id = ?", productID)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if publicOnly {
		query = query.Where("status = ?", models.AnimalAvailable)
	}
	if search != "" {
		like := "%" + strings.TrimSpace(search) + "%"
		query = query.Where("tag_number LIKE ? OR breed LIKE ?", like, like)
	}
	var records []models.LivestockRecord
	err := query.Order("created_at DESC").Find(&records).Error
	return records, err
}

func (r *LivestockRepository) Get(id uint) (*models.LivestockRecord, error) {
	var record models.LivestockRecord
	if err := r.db.First(&record, id).Error; err != nil {
		return nil, err
	}
	return &record, nil
}

func (r *LivestockRepository) Create(record *models.LivestockRecord) error {
	return r.db.Create(record).Error
}

func (r *LivestockRepository) Update(record *models.LivestockRecord) error {
	return r.db.Save(record).Error
}

func (r *LivestockRepository) Delete(id uint) error {
	return r.db.Delete(&models.LivestockRecord{}, id).Error
}
