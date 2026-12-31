# MAYSA preview verification snapshot — 2026-12-31

**Authorization update:** after this preview phase, the owner explicitly authorized pushing main and launching the existing production Worker. See PRODUCTION_LAUNCH_REPORT.md for the final live result. The restrictions and production observations below describe the earlier preview phase.

This report continues the existing implementation. Production deployment and pushing GitHub `main` require new explicit approval. No production DNS, code deployment, additional production data migration, or GitHub branch update was performed during this verification. Previous-session security secrets, migrations 0001–0004 and the public catalog remain in production D1. The existing live placeholder is preserved.

## Infrastructure and domains

| Resource | Verified actual state |
|---|---|
| Cloudflare account | `fbb22425b2bce4305011b3cf31daf111`, isolated Wrangler profile `maysa` |
| Production Worker | Existing `maysacosmetic`; current code serves `Hello world` |
| Production D1 | Existing `maysacosmetic-db`, UUID `1e1ce9c4-0526-46f0-b1cf-ce66252b1cd8`, binding `DB` |
| Production R2 | Existing `maysacosmetic-media`; **actual binding is `maysacosmetic-media`, not `MEDIA`** |
| Prepared production config | Correct binding `MEDIA`; will take effect only after approved production deployment |
| Preview D1 | `maysacosmetic-preview-db`, UUID `0d7b3009-fe19-4b41-b8ae-63271325b9be`, binding `DB` |
| Preview R2 | `maysacosmetic-preview-media`, binding `MEDIA` |
| Preview Workers | `maysacosmetic-preview`, `maysacosmetic-auth-preview`, `maysacosmetic-admin-preview`; no production routes |

Existing resources were listed before creation. No duplicate production resource was created. One separately named preview database/bucket and three preview Workers are used. Preview credentials are distinct; no PayPal, mail or carrier production credentials are copied. Production binding settings were compared with the pre-preview snapshot and were unchanged.

All three production domains are enabled Cloudflare custom domains on `maysacosmetic`. Trusted TLS handshakes passed; certificates are valid from December 30, 2026 through March 30, 2027. However, HTTP currently returns the placeholder with status 200 and **does not redirect to HTTPS**; HSTS was absent. The release code fixes this with a known-host-only 308 redirect and security headers. These protections are not yet live on the main domains. Production session isolation cannot be called operational while the application is not deployed there.

The release dispatches by exact configured origin. Storefront administrator aliases return 404; customer credentials are accepted on the auth host; admin APIs require an independent admin session and role. Cookies are host-only, Secure, HttpOnly and SameSite=Lax, and a customer exchange code is single-use and state-bound. Automated tests cover cross-host cookie rejection, CSRF, access control and token replay.

## Catalog, stock and R2

There are **33 imported products** in both production and preview D1. Every SKU, name, description, source price and category was compared to the preserved catalog. Preview has **66 managed product-image relationships**, all backed by R2. Production still has 66 legacy image relationships and **zero registered managed-media records**; production R2 migration has deliberately not been performed in this session. Zero registered records is not a claim that an arbitrary existing bucket contains no objects.

Preview holds **93 unique public media objects**, totaling 145,053,985 bytes, covering **94 public website/media paths** through deduplicated aliases. Every object was uploaded and read back with SHA-256 verification. Website images, product images, campaign/news assets, logos and icons are included. Static originals remain in the preserved source and full production build. The lightweight preview bundle serves website media from R2, retaining the existing URLs.

Product rows and media are technically consistent, but physical stock and packed measurements are unknown. Available quantity is deliberately zero/unverified; old source labels saying “In Stock” are not treated as stock counts. **Fourteen product/image mappings require owner visual approval** and retain existing relationships. [CATALOG_VERIFICATION.csv](CATALOG_VERIFICATION.csv) provides the per-product results; it is not proof of physical inventory or owner-approved pricing.

