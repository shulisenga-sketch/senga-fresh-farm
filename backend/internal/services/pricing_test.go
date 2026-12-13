package services

import (
	"testing"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
)

func dec(value string) decimal.Decimal {
	d, err := decimal.NewFromString(value)
	if err != nil {
		panic(err)
	}
	return d
}

func testProduct() *models.Product {
	wholesale := dec("1500.00")
	return &models.Product{
		Name:             "Fresh Tomatoes",
		ProductType:      models.ProductTypeProduce,
		Unit:             "kg",
		RetailPrice:      dec("2000.00"),
		WholesalePrice:   &wholesale,
		WholesaleEnabled: true,
		MinWholesaleQty:  dec("10.00"),
	}
}

func TestPriceProductRetail(t *testing.T) {
	unit, line, err := PriceProduct(testProduct(), dec("2.5"), models.PurchaseRetail)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !unit.Equal(dec("2000.00")) {
		t.Fatalf("unit price = %s, want 2000.00", unit)
	}
	if !line.Equal(dec("5000.00")) {
		t.Fatalf("line total = %s, want 5000.00", line)
	}
}

func TestPriceProductWholesale(t *testing.T) {
	unit, line, err := PriceProduct(testProduct(), dec("10"), models.PurchaseWholesale)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !unit.Equal(dec("1500.00")) {
		t.Fatalf("unit price = %s, want 1500.00", unit)
	}
	if !line.Equal(dec("15000.00")) {
		t.Fatalf("line total = %s, want 15000.00", line)
	}
}

func TestPriceProductRejectsInvalidInputs(t *testing.T) {
	product := testProduct()
	cases := []struct {
		name     string
		product  *models.Product
		quantity decimal.Decimal
		purchase string
	}{
		{"zero quantity", product, dec("0"), models.PurchaseRetail},
		{"negative quantity", product, dec("-1"), models.PurchaseRetail},
		{"unknown purchase type", product, dec("1"), "bulk"},
		{"wholesale below minimum", product, dec("9"), models.PurchaseWholesale},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, _, err := PriceProduct(tc.product, tc.quantity, tc.purchase); err == nil {
				t.Fatal("expected an error")
			}
		})
	}
}

func TestPriceProductRejectsDisabledWholesale(t *testing.T) {
	product := testProduct()
	product.WholesaleEnabled = false
	if _, _, err := PriceProduct(product, dec("10"), models.PurchaseWholesale); err == nil {
		t.Fatal("expected wholesale to be rejected when disabled")
	}

	product = testProduct()
	product.WholesalePrice = nil
	if _, _, err := PriceProduct(product, dec("10"), models.PurchaseWholesale); err == nil {
		t.Fatal("expected wholesale to be rejected without a price")
	}
}

func TestPriceProductRejectsNegativePrice(t *testing.T) {
	product := testProduct()
	product.RetailPrice = dec("-5")
	if _, _, err := PriceProduct(product, dec("1"), models.PurchaseRetail); err == nil {
		t.Fatal("expected negative price to be rejected")
	}
}

func TestPriceProductLivestockRequiresWholeAnimals(t *testing.T) {
	product := testProduct()
	product.ProductType = models.ProductTypeLivestock
	product.Unit = "animal"

	if _, _, err := PriceProduct(product, dec("1.5"), models.PurchaseRetail); err == nil {
		t.Fatal("expected fractional livestock quantity to be rejected")
	}
	if _, _, err := PriceProduct(product, dec("2"), models.PurchaseRetail); err != nil {
		t.Fatalf("whole animals should be accepted: %v", err)
	}
}

func TestPriceProductRoundsLineTotal(t *testing.T) {
	product := testProduct()
	product.RetailPrice = dec("1999.99")
	_, line, err := PriceProduct(product, dec("1.5"), models.PurchaseRetail)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !line.Equal(dec("2999.99")) {
		t.Fatalf("line total = %s, want 2999.99", line)
	}
}

func TestDetermineOrderPurchaseType(t *testing.T) {
	cases := []struct {
		types []string
		want  string
	}{
		{[]string{models.PurchaseRetail}, models.PurchaseRetail},
		{[]string{models.PurchaseWholesale}, models.PurchaseWholesale},
		{[]string{models.PurchaseRetail, models.PurchaseWholesale}, models.PurchaseMixed},
		{[]string{}, models.PurchaseRetail},
	}
	for _, tc := range cases {
		items := make([]OrderItemInput, 0, len(tc.types))
		for _, value := range tc.types {
			items = append(items, OrderItemInput{PurchaseType: value})
		}
		if got := DetermineOrderPurchaseType(items); got != tc.want {
			t.Fatalf("DetermineOrderPurchaseType(%v) = %s, want %s", tc.types, got, tc.want)
		}
	}
}

func TestCalculateDeliveryFee(t *testing.T) {
	setting := &models.BusinessSetting{
		DeliveryFee:         dec("5000.00"),
		FreeDeliveryMinimum: dec("100000.00"),
	}

	if got := CalculateDeliveryFee(dec("50000"), models.DeliveryMethodDelivery, setting, nil); !got.Equal(dec("5000.00")) {
		t.Fatalf("standard delivery fee = %s, want 5000.00", got)
	}
	if got := CalculateDeliveryFee(dec("50000"), models.DeliveryMethodPickup, setting, nil); !got.IsZero() {
		t.Fatalf("pickup fee = %s, want 0", got)
	}
	if got := CalculateDeliveryFee(dec("100000"), models.DeliveryMethodDelivery, setting, nil); !got.IsZero() {
		t.Fatalf("free delivery fee = %s, want 0", got)
	}

	override := dec("7500.00")
	if got := CalculateDeliveryFee(dec("200000"), models.DeliveryMethodPickup, setting, &override); !got.Equal(dec("7500.00")) {
		t.Fatalf("override fee = %s, want 7500.00", got)
	}

	setting.DeliveryFee = dec("-100")
	if got := CalculateDeliveryFee(dec("1000"), models.DeliveryMethodDelivery, setting, nil); !got.IsZero() {
		t.Fatalf("negative configured fee should clamp to zero, got %s", got)
	}
}
