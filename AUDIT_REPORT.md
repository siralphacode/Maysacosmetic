# MAYSA COSMETIC — baseline audit

Audit completed before implementation, 30 December 2026. This document describes the supplied baseline, not a claim that subsequent work is complete. See IMPLEMENTATION_REPORT.md for implementation and verification status.

## Scope and evidence

Reviewed the React application, all first-party libraries and pages, PHP endpoints, Laravel application/controllers/models/routes/configuration/migrations, manifests/lockfiles, assets, deployment copies and documentation. Third-party vendor code was not independently certified. Prior read-only checks: Vite in-memory bundle passed; TypeScript failed with eight errors; 39 PHP files passed syntax checking. Laravel cannot boot because vendor/autoload.php is absent. No production APIs, payment transactions or production migrations were exercised.

GitHub main at be6cd221bb68f0d3d88e086879af37875d69484a contained only README.md. The local .git directory was empty. Preserve that remote history; do not initialize an unrelated replacement history or force-push. Live Cloudflare resources, DNS, secrets and production records have not been inspected.

## Feature matrix

| Feature | Baseline status | Source / issue | Proposed solution |
|---|---|---|---|
| Storefront branding, responsive campaign and navigation | WORKING | App.tsx, pages/Landing.tsx, index.css; existing designs/assets | Preserve and connect live data |
| Catalog (33 products) and galleries | PARTIALLY WORKING | pages/Shop.tsx; five empty names, positional image mismatch | Seed existing information by SKU, explicit media relationships |
| Filters, pagination and product deep links | PARTIALLY WORKING | pages/Shop.tsx; query search not initialized, missing canonical product pages | Preserve filters; support stable product URLs and SEO |
| Cart | BROKEN | pages/Shop.tsx:addToCart replaces different products; state lost on navigation | Persist D1 carts, fix append, restore after login |
| Promotions | BROKEN | Shop.tsx vs Checkout.tsx; SUMMER30 becomes 15%, rounding differs | Server-calculated minor-unit totals and scoped coupons |
| Inventory | MISSING | Labels only, out-of-stock products still purchasable | Stock ledger, atomic reservations and movements |
| Customer registration/login/logout | BROKEN | lib/maysaStore.ts; plaintext passwords/local identity | Server password hashing, host-only HttpOnly sessions |
| Email verification | MISSING | No server implementation | Expiring single-use tokens and real transport |
| Password recovery | BROKEN | lib/emailService.ts; Math.random tokens, no expiry, local outbox | Hashed, expiring server tokens; delivery provider |
| Customer profile and address | PARTIALLY WORKING | UserPortal.tsx; one browser-local address | D1 profiles/multiple addresses, validation and defaults |
| Customer orders/payments | BROKEN | lib/maysaStore.ts; local records and client-chosen status/totals | Durable server orders/items/history/payments |
| Admin login | PARTIALLY WORKING | lib/adminApi.ts, laravel/.../AdminAuthController.php; API runtime missing, token presence gate | Independent host-only admin sessions and server RBAC |
| Admin CAPTCHA | BROKEN | AdminLogin.tsx; simulated timer | Turnstile server validation |
| Legacy admin PHP | BROKEN | public/api/admin-auth.php; hardcoded account and fail-open fallback | Never publish; Worker returns 410 for obsolete endpoints |
| Admin products/categories/brands/settings | BROKEN | AdminDashboard.tsx; component/local storage, not store catalog | D1 CRUD and live storefront reads |
| Admin reports | BROKEN | Seeded users/orders/revenue and assumed fees | Aggregate actual DB records with CSV/date filters |
| Admin order/customer management | PARTIALLY WORKING | Local records, no cross-device consistency or transitions | Permission-checked APIs and state machine |
| PayPal checkout | REQUIRES EXTERNAL CREDENTIALS | Checkout.tsx, public/api/paypal/verify.php; secret required | Preserve PayPal; server create/capture/webhook/refund |
| Payment integrity | BROKEN | expectedAmount comes from browser; no durable capture uniqueness/order association | Server quotes, idempotency, verified events, transactional allocation |
| Card linking UI | BROKEN | UserPortal.tsx; raw card inputs and false success | Remove unsupported raw-card collection, use provider checkout |
| Offline bank transfer | REQUIRES EXTERNAL CREDENTIALS | Placeholder bank details, local approval | Disabled unless real bank configuration; audited manual confirmation |
| Shipping prices | PARTIALLY WORKING | Hardcoded frontend totals and limited city dropdown | D1 zones/rates/weight/dimension validation |
| Evri and InPost | REQUIRES EXTERNAL CREDENTIALS | No official carrier integrations or credentials | Explicit manual workflow and provider interface, no simulated success |
| Shipments/labels/tracking | MISSING | Generated local tracking code is not carrier tracking | Real manual tracking records; private R2 labels where supplied |
| Affiliate portal | PARTIALLY WORKING | lib/affiliateStore.ts; browser-local approval, attribution, unpaid commissions | D1 attribution; commission only after paid, reversals on refund |
| News and comments | PARTIALLY WORKING | News.tsx, newsCommentStore.ts; local moderation, broken slugs | Durable moderated comments and article routes |
| Support chat | BROKEN | public/api/live-chat.php; unauthenticated all-thread reads and admin impersonation | Customer ownership/admin permissions and D1 messages |
| Corporate documents/CRM | PARTIALLY WORKING | businessStore.ts, BusinessSuite.tsx; UI disconnected from Laravel | D1 business APIs and versioned documents |
| Email templates/drafts | PARTIALLY WORKING | Browser-local; approval can be assigned by editor in Laravel | Server templates and immutable approval workflow |
| Microsoft OAuth/mailbox/send | REQUIRES EXTERNAL CREDENTIALS | Missing microsoft-oauth.php, Laravel send always 503 | Do not simulate transport; document credentials/integration blocker |
| PDF export | MISSING | BusinessSuite.tsx export alert | Printable invoices/docs; server PDF service remains separate requirement |
| Media library/upload | MISSING | Files local, no R2 implementation | Authorized R2 writes; D1 metadata; validated signatures/types/size |
| Site content CMS | MISSING | Hardcoded frontend copy | D1 managed content with preserved baseline defaults |
| PWA/install/offline/update | MISSING | No manifest, service worker or install UI | Branded manifest/icons; public-only cache; explicit offline failure |
| SEO/feed/sitemap | PARTIALLY WORKING | index.html, App.tsx, public/google-merchant-feed.php; 32 vs 33 products, old WP images | Generate public metadata/feed/sitemap from live products |
| Privacy controls | MISSING | No server export/deletion/retention workflow | Permissioned export, anonymization requests, retention documentation |
| Security headers | PARTIALLY WORKING | Apache .htaccess only; no Worker CSP/CORS/host boundary | Worker response headers and explicit allowed origins |
| Workers backend/D1/R2 | MISSING | PHP/MySQL/filesystem architecture; no Worker entrypoint/bindings | Native Worker APIs, SQLite migrations and MEDIA binding |
| Automated functional tests | MISSING | Only Laravel skeleton example tests | Real SQLite/API/auth/order/payment/media tests and UI smoke checks |
| Build/type quality | BROKEN | App chat sender; ImportMeta.env; dashboard unknown rows; undefined setIsFarsi; union narrowing | Fix types and gate build on typecheck |
| Production pipeline | MISSING | Main contains README only; no deployment/check workflow | Prepare reviewed source and CI; push/deploy only after approval |

