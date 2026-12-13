import { describe, expect, it } from "vitest";
import type { BusinessSettings, CartItem, Product } from "@/types";
import {
  computeDeliveryFee,
  formatNumber,
  getLineTotal,
  getMinimumWholesale,
  getUnitPrice,
  isValidTanzanianPhone,
  slugify,
  toNumber,
} from "../format";
import {
  addCartItem,
  cartItemCount,
  cartSubtotal,
  changeCartPurchaseType,
  hasInvalidWholesaleQuantity,
  isWholesaleValid,
  parseStoredCart,
  updateCartQuantity,
} from "../cart";
import { DEFAULT_SETTINGS } from "../constants";
import { buildCartMessage, buildWhatsAppUrl, normaliseWhatsAppNumber } from "../whatsapp";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    category_id: 1,
    name: "Fresh Tomatoes",
    name_sw: "Nyanya Safi",
    slug: "fresh-tomatoes",
    sku: "SFF-TOM-001",
    short_description: "Firm, fresh tomatoes.",
    description: "Fresh tomatoes from Chamwino.",
    description_sw: "Nyanya safi kutoka Chamwino.",
    product_type: "produce",
    retail_price: "2000.00",
    wholesale_price: "1500.00",
    wholesale_enabled: true,
    min_wholesale_qty: "10.00",
    unit: "kg",
    stock_quantity: "100.00",
    low_stock_threshold: "10.00",
    is_active: true,
    is_featured: true,
    images: [],
    primary_image: "",
    availability: "in_stock",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const settings: BusinessSettings = {
  ...DEFAULT_SETTINGS,
  delivery_fee: "5000.00",
  free_delivery_minimum: "100000.00",
};

function makeItem(product: Product, quantity = 1): CartItem {
  return {
    key: `${product.id}:retail`,
    product,
    quantity,
    purchaseType: "retail",
  };
}

describe("money and pricing helpers", () => {
  it("parses decimal strings and rejects invalid values", () => {
    expect(toNumber("1250.50")).toBe(1250.5);
    expect(toNumber(0)).toBe(0);
    expect(toNumber(null)).toBe(0);
    expect(toNumber("not-a-number")).toBe(0);
  });

  it("uses wholesale price only when it is enabled and available", () => {
    const product = makeProduct();
    expect(getUnitPrice(product, "retail")).toBe(2000);
    expect(getUnitPrice(product, "wholesale")).toBe(1500);
    expect(getUnitPrice(makeProduct({ wholesale_enabled: false }), "wholesale")).toBe(2000);
    expect(getUnitPrice(makeProduct({ wholesale_price: null }), "wholesale")).toBe(2000);
  });

  it("calculates line totals and wholesale minimums", () => {
    const product = makeProduct();
    expect(getLineTotal(product, "retail", 3)).toBe(6000);
    expect(getLineTotal(product, "wholesale", 10)).toBe(15000);
    expect(getMinimumWholesale(product)).toBe(10);
    expect(getMinimumWholesale(makeProduct({ min_wholesale_qty: "0" }))).toBe(1);
  });

  it("formats numbers without losing decimal information", () => {
    expect(formatNumber("12.5")).toBe("12.5");
  });

  it("applies pickup, delivery and free-delivery rules", () => {
    expect(computeDeliveryFee(50000, "pickup", settings)).toBe(0);
    expect(computeDeliveryFee(50000, "delivery", settings)).toBe(5000);
    expect(computeDeliveryFee(100000, "delivery", settings)).toBe(0);
    expect(computeDeliveryFee(50000, "delivery", { ...settings, delivery_fee: 0 })).toBe(0);
  });
});

