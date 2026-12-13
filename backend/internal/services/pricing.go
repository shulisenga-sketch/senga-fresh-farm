package services

import (
	"fmt"

	"github.com/sengafreshfarm/senga-fresh-farm/backend/internal/models"
	"github.com/shopspring/decimal"
)

// PriceProduct returns the authoritative unit price and line total for a product.
// It never trusts prices submitted by the client.
func PriceProduct(product *models.Product, quantity decimal.Decimal, purchaseType string) (decimal.Decimal, decimal.Decimal, error) {
	if quantity.LessThanOrEqual(decimal.Zero) {
		return decimal.Zero, decimal.Zero, fmt.Errorf("quantity must be greater than zero")
	}
	if product.ProductType == models.ProductTypeLivestock && !quantity.IsInteger() {
		return decimal.Zero, decimal.Zero, fmt.Errorf("%s must be ordered as whole animals", product.Name)
	}

	var unitPrice decimal.Decimal
	switch purchaseType {
	case models.PurchaseRetail:
		unitPrice = product.RetailPrice
	case models.PurchaseWholesale:
		if !product.WholesaleEnabled || product.WholesalePrice == nil {
			return decimal.Zero, decimal.Zero, fmt.Errorf("wholesale purchasing is not available for %s", product.Name)
		}
		if product.MinWholesaleQty.GreaterThan(decimal.Zero) && quantity.LessThan(product.MinWholesaleQty) {
			return decimal.Zero, decimal.Zero, fmt.Errorf(
				"%s requires a minimum wholesale quantity of %s %s",
				product.Name, product.MinWholesaleQty.StringFixed(0), product.Unit,
			)
		}
		unitPrice = *product.WholesalePrice
	default:
		return decimal.Zero, decimal.Zero, fmt.Errorf("purchase type must be retail or wholesale")
	}

	if unitPrice.IsNegative() {
		return decimal.Zero, decimal.Zero, fmt.Errorf("price for %s is not configured", product.Name)
	}
	lineTotal := unitPrice.Mul(quantity).Round(2)
	return unitPrice, lineTotal, nil
}

func DetermineOrderPurchaseType(items []OrderItemInput) string {
	hasRetail := false
	hasWholesale := false
	for _, item := range items {
		switch item.PurchaseType {
		case models.PurchaseWholesale:
			hasWholesale = true
		case models.PurchaseRetail:
			hasRetail = true
		}
	}
	switch {
	case hasRetail && hasWholesale:
		return models.PurchaseMixed
	case hasWholesale:
		return models.PurchaseWholesale
	default:
		return models.PurchaseRetail
	}
}

func CalculateDeliveryFee(subtotal decimal.Decimal, method string, setting *models.BusinessSetting, override *decimal.Decimal) decimal.Decimal {
	if override != nil {
		return override.Round(2)
	}
	if method == models.DeliveryMethodPickup {
		return decimal.Zero
	}
	if setting.FreeDeliveryMinimum.GreaterThan(decimal.Zero) && subtotal.GreaterThanOrEqual(setting.FreeDeliveryMinimum) {
		return decimal.Zero
	}
	if setting.DeliveryFee.IsNegative() {
		return decimal.Zero
	}
	return setting.DeliveryFee.Round(2)
}
