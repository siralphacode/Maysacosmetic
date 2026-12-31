# MAYSA production launch — 2026-12-31

The owner explicitly authorized the production launch after the preview phase. The existing Hello World placeholder has been replaced by the application. No additional production Worker, database or bucket was created. Real payments remain disabled. This is the current completion report; FINAL_VERIFICATION_REPORT.md preserves the earlier preview-phase observations.

Verified at: 2026-12-31T12:05:11.710Z. Deployed Worker version verified by the live suite: `840c2713-bde9-438c-9ffc-b425109ea6a5`.

## Live services and infrastructure

| Service/resource | Verified result |
|---|---|
| Storefront | https://maysacosmetic.uk — public store |
| Customer authentication | https://auth.maysacosmetic.uk — registration/sign-in/verification/reset |
| Administration | https://ad.maysacosmetic.uk — independent administrator session |
| Worker | Existing `maysacosmetic` serves all three exact hostnames |
| Account | `fbb22425b2bce4305011b3cf31daf111`, profile `maysa` |
| D1 | Existing `maysacosmetic-db`, UUID `1e1ce9c4-0526-46f0-b1cf-ce66252b1cd8`, binding `DB` |
| R2 | Existing `maysacosmetic-media`, bucket ID `951c4f95ad5d46d19e1c3f1ffb4ef83b`, corrected binding `MEDIA` |
| Database schema | 63 tables, including 60 application tables; all six additive migrations applied |

TLS connections were verified with normal certificate validation. HTTP now returns a known-host-only 308 redirect to HTTPS. HSTS and security headers are active. Public customer routes on the admin host and administrator routes on storefront/auth hosts are rejected. Sessions are host-only, Secure and HttpOnly, with server-side audience/role enforcement. Production DNS zones and existing domain ownership were preserved.

Both R2 buckets have direct r2.dev access disabled and no custom public bucket domains. Public media is served through the Worker; private labels/documents require staff permission to read customer information. Viewer/editor media permissions cannot expose private customer labels. No R2 originals were deleted.

## Catalog and media

There are 33 products. Names, unique SKUs, descriptions, source prices, categories and image relationships were checked. All 66 product-image relationships are managed R2 references. Production has 93 unique public media objects (145,053,985 bytes), covering 94 website/media paths through aliases. Every object was read back and verified by SHA-256 before registration. Logos, icons, product/campaign/news images and original URLs are preserved. The original asset files remain in source as a recovery/build fallback.

Physical quantities and packed measurements were not supplied and were not invented. Available stock remains zero/unverified. Fourteen ambiguous legacy product/image mappings still require owner visual approval; see CATALOG_VERIFICATION.csv. These are business-activation requirements, not silently corrected assumptions.

## Verification results

| Check | Observed result |
|---|---|
| Integration suite | 33 tests passed, including host/session isolation, CSRF, role/PII controls, catalog, cart, addresses, orders, inventory rollback, coupons/VAT, media privacy/reordering, documents, CRM, reset tokens and mocked PayPal |
| Production HTTPS/API suite | 188 checks passed across all three live domains |
| Isolated preview suite | 220 checks passed; independent sessions/customer isolation and actual Workers bcrypt-cost-12 reset execution verified |
| Production data | 33 products, 93 public media records, 66 managed image relationships, 94 aliases; foreign-key check passed |
| Administration | Every section API read with authentication; anonymous access blocked. Persistent catalog, inventory, taxonomy, gallery, CMS, CRM, document and settings mutations tested locally/preview |
| Customer accounts | Registration/login/logout, state exchange, profile/address/cart/order ownership and support tested in fixtures/preview; production route/session checks passed |
| Production test data | No fake customer, sale, payment or shipment was inserted. A short-lived owner-admin verification session was revoked after API reads |
| Production build | TypeScript, publication checks, Vite build and actual Cloudflare Worker deployment passed |
| Clean source copy | Independently built successfully; allowlist/known-secret scan excludes credentials, private bootstrap files, exports, obsolete PHP/Laravel and dependencies |
| Dependency advisories | Latest npm audit: zero vulnerabilities after patched ws 8.23.4 override |

