import type {
  BusinessSettings,
  Language,
  Money,
  OrderStatus,
  Product,
  PurchaseType,
} from "@/types";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function toNumber(value: Money | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoney(value: Money | null | undefined, currency = "TZS") {
  const amount = toNumber(value);
  return new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency: currency || "TZS",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: Money | null | undefined) {
  return new Intl.NumberFormat("en-TZ", { maximumFractionDigits: 2 }).format(toNumber(value));
}

export function formatDate(value?: string | null, language: Language = "en") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language === "sw" ? "sw-TZ" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value?: string | null, language: Language = "en") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language === "sw" ? "sw-TZ" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getUnitPrice(product: Product, type: PurchaseType) {
  if (type === "wholesale" && product.wholesale_enabled && product.wholesale_price != null) {
    return toNumber(product.wholesale_price);
  }
  return toNumber(product.retail_price);
}

export function getLineTotal(product: Product, type: PurchaseType, quantity: number) {
  return getUnitPrice(product, type) * quantity;
}

export function getMinimumWholesale(product: Product) {
  return Math.max(1, toNumber(product.min_wholesale_qty));
}

export function priceLabel(type: PurchaseType) {
  return type === "wholesale" ? "Wholesale" : "Retail";
}

export const ORDER_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "delivered",
];

export function orderStatusLabel(status: OrderStatus, language: Language = "en") {
  const labels: Record<OrderStatus, { en: string; sw: string }> = {
    pending: { en: "Pending", sw: "Inasubiri" },
    confirmed: { en: "Confirmed", sw: "Imethibitishwa" },
    processing: { en: "Processing", sw: "Inaandaliwa" },
    ready_for_delivery: { en: "Ready for delivery", sw: "Tayari kwa usafirishaji" },
    delivered: { en: "Delivered", sw: "Imewasilishwa" },
    cancelled: { en: "Cancelled", sw: "Imeghairiwa" },
  };
  return labels[status]?.[language] ?? status;
}

export function orderStatusClasses(status: OrderStatus) {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-800 ring-amber-200";
    case "confirmed":
      return "bg-sky-50 text-sky-800 ring-sky-200";
    case "processing":
      return "bg-indigo-50 text-indigo-800 ring-indigo-200";
    case "ready_for_delivery":
      return "bg-purple-50 text-purple-800 ring-purple-200";
    case "delivered":
      return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    case "cancelled":
      return "bg-rose-50 text-rose-800 ring-rose-200";
  }
}

export function purchaseTypeLabel(type: PurchaseType | "mixed") {
  if (type === "mixed") return "Retail & wholesale";
  return type === "wholesale" ? "Wholesale" : "Retail";
}

export function availabilityLabel(availability: Product["availability"]) {
  switch (availability) {
    case "in_stock":
      return "In stock";
    case "low_stock":
      return "Low stock";
    case "out_of_stock":
      return "Out of stock";
    default:
      return "Unavailable";
  }
}

export function unitLabel(unit: string) {
  const labels: Record<string, string> = {
    kg: "kg",
    animal: "animal",
    bird: "bird",
    bunch: "bunch",
    crate: "crate",
    litre: "litre",
    piece: "piece",
    bag: "bag",
  };
  return labels[unit] ?? unit;
}

export function isValidTanzanianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return (
    (digits.length === 10 && digits.startsWith("0")) ||
    (digits.length === 9 && (digits.startsWith("6") || digits.startsWith("7"))) ||
    (digits.length === 12 && digits.startsWith("255"))
  );
}

export function computeDeliveryFee(
  subtotal: number,
  method: "delivery" | "pickup",
  settings: BusinessSettings,
) {
  if (method === "pickup") return 0;
  const freeMinimum = toNumber(settings.free_delivery_minimum);
  if (freeMinimum > 0 && subtotal >= freeMinimum) return 0;
  return Math.max(0, toNumber(settings.delivery_fee));
}

export function truncate(value: string, max = 110) {
  if (!value) return "";
  return value.length > max ? `${value.slice(0, max).trim()}…` : value;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