Admin image upload/signature checks, alt-text editing, replacement, reordering, detachment and archive safeguards pass integration tests. Files referenced by products cannot be archived until detached. Archive retains R2 originals for recovery; permanent object deletion is deliberately not the routine dashboard action. Product descriptions, prices, variants, inventory, categories, collections and image relationships persist in D1 without rebuilding the site. Categories now refresh from the live catalog.

## Administrator verification

| Area | Result and limits |
|---|---|
| Dashboard / Reports | Real SQL metrics, empty-store zero revenue, date/period filters and CSV endpoints tested; no seeded sales |
| Products / Variants / Inventory | Persistent edits, selected variant SKU/price, stock checks and cross-session reads tested |
| Categories / Collections | Create, assign and catalog visibility tested |
| Media / Galleries | Upload validation, privacy, deduplication, reorder, replace, detach and archive tested |
| Orders / Payments | Idempotent creation, stock reservation, bank-reference confirmation, refund safeguards and state transitions tested |
| Shipping / Invoices | Zones, weights/rates, private label references, shipment requirements, invoice ownership and carrier handoffs tested |
| Customers / Support | Customer access controls, notes/status APIs reviewed; support ownership and customer/staff messages tested |
| Content / Settings / Coupons | Persistent CMS/settings, live category behavior, coupon scope and totals tested |
| Documents | Versions, review/approval, role restrictions and approval invalidation tested |
| Manufacturers / CRM | Supplier, contact and follow-up persistence tested |
| Email Templates / Drafts | Persistence and approval controls tested; real delivery blocked by missing integration |
| Moderation / Affiliates / Privacy / Audit / Administrators | Protected API reads and role controls tested; server-backed implementation reviewed; not every possible UI mutation manually exercised |
| Integrations / Inbox | Missing credentials return explicit unavailable status; no simulated mailbox or send success |

All existing administration section APIs were exercised in the integration suite with and without authentication. This is **not** a claim that every button, form combination and search/filter has been manually clicked in a browser. Complete browser acceptance of privileged flows remains required before a production release. The old browser-only affiliate success message and obsolete payment-card display were removed. The customer portal uses the real affiliate application and actual transaction records; unsupported privilege points were replaced by actual email-verification status.

Two independent authenticated sessions verify that committed catalog edits are read from D1 without redeployment. This establishes shared server persistence, not a test on two physical devices. Real-device cross-session acceptance remains advisable. Client storage contains only presentation/referral/checkout preferences, not authoritative business records or passwords.

## Customer verification

Registration, hashed passwords, login/logout, sign-in exchange, profile updates, saved/default addresses, address ownership, persistent multi-product carts, order history/invoice ownership and customer support have integration coverage. Password reset expiry, single-use consumption and session revocation are tested. Address save errors are now surfaced instead of allowing an unhandled rejection. Default addresses reload from D1.

Real verification/reset email delivery is **blocked** because Resend credentials and a verified sender are absent. Tests of token processing do not demonstrate email receipt. Production Turnstile is configured in the previous session; preview has its own widget and domains. A complete human sign-in/registration flow with real Turnstile and production-cost password hashing has not been certified by these API tests. Authentication CPU behavior must be confirmed under the actual Workers entitlement; account settings report the `standard` usage model, which alone does not prove the available CPU allowance.

## Checkout, payments and shipping

**Production payments remain disabled.** `commerce_enabled=false` is verified in both databases; no real charge or bank transfer was made. Preview has no provider payment credentials and explicitly prohibits live PayPal. Cart, availability, saved address ownership, UK postcode syntax, zone exclusions, weight pricing, discounts, VAT, totals, reservations, inventory rollback, cancellation and idempotency tests pass. A 33-product quote now stays below the free-tier D1 query allowance by batching product/image reads.

PayPal server create/capture/refund/reconciliation and webhook-signature behavior were tested with a **mock transport only**. No sandbox merchant/client/secret/webhook configuration is available, so an actual PayPal sandbox settlement/refund was not performed. Real PayPal acceptance and order reconciliation remain mandatory before live activation. Bank refunds require explicit confirmation and an actual statement reference; the app never transfers funds itself.

