import type { CartItem, Product, PurchaseType } from "@/types";
import { getLineTotal, getMinimumWholesale, toNumber } from "./format";

export const CART_STORAGE_KEY = "sff_cart_v1";

export function cartItemKey(productId: number, type: PurchaseType) {
  return `${productId}:${type}`;
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce(
    (sum, item) => sum + getLineTotal(item.product, item.purchaseType, item.quantity),
    0,
  );
}

export function cartItemCount(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function isWholesaleValid(item: CartItem) {
  if (item.purchaseType !== "wholesale") return true;
  return item.quantity >= getMinimumWholesale(item.product);
}

export function hasInvalidWholesaleQuantity(items: CartItem[]) {
  return items.some((item) => !isWholesaleValid(item));
}

export function isPurchasable(product: Product) {
  return product.is_active !== false && product.availability !== "out_of_stock" && toNumber(product.stock_quantity) > 0;
}

export function addCartItem(
  items: CartItem[],
  product: Product,
  quantity: number,
  purchaseType: PurchaseType,
): CartItem[] {
  const safeQuantity = Math.max(1, Math.floor(quantity));
  const key = cartItemKey(product.id, purchaseType);
  const existing = items.find((item) => item.key === key);
  if (existing) {
    return items.map((item) =>
      item.key === key ? { ...item, quantity: item.quantity + safeQuantity } : item,
    );
  }
  return [...items, { key, product, quantity: safeQuantity, purchaseType }];
}

export function updateCartQuantity(items: CartItem[], key: string, quantity: number): CartItem[] {
  return items.map((item) =>
    item.key === key ? { ...item, quantity: Math.max(1, Math.floor(quantity || 1)) } : item,
  );
}

export function removeCartItem(items: CartItem[], key: string) {
  return items.filter((item) => item.key !== key);
}

export function changeCartPurchaseType(
  items: CartItem[],
  key: string,
  purchaseType: PurchaseType,
): CartItem[] {
  const item = items.find((entry) => entry.key === key);
  if (!item) return items;
  const newKey = cartItemKey(item.product.id, purchaseType);
  const duplicate = items.find((entry) => entry.key === newKey && entry.key !== key);
  if (duplicate) {
    const merged = items
      .filter((entry) => entry.key !== key)
      .map((entry) =>
        entry.key === newKey
          ? { ...entry, quantity: entry.quantity + item.quantity }
          : entry,
      );
    return merged;
  }
  return items.map((entry) =>
    entry.key === key ? { ...entry, key: newKey, purchaseType } : entry,
  );
}

export function parseStoredCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.quantity === "number" &&
          item.quantity > 0 &&
          item.product &&
          typeof item.product.id === "number" &&
          (item.purchaseType === "retail" || item.purchaseType === "wholesale"),
      )
      .map((item) => ({
        ...item,
        key: cartItemKey(item.product.id, item.purchaseType),
        quantity: Math.max(1, Math.floor(item.quantity)),
      }));
  } catch {
    return [];
  }
}
