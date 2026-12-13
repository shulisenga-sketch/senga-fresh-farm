# SENGA FRESH FARM

**Fresh from Our Farms, Straight to You.**

A complete agricultural commerce and business-management platform for SENGA FRESH FARM — a retail and wholesale produce and livestock business based in Chamwino, Dodoma, Tanzania.

The system includes a bilingual public storefront (English and Kiswahili), a secure administration workspace, order tracking, inventory and livestock records, expense reporting, and deployment tooling for GitHub, Render and Railway MySQL.

---

## Contents

- [Feature overview](#feature-overview)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Environment variables](#environment-variables)
- [Testing](#testing)
- [Pricing and order rules](#pricing-and-order-rules)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Content and data policy](#content-and-data-policy)

---

## Feature overview

### Public storefront

- Bilingual English / Kiswahili interface with English as the default.
- Home page driven by live products, categories, settings and published testimonials.
- Product catalogue with search, category and product-type filters, sorting and pagination.
- Product detail pages with retail and wholesale pricing, minimum wholesale quantities, stock availability and related products.
- Cart drawer and cart page with quantity controls, live totals and WhatsApp follow-up.
- Guest checkout with server-side price recalculation, delivery options and clear confirmation.
- Order success page, order reference storage and public order tracking by reference and phone.
- Contact form stored in the admin inbox, plus click-to-call, WhatsApp and Google Maps links.
- Privacy notice, 404 page, SEO metadata, Open Graph tags, structured data and an XML sitemap.

### Administration

- JWT authentication with bcrypt password hashing and role-based access.
- Dashboard with real sales, orders, status, category and product charts.
- Order management: website, WhatsApp and manual orders; status history; tracking notes; stock-aware cancellation.
- Product and category management with image uploads, multilingual fields, produce/livestock attributes and soft deletes.
- Inventory: stock adjustments, stock movement history, low-stock visibility and individual livestock records.
- Customer directory with order history, call and WhatsApp shortcuts.
- Expenses and profit reporting with PDF export.
- Testimonial moderation (only published entries appear publicly).
- Contact-message inbox with read state.
- Business settings: contact details, delivery, currency, social links, About page content and branding.
- Responsive layout for desktop, tablet and mobile.

### Engineering

- Go + Gin + GORM + MySQL 8 (InnoDB, `utf8mb4`).
- Decimal money and quantities end to end; server is the pricing authority.
- Transactional order creation with row locking, stock deduction and movement records.
- Input validation, parameterised queries, CORS allow-list, rate limiting, security headers and upload inspection.
- Soft deletes for business records, foreign keys and query indexes.
- Vitest unit tests and Go unit tests; GitHub Actions CI.
- Docker image, Render Blueprint, environment templates and operational documentation.

---

## Architecture

```text
Browser (React 18 + TypeScript + Vite + Tailwind)
        │  HTTPS JSON / multipart
        ▼
Go API (Gin + GORM) ── MySQL 8 (Railway) or local MySQL/MariaDB
        │
        └── Image storage: Cloudinary (production) or local /uploads (development)
```

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Recharts, jsPDF, Lucide icons.
- **Backend:** Go 1.23, Gin, GORM, JWT, bcrypt, shopspring/decimal.
- **Database:** MySQL 8+ (tested locally with XAMPP MariaDB 10.4 using MySQL-compatible SQL).
- **Hosting:** Render static site for the frontend, Render Docker web service for the API, Railway MySQL for the database.

---

## Project structure

```text
senga_fresh_farm/
├── backend/
│   ├── cmd/
│   │   ├── migrate/       # schema migration command
│   │   ├── seed/          # administrator + optional demo data
│   │   └── server/        # HTTP API entry point
│   ├── internal/
│   │   ├── config/        # environment configuration
│   │   ├── database/      # connection pool and migrations
│   │   ├── handlers/      # HTTP handlers
│   │   ├── middleware/    # auth, RBAC, security headers, rate limiting
│   │   ├── models/        # GORM models
│   │   ├── repositories/  # database queries
│   │   ├── routes/        # route tree
│   │   ├── services/      # business rules and validation
│   │   ├── storage/       # Cloudinary / local image storage
│   │   └── utils/         # responses, pagination, validation helpers
│   ├── uploads/           # local development uploads (git-ignored)
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── public/            # icons, illustrations, robots.txt, sitemap.xml
│   ├── scripts/           # build-time SEO generation
│   ├── src/
│   │   ├── components/    # layout, UI and admin primitives
│   │   ├── contexts/      # auth, cart, language, settings, toasts
│   │   ├── hooks/
│   │   ├── lib/           # API client, formatting, pricing helpers, tests
│   │   ├── pages/         # public and admin screens
│   │   └── types/
│   ├── .env.example
│   └── vite.config.ts
├── docs/                  # API, database and deployment guides
├── render.yaml
└── .github/workflows/ci.yml
```

---

## Local development

### Prerequisites

- Go 1.23+
- Node.js 20+
- MySQL 8+ **or** XAMPP/MariaDB for local verification

### 1. Database

Create an empty database:

```sql
CREATE DATABASE senga_fresh_farm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 2. Backend

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env: set DB credentials, a JWT_SECRET of at least 32 characters,
# and the initial administrator email/password.

go run ./cmd/migrate     # create tables and indexes
go run ./cmd/seed        # create the administrator; demo data is opt-in
go run ./cmd/server      # http://localhost:8080
```

Set `AUTO_MIGRATE=true` to apply migrations automatically when the server starts. In production, prefer running `cmd/migrate` as an explicit release step.

Health check: `GET http://localhost:8080/health`

### 3. Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev              # http://localhost:5173
```

During development Vite proxies `/api` and `/uploads` to `http://localhost:8080`, so `VITE_API_BASE_URL` can stay empty.

### 4. Administrator access

The seed command creates the account defined by `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Use those credentials at `/admin/login`.

Do not ship demo credentials. Before launch:

1. Set a unique administrator email and a strong password.
2. Run the seed command once.
3. Set `SEED_DEMO_DATA=false`.
4. Keep `JWT_SECRET` and `ADMIN_PASSWORD` only in the hosting provider's secret store.
5. Remove `backend/.env` from version control (it is git-ignored by default).

---

## Environment variables

### Backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_ENV` | Yes | `development` or `production`. Production enables release mode, HSTS and stricter logging. |
| `PORT` | No | API port; default `8080`. |
| `PUBLIC_BASE_URL` | Yes in production | Public API origin used for local image URLs. |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated frontend origins. |
| `TRUSTED_PROXIES` | In production | Proxy CIDRs allowed to supply client IPs. Use the host's proxy range, not `*`. |
| `JWT_SECRET` | Yes | At least 32 random characters. Rotating it signs everyone out. |
| `JWT_EXPIRY_HOURS` | No | Token lifetime; default `12`. |
| `DATABASE_URL` / `MYSQL_URL` | Optional | Single `mysql://user:pass@host:port/database` URL. Overrides `DB_*`. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Yes unless `DATABASE_URL` | Discrete database settings. |
| `DB_TLS` | No | MySQL driver TLS mode (`true`, `skip-verify`, `preferred`). |
| `AUTO_MIGRATE` | No | Apply migrations at startup. Default `false`. |
| `IMAGE_STORAGE_PROVIDER` | No | `local` or `cloudinary`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | With Cloudinary | Signed image upload credentials. |
| `IMAGE_STORAGE_FOLDER` | No | Cloudinary folder name. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seed only | Initial administrator. |
| `SEED_DEMO_DATA` | No | Seed sample catalogue data. Keep `false` in production. |

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Full API URL including `/api/v1`. Leave empty locally for the Vite proxy. |
| `VITE_SITE_URL` | Public storefront origin; used at build time for robots.txt and sitemap.xml. |

---

## Testing

```powershell
# Backend
cd backend
go test ./... -count=1
go vet ./...

# Frontend
cd frontend
npm test
npm run build
```

The suite covers server-side pricing and delivery rules, purchase-type validation, phone normalisation, slugs, order references, pagination, JWT handling, RBAC and security headers, plus frontend formatting, cart and API helpers.

For a manual acceptance pass:

1. Products → product detail → add retail and wholesale quantities → cart.
2. Checkout → submit → order success → copy reference → track order.
3. Sign in as administrator → open the order → advance status → verify tracking updates.
4. Cancel an order and confirm stock is returned and an inventory movement is recorded.
5. Record a manual/WhatsApp order and verify it appears in orders, customers and the dashboard.
6. Confirm low-stock warnings, contact messages, testimonials and settings persistence.

---

## Pricing and order rules

- All money and quantities use decimal values. The API serialises decimals as strings; the frontend parses them with `toNumber`.
- The server recalculates every line price, subtotal, delivery fee and total. Client totals are display-only.
- Retail price applies below the product's minimum wholesale quantity; wholesale price applies at or above it when wholesale is enabled.
- Duplicate product lines in one order are merged.
- An order may contain at most 50 line items; quantities must be positive.
- Website orders start as `pending`. Admin-created orders may start at any non-cancelled status.
- Status values: `pending`, `confirmed`, `processing`, `ready_for_delivery`, `delivered`, `cancelled`.
- Cancelling an order restores stock and records a `cancellation` movement. Product stock is deducted when an order is created.
- Delivery is quoted and confirmed by the team; no online payment gateway is included in this release.

---

## Deployment

Production target:

- **Frontend:** Render static site (`render.yaml`)
- **Backend:** Render Docker web service (`backend/Dockerfile`)
- **Database:** Railway MySQL 8
- **Images:** Cloudinary (Render's filesystem is ephemeral)

Short version:

1. Push the repository to GitHub.
2. Create a Railway MySQL service and copy its connection URL.
3. In Render, create a Blueprint from `render.yaml`.
4. Set `DATABASE_URL`, `PUBLIC_BASE_URL`, `CORS_ALLOWED_ORIGINS`, Cloudinary credentials, administrator credentials and the frontend API URL.
5. Run the migration and seed commands once against the production database.
6. Verify `/health`, the storefront, checkout and admin login.
7. Set `SEED_DEMO_DATA=false` and remove bootstrap credentials after the first administrator exists.

Full instructions, backup/restore commands, free-tier limitations and a launch checklist are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Documentation

- [`docs/API.md`](docs/API.md) — endpoints, request bodies, authentication and error format
- [`docs/DATABASE.md`](docs/DATABASE.md) — schema, relationships, decimal rules and operations
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Railway, Render, Docker, migrations, backups and launch checklist

---

## Content and data policy

This repository intentionally avoids invented business claims:

- No business email address, street address or map coordinates are hard-coded. Configure only verified details in **Admin → Business settings**.
- Seed catalogue images are **illustrative**, not photographs of the actual farm, and are labelled accordingly in the interface.
- Testimonials are empty until real customer feedback is recorded with permission.
- Livestock descriptions and statistics should only be added when they can be verified.
- Prices, stock levels and business details are managed from the admin workspace, not from source code.

The brand is **SENGA FRESH FARM**. The former “SENGA AGRO & LIVESTOCK” name is not used anywhere in the application.

---

© SENGA FRESH FARM · Chamwino, Dodoma, Tanzania · [+255 784 803 072](https://wa.me/255784803072)