describe("Tanzanian phone validation and WhatsApp links", () => {
  it("accepts common local and international formats", () => {
    expect(isValidTanzanianPhone("0784 803 072")).toBe(true);
    expect(isValidTanzanianPhone("784803072")).toBe(true);
    expect(isValidTanzanianPhone("+255 784 803 072")).toBe(true);
  });

  it("rejects obviously invalid numbers", () => {
    expect(isValidTanzanianPhone("12345")).toBe(false);
    expect(isValidTanzanianPhone("")).toBe(false);
    expect(isValidTanzanianPhone("999999999999999")).toBe(false);
  });

  it("normalises local, nine-digit and international numbers", () => {
    expect(normaliseWhatsAppNumber("0784803072")).toBe("255784803072");
    expect(normaliseWhatsAppNumber("784803072")).toBe("255784803072");
    expect(normaliseWhatsAppNumber("+255 784 803 072")).toBe("255784803072");
    expect(normaliseWhatsAppNumber("")).toBe("255784803072");
  });

  it("encodes WhatsApp messages safely", () => {
    const url = buildWhatsAppUrl("Hello & welcome", "0784803072");
    expect(url.startsWith("https://wa.me/255784803072?text=")).toBe(true);
    expect(url).toContain(encodeURIComponent("Hello & welcome"));
  });
});

describe("cart operations", () => {
  it("adds a new item and merges the same product and purchase type", () => {
    const product = makeProduct();
    let items = addCartItem([], product, 2, "retail");
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);

    items = addCartItem(items, product, 3, "retail");
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(5);

    items = addCartItem(items, product, 10, "wholesale");
    expect(items).toHaveLength(2);
  });

  it("keeps quantities at one or above", () => {
    const product = makeProduct();
    const items = addCartItem([], product, 4, "retail");
    expect(updateCartQuantity(items, items[0].key, 0)[0].quantity).toBe(1);
    expect(updateCartQuantity(items, items[0].key, 2.9)[0].quantity).toBe(2);
  });

  it("calculates subtotal and item count", () => {
    const product = makeProduct();
    const items = [makeItem(product, 2)];
    expect(cartSubtotal(items)).toBe(4000);
    expect(cartItemCount(items)).toBe(2);
  });

  it("flags wholesale quantities below the minimum", () => {
    const product = makeProduct();
    const item: CartItem = { ...makeItem(product, 4), purchaseType: "wholesale", key: "1:wholesale" };
    expect(isWholesaleValid(item)).toBe(false);
    expect(hasInvalidWholesaleQuantity([item])).toBe(true);
    expect(isWholesaleValid({ ...item, quantity: 10 })).toBe(true);
  });

  it("merges quantities when switching to a purchase type already in the cart", () => {
    const product = makeProduct();
    const items: CartItem[] = [
      { key: "1:retail", product, quantity: 2, purchaseType: "retail" },
      { key: "1:wholesale", product, quantity: 10, purchaseType: "wholesale" },
    ];
    const merged = changeCartPurchaseType(items, "1:retail", "wholesale");
    expect(merged).toHaveLength(1);
    expect(merged[0].key).toBe("1:wholesale");
    expect(merged[0].quantity).toBe(12);
  });

  it("restores a valid cart from storage and discards malformed entries", () => {
    const product = makeProduct();
    const raw = JSON.stringify([
      { key: "ignored", product, quantity: 2.8, purchaseType: "retail" },
      { product, quantity: -1, purchaseType: "retail" },
      { product, quantity: 2, purchaseType: "invalid" },
      null,
    ]);
    const items = parseStoredCart(raw);
    expect(items).toHaveLength(1);
    expect(items[0].key).toBe("1:retail");
    expect(items[0].quantity).toBe(2);
    expect(parseStoredCart(null)).toEqual([]);
    expect(parseStoredCart("not json")).toEqual([]);
  });
});

describe("content and WhatsApp messages", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Fresh Tomatoes & Onions!")).toBe("fresh-tomatoes-onions");
    expect(slugify("  ")).toBe("");
  });

  it("builds an English cart message with product and total details", () => {
    const product = makeProduct();
    const message = buildCartMessage([makeItem(product, 2)], settings, "en", {
      name: "Amina",
      location: "Dodoma",
    });
    expect(message).toContain("Fresh Tomatoes");
    expect(message).toContain("Name: Amina");
    expect(message).toContain("Location: Dodoma");
    expect(message).toContain("Estimated total:");
    expect(message).toContain("confirm availability");
  });

  it("builds a Swahili cart message", () => {
    const product = makeProduct();
    const message = buildCartMessage([makeItem(product, 1)], settings, "sw");
    expect(message).toContain("Ningependa kuweka oda");
    expect(message).toContain("Makadirio ya jumla");
  });
});
