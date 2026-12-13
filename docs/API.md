# API Reference

Base URL (local): `http://localhost:8080/api/v1`

All requests and responses are JSON unless a file is being uploaded. Money and quantity decimals are serialised as **strings** to avoid floating-point loss, for example `"12500.00"`.

---

## Conventions

### Success envelope

```json
{
  "success": true,
  "message": "Products retrieved successfully.",
  "data": []
}
```

Paginated endpoints add `meta`:

```json
{
  "success": true,
  "message": "Orders retrieved successfully.",
  "data": [],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 42,
    "total_pages": 3
  }
}
```

### Error envelope

```json
{
  "success": false,
  "message": "Please check the submitted information and try again.",
  "error": { "code": "validation_error" }
}
```

Common codes: `validation_error` (422), `unauthorized` (401), `invalid_token` (401), `forbidden` (403), `not_found` (404), `conflict` (409), `rate_limited` (429), `request_failed` (400).

### Authentication

Administrator endpoints require a bearer token:

```http
Authorization: Bearer <jwt>
```

Tokens are obtained from `POST /admin/auth/login` and expire after `JWT_EXPIRY_HOURS` (default 12 hours).

### Rate limits

| Scope | Limit |
| --- | --- |
| General public API | 300 requests / minute / IP |
| Login | 10 attempts / 15 minutes / IP |
| Order creation and estimates | 20 / hour / IP |
| Order tracking | 40 / 15 minutes / IP |
| Contact form | 10 / hour / IP |

