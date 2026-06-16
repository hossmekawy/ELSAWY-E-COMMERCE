# Performance Test Report — Mohamed Elsawy E-Commerce
**Site:** https://mohamedelsawy.com
**Date:** 2026-06-11
**Stack:** Django REST Framework (Gunicorn, port 8088) + Next.js 14 (port 3008) + PostgreSQL + Cloudinary, served via Nginx

---

## 1. Executive Summary

The site is generally **fast at the current traffic/data scale** (94 products): pages load in 50–200ms and API responses return in 40–90ms. However, several issues were found that will hurt performance and reliability as traffic and catalog size grow, and one issue is a **production configuration risk**. The most impactful fix is enabling Cloudinary/Next.js image optimization, which can cut product image weight by **~90%**.

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

---

## 2. Test Methodology

- **Frontend page load** — `curl` timing (TTFB + full download) against the live production site for key storefront pages.
- **API response time** — `curl` timing against key REST endpoints.
- **Load test** — Apache Bench (`ab`), 30–50 requests at concurrency 5–10, against homepage, product list, and product detail.
- **Database query analysis** — Django `CaptureQueriesContext` run against the production settings (`config.settings.prod`) to count SQL queries per request and detect N+1 patterns and ORM warnings.
- **Static assets** — inspected `.next/static/chunks` for JS bundle sizes, and `next.config.mjs` / image components for image-optimization configuration.
- **Headers** — inspected `Cache-Control`, `Content-Encoding` (gzip), and security headers via `curl -I`.

---

## 3. Results

### 3.1 Frontend page load (production, cached)

| Page | Time | Size |
|---|---|---|
| `/` (home) | ~0.05–0.11s | 477 KB |
| `/products` | ~0.06s | 453 KB |
| `/categories` | ~0.14s | 453 KB |
| `/cart` | ~0.20s | 453 KB |
| `/about` | ~0.05s | 453 KB |
| `/services` | ~0.05s | 455 KB |
| `/contact` | ~0.08s | 457 KB |
| `/quote` | ~0.06s | 456 KB |
| `/products/<slug>` (SSR detail) | ~0.05–0.08s | – |

`x-nextjs-cache: HIT` and `Cache-Control: s-maxage=300, stale-while-revalidate` are present on the homepage — Next.js full-route caching is working correctly. Gzip compression is active (`Content-Encoding: gzip`) on both pages and API responses.

### 3.2 API response time & query count

