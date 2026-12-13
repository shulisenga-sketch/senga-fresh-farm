# Deployment Guide

Production topology:

| Component | Host | Notes |
| --- | --- | --- |
| Storefront | Render Static Site | Built from `frontend/`, SPA rewrite to `index.html`. |
| API | Render Web Service (Docker) | `backend/Dockerfile`, health check `/health`. |
| Database | Railway MySQL 8 | Persistent managed database. |
| Images | Cloudinary | Required in production because Render's disk is ephemeral. |
| Source | GitHub | Drives Render auto-deploys and GitHub Actions CI. |

Render free web services sleep after inactivity, so the first request after a quiet period can take 30–60 seconds. Railway's free/trial allowance and Render's free plan have limits; review current provider pricing before launch.

---

## 1. Prepare the repository

```powershell
git init
git add .
git commit -m "Initial SENGA FRESH FARM platform"
git branch -M main
git remote add origin https://github.com/<your-account>/<repo>.git
git push -u origin main
```

Before pushing:

- Confirm `backend/.env` is not staged. Only `.env.example` files belong in Git.
- Confirm no administrator password, JWT secret or Cloudinary secret is in source.
- Run `go test ./...`, `go vet ./...`, `npm test` and `npm run build`.

The included GitHub Actions workflow runs these checks on every push and pull request.

---

## 2. Create the Railway MySQL database

1. Create a Railway project.
2. Add **MySQL**.
3. Open the MySQL service → **Variables** / **Connect**.
4. Copy the connection URL, for example:

```text
mysql://root:password@containers-us-west-1.railway.app:6543/railway
```

5. Keep this URL secret. It becomes `DATABASE_URL` on Render.

Railway's public connection may require TLS. The API supports `?tls=true` inside the URL or a separate `DB_TLS=true`.

### Create the schema and administrator

You can run migrations from your own machine against the Railway public URL:

```powershell
cd backend

$env:DATABASE_URL = "mysql://root:password@host:port/railway"
$env:DB_TLS = "true"                 # use skip-verify only if the provider requires it
$env:JWT_SECRET = "at-least-32-random-characters-for-local-command"
$env:ADMIN_NAME = "SENGA Administrator"
$env:ADMIN_EMAIL = "verified-owner@example.com"
$env:ADMIN_PASSWORD = "a-long-unique-password"
$env:SEED_DEMO_DATA = "false"

go run ./cmd/migrate
go run ./cmd/seed
```

`cmd/seed` is idempotent for the administrator: an existing email is kept and its password is only reset when `SEED_RESET_ADMIN_PASSWORD=true`.

Alternatively, set `AUTO_MIGRATE=true` for the first Render deploy, confirm `/health`, then set it back to `false`.

---

## 3. Deploy the API on Render

### Option A — Blueprint (recommended)

1. Push `render.yaml` to GitHub.
2. In Render: **New → Blueprint** and select the repository.
3. Render creates:
   - `senga-fresh-farm-api` (Docker web service)
   - `senga-fresh-farm-web` (static site)
4. Fill in every `sync: false` variable.

### Option B — manual web service

- **Environment:** Docker
- **Dockerfile path:** `backend/Dockerfile`
- **Docker context:** `backend`
- **Health check path:** `/health`
- **Instance:** free (or paid for always-on)

