package services

import (
	"fmt"
	"strings"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/repositories"
	"github.com/shopspring/decimal"
)

type InventoryService struct {
	orders  *repositories.OrderRepository
	catalog *repositories.CatalogRepository
	animals *repositories.LivestockRepository
}

func NewInventoryService(orders *repositories.OrderRepository, catalog *repositories.CatalogRepository, animals *repositories.LivestockRepository) *InventoryService {
	return &InventoryService{orders: orders, catalog: catalog, animals: animals}
}

func (s *InventoryService) List(filter repositories.InventoryFilter) ([]models.Product, int64, error) {
	return s.orders.ListInventory(filter)
}

func (s *InventoryService) Adjust(productID uint, change decimal.Decimal, note string, userID *uint) (*models.InventoryMovement, error) {
	if productID == 0 {
		return nil, fmt.Errorf("product is required")
	}
	if change.IsZero() {
		return nil, fmt.Errorf("adjustment quantity cannot be zero")
	}
	if strings.TrimSpace(note) == "" {
		return nil, fmt.Errorf("add a reason for the stock adjustment")
	}
	if _, err := s.catalog.GetProduct(fmt.Sprint(productID), false); err != nil {
		return nil, fmt.Errorf("product not found")
	}
	return s.orders.AdjustInventory(productID, change, strings.TrimSpace(note), userID)
}

func (s *InventoryService) ListMovements(page, perPage int, productID uint, movementType string) ([]models.InventoryMovement, int64, error) {
	return s.orders.ListMovements(page, perPage, productID, movementType)
}

func (s *InventoryService) ListAnimals(productID uint, status, search string, publicOnly bool) ([]models.LivestockRecord, error) {
	return s.animals.List(productID, status, search, publicOnly)
}

type LivestockInput struct {
	ProductID    uint             `json:"product_id"`
	TagNumber    string           `json:"tag_number"`
	Breed        string           `json:"breed"`
	Gender       string           `json:"gender"`
	AgeMonths    *int             `json:"age_months"`
	WeightKG     *decimal.Decimal `json:"weight_kg"`
	HealthStatus string           `json:"health_status"`
	HealthNotes  string           `json:"health_notes"`
	Price        *decimal.Decimal `json:"price"`
	Status       string           `json:"status"`
}

func (s *InventoryService) CreateAnimal(input LivestockInput) (*models.LivestockRecord, error) {
	if err := validateAnimal(input); err != nil {
		return nil, err
	}
	if _, err := s.catalog.GetProduct(fmt.Sprint(input.ProductID), false); err != nil {
		return nil, fmt.Errorf("livestock product not found")
	}
	record := &models.LivestockRecord{
		ProductID:    input.ProductID,
		TagNumber:    strings.TrimSpace(input.TagNumber),
		Breed:        strings.TrimSpace(input.Breed),
		Gender:       strings.TrimSpace(input.Gender),
		AgeMonths:    input.AgeMonths,
		WeightKG:     input.WeightKG,
		HealthStatus: strings.TrimSpace(input.HealthStatus),
		HealthNotes:  strings.TrimSpace(input.HealthNotes),
		Price:        input.Price,
		Status:       input.Status,
	}
	if record.Status == "" {
		record.Status = models.AnimalAvailable
	}
	if err := s.animals.Create(record); err != nil {
		return nil, fmt.Errorf("could not save animal record: %w", err)
	}
	return record, nil
}

func (s *InventoryService) UpdateAnimal(id uint, input LivestockInput) (*models.LivestockRecord, error) {
	record, err := s.animals.Get(id)
	if err != nil {
		return nil, ErrNotFound
	}
	if err := validateAnimal(input); err != nil {
		return nil, err
	}
	record.ProductID = input.ProductID
	record.TagNumber = strings.TrimSpace(input.TagNumber)
	record.Breed = strings.TrimSpace(input.Breed)
	record.Gender = strings.TrimSpace(input.Gender)
	record.AgeMonths = input.AgeMonths
	record.WeightKG = input.WeightKG
	record.HealthStatus = strings.TrimSpace(input.HealthStatus)
	record.HealthNotes = strings.TrimSpace(input.HealthNotes)
	record.Price = input.Price
	record.Status = input.Status
	if record.Status == "" {
		record.Status = models.AnimalAvailable
	}
	if err := s.animals.Update(record); err != nil {
		return nil, err
	}
	return record, nil
}

func (s *InventoryService) DeleteAnimal(id uint) error {
	return s.animals.Delete(id)
}

func validateAnimal(input LivestockInput) error {
	if input.ProductID == 0 {
		return fmt.Errorf("livestock product is required")
	}
	if strings.TrimSpace(input.TagNumber) == "" {
		return fmt.Errorf("animal tag or identification number is required")
	}
	if input.Status != "" && input.Status != models.AnimalAvailable && input.Status != models.AnimalReserved && input.Status != models.AnimalSold {
		return fmt.Errorf("animal status must be available, reserved or sold")
	}
	if input.WeightKG != nil && input.WeightKG.IsNegative() {
		return fmt.Errorf("weight cannot be negative")
	}
	if input.Price != nil && input.Price.IsNegative() {
		return fmt.Errorf("price cannot be negative")
	}
	if input.AgeMonths != nil && *input.AgeMonths < 0 {
		return fmt.Errorf("age cannot be negative")
	}
	return nil
}
