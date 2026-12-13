# Database Guide

SENGA FRESH FARM uses **MySQL 8+** with InnoDB, `utf8mb4` and `utf8mb4_unicode_ci`. The schema is created by GORM migrations and is compatible with managed MySQL services such as Railway and PlanetScale.

Local verification during development was performed on XAMPP MariaDB 10.4 using MySQL-compatible SQL. Production must use MySQL 8 or later.

---

## Design rules

- **Money and quantities** use `decimal(14,2)` (money) and `decimal(12,2)` (quantities). They are never stored as floats. Go uses `shopspring/decimal`; JSON serialises them as strings.
- **Primary keys** are unsigned auto-increment integers.
- **Foreign keys** protect category → product, customer → order, order → item/history, product → image/livestock/movement and user → role relationships. Deletes are restricted where history must survive.
- **Soft deletes** (`deleted_at`) are used for users, categories, products, testimonials and expenses. Order and inventory history is never hard-deleted through the API.
- **Timestamps** are stored in UTC; the API and UI format them for display.
- **Indexes** exist on slugs, SKUs, references, statuses, foreign keys and soft-delete columns.

---

## Tables

| Table | Purpose | Key relationships |
| --- | --- | --- |
| `roles` | Administrator/manager roles | 1 → many users |
| `users` | Administrator accounts with bcrypt hashes | role, created orders |
| `categories` | Product groups with English/Swahili copy | 1 → many products |
| `products` | Produce and livestock catalogue, retail/wholesale prices, stock | category, images, livestock records |
| `product_images` | Ordered product gallery | product |
| `customers` | Unique customers keyed by normalised phone | 1 → many orders |
| `orders` | Website, WhatsApp and manual orders with totals and delivery data | customer, items, status history |
| `order_items` | Immutable price/quantity snapshots taken at order time | order, product |
| `order_status_history` | Audit trail of status changes and notes | order, optional user |
| `inventory_movements` | Every stock change: sale, restock, adjustment, cancellation, manual order | product, optional order/user |
| `livestock_records` | Individual animals linked to a livestock product | product |
| `business_settings` | Single editable business profile and storefront defaults | — |
| `testimonials` | Moderated customer feedback | — |
| `expense_categories` | Grouping for farm costs | 1 → many expenses |
| `expenses` | Farm costs with optional product link and receipt URL | category, optional product |
| `contact_messages` | Public contact-form enquiries | — |

### Product pricing fields

| Field | Meaning |
| --- | --- |
| `retail_price` | Unit price for retail quantities. |
| `wholesale_price` | Unit price once the quantity reaches `min_wholesale_qty`; nullable. |
| `wholesale_enabled` | Whether wholesale pricing is offered. |
| `min_wholesale_qty` | Minimum quantity for the wholesale price. |
| `stock_quantity` | Current sellable stock; deducted inside the order transaction. |
| `low_stock_threshold` | Dashboard/inventory warning threshold; `0` disables the warning. |

### Order snapshots

`order_items` stores `product_name`, `sku`, `unit`, `purchase_type`, `quantity`, `unit_price` and `line_total` at the moment of ordering. Later product edits never rewrite historical orders.

### Inventory movement types

| Type | Created when |
| --- | --- |
| `sale` | A website or manual order is created. |
| `restock` | An administrator records a positive adjustment. |
| `adjustment` | An administrator records any other stock correction. |
| `cancellation` | An order is cancelled; stock is returned. |
| `manual_order` | A manual/WhatsApp order is created (where applicable). |

---

## Migration

```powershell
cd backend
go run ./cmd/migrate
```

Or start the server with `AUTO_MIGRATE=true` to migrate automatically. In production, run the migration command as an explicit release step and keep `AUTO_MIGRATE=false` so a bad deploy cannot alter the schema unattended.

The migration command is idempotent and uses:

```sql
ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
```

### Creating the database

