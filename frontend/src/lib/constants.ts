import type { BusinessSettings } from "@/types";

export const APP_NAME = "SENGA FRESH FARM";
export const WHATSAPP_NUMBER = "255784803072";
export const PHONE_NUMBER = "+255784803072";
export const DEFAULT_PRODUCT_IMAGE = "/placeholder.svg";
export const DEFAULT_CATEGORY_IMAGES = {
  vegetables: "/images/fresh-vegetables.svg",
  cattle: "/images/cattle.svg",
  goats: "/images/goats.svg",
  poultry: "/images/poultry.svg",
};

export const DEFAULT_SETTINGS: BusinessSettings = {
  id: 0,
  business_name: "SENGA FRESH FARM",
  tagline: "Fresh from Our Farms, Straight to You.",
  description:
    "SENGA FRESH FARM is an agricultural and livestock business in Chamwino, Dodoma, Tanzania, supplying fresh vegetables, cattle, goats and poultry.",
  about_story:
    "SENGA FRESH FARM works with the land and with livestock to bring dependable, farm-fresh quality to households, food vendors and wholesale buyers in Dodoma and beyond. Every order is handled personally by our team, from the field to the point of collection or delivery.",
  mission:
    "To supply fresh vegetables and quality livestock while building lasting relationships with our customers through honest service, fair prices and dependable availability.",
  vision:
    "To grow into a trusted agricultural brand from Chamwino, Dodoma, known for quality produce, healthy livestock and excellent customer care.",
  core_values:
    "Integrity · Quality · Care for animals and land · Customer focus · Community",
  logo_url: "/logo.svg",
  phone: "+255784803072",
  whatsapp: "+255784803072",
  email: "",
  location: "Chamwino, Dodoma, Tanzania",
  address: "",
  google_maps_url:
    "https://www.google.com/maps/search/?api=1&query=Chamwino%2C%20Dodoma%2C%20Tanzania",
  facebook_url: "",
  instagram_url: "",
  tiktok_url: "",
  working_hours: "Monday – Saturday, 7:00 AM – 6:00 PM (editable)",
  delivery_info:
    "Delivery and collection options are confirmed with every order. Delivery charges, where applicable, are agreed with our team before dispatch.",
  delivery_fee: 0,
  free_delivery_minimum: 0,
  currency: "TZS",
  default_language: "en",
  hero_image_url: DEFAULT_CATEGORY_IMAGES.vegetables,
  about_image_url: "/images/farm-life.svg",
  created_at: "",
  updated_at: "",
};
