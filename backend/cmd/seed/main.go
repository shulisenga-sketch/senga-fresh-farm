package main

import (
	"fmt"
	"log"
	"net/mail"
	"os"
	"strings"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/config"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/database"
	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("configuration error: %v", err)
	}
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}
	if err := database.Migrate(db); err != nil {
		log.Fatalf("migration error: %v", err)
	}

	if err := seedAdmin(db); err != nil {
		log.Fatalf("administrator setup failed: %v", err)
	}
	if !strings.EqualFold(os.Getenv("SEED_DEMO_DATA"), "false") {
		if err := seedDemo(db); err != nil {
			log.Fatalf("demo data setup failed: %v", err)
		}
	}
	log.Println("seed command finished successfully")
}

func seedAdmin(db *gorm.DB) error {
	name := strings.TrimSpace(os.Getenv("ADMIN_NAME"))
	email := strings.ToLower(strings.TrimSpace(os.Getenv("ADMIN_EMAIL")))
	password := os.Getenv("ADMIN_PASSWORD")
	if name == "" || email == "" || password == "" {
		return fmt.Errorf("ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required")
	}
	if _, err := mail.ParseAddress(email); err != nil {
		return fmt.Errorf("ADMIN_EMAIL is not a valid email address")
	}
	if len(password) < 12 {
		return fmt.Errorf("ADMIN_PASSWORD must be at least 12 characters long")
	}

	roles := []models.Role{
		{Name: models.RoleAdmin, Label: "Administrator"},
		{Name: models.RoleManager, Label: "Store Manager"},
	}
	for _, role := range roles {
		var existing models.Role
		if err := db.Where("name = ?", role.Name).First(&existing).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				if err := db.Create(&role).Error; err != nil {
					return err
				}
				continue
			}
			return err
		}
	}

	var adminRole models.Role
	if err := db.Where("name = ?", models.RoleAdmin).First(&adminRole).Error; err != nil {
		return fmt.Errorf("administrator role is missing: %w", err)
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	if err != nil {
		return err
	}

	var user models.User
	err = db.Where("LOWER(email) = LOWER(?)", email).First(&user).Error
	switch {
	case err == gorm.ErrRecordNotFound:
		user = models.User{
			FullName:     name,
			Email:        email,
			PasswordHash: string(hash),
			RoleID:       adminRole.ID,
			IsActive:     true,
		}
		if err := db.Create(&user).Error; err != nil {
			return err
		}
		log.Printf("administrator %s created", email)
	case err != nil:
		return err
	default:
		user.RoleID = adminRole.ID
		user.IsActive = true
		if strings.EqualFold(os.Getenv("SEED_RESET_ADMIN_PASSWORD"), "true") {
			user.PasswordHash = string(hash)
			log.Printf("administrator password for %s was reset", email)
		}
		if err := db.Save(&user).Error; err != nil {
			return err
		}
		log.Printf("administrator %s already exists; profile kept (set SEED_RESET_ADMIN_PASSWORD=true to reset the password)", email)
	}

	return nil
}

type demoProduct struct {
	CategorySlug     string
	Name             string
	NameSW           string
	Slug             string
	Short            string
	Description      string
	DescriptionSW    string
	Type             string
	Retail           string
	Wholesale        string
	WholesaleEnabled bool
	MinWholesale     string
	Unit             string
	Stock            string
	LowStock         string
	Featured         bool
	Image            string
	HarvestInfo      string
}

