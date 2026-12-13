package database

import (
	"fmt"
	"log"
	"time"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func Connect(cfg *config.Config) (*gorm.DB, error) {
	logLevel := logger.Warn
	if cfg.AppEnv == "development" {
		logLevel = logger.Error
	}

	db, err := gorm.Open(mysql.Open(cfg.DSN()), &gorm.Config{
		Logger:         logger.Default.LogMode(logLevel),
		TranslateError: true,
		NowFunc: func() time.Time {
			return time.Now().UTC()
		},
	})
	if err != nil {
		return nil, fmt.Errorf("connect to MySQL: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, err
	}
	sqlDB.SetMaxIdleConns(5)
	sqlDB.SetMaxOpenConns(25)
	sqlDB.SetConnMaxLifetime(30 * time.Minute)
	sqlDB.SetConnMaxIdleTime(5 * time.Minute)

	if err := sqlDB.Ping(); err != nil {
		return nil, fmt.Errorf("ping MySQL: %w", err)
	}
	return db, nil
}

func Migrate(db *gorm.DB) error {
	log.Println("running database migrations...")
	tx := db.Set("gorm:table_options", "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci")
	err := tx.AutoMigrate(
		&models.Role{},
		&models.User{},
		&models.Category{},
		&models.Product{},
		&models.ProductImage{},
		&models.Customer{},
		&models.Order{},
		&models.OrderItem{},
		&models.OrderStatusHistory{},
		&models.InventoryMovement{},
		&models.LivestockRecord{},
		&models.BusinessSetting{},
		&models.Testimonial{},
		&models.ContactMessage{},
		&models.ExpenseCategory{},
		&models.Expense{},
	)
	if err != nil {
		return fmt.Errorf("auto migrate: %w", err)
	}

	// Ensure defaults exist without overwriting business-configured values.
	var settingCount int64
	if err := db.Model(&models.BusinessSetting{}).Count(&settingCount).Error; err != nil {
		return err
	}
	if settingCount == 0 {
		defaults := models.BusinessSetting{
			BusinessName:    "SENGA FRESH FARM",
			Tagline:         "Fresh from Our Farms, Straight to You.",
			Description:     "SENGA FRESH FARM is an agricultural and livestock business in Chamwino, Dodoma, Tanzania, supplying fresh vegetables, cattle, goats and poultry.",
			AboutStory:      "SENGA FRESH FARM works with the land and with livestock to bring dependable, farm-fresh quality to households, food vendors and wholesale buyers in Dodoma and beyond. Every order is handled personally by our team, from the field to the point of collection or delivery.",
			Mission:         "To supply fresh vegetables and quality livestock while building lasting relationships with our customers through honest service, fair prices and dependable availability.",
			Vision:          "To grow into a trusted agricultural brand from Chamwino, Dodoma, known for quality produce, healthy livestock and excellent customer care.",
			CoreValues:      "Integrity · Quality · Care for animals and land · Customer focus · Community",
			Phone:           "+255784803072",
			WhatsApp:        "+255784803072",
			Location:        "Chamwino, Dodoma, Tanzania",
			WorkingHours:    "Sunday – Friday, 7:00 AM – 6:00 PM (editable)",
			DeliveryInfo:    "Delivery and collection options are confirmed with every order. Delivery charges, where applicable, are agreed with our team before dispatch.",
			Currency:        "TZS",
			DefaultLanguage: "en",
			HeroImageURL:    "https://ayomsfoods.com/nigerian-fresh-quality-crops.jpg",
			AboutImageURL:   "https://www.thepasarfresh.com/fresh-organic-produce-fruits-vegetables-farm.jpg",
		}
		if err := db.Create(&defaults).Error; err != nil {
			return fmt.Errorf("create default settings: %w", err)
		}
	}

	log.Println("database migrations completed")
	return nil
}