```sql
CREATE DATABASE senga_fresh_farm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Create a dedicated application user rather than using `root` in production:

```sql
CREATE USER 'senga_app'@'%' IDENTIFIED BY 'use-a-long-random-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON senga_fresh_farm.* TO 'senga_app'@'%';
FLUSH PRIVILEGES;
```

---

## Seeding

```powershell
cd backend
go run ./cmd/seed
```

The seed command:

- Creates the `admin` and `manager` roles.
- Creates the initial administrator from `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Creates default business settings and expense categories.
- Adds demo catalogue data only when `SEED_DEMO_DATA=true`.

Demo images are illustrative and must remain labelled as such. Do not enable demo data on a live business database.

---

## Transaction and concurrency behaviour

Order creation runs in a single database transaction:

1. Validate input and merge duplicate product lines.
2. Lock the referenced product rows with `SELECT ... FOR UPDATE`.
3. Validate active status, stock and wholesale minimums.
4. Recalculate unit prices, line totals, subtotal and total on the server.
5. Upsert the customer by normalised phone number.
6. Create the order, item snapshots and initial status history.
7. Deduct stock and insert inventory movements.
8. Commit, or roll back everything on any error.

Cancellation runs in a transaction, restores stock and writes a `cancellation` movement. Status transitions are validated against the allowed status list.

---

## Backup and restore

### Local / self-managed MySQL

```powershell
# Backup (schema + data)
& "C:\xampp\mysql\bin\mysqldump.exe" -u root -p `
  --single-transaction --routines --triggers --default-character-set=utf8mb4 `
  senga_fresh_farm > "backup-senga-$(Get-Date -Format yyyyMMdd-HHmmss).sql"

# Restore into an empty database
& "C:\xampp\mysql\bin\mysql.exe" -u root -p senga_fresh_farm < backup-senga-20260101-120000.sql
```

Use `--single-transaction` with InnoDB for a consistent snapshot without locking the shop.

### Railway MySQL

- Use the Railway dashboard's **Backups** feature for scheduled snapshots where the plan supports it.
- As an additional off-platform copy, run `mysqldump` against the public connection URL:

```bash
mysqldump --single-transaction --routines --triggers \
  --default-character-set=utf8mb4 \
  -h <host> -P <port> -u <user> -p <database> > backup.sql
```

- Store backups encrypted and outside the repository.
- Test a restore into a scratch database before relying on the backup.

### Uploaded images

Render's filesystem is ephemeral. Production image uploads must use Cloudinary (or another external store). Back up Cloudinary assets according to the account plan; the database only stores URLs.

---

## Operational checks

```sql
-- Table sizes
SELECT table_name, table_rows, ROUND(data_length/1024/1024, 2) AS data_mb,
       ROUND(index_length/1024/1024, 2) AS index_mb
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY data_length DESC;

-- Orders created per day
SELECT DATE(created_at) AS day, COUNT(*) AS orders, SUM(total) AS sales
FROM orders
GROUP BY day
ORDER BY day DESC
LIMIT 14;

-- Stock that needs attention
SELECT id, name, stock_quantity, low_stock_threshold
FROM products
WHERE deleted_at IS NULL AND is_active = 1
  AND low_stock_threshold > 0
  AND stock_quantity <= low_stock_threshold
ORDER BY stock_quantity ASC;
```

### Capacity notes

- Decimal columns and foreign keys keep reporting accurate but require slightly more storage than floats; this is intentional.
- Order history grows with sales. Archive only through a documented, tested process; never delete order items that are needed for receipts or reconciliation.
- Contact messages and inventory movements should be retained for audit purposes unless the business sets a retention policy.

---

## Common issues

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Access denied for user` | Wrong `DB_*` or `DATABASE_URL` credentials | Re-copy the Railway connection URL; URL-encode special characters in passwords. |
| `Unknown collation` | MySQL/MariaDB too old | Use MySQL 8+; the schema expects `utf8mb4_unicode_ci`. |
| `Error 1452` foreign key failure | Referencing a missing category/product/order | Refresh the page and resubmit; check that the parent record was not deleted. |
| Prices differ from the storefront | Client cache is stale | The server recalculates on every order; refresh products/settings. |
| Images disappear after redeploy | Local storage on an ephemeral host | Set `IMAGE_STORAGE_PROVIDER=cloudinary` and configure credentials. |
| `JWT_SECRET is required` | Missing or too-short secret | Set at least 32 random characters. |