### Required API variables

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `DATABASE_URL` | Railway MySQL URL |
| `DB_TLS` | `true` if required by Railway public networking |
| `JWT_SECRET` | At least 32 random characters (Render can generate one) |
| `PUBLIC_BASE_URL` | `https://<api-service>.onrender.com` |
| `CORS_ALLOWED_ORIGINS` | `https://<frontend>.onrender.com` (comma-separate preview domains if needed) |
| `TRUSTED_PROXIES` | Render's proxy range; the Blueprint uses `0.0.0.0/0` because Render terminates TLS in front of the service |
| `AUTO_MIGRATE` | `false` after the initial migration |
| `IMAGE_STORAGE_PROVIDER` | `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | Cloudinary dashboard |
| `IMAGE_STORAGE_FOLDER` | `senga-fresh-farm` |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Only needed when running seed |
| `SEED_DEMO_DATA` | `false` |

Verify:

```bash
curl https://<api-service>.onrender.com/health
```

Expected: HTTP 200 with `"status":"ok"` and `"database":"ok"`.

> **Uploads:** Render's filesystem is ephemeral. Cloudinary is mandatory in production; otherwise uploaded images disappear on the next deploy.

---

## 4. Deploy the storefront on Render

### Option A — Blueprint

The `render.yaml` static service already contains the build command and SPA rewrite.

### Option B — manual static site

- **Build command:** `cd frontend && npm ci && npm run build`
- **Publish directory:** `frontend/dist`
- **Rewrite:** `/*` → `/index.html`

### Variables

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<api-service>.onrender.com/api/v1` |
| `VITE_SITE_URL` | `https://<frontend>.onrender.com` |

`VITE_SITE_URL` is used at build time to write the correct origins into `robots.txt` and `sitemap.xml`.

After deployment:

1. Open the storefront and confirm products load.
2. Open `/admin/login` and sign in.
3. Check the browser console for CORS or mixed-content errors.
4. Confirm the API's `CORS_ALLOWED_ORIGINS` exactly matches the storefront origin, including `https://` and no trailing slash.

---

## 5. Cloudinary setup

1. Create a Cloudinary account.
2. Open **Dashboard → Product Environment Credentials**.
3. Copy cloud name, API key and API secret into the Render API service.
4. Set `IMAGE_STORAGE_PROVIDER=cloudinary`.
5. Upload a product image from the admin product form and confirm the returned URL starts with `https://res.cloudinary.com/`.

The backend signs uploads server-side; the API secret is never sent to the browser.

---

## 6. Post-deploy verification

- [ ] `GET /health` returns 200 and database `ok`.
- [ ] Home page, About, Products, Product Detail, Contact and Privacy load.
- [ ] Language switcher toggles English/Kiswahili.
- [ ] Product images load over HTTPS.
- [ ] Add to cart → checkout → order success → tracking works.
- [ ] The order appears in **Admin → Orders**, and its customer appears in **Customers**.
- [ ] Advancing the status updates public tracking.
- [ ] Cancelling an order restores stock and writes an inventory movement.
- [ ] Manual/WhatsApp order can be recorded.
- [ ] Contact form submission appears in **Messages**.
- [ ] Settings save and reflect on the storefront.
- [ ] Testimonial unpublished entries do not appear publicly.
- [ ] Admin login fails with a wrong password and is rate-limited after repeated attempts.
- [ ] `robots.txt` and `sitemap.xml` contain the real domain.
- [ ] Backup plan for Railway MySQL is configured and tested.

---

## 7. Security checklist

- [ ] `JWT_SECRET` is unique, random and at least 32 characters.
- [ ] Administrator password is long, unique and stored only in the secret manager.
- [ ] `APP_ENV=production` (enables HSTS and release mode).
- [ ] `AUTO_MIGRATE=false` after the initial deploy.
- [ ] `SEED_DEMO_DATA=false`.
- [ ] `CORS_ALLOWED_ORIGINS` lists only the real storefront.
- [ ] `TRUSTED_PROXIES` is not the default local value.
- [ ] Database user is not `root` and has only the required grants.
- [ ] Cloudinary secret is set only on the API service.
- [ ] No `.env` file is committed.
- [ ] Remove bootstrap administrator variables after the account exists.
- [ ] Rotate secrets immediately if they were ever exposed in chat, logs or screenshots.
- [ ] Confirm the privacy notice matches how customer data is actually handled.

---

## 8. Backups and retention

Railway:

- Enable provider backups if available on the plan.
- Take a `mysqldump` before each release that includes a migration.
- Test restoring into a staging database.

```bash
mysqldump --single-transaction --routines --triggers \
  --default-character-set=utf8mb4 \
  -h <host> -P <port> -u <user> -p <database> > backup-$(date +%F).sql
```

Images live in Cloudinary; database backups contain their URLs, not the files. Keep Cloudinary assets available for as long as order history references them.

---

## 9. Updates and rollback

**Deploying an update**

1. Merge to `main`; CI must pass.
2. If the release includes schema changes, run `cmd/migrate` first (Render shell/job or from your machine against Railway).
3. Let Render deploy the API and static site.
4. Re-run the post-deploy verification list.

**Rolling back**

- Render keeps previous deploys: use **Rollback** on the service.
- Database changes are forward-only with GORM AutoMigrate. Restore a backup if a migration must be undone.
- Rotate `JWT_SECRET` only intentionally; it signs out all administrators.

**Free-tier behaviour**

- The Render API sleeps when idle; the first request can be slow.
- Free instances have limited CPU/RAM. Dashboard charts and reports are lightweight, but keep image files in Cloudinary rather than proxying them through the API.
- Railway may pause a database when allowance is exhausted. The `/health` endpoint will report `database: unavailable`.

---

## 10. Troubleshooting

| Problem | Check |
| --- | --- |
| Browser shows CORS error | `CORS_ALLOWED_ORIGINS` must exactly match the storefront origin; redeploy after changing it. |
| 401 immediately after login | Clock skew, expired token, or `JWT_SECRET` changed between requests. Sign in again. |
| `/health` returns 503 | Railway database paused, wrong `DATABASE_URL`, or TLS mode incorrect. |
| Images 404 after redeploy | Local storage was used; switch to Cloudinary and re-upload. |
| Static routes 404 on refresh | Missing SPA rewrite `/*` → `/index.html`. |
| Sitemap has placeholder domain | `VITE_SITE_URL` was not set during the frontend build. |
| Admin dashboard empty | Verify `/api/v1/admin/dashboard` returns data and the bearer token is valid. |
| Rate limiting blocks a demo | Wait for the window to expire or test from another network. |
