# Implementation report — 2026-12-30

The baseline audit is in `AUDIT_REPORT.md`. The frontend prototype and disconnected PHP/Laravel services have been replaced for deployment by a Worker backed by D1 and R2. Branding, images, descriptions and 33 products are retained. Original source copies remain under `legacy/baseline/`, excluded from deployment. The storefront retains its visual identity; the admin interface now uses persistent APIs.

## Implemented capabilities

- Separate-host customer/admin authentication, hashed passwords, independent sessions, single-use reset/verification, Turnstile, CSRF, rate limits, permissions and audit events.
- Live product/variant/category/collection management, galleries, inventory adjustments, media uploads/archive/alt text, banners, CMS and settings.
- Persistent multi-product carts, variant prices, scoped coupons, validated addresses, configured shipping, VAT, integer-pence totals, atomic reservations and idempotent orders.
- Server PayPal order/capture/refund and signature-verified webhooks; manual bank confirmation/reference; order history, shipment records and protected printable invoices.
- Multiple customer addresses, wishlist, verified-purchase reviews, notifications, owned chat, moderated comments, exports and privacy requests.
- SQL reporting/CSV, affiliates/commission, manufacturer CRM, versioned documents and approvals, email drafts and optional encrypted Microsoft OAuth/Graph delivery with explicit send confirmation.
- Product metadata, sitemap/Merchant feed, restricted static serving and installable PWA with public-only cache and offline fallback. Old PHP endpoints and source paths are blocked.
- Patched dependencies, additive schema, retry-safe catalog seed, release guards and checksum-verified media migration tooling.

## Remaining requirements

This is a browsing/admin foundation awaiting business activation. Physical quantities, packed measurements, shipping rates, VAT/seller details and legal policy approval require owner input. Checkout stays disabled. Fourteen ambiguous image mappings retain existing relationships for review. No provider settlement or inventory has been invented.

PayPal, mail and Microsoft require external credentials and end-to-end testing. Bank transfers, affiliate payouts and courier bookings are manual; recording a shipment does not book a courier. MFA, independent penetration testing, comprehensive accessibility review and actual-device installation verification remain outstanding. PWA does not enable offline purchases. Older PHP/Laravel setup notes describe archived infrastructure; current deployment instructions take precedence.

The suite now has 33 integration tests. Actual local Wrangler migrations and runtime smoke tests succeeded. Final deployment/version and checks are recorded separately in `RELEASE_REPORT.md`; mocks are never reported as real payment or email delivery.