Evri/InPost automatic booking remains disabled. Local handoff preparation, confirmed packed measurements, private-label handling, tracking/expense records and missing-credential behavior are implemented/tested. InPost has a stage-only OAuth connection test; its credentials are absent. Evri requires the merchant's assigned API contract and credentials. Neither carrier is falsely advertised as connected. See [SHIPPING_INTEGRATIONS.md](SHIPPING_INTEGRATIONS.md) for exact completed work and external requirements. No carrier label, locker selection, booking or webhook acceptance has been certified.

## Installable PWA

| Platform / behavior | Observed result |
|---|---|
| Windows Chrome | Install dialog recognized MAYSA; installed successfully and opened a standalone `MAYSA COSMETIC` window on the preview origin |
| Desktop layout | Original campaign branding rendered in Chrome and a narrower standalone window; navigation changed to the responsive menu |
| macOS / Android | Manifest/icons support the standard browser installation flow; actual device installation not tested |
| iPhone / iPad | Safari Add to Home Screen guidance supplied; actual device installation not tested |
| Manifest / Icons | Start URL, scope, standalone display and PNG dimensions tested; icon files served successfully during browser installation |
| Backend | Installed preview uses the same preview Worker/D1/R2 as the preview website; it does not switch to local browser records |
| Service worker / Offline | Public-only caching, private/API exclusions, versioned cache, offline document and update controls implemented and checked; no offline purchase allowed |
| Updates | Build-specific cache version and waiting-worker update button implemented; full installed-app update/offline acceptance is separately recorded if observed |

The app is a PWA, not a native App Store/Play Store package. Windows installation does not prove installation on Apple or Android devices. Application MFA, full accessibility certification and independent penetration testing are still outstanding.

## Source, build and approval boundary

The functional suite now has **30 passing tests**. TypeScript and focused publication checks pass; the Vite production build and Wrangler bundle/dry-run pass. The prepared source copy was also independently built successfully. The latest npm audit after overriding `ws` to patched 8.23.4 reports **zero vulnerabilities**. The original new advisories affected Wrangler/Miniflare development dependencies; no forced downgrade was used. Reference: [upstream advisory](https://github.com/advisories/GHSA-25qv-j4h4-x525).

`scripts/prepare-release.mjs` creates an explicit allowlisted clean source tree and per-file SHA-256 manifest. It excludes credentials, `.local`, production bootstrap SQL/passwords, database files/exports, `.git`, node_modules, archived PHP/Laravel and obsolete server endpoints. It checks known local application/admin secrets and common credential formats. No scanner guarantees absence of every unknown secret; the allowlist and manual source review complement it.

GitHub `main` was inspected at `be6cd221bb68f0d3d88e086879af37875d69484a` (existing initial commit). No push or force-push was performed. The prepared release must be committed as a descendant of the then-current remote head after approval; re-read the head before updating it. Git history must not be replaced.

## Preview and remaining blockers

- Storefront: [preview](https://maysacosmetic-preview.info-amirt-graphic.workers.dev)
- Customer authentication: [preview auth](https://maysacosmetic-auth-preview.info-amirt-graphic.workers.dev)
- Administrator: [preview admin](https://maysacosmetic-admin-preview.info-amirt-graphic.workers.dev)

Final HTTPS/API check counts and final deployment identifiers are recorded in the completion evidence below. A transient upload/DNS failure during the first multi-host attempt was resolved by deploying lightweight assets and using the verified R2 media, without changing production DNS.

Before production approval: resolve the live `MEDIA` binding and HTTP redirect gaps during the approved release; apply pending additive migrations and verified production media migration; review the fourteen image mappings; enter actual inventory, packed measurements, shipping rates, seller/VAT/policy data; supply/test PayPal sandbox and mail credentials; complete carrier contracts/adapters; perform privileged browser acceptance and remaining device tests. Checkout must remain disabled until the business and payment requirements pass.

The full database table list is in [DATABASE_TABLES.md](DATABASE_TABLES.md). The preview is for review and test information only. Do not push `main` or deploy the main domains until the owner explicitly approves.
