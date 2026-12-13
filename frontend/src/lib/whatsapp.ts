import type { BusinessSettings, CartItem, Language, Product, PurchaseType } from "@/types";
import { formatMoney, getLineTotal, getUnitPrice, purchaseTypeLabel, unitLabel } from "./format";
import { WHATSAPP_NUMBER } from "./constants";

export function normaliseWhatsAppNumber(value?: string) {
  const digits = (value || WHATSAPP_NUMBER).replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) return `255${digits.slice(1)}`;
  if (digits.length === 9) return `255${digits}`;
  return digits || WHATSAPP_NUMBER;
}

export function buildWhatsAppUrl(message: string, phone?: string) {
  return `https://wa.me/${normaliseWhatsAppNumber(phone)}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message: string, phone?: string) {
  window.open(buildWhatsAppUrl(message, phone), "_blank", "noopener,noreferrer");
}

export function buildProductEnquiry(
  product: Product,
  quantity: number,
  purchaseType: PurchaseType,
  settings: BusinessSettings,
  language: Language = "en",
) {
  const unitPrice = getUnitPrice(product, purchaseType);
  const lineTotal = getLineTotal(product, purchaseType, quantity);
  if (language === "sw") {
    return [
      `Habari ${settings.business_name},`,
      "",
      "Ningependa kuuliza kuhusu bidhaa hii:",
      `• ${product.name_sw || product.name}`,
      `• Aina ya ununuzi: ${purchaseType === "wholesale" ? "Jumla" : "Rejareja"}`,
      `• Kiasi: ${quantity} ${unitLabel(product.unit)}`,
      `• Bei: ${formatMoney(unitPrice, settings.currency)} kwa ${unitLabel(product.unit)}`,
      `• Jumla ya makadirio: ${formatMoney(lineTotal, settings.currency)}`,
      "",
      `Tafadhali nithibitishie upatikanaji na maelezo ya kuchukua au usafirishaji.`,
      `Niko: ${settings.location}`,
    ].join("\n");
  }
  return [
    `Hello ${settings.business_name},`,
    "",
    "I would like to enquire about this product:",
    `• ${product.name}`,
    `• Purchase type: ${purchaseTypeLabel(purchaseType)}`,
    `• Quantity: ${quantity} ${unitLabel(product.unit)}`,
    `• Price: ${formatMoney(unitPrice, settings.currency)} per ${unitLabel(product.unit)}`,
    `• Estimated line total: ${formatMoney(lineTotal, settings.currency)}`,
    "",
    "Please confirm current availability and collection or delivery details.",
  ].join("\n");
}

export function buildCartMessage(
  items: CartItem[],
  settings: BusinessSettings,
  language: Language = "en",
  customer?: { name?: string; location?: string },
) {
  const subtotal = items.reduce(
    (sum, item) => sum + getLineTotal(item.product, item.purchaseType, item.quantity),
    0,
  );
  const lines = items.map(
    (item) =>
      `• ${item.quantity} ${unitLabel(item.product.unit)} × ${item.product.name} (${purchaseTypeLabel(
        item.purchaseType,
      )}) — ${formatMoney(
        getLineTotal(item.product, item.purchaseType, item.quantity),
        settings.currency,
      )}`,
  );
  if (language === "sw") {
    return [
      `Habari ${settings.business_name},`,
      "",
      "Ningependa kuweka oda kupitia WhatsApp:",
      customer?.name ? `Jina: ${customer.name}` : "",
      customer?.location ? `Mahali: ${customer.location}` : "",
      "",
      ...lines,
      "",
      `Makadirio ya jumla: ${formatMoney(subtotal, settings.currency)}`,
      "",
      "Tafadhali thibitisha upatikanaji, gharama za usafirishaji na malipo.",
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `Hello ${settings.business_name},`,
    "",
    "I would like to place an order through WhatsApp:",
    customer?.name ? `Name: ${customer.name}` : "",
    customer?.location ? `Location: ${customer.location}` : "",
    "",
    ...lines,
    "",
    `Estimated total: ${formatMoney(subtotal, settings.currency)}`,
    "",
    "Please confirm availability, delivery charges and payment arrangements.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildGeneralEnquiry(settings: BusinessSettings, language: Language = "en") {
  return language === "sw"
    ? `Habari ${settings.business_name}, ningependa kujua zaidi kuhusu bidhaa na huduma zenu.`
    : `Hello ${settings.business_name}, I would like to learn more about your products and services.`;
}