| Endpoint | Time | SQL queries | Notes |
|---|---|---|---|
| `/api/v1/products/` | ~0.06–0.09s | 3 | OK (uses `select_related`/`prefetch_related`) |
| `/api/v1/products/<slug>/` | ~0.05s | 3 | OK |
| `/api/v1/categories/` | ~0.05s | 3 | OK |
| `/api/v1/cms/banners/` | ~0.04s | 2 | OK |
| `/api/v1/spare-parts/` | – | 1 | ⚠️ `UnorderedObjectListWarning` (see Issue #3) |
| `/api/v1/search/?q=...` | – | 3 | OK |

### 3.3 Load test (Apache Bench)

| Endpoint | Concurrency | Requests/sec | Avg time/request |
|---|---|---|---|
| `/` (home) | 5 | 36.1 | 138 ms |
| `/api/v1/products/` | 10 | 46.9 | 213 ms |
| `/api/v1/products/<slug>/` | 5 | 56.0 | 89 ms |

No failed requests in any test. These numbers are healthy for a 3-worker Gunicorn setup at this catalog size, but they will degrade once product/order volume grows — see recommendations.

### 3.4 JS bundle sizes (storefront)

Largest chunks in `.next/static/chunks/`:

| Chunk | Size | Content |
|---|---|---|
| `2170a4aa-*.js` | 404 KB | `xlsx` (SheetJS) — **only used on `/admin/shipping`**, already code-split correctly, not loaded on storefront pages |
| `fd9d1056-*.js` | 172 KB | shared vendor |
| `framework-*.js` | 140 KB | React/Next framework runtime |
| `main-*.js` | 116 KB | app bootstrap |

Bundle splitting is already reasonable; no action needed here.

---

## 4. Issues Found & Recommended Fixes

### 🔴 Issue #1 (Critical) — `DEBUG=True` in production `.env`

**File:** `backend/.env`
```
DEBUG=True
```

**Problem:** The production backend is running with Django's debug mode enabled. This:
- Disables template/static caching optimizations.
- Returns full Python tracebacks (with source code, settings, and environment variables) on any server error — a serious **information-disclosure security risk**, not just a performance issue.
- Keeps a growing list of all SQL queries in memory per request (`connection.queries`), increasing memory usage under load.

**Solution:**
1. Set `DEBUG=False` in `backend/.env`.
2. Confirm Gunicorn is started with `DJANGO_SETTINGS_MODULE=config.settings.prod` (it already loads `prod.py`, which sets `DEBUG = False`, but the `.env` value of `DEBUG=True` overrides it via `config('DEBUG', ...)` in `base.py` if `prod.py` doesn't re-pin it — verify by checking the effective setting after the change).
3. Restart the Gunicorn service after the change (`systemctl restart` or equivalent).
4. Double check `ALLOWED_HOSTS` still contains `mohamedelsawy.com` after switching (it does).

---

### 🟠 Issue #2 (High) — Product images are not optimized (`unoptimized` on `next/image`)

**Files:** 28 frontend files, 45 occurrences (e.g. `components/store/ProductCard.tsx`, `BannerSlider.tsx`, `CategoryCard.tsx`, product detail page, cart, checkout, etc.)

**Problem:** Every `<Image>` component uses the `unoptimized` prop, which **disables Next.js image optimization entirely**. Product photos are served straight from Cloudinary at their original upload resolution.

Measured impact on a real product image:
| Version | Size |
|---|---|
| Original (current, served to browser) | **100.8 KB** |
| With `f_auto,q_auto,w_400` (Cloudinary transform) | **9.7 KB** |

That is a **~90% reduction per image**. With multiple product images per page (product grid, sliders, cart, etc.), this is the single biggest opportunity to improve load time and mobile data usage (directly improves LCP — Largest Contentful Paint).

**Solution (pick one):**
- **Option A (recommended, minimal code change):** Remove the `unoptimized` prop from storefront-facing `<Image>` components (ProductCard, BannerSlider, CategoryCard, product detail gallery, cart, checkout). Since `next.config.mjs` already whitelists `res.cloudinary.com` and `**.cloudinary.com` in `images.remotePatterns`, Next.js's built-in image optimizer will automatically resize/convert (`webp`/`avif`) and cache these images.
- **Option B (best long-term, less server load):** Build a small custom Cloudinary loader (`next.config.mjs` → `images.loader: 'custom'`) that appends `f_auto,q_auto,w_<size>` to Cloudinary URLs directly, so Cloudinary's CDN does the resizing instead of the Next.js server. This avoids extra load on the Next.js server entirely.
- Keep `unoptimized` only for purely admin-facing previews/uploads where exact original bytes matter (e.g., `CloudinaryUploadZone`, `LogoUpload` previews) if desired.

---

### 🟡 Issue #3 (Medium) — `SparePart` model has no default ordering → pagination warning

**File:** `backend/apps/spare_parts/models.py`

**Problem:** Calling `/api/v1/spare-parts/` triggers:
```
UnorderedObjectListWarning: Pagination may yield inconsistent results with an unordered object_list: <class 'apps.spare_parts.models.SparePart'> QuerySet.
```
Without a defined `ordering`, PostgreSQL may return rows in different order between page requests. This means a user paging through spare parts can **see duplicate items on one page and miss items on another** (data consistency bug, not just a warning).

**Solution:** Add a default ordering to the model's `Meta`, e.g.:
```python
class Meta:
    verbose_name = 'قطعة غيار'
    verbose_name_plural = 'قطع الغيار'
    ordering = ['name_ar']   # or ['-id'] / ['sku'], whichever matches business needs
```
Then run `python manage.py makemigrations && python manage.py migrate` (an `ordering`-only change does not require a DB migration, but Django will still want to record it — `makemigrations` will create a no-op migration which is safe to apply).

---

### 🟡 Issue #4 (Medium) — N+1 queries on "My Orders" / order detail

**File:** `backend/apps/orders/views.py` (lines ~365, ~373) and `apps/orders/serializers.py` (`OrderItemSerializer`)

**Problem:** `OrderItemSerializer` reads `product.name_ar` and `product.main_image` for every order item. But:
- `MyOrdersView.get_queryset()` only does `prefetch_related('items')` — **not** `'items__product'`.
- `OrderDetailView.get_queryset()` doesn't prefetch `items` at all.

Result: for a customer with N past orders containing M items total, the "My Orders" page issues **1 extra query per order item** to fetch the related product. This is fine today with low order volume, but will scale poorly as customers accumulate order history.

**Solution:**
```python
class MyOrdersView(generics.ListAPIView):
    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items__product')

class OrderDetailView(generics.RetrieveAPIView):
    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items__product')
```

---

### 🟢 Issue #5 (Low) — No `Cache-Control` headers on API responses

**Problem:** Endpoints like `/api/v1/categories/`, `/api/v1/cms/banners/`, and `/api/v1/products/` (catalog data that changes infrequently) are served with no caching headers, so every page view hits Gunicorn + PostgreSQL even though the data is mostly static between admin edits.

**Solution:**
- Add HTTP caching (e.g., `@method_decorator(cache_page(60 * 5))` on list views for categories/banners/featured products), or
- Use Django's per-view cache or `django-cacheops`/Redis for hot read-only endpoints.
- Alternatively, since the Next.js frontend already does ISR/route caching (`s-maxage=300`), and most storefront pages are server-rendered from these APIs, this is a "nice to have" rather than urgent at current scale — but becomes important once traffic increases or admin-facing pages start hitting these same endpoints frequently.

---

### 🟢 Issue #6 (Low) — `CONN_MAX_AGE` not set for the database connection

**File:** `backend/config/settings/base.py` (`DATABASES`)

**Problem:** Django opens and closes a new PostgreSQL connection on every request by default (`CONN_MAX_AGE` not set = 0). This adds small but real per-request overhead.

**Solution:** Add `'CONN_MAX_AGE': 60` (or higher) to the `default` database config to enable persistent connections across requests within a Gunicorn worker.

---

## 5. Priority Action Plan

| # | Action | Effort | Impact |
|---|---|---|---|
| 1 | Set `DEBUG=False` in production `.env` and restart Gunicorn | 5 min | Security + minor perf |
| 2 | Remove `unoptimized` from storefront product/banner images, verify Cloudinary remote patterns work | 1–2 hrs | **Largest perf win** (~90% smaller images) |
| 3 | Add `ordering` to `SparePart` model + migration | 10 min | Fixes pagination data bug |
| 4 | Add `prefetch_related('items__product')` to order views | 10 min | Prevents future N+1 scaling issue |
| 5 | Add `CONN_MAX_AGE` to DB config | 5 min | Minor latency improvement |
| 6 | Add cache headers to mostly-static catalog endpoints | 1–2 hrs | Reduces DB load under traffic growth |

---

*This report is a point-in-time snapshot based on the current catalog (94 products) and current production traffic levels. Re-test after implementing fixes, especially #2 (image optimization), to confirm measured page-weight reduction.*
