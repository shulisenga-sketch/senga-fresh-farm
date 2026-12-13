package services

import (
	"fmt"
	"strings"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
	"gorm.io/gorm"
)

type ExpenseService struct {
	db *gorm.DB
}

type ExpenseFilter struct {
	Page       int
	PerPage    int
	Search     string
	CategoryID uint
	ProductID  uint
	From       *time.Time
	To         *time.Time
}

type ExpenseCategorySummary struct {
	CategoryID uint            `json:"category_id"`
	Name       string          `json:"name"`
	Color      string          `json:"color"`
	Amount     decimal.Decimal `json:"amount"`
}

type ExpenseTrendPoint struct {
	Date   string          `json:"date"`
	Amount decimal.Decimal `json:"amount"`
}

type ReportSummary struct {
	Sales          decimal.Decimal          `json:"sales"`
	Expenses       decimal.Decimal          `json:"expenses"`
	NetProfit      decimal.Decimal          `json:"net_profit"`
	ExpenseCount   int64                    `json:"expense_count"`
	OrderCount     int64                    `json:"order_count"`
	CategoryTotals []ExpenseCategorySummary `json:"category_totals"`
	ExpenseTrend   []ExpenseTrendPoint      `json:"expense_trend"`
}

func NewExpenseService(db *gorm.DB) *ExpenseService {
	return &ExpenseService{db: db}
}