func seedDemo(db *gorm.DB) error {
	categories := []models.Category{
		{
			Name: "Fresh Vegetables", NameSW: "Mboga Safi", Slug: "fresh-vegetables",
			Description:   "Fresh vegetables from our farming activities, harvested and prepared for retail and wholesale customers.",
			DescriptionSW: "Mboga mbichi kutoka kwa shughuli zetu za kilimo, zilizoandaliwa kwa wateja wa rejareja na jumla.",
			ImageURL:      "/images/fresh-vegetables.svg",
			IsActive:      true, SortOrder: 1,
		},
		{
			Name: "Cattle", NameSW: "Ng'ombe", Slug: "cattle",
			Description:   "Cattle raised and cared for by SENGA FRESH FARM. Contact our team for current animal availability and verified health information.",
			DescriptionSW: "Ng'ombe wanaofugwa na kutunzwa na SENGA FRESH FARM. Wasiliana na timu yetu kwa upatikanaji wa sasa na taarifa zilizothibitishwa za afya.",
			ImageURL:      "/images/cattle.svg",
			IsActive:      true, SortOrder: 2,
		},
		{
			Name: "Goats", NameSW: "Mbuzi", Slug: "goats",
			Description:   "Goats from our livestock activities. Ask our team about individual animals, current prices and collection or delivery.",
			DescriptionSW: "Mbuzi kutoka shughuli zetu za mifugo. Uliza timu yetu kuhusu wanyama binafsi, bei za sasa na kuchukua au usafirishaji.",
			ImageURL:      "/images/goats.svg",
			IsActive:      true, SortOrder: 3,
		},
		{
			Name: "Poultry", NameSW: "Kuku", Slug: "poultry",
			Description:   "Chickens from our poultry farming activities, available for retail and wholesale buyers.",
			DescriptionSW: "Kuku kutoka shughuli zetu za ufugaji wa kuku, wanapatikana kwa wateja wa rejareja na jumla.",
			ImageURL:      "/images/poultry.svg",
			IsActive:      true, SortOrder: 4,
		},
	}
	categoryBySlug := map[string]models.Category{}
	for i := range categories {
		var existing models.Category
		if err := db.Where("slug = ?", categories[i].Slug).First(&existing).Error; err == nil {
			categoryBySlug[existing.Slug] = existing
			continue
		} else if err != gorm.ErrRecordNotFound {
			return err
		}
		if err := db.Create(&categories[i]).Error; err != nil {
			return err
		}
		categoryBySlug[categories[i].Slug] = categories[i]
	}

	products := []demoProduct{
		{
			CategorySlug: "fresh-vegetables", Name: "Fresh Tomatoes", NameSW: "Nyanya Mbichi", Slug: "fresh-tomatoes",
			Short:         "Farm-fresh tomatoes, available for retail and wholesale orders.",
			Description:   "Fresh tomatoes from our vegetable farming activities. Prices, quantities and harvest availability are managed by the farm and confirmed when your order is reviewed.",
			DescriptionSW: "Nyanya mbichi kutoka shughuli zetu za kilimo cha mboga. Bei, kiasi na upatikanaji huthibitishwa timu yetu inapopitia oda yako.",
			Type:          models.ProductTypeProduce, Retail: "2000", Wholesale: "1500", WholesaleEnabled: true, MinWholesale: "20",
			Unit: "kg", Stock: "180", LowStock: "30", Featured: true,
			Image:       "/images/fresh-vegetables.svg",
			HarvestInfo: "Availability varies with the harvest. Our team confirms stock before dispatch.",
		},
		{
			CategorySlug: "fresh-vegetables", Name: "Leafy Greens (Sukuma Wiki)", NameSW: "Mchicha / Sukuma Wiki", Slug: "leafy-greens-sukuma-wiki",
			Short:         "Fresh leafy greens prepared for households and bulk buyers.",
			Description:   "Fresh leafy greens from SENGA FRESH FARM. Retail portions and wholesale bundles are available while stocks last.",
			DescriptionSW: "Mboga za majani mbichi kutoka SENGA FRESH FARM. Vipimo vya rejareja na jumla vinapatikana wakati stock ipo.",
			Type:          models.ProductTypeProduce, Retail: "1500", Wholesale: "1200", WholesaleEnabled: true, MinWholesale: "10",
			Unit: "kg", Stock: "90", LowStock: "20", Featured: true,
			Image:       "/images/fresh-vegetables.svg",
			HarvestInfo: "Harvested regularly; confirm the current cut with our team.",
		},
		{
			CategorySlug: "fresh-vegetables", Name: "Red Onions", NameSW: "Vitunguu Nyekundu", Slug: "red-onions",
			Short:         "Quality red onions for everyday cooking and wholesale supply.",
			Description:   "Red onions supplied by SENGA FRESH FARM. Suitable for households, food vendors and wholesale buyers.",
			DescriptionSW: "Vitunguu nyekundu vinavyotolewa na SENGA FRESH FARM. Viboreshaji kwa kaya, wauzaji wa chakula na wanunuzi wa jumla.",
			Type:          models.ProductTypeProduce, Retail: "2500", Wholesale: "2000", WholesaleEnabled: true, MinWholesale: "25",
			Unit: "kg", Stock: "140", LowStock: "25", Featured: false,
			Image:       "/images/fresh-vegetables.svg",
			HarvestInfo: "Stored produce; availability confirmed at checkout.",
		},
		{
			CategorySlug: "fresh-vegetables", Name: "Carrots", NameSW: "Karoti", Slug: "carrots",
			Short:         "Fresh carrots, ideal for retail packs and bulk orders.",
			Description:   "Fresh carrots from our farm activities, sorted and prepared for customers.",
			DescriptionSW: "Karoti mbichi kutoka shughuli zetu za shamba, zilizochambuliwa na kuandaliwa kwa wateja.",
			Type:          models.ProductTypeProduce, Retail: "2200", Wholesale: "1700", WholesaleEnabled: true, MinWholesale: "20",
			Unit: "kg", Stock: "70", LowStock: "15", Featured: true,
			Image:       "/images/fresh-vegetables.svg",
			HarvestInfo: "Fresh stock. Confirm current availability with our team.",
		},
		{
			CategorySlug: "cattle", Name: "Farm Cattle", NameSW: "Ng'ombe wa Shamba", Slug: "farm-cattle",
			Short:         "Cattle raised by SENGA FRESH FARM. Enquire for current animals.",
			Description:   "Cattle from our livestock activities in Chamwino. Individual animal details, breed, age, weight and verified health information are shared by our team before a purchase is agreed.",
			DescriptionSW: "Ng'ombe kutoka shughuli zetu za mifugo Chamwino. Taarifa za mnyama mmoja mmoja, aina, umri, uzito na afya zilizothibitishwa hutolewa na timu yetu kabla ya makubaliano.",
			Type:          models.ProductTypeLivestock, Retail: "1500000", Wholesale: "1400000", WholesaleEnabled: true, MinWholesale: "2",
			Unit: "animal", Stock: "3", LowStock: "1", Featured: true,
			Image: "/images/cattle.svg",
		},
		{
			CategorySlug: "goats", Name: "Farm Goats", NameSW: "Mbuzi wa Shamba", Slug: "farm-goats",
			Short:         "Healthy goats from our livestock farming activities.",
			Description:   "Goats raised by SENGA FRESH FARM. Our team confirms the specific animal, current weight, health information and price before collection or delivery.",
			DescriptionSW: "Mbuzi wanaofugwa na SENGA FRESH FARM. Timu yetu huthibitisha mnyama, uzito wa sasa, taarifa za afya na bei kabla ya kuchukua au kusafirisha.",
			Type:          models.ProductTypeLivestock, Retail: "250000", Wholesale: "220000", WholesaleEnabled: true, MinWholesale: "3",
			Unit: "animal", Stock: "6", LowStock: "2", Featured: true,
			Image: "/images/goats.svg",
		},
		{
			CategorySlug: "poultry", Name: "Farm-Fresh Chicken", NameSW: "Kuku Safi wa Shamba", Slug: "farm-fresh-chicken",
			Short:         "Chickens from our poultry activities, for retail and wholesale buyers.",
			Description:   "Chickens supplied by SENGA FRESH FARM. Preparation and collection details are confirmed with our team when you order.",
			DescriptionSW: "Kuku wanaotolewa na SENGA FRESH FARM. Maelezo ya maandalizi na kuchukua huthibitishwa na timu yetu unapoagiza.",
			Type:          models.ProductTypeLivestock, Retail: "18000", Wholesale: "15000", WholesaleEnabled: true, MinWholesale: "10",
			Unit: "bird", Stock: "80", LowStock: "15", Featured: true,
			Image: "/images/poultry.svg",
		},
		{
			CategorySlug: "poultry", Name: "Local Free-Range Chicken", NameSW: "Kuku wa Kienyeji", Slug: "local-free-range-chicken",
			Short:         "Local chickens reared under our poultry programme.",
			Description:   "Local free-range chickens from SENGA FRESH FARM. Current availability is confirmed by our team before your order is finalised.",
			DescriptionSW: "Kuku wa kienyeji kutoka SENGA FRESH FARM. Upatikanaji wa sasa huthibitishwa na timu yetu kabla ya oda yako kukamilika.",
			Type:          models.ProductTypeLivestock, Retail: "20000", Wholesale: "17000", WholesaleEnabled: true, MinWholesale: "10",
			Unit: "bird", Stock: "45", LowStock: "10", Featured: false,
			Image:       "/images/poultry.svg",
		},
	}

	for _, item := range products {
		var existing models.Product
		if err := db.Unscoped().Where("slug = ?", item.Slug).First(&existing).Error; err == nil {
			continue
		} else if err != gorm.ErrRecordNotFound {
			return err
		}
		category, ok := categoryBySlug[item.CategorySlug]
		if !ok {
			continue
		}
		wholesale := dec(item.Wholesale)
		product := models.Product{
			CategoryID:        category.ID,
			Name:              item.Name,
			NameSW:            item.NameSW,
			Slug:              item.Slug,
			SKU:               demoSKU(item.Slug),
			ShortDescription:  item.Short,
			Description:       item.Description,
			DescriptionSW:     item.DescriptionSW,
			ProductType:       item.Type,
			RetailPrice:       dec(item.Retail),
			WholesalePrice:    &wholesale,
			WholesaleEnabled:  item.WholesaleEnabled,
			MinWholesaleQty:   dec(item.MinWholesale),
			Unit:              item.Unit,
			StockQuantity:     dec(item.Stock),
			LowStockThreshold: dec(item.LowStock),
			IsActive:          true,
			IsFeatured:        item.Featured,
			HarvestInfo:       item.HarvestInfo,
		}
		if item.Type == models.ProductTypeLivestock {
			product.HealthInfo = "Health information is shared and verified by our team for the individual animal before purchase."
		}
		if err := db.Create(&product).Error; err != nil {
			return err
		}
		image := models.ProductImage{
			ProductID: product.ID,
			ImageURL:  item.Image,
			AltText:   item.Name + " – illustrative image",
			IsPrimary: true,
		}
		if err := db.Create(&image).Error; err != nil {
			return err
		}
	}

	var setting models.BusinessSetting
	if err := db.Order("id ASC").First(&setting).Error; err == nil {
		updated := false
		if setting.HeroImageURL == "" {
			setting.HeroImageURL = "/images/fresh-vegetables.svg"
			updated = true
		}
		if setting.AboutImageURL == "" {
			setting.AboutImageURL = "/images/farm-life.svg"
			updated = true
		}
		if setting.AboutStory == "" {
			setting.AboutStory = "SENGA FRESH FARM works with the land and with livestock to bring dependable, farm-fresh quality to households, food vendors and wholesale buyers in Dodoma and beyond. Every order is handled personally by our team, from the field to the point of collection or delivery."
			updated = true
		}
		if setting.Mission == "" {
			setting.Mission = "To supply fresh vegetables and quality livestock while building lasting relationships with our customers through honest service, fair prices and dependable availability."
			updated = true
		}
		if setting.Vision == "" {
			setting.Vision = "To grow into a trusted agricultural brand from Chamwino, Dodoma, known for quality produce, healthy livestock and excellent customer care."
			updated = true
		}
		if setting.CoreValues == "" {
			setting.CoreValues = "Integrity · Quality · Care for animals and land · Customer focus · Community"
			updated = true
		}
		if updated {
			if err := db.Save(&setting).Error; err != nil {
				return err
			}
		}
	}

	log.Println("demo catalogue is ready (prices, quantities and example photographs are editable demonstration data)")
	return nil
}

func dec(value string) decimal.Decimal {
	d, err := decimal.NewFromString(value)
	if err != nil {
		return decimal.Zero
	}
	return d
}

func demoSKU(slug string) string {
	base := strings.ToUpper(strings.ReplaceAll(slug, "-", ""))
	if len(base) > 20 {
		base = base[:20]
	}
	return "SFF-DEMO-" + base
}