## Security and correctness details

- **Critical:** lib/maysaStore.ts stores plaintext passwords and trusts editable browser identity, prices and order states. Replace authority with D1 and server sessions; never auto-import legacy plaintext credentials.
- **Critical:** public/api/live-chat.php allows all-thread reads, arbitrary user IDs, admin senders and read-state mutations without authentication. Reflects arbitrary CORS origin. Replace with ownership/RBAC APIs.
- **Critical:** public/api/admin-auth.php has hardcoded default credentials and authenticates when DB is unavailable. Exclude all PHP/private material from build output and deny obsolete routes.
- **Critical:** public/api/paypal/verify.php verifies against a client-provided expectedAmount without order/customer binding, capture deduplication or persistent fulfillment. A capture can succeed without durable order creation. Implement pending orders, fixed totals, provider IDs, retries and webhooks.
- **High:** customer reset codes never expire and are stored beside the account. Verified using memory-only storage. Replace with random single-use hashed tokens and real email.
- **High:** browser storage does not cross storefront/auth/admin origins or devices. Do not broaden administrator cookies. Use one-time customer authorization-code exchange into separate storefront sessions.
- **High:** editor APIs can set documents/email drafts approved; edits need approval invalidation. Enforce server transitions.
- **High:** no trusted stock or price calculation; negative price overrides accepted. Use integer pence, bounded quantities and atomic stock guards.
- **High:** five empty product names (Shop.tsx lines 226, 242, 258, 274, 290); positional image map shifts product imagery. Restore names from existing feed; explicit SKU maps, preserve uncertain originals for review.
- **Medium:** Laravel references throttle:api without a named limiter found; backend runtime unverified. Document count-based numbering/version updates race; null document number defeats PHP union default; pagination unbounded.
- **Medium:** chat file fallback can lose read-modify-write races, split records on DB failure and rely on Apache-only protection. No local file writes in Worker.
- **Medium:** plain card inputs give false saved status. Remove collection entirely.
- **Medium:** local audit logs truncate to 500 and are editable; local order/payment/reporting values are not financial evidence.
- **Medium:** cart different-product replacement, loss before login, coupon editing state, inconsistent rounding and summer discount scope, disabled stock enforcement, missing order line items and pending affiliate commission reversal.
- **Medium:** News links do not select article or lack routes; anonymous comment mirrored into chat redirects to login. Return policy defaults to terms. No wildcard 404. Customer currency placeholders show question marks.
- **Medium:** no restricted cross-origin cookies/CORS/CSRF strategy, real CAPTCHA, private API cache policy, upload security, deletion/export controls or operational recovery tests.
- **Medium:** root .gitignore does not exclude ordinary .env; Vite substitutes Gemini secret into browser defines if used; env example points API to localhost. Remove these production hazards.
- **Low:** all pages/admin/chart code eagerly bundled, heavy PNGs, no responsive image variants, incomplete accessibility/focus/reduced-motion handling. Preserve originals, optimize derived delivery only.