func (s *ExpenseService) ensureCategories() error {
	defaults := []models.ExpenseCategory{
		{Name: "Seeds & seedlings", NameSW: "Mbegu na miche", Slug: "seeds-seedlings", Color: "#3E8E41", IsActive: true},
		{Name: "Animal feed", NameSW: "Chakula cha mifugo", Slug: "animal-feed", Color: "#D8C3A5", IsActive: true},
		{Name: "Fertilizer & soil", NameSW: "Mbolea na udongo", Slug: "fertilizer-soil", Color: "#84b39a", IsActive: true},
		{Name: "Pesticides & chemicals", NameSW: "Dawa na kemikali", Slug: "pesticides-chemicals", Color: "#9d754c", IsActive: true},
		{Name: "Veterinary & livestock care", NameSW: "Matibabu na utunzaji", Slug: "veterinary-livestock", Color: "#559273", IsActive: true},
		{Name: "Farm labour", NameSW: "Wafanyakazi wa shamba", Slug: "farm-labour", Color: "#174D32", IsActive: true},
		{Name: "Transport & delivery", NameSW: "Usafirishaji", Slug: "transport-delivery", Color: "#B7791F", IsActive: true},
		{Name: "Packaging & market preparation", NameSW: "Ufunga na maandalizi ya soko", Slug: "packaging-market", Color: "#6B7280", IsActive: true},
		{Name: "Fuel & electricity", NameSW: "Mafuta na umeme", Slug: "fuel-electricity", Color: "#B45309", IsActive: true},
		{Name: "Equipment & maintenance", NameSW: "Vifaa na matengenezo", Slug: "equipment-maintenance", Color: "#64748B", IsActive: true},
		{Name: "Rent & land", NameSW: "Kodi na ardhi", Slug: "rent-land", Color: "#7C3AED", IsActive: true},
		{Name: "Other farm expenses", NameSW: "Matumizi mengine", Slug: "other", Color: "#52525B", IsActive: true},
	}
	for i := range defaults {
		var count int64
		if err := s.db.Model(&models.ExpenseCategory{}).Where("slug = ?", defaults[i].Slug).Count(&count).Error; err != nil {
			return err
		}
		if count == 0 {
			if err := s.db.Create(&defaults[i]).Error; err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *ExpenseService) ListCategories() ([]models.ExpenseCategory, error) {
	if err := s.ensureCategories(); err != nil {
		return nil, err
	}
	var items []models.ExpenseCategory
	if err := s.db.Where("is_active = ?", true).Order("name ASC").Find(&items).Error; err != nil {
		return nil, err
	}
	return items, nil
}

func (s *ExpenseService) CreateCategory(input models.ExpenseCategory) (*models.ExpenseCategory, error) {
	input.Name = strings.TrimSpace(input.Name)
	if input.Name == "" {
		return nil, fmt.Errorf("category name is required")
	}
	input.IsActive = true
	if input.Color == "" {
		input.Color = "#174D32"
	}
	if err := s.db.Create(&input).Error; err != nil {
		return nil, ErrConflict
	}
	return &input, nil
}

func (s *ExpenseService) List(filter ExpenseFilter) ([]models.Expense, int64, error) {
	query := s.db.Model(&models.Expense{}).Preload("Category").Preload("Product")
	if filter.Search != "" {
		search := "%" + filter.Search + "%"
		query = query.Where("title LIKE ? OR vendor LIKE ? OR reference LIKE ?", search, search, search)
	}
	if filter.CategoryID > 0 {
		query = query.Where("category_id = ?", filter.CategoryID)
	}
	if filter.ProductID > 0 {
		query = query.Where("product_id = ?", filter.ProductID)
	}
	if filter.From != nil {
		query = query.Where("expense_date >= ?", *filter.From)
	}
	if filter.To != nil {
		query = query.Where("expense_date <= ?", *filter.To)
	}
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.Expense
	if err := query.Order("expense_date DESC, created_at DESC").Offset((filter.Page - 1) * filter.PerPage).Limit(filter.PerPage).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (s *ExpenseService) Create(input models.Expense, createdBy *uint) (*models.Expense, error) {
	input.Title = strings.TrimSpace(input.Title)
	if input.Title == "" || input.CategoryID == 0 || input.Amount.LessThanOrEqual(decimal.Zero) {
		return nil, fmt.Errorf("category, title and a positive amount are required")
	}
	input.CreatedByID = createdBy
	if input.ExpenseDate.IsZero() {
		input.ExpenseDate = time.Now().UTC()
	}
	if err := s.db.Create(&input).Error; err != nil {
		return nil, err
	}
	var result models.Expense
	if err := s.db.Preload("Category").Preload("Product").First(&result, input.ID).Error; err != nil {
		return nil, err
	}
	return &result, nil
}

func (s *ExpenseService) Delete(id uint) error {
	var item models.Expense
	if err := s.db.First(&item, id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return ErrNotFound
		}
		return err
	}
	return s.db.Delete(&item).Error
}

func (s *ExpenseService) Report(from, to *time.Time) (*ReportSummary, error) {
	report := &ReportSummary{CategoryTotals: []ExpenseCategorySummary{}, ExpenseTrend: []ExpenseTrendPoint{}}
	expenseQuery := s.db.Model(&models.Expense{})
	salesQuery := s.db.Model(&models.Order{}).Where("status <> ?", models.OrderCancelled)
	if from != nil {
		expenseQuery = expenseQuery.Where("expense_date >= ?", *from)
		salesQuery = salesQuery.Where("created_at >= ?", *from)
	}
	if to != nil {
		expenseQuery = expenseQuery.Where("expense_date <= ?", *to)
		salesQuery = salesQuery.Where("created_at <= ?", *to)
	}
	if err := expenseQuery.Select("COALESCE(SUM(amount),0)").Scan(&report.Expenses).Error; err != nil {
		return nil, err
	}
	if err := expenseQuery.Count(&report.ExpenseCount).Error; err != nil {
		return nil, err
	}
	if err := salesQuery.Select("COALESCE(SUM(total),0)").Scan(&report.Sales).Error; err != nil {
		return nil, err
	}
	if err := salesQuery.Count(&report.OrderCount).Error; err != nil {
		return nil, err
	}
	report.NetProfit = report.Sales.Sub(report.Expenses)

	categoryQuery := s.db.Table("expenses").
		Select("expenses.category_id, expense_categories.name, expense_categories.color, COALESCE(SUM(expenses.amount),0) AS amount").
		Joins("JOIN expense_categories ON expense_categories.id = expenses.category_id").
		Group("expenses.category_id, expense_categories.name, expense_categories.color").
		Order("amount DESC")
	if from != nil {
		categoryQuery = categoryQuery.Where("expenses.expense_date >= ?", *from)
	}
	if to != nil {
		categoryQuery = categoryQuery.Where("expenses.expense_date <= ?", *to)
	}
	if err := categoryQuery.Scan(&report.CategoryTotals).Error; err != nil {
		return nil, err
	}

	trendQuery := s.db.Table("expenses").
		Select("DATE(expense_date) AS date, COALESCE(SUM(amount),0) AS amount").
		Group("DATE(expense_date)").Order("date ASC")
	if from != nil {
		trendQuery = trendQuery.Where("expense_date >= ?", *from)
	}
	if to != nil {
		trendQuery = trendQuery.Where("expense_date <= ?", *to)
	}
	if err := trendQuery.Limit(31).Scan(&report.ExpenseTrend).Error; err != nil {
		return nil, err
	}
	return report, nil
}
