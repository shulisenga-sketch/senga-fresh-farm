export type Money = string | number;
export type Language = "en" | "sw";
export type PurchaseType = "retail" | "wholesale";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_delivery"
  | "delivered"
  | "cancelled";
export type DeliveryMethod = "delivery" | "pickup";

export interface Category {
  id: number;
  name: string;
  name_sw: string;
  slug: string;
  description: string;
  description_sw: string;
  image_url: string;
  is_active: boolean;
  sort_order: number;
  product_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id?: number;
  product_id?: number;
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface InventoryMovement {
  id: number;
  product_id: number;
  product?: Pick<Product, "id" | "name" | "unit" | "sku">;
  type: "sale" | "restock" | "adjustment" | "cancellation" | "manual_order";
  quantity_change: Money;
  quantity_before: Money;
  quantity_after: Money;
  reference: string;
  note: string;
  created_at: string;
}

export interface LivestockRecord {
  id: number;
  product_id: number;
  tag_number: string;
  breed: string;
  gender: string;
  age_months?: number | null;
  weight_kg?: Money | null;
  health_status: string;
  health_notes: string;
  price?: Money | null;
  status: "available" | "reserved" | "sold";
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  category?: Category;
  name: string;
  name_sw: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  description_sw: string;
  product_type: "produce" | "livestock";
  retail_price: Money;
  wholesale_price?: Money | null;
  wholesale_enabled: boolean;
  min_wholesale_qty: Money;
  unit: string;
  stock_quantity: Money;
  low_stock_threshold: Money;
  is_active: boolean;
  is_featured: boolean;
  breed?: string;
  age_months?: number | null;
  gender?: string;
  weight_kg?: Money | null;
  health_info?: string;
  harvest_info?: string;
  produce_type?: string;
  images: ProductImage[];
  livestock_records?: LivestockRecord[];
  primary_image: string;
  availability: "in_stock" | "low_stock" | "out_of_stock" | "unavailable";
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  key: string;
  product: Product;
  quantity: number;
  purchaseType: PurchaseType;
}

export interface BusinessSettings {
  id: number;
  business_name: string;
  tagline: string;
  description: string;
  about_story: string;
  mission: string;
  vision: string;
  core_values: string;
  logo_url: string;
  phone: string;
  whatsapp: string;
  email: string;
  location: string;
  address: string;
  google_maps_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  working_hours: string;
  delivery_info: string;
  delivery_fee: Money;
  free_delivery_minimum: Money;
  currency: string;
  default_language: Language;
  hero_image_url: string;
  about_image_url: string;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: number;
  customer_name: string;
  location: string;
  quote: string;
  quote_sw: string;
  rating: number;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  location: string;
  address: string;
  created_at: string;
  updated_at: string;
  orders?: Order[];
}

export interface OrderItem {
  id: number;
  order_id?: number;
  product_id: number;
  product_name: string;
  sku: string;
  unit: string;
  purchase_type: PurchaseType;
  quantity: Money;
  unit_price: Money;
  line_total: Money;
  created_at: string;
}

export interface OrderStatusHistory {
  id?: number;
  order_id?: number;
  status: OrderStatus;
  note: string;
  created_at: string;
}

export interface Order {
  id: number;
  reference: string;
  customer_id: number;
  customer: Customer;
  purchase_type: PurchaseType | "mixed";
  status: OrderStatus;
  source: "website" | "whatsapp" | "manual";
  subtotal: Money;
  delivery_fee: Money;
  total: Money;
  currency: string;
  delivery_method: DeliveryMethod;
  delivery_location: string;
  delivery_address: string;
  notes: string;
  internal_notes?: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  status_history?: OrderStatusHistory[];
}

export interface TrackingOrder {
  reference: string;
  created_at: string;
  updated_at: string;
  status: OrderStatus;
  purchase_type: PurchaseType | "mixed";
  subtotal: Money;
  delivery_fee: Money;
  total: Money;
  currency: string;
  delivery_method: DeliveryMethod;
  delivery_location: string;
  delivery_address: string;
  customer_name: string;
  customer_phone: string;
  items: OrderItem[];
  status_history: Array<Pick<OrderStatusHistory, "status" | "note" | "created_at">>;
}

export interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  role_id: number;
  role: { id: number; name: string; label: string };
  is_active: boolean;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseCategory {
  id: number;
  name: string;
  name_sw: string;
  slug: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: number;
  category_id: number;
  category?: ExpenseCategory;
  product_id?: number;
  product?: Pick<Product, "id" | "name" | "unit" | "sku">;
  title: string;
  description: string;
  amount: Money;
  quantity: Money;
  unit: string;
  vendor: string;
  payment_method: string;
  reference: string;
  receipt_url: string;
  expense_date: string;
  created_at: string;
  updated_at: string;
}

export interface ReportSummary {
  sales: Money;
  expenses: Money;
  net_profit: Money;
  expense_count: number;
  order_count: number;
  category_totals: Array<{ category_id: number; name: string; color: string; amount: Money }>;
  expense_trend: Array<{ date: string; amount: Money }>;
}

export interface Dashboard {
  total_products: number;
  total_categories: number;
  total_customers: number;
  total_orders: number;
  pending_orders: number;
  confirmed_orders: number;
  processing_orders: number;
  ready_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  low_stock_count: number;
  estimated_sales: Money;
  orders_today: number;
  status_distribution: Array<{ label: string; value: number }>;
  category_distribution: Array<{ label: string; value: number }>;
  order_trend: Array<{ date: string; orders: number; sales: Money }>;
  top_products: Array<{ name: string; quantity: Money; sales: Money }>;
  low_stock_products: Product[];
  recent_orders: Order[];
}

export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PageMeta;
  error?: { code: string };
}

export interface ContactMessage {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface CheckoutPayload {
  full_name: string;
  phone: string;
  email: string;
  delivery_location: string;
  delivery_address: string;
  delivery_method: DeliveryMethod;
  notes: string;
  items: Array<{
    product_id: number;
    quantity: number;
    purchase_type: PurchaseType;
  }>;
}

export interface AdminProductPayload {
  category_id: number;
  name: string;
  name_sw: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  description_sw: string;
  product_type: "produce" | "livestock";
  retail_price: number | string;
  wholesale_price?: number | string | null;
  wholesale_enabled: boolean;
  min_wholesale_qty: number | string;
  unit: string;
  stock_quantity: number | string;
  low_stock_threshold: number | string;
  is_active: boolean;
  is_featured: boolean;
  breed: string;
  age_months?: number | null;
  gender: string;
  weight_kg?: number | string | null;
  health_info: string;
  harvest_info: string;
  produce_type: string;
  images: Array<{
    image_url: string;
    alt_text: string;
    is_primary: boolean;
    sort_order: number;
  }>;
}
