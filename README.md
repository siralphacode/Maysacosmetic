# MAYSA COSMETIC

React storefront and business dashboard served by one Cloudflare Worker, with isolated customer authentication and administrator hosts. Existing brand assets and product descriptions are retained. PHP and Laravel prototypes are archived locally and are not production services.

Production: `maysacosmetic.uk`, `auth.maysacosmetic.uk`, `ad.maysacosmetic.uk`. Worker `maysacosmetic`; D1 `maysacosmetic-db` bound as `DB`; R2 `maysacosmetic-media` bound as `MEDIA`.

## Development

Use Node 22.18 or later. Run `npm ci`, copy `.dev.vars.example` to `.dev.vars` and set a random local `SESSION_SECRET`, then run `npm run db:migrate:local`, `npm run db:seed:local`, `npm run build`, and `npm run dev`. Open `http://localhost:8787`, `http://auth.localhost:8787`, and `http://ad.localhost:8787`. Local configuration uses separate development origins and database. Never put secrets in frontend variables.

Run `npm run check` before release. See [AUDIT_REPORT.md](AUDIT_REPORT.md), [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md), [SECURITY.md](SECURITY.md), [TESTING.md](TESTING.md), and [DEPLOYMENT.md](DEPLOYMENT.md).

`worker/index.ts` dispatches by exact host. Worker modules own authentication, commerce, payments, customers, administration, media, reports, documents and optional Microsoft mail. `migrations/` contains additive D1 schema; `seeds/catalog.sql` imports the existing 33-product catalog without replacing later edits. Frontend requests use same-origin authenticated cookies.

New installations disable checkout until physical stock, parcel measurements, delivery rates and merchant settings are verified. Payment, mail and Microsoft services require actual credentials and provider acceptance testing. Missing integrations return explicit errors.