Live checks found and fixed the admin Turnstile public-config route and Cloudflare's offline.html redirect. The final auth UI confines account management to the storefront, obtains its return origin from the backend, keeps preview handoffs in preview, and permits token-based password reset even when an auth session already exists. Browser-only affiliate success, fake card settings and unsupported privilege points were removed. All business mutations use the server.

Not every privileged button/form combination was manually clicked in a browser. Full human Turnstile sign-in, privileged browser acceptance and independent penetration/accessibility testing remain distinct acceptance tasks. API checks and fixtures are not represented as those certifications.

## Payments, mail and shipping

Production checkout, bank transfers and PayPal checkout are disabled. PAYPAL_ENV is sandbox, but merchant/client/secret/webhook credentials are absent, so real sandbox settlement/refund testing was not possible. Provider transport was mocked only. No customer was charged and no transfer or courier booking was made.

Missing transactional email credentials/verified sender mean actual verification and recovery email delivery is unavailable. Token validation, expiry, replay prevention, password hashing and session revocation are tested; they do not prove email receipt. Optional Microsoft mail also requires its real application credentials.

Shipping zones, UK postcode syntax, exclusions, weight charges, thresholds, discounts, VAT, totals and inventory checks pass. Manual shipment/label/tracking records and persistent Evri/InPost handoff preparation are implemented. Automatic carrier booking remains disabled. InPost stage client ID/secret/organization ID and approved GB service details are missing; Evri requires the merchant's assigned contract/specification and credentials. See SHIPPING_INTEGRATIONS.md. Enter verified inventory, parcel measurements, rates, VAT/seller details and policies before any payment activation.

## PWA

Windows Chrome recognized, installed and opened the preview PWA in a standalone MAYSA window. Desktop and narrower-window rendering were observed. Production manifest, icon URLs, service-worker version, update-message support, sensitive-route exclusions and the offline document passed live checks. Installed preview and preview website share preview D1/R2; production application and production website share the production backend. Installed-mode controls hide the redundant installation button.

Actual macOS, Android, iPhone and iPad installations were not performed. Safari Add to Home Screen guidance is included. Full installed-device offline/update acceptance remains pending; no offline purchasing is supported. No native app-store package is claimed.

## Source publication and retained resources

The authorized source target is https://github.com/siralphacode/Maysacosmetic, branch main. Publication uses a normal fast-forward descendant of existing commit be6cd221bb68f0d3d88e086879af37875d69484a. No force-push or history replacement is used. See the final completion message/current main head for the exact publication commit. The release manifest fingerprints the prepared source; private administrator credentials are supplied separately in the local workspace and are excluded from Git.

The verified deployment was performed with Wrangler. Reproducible build commands are npm ci, npm run check, and an approved deployment using wrangler.jsonc. A connected automatic build trigger is not represented as independently certified CI.

| Retained preview resource | Purpose/status |
|---|---|
| maysacosmetic-preview | Storefront regression/review |
| maysacosmetic-auth-preview | Isolated authentication review |
| maysacosmetic-admin-preview | Isolated administrator review |
| maysacosmetic-preview-db | Separate synthetic test data |
| maysacosmetic-preview-media | Separate verified test media |

All preview resources are retained. They may be optional after owner acceptance, but none was deleted. No unrelated Cloudflare resource was modified. Production D1 recovery bookmark recorded before the final migrations: 00000005-00000000-00005152-67d15b0df19aaf611f2f028204d33e52. Restore operations that could discard new data still require separate approval.

Remaining activation blockers are real payment/mail/carrier credentials and provider tests, physical inventory/packing/rate confirmation, fourteen image reviews, seller/policy approval and remaining device/browser acceptance. The site is live as a secure browsing/account/admin foundation with payments closed.