## Dependencies and assets

Runtime dependencies are used: react/react-dom, react-router-dom, lucide-react, motion, recharts. No blanket dependency removal is justified. Scope admin-only charts to admin bundle. Laravel and its duplicate frontend tooling become legacy deployment exclusions, not production Worker requirements. Existing root lock: React 19.2.7, Router 7.16.0, Vite 6.4.3, PostCSS 8.4.49. Selected advisories affect PostCSS <=8.5.22 (GHSA-fxqj-rqcc-2cmp) and Vite <=6.4.3 in custom middleware configurations (GHSA-9jrq-w75r-8gcw); exploitability is conditional, not proof of a storefront exploit. Full registry advisory scan was unavailable.

public contains 62 files / ~112.4 MB; product originals ~52 MB; slider ~6.5 MB; existing dist ~146.4 MB. Literal application asset references exist. Upload bundle media differs byte-for-byte from dist even where names match; do not arbitrarily replace/delete originals. Preserve originals and generate a checksum manifest for migration.

## Schemas and platform

The standalone MySQL business schema has 11 tables; Laravel business migration has seven plus users extensions/framework tables. Names, fields, timestamps and additional tables differ. Neither supplies the complete commerce schema. MySQL AUTO_INCREMENT, ENUM, ENGINE, collations, FULLTEXT syntax and ON UPDATE are incompatible with direct D1 execution. Laravel PDO/filesystem storage and Apache .htaccess do not provide Worker APIs.

Required target: Worker maysacosmetic; D1 maysacosmetic-db binding DB; R2 maysacosmetic-media binding MEDIA; hosts maysacosmetic.uk, auth.maysacosmetic.uk, ad.maysacosmetic.uk. Do not provision duplicates or guess a D1 UUID. Record external configuration blockers and verify account resource IDs before approved deployment.

## Baseline release decision

NOT PRODUCTION READY. Implementation may proceed locally under the new request. No GitHub push, live DNS edit, production deployment or destructive production migration is authorized until the final report is approved. Existing source/media are preserved. External services must remain explicitly unverified until actual credentials and sandbox tests are available.