Rate-limit headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`. A `429` response also includes `Retry-After`.

---

## Health

### `GET /health`

Not under `/api/v1`. Checks the process and a live MySQL ping.

```json
{
  "status": "ok",
  "service": "senga-fresh-farm-api",
  "database": "ok",
  "uptime_seconds": 3600,
  "time": "2026-01-01T12:00:00Z"
}
```

Returns `503` with `"status": "degraded"` when the database is unreachable.

---

## Public storefront

### `GET /products`

Query parameters:

| Parameter | Values | Notes |
| --- | --- | --- |
| `search` | text | Matches English/Swahili names and descriptions. |
| `category` | category slug | Filter by category. |
| `type` | `produce`, `livestock` | Filter by product type. |
| `sort` | `featured`, `newest`, `price_asc`, `price_desc`, `name` | Default `featured`. |
| `in_stock` | `true` | Only products with stock. |
| `page` | integer | Default `1`. |
| `per_page` | integer | Default `12`, capped by the server. |

Response `data` is an array of product objects with category, images, computed retail/wholesale fields and availability.

### `GET /products/:id`

`:id` accepts a numeric ID or slug. Returns one public product. `404` when inactive or missing.

### `GET /products/:id/animals`

Returns individual livestock records linked to a product, when available.

### `GET /featured-products?limit=6`

Featured, active products. `limit` defaults to 6 and is capped by the server.

### `GET /categories`

Active categories with product counts and `meta`.

### `GET /settings/public`

Public business settings: brand, contact, location, working hours, social links, delivery defaults, About page content and hero/logo image URLs.

### `GET /testimonials`

Published testimonials only, ordered for display.

### `POST /orders/estimate`

Calculates an authoritative cart estimate without creating an order.

```json
{
  "delivery_method": "delivery",
  "items": [
    { "product_id": 1, "quantity": "2", "purchase_type": "retail" }
  ]
}
```

### `POST /orders`

Creates a website order. The server validates stock and minimum quantities, recalculates all prices, upserts the customer by phone, deducts stock, writes inventory movements and returns a tracking object.

```json
{
  "full_name": "Amina Mwakyusa",
  "phone": "+255 712 345 678",
  "email": "amina@example.com",
  "delivery_location": "Chamwino, Dodoma",
  "delivery_address": "Near Chamwino market",
  "delivery_method": "delivery",
  "notes": "Please call before delivery.",
  "items": [
    { "product_id": 1, "quantity": "3", "purchase_type": "retail" },
    { "product_id": 2, "quantity": "10", "purchase_type": "wholesale" }
  ]
}
```

Delivery methods: `delivery`, `pickup`. Purchase types: `retail`, `wholesale`. An order-level `mixed` type is derived automatically.

Response: `201` with `reference`, `status`, totals, customer snapshot, items and `status_history`.

### `POST /orders/track`

Public tracking requires both values.

```json
{
  "reference": "SFF-2026-000123",
  "phone": "+255712345678"
}
```

Response contains the order summary, items and status history. Use the same phone number entered at checkout.

### `POST /contact`

```json
{
  "full_name": "John M.",
  "phone": "+255784803072",
  "email": "optional@example.com",
  "message": "I would like a quote for 50 kg of tomatoes."
}
```

Messages appear in **Admin → Messages**. `201` on success.

---

## Administrator authentication

### `POST /admin/auth/login`

```json
{ "email": "admin@example.com", "password": "your-password" }
```

Response data:

```json
{
  "token": "<jwt>",
  "expires_at": "2026-01-02T00:00:00Z",
  "user": { "id": 1, "full_name": "SENGA Administrator", "email": "admin@example.com", "role": { "name": "admin" } }
}
```

### `GET /admin/auth/me`

Returns the signed-in administrator and role.

### `POST /admin/auth/logout`

Acknowledges logout. The client discards the token; JWTs are stateless.

---

## Administrator resources

All routes below require a bearer token for an `admin` or `manager` user.

### Dashboard

- `GET /admin/dashboard` — sales, orders today, pending count, customers, products, categories, status distribution, category distribution, 14-day trend, top products, low stock and recent orders.

### Orders

- `GET /admin/orders` — filters: `page`, `per_page`, `status`, `source`, `search`, `from`, `to`.
- `GET /admin/orders/:id` — full order with customer, items and history.
- `POST /admin/orders` — manual or WhatsApp order.

```json
{
  "source": "whatsapp",
  "status": "confirmed",
  "delivery_fee": "0",
  "full_name": "Customer name",
  "phone": "+255784803072",
  "delivery_location": "Dodoma",
  "delivery_method": "delivery",
  "items": [{ "product_id": 1, "quantity": "5", "purchase_type": "retail" }]
}
```

`source` must be `whatsapp` or `manual`. `status` cannot be `cancelled` at creation.

- `PUT /admin/orders/:id/status`

```json
{ "status": "processing", "note": "Confirmed with the customer by phone." }
```

- `PUT /admin/orders/:id/notes`

```json
{ "notes": "Customer will collect on Saturday." }
```

Cancelling restores stock and records a movement. Other status changes append to status history.

### Products

- `GET /admin/products` — includes inactive products; supports `page`, `per_page`, `search`, `category`, `type`, `active`.
- `GET /admin/products/:id`
- `POST /admin/products`
- `PUT /admin/products/:id`
- `DELETE /admin/products/:id` — soft delete.

Representative body:

```json
{
  "category_id": 1,
  "name": "Fresh Tomatoes",
  "name_sw": "Nyanya Mbichi",
  "slug": "fresh-tomatoes",
  "sku": "VEG-TOM-001",
  "short_description": "Firm, ripe tomatoes.",
  "description": "Fresh tomatoes from our network of farms.",
  "description_sw": "Nyanya mbichi kutoka mashamba yetu.",
  "product_type": "produce",
  "retail_price": "2500",
  "wholesale_price": "2000",
  "wholesale_enabled": true,
  "min_wholesale_qty": "20",
  "unit": "kg",
  "stock_quantity": "120",
  "low_stock_threshold": "15",
  "is_active": true,
  "is_featured": true,
  "produce_type": "vegetable",
  "images": [
    { "image_url": "https://res.cloudinary.com/.../tomatoes.jpg", "alt_text": "Fresh tomatoes", "is_primary": true, "sort_order": 0 }
  ]
}
```

Livestock products additionally support `breed`, `age_months`, `gender`, `weight_kg`, `health_info` and `harvest_info`.

### Categories

- `GET`, `POST /admin/categories`
- `PUT`, `DELETE /admin/categories/:id` — soft delete; products keep their historical category reference.

```json
{
  "name": "Fresh Vegetables",
  "name_sw": "Mboga Mbichi",
  "slug": "fresh-vegetables",
  "description": "Seasonal vegetables.",
  "description_sw": "Mboga za msimu.",
  "image_url": "/images/fresh-vegetables.svg",
  "is_active": true,
  "sort_order": 1
}
```

### Customers

- `GET /admin/customers` — `search`, `page`, `per_page`; returns order counts.
- `GET /admin/customers/:id` — profile with full order history.

### Inventory and livestock

- `GET /admin/inventory` — stock rows, low-stock filter, totals.
- `POST /admin/inventory/adjustments`

```json
{ "product_id": 1, "quantity_change": "-5", "note": "Spoilage recorded during sorting." }
```

- `GET /admin/inventory/movements` — filters `product_id`, `type`, `from`, `to`, paginated.
- `GET`, `POST /admin/livestock`
- `PUT`, `DELETE /admin/livestock/:id`

Livestock records support a unique tag number, breed, gender, age, weight, health status, health notes, optional price and availability status.

### Expenses and reports

- `GET`, `POST /admin/expense-categories`
- `GET`, `POST /admin/expenses`
- `DELETE /admin/expenses/:id`
- `GET /admin/reports` — date-ranged revenue, expenses and profit summary with category breakdowns.

Expense dates use `YYYY-MM-DD`. Amounts are positive decimals.

### Testimonials

- `GET`, `POST /admin/testimonials`
- `PUT`, `DELETE /admin/testimonials/:id`

Only records with `is_published: true` appear on the storefront.

```json
{
  "customer_name": "Verified customer name",
  "location": "Dodoma",
  "quote": "Customer feedback shared with permission.",
  "quote_sw": "Maoni yaliyotolewa kwa idhini.",
  "rating": 5,
  "is_published": true,
  "sort_order": 0
}
```

### Contact messages

- `GET /admin/contact-messages` — newest first; filter by read state.
- `PUT /admin/contact-messages/:id/read` — marks an enquiry as read.

### Settings

- `GET /admin/settings`
- `PUT /admin/settings`

Accepts the full settings object. Image fields (`logo_url`, `hero_image_url`, `about_image_url`) allow an absolute `http(s)` URL or a site-relative path starting with `/`. Social and map links require absolute URLs. Unknown or unverified business details should be left empty rather than invented.

### Image upload

`POST /admin/uploads` — `multipart/form-data` with field `image` (or `file`).

- Maximum 5 MB.
- Allowed content: JPEG, PNG, WEBP, GIF (verified by file signature, not just extension).
- Returns `{ "url": "...", "file_name": "..." }`.
- In production configure Cloudinary; local uploads are lost when the Render instance restarts.

---

## Frontend integration notes

- Axios base URL: `VITE_API_BASE_URL` or `/api/v1`.
- A `401` on any admin endpoint clears the stored token and redirects to `/admin/login`.
- Decimal strings should be parsed with the shared `toNumber` helper before doing arithmetic or formatting.
- The public last order is cached in `localStorage` under `sff_last_order` for the success page.
- The order status labels and colours are centralised in `frontend/src/lib/format.ts`.
