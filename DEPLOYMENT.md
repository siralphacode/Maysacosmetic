# Production deployment

Publishing was authorized by the user on 2026-12-30. Select Wrangler profile `maysa` and account `fbb22425b2bce4305011b3cf31daf111`; preserve the unrelated default profile. Repository: `siralphacode/Maysacosmetic`, branch `main`. Worker: `maysacosmetic`. D1 UUID: `1e1ce9c4-0526-46f0-b1cf-ce66252b1cd8`, binding `DB`. R2: `maysacosmetic-media`, binding `MEDIA`. The three custom domains are pinned in `wrangler.jsonc`.

## Procedure

**Updated authorization, 2026-12-31:** the owner subsequently authorized completing preview checks, pushing clean source to main and launching the existing production Worker on all three domains. Keep real payments disabled and retain preview resources through production verification. No new production resource is needed. The release corrects the R2 binding to MEDIA and enforces HTTPS. See PRODUCTION_LAUNCH_REPORT.md for observed live results.

Preview uses `wrangler.preview*.jsonc`, separate database `maysacosmetic-preview-db` (`0d7b3009-fe19-4b41-b8ae-63271325b9be`) and bucket `maysacosmetic-preview-media`. `scripts/deploy-preview.mjs` rejects production bindings/domains and requires `MAYSA_PREVIEW_APPROVED=yes --apply`. Credentials are distinct, production provider secrets are not copied, live PayPal is blocked, indexing is disabled, and no production DNS route is attached.

1. Run `npm ci`, `npm run check`, `npm audit`, and a Wrangler deploy dry-run. Review the release allowlist; never publish bootstrap credentials, archives or old server endpoints.
2. Inspect active Worker deployment, bindings, database table names and D1 Time Travel bookmark. Apply additive migrations using `wrangler d1 migrations apply maysacosmetic-db --remote`, then execute `seeds/catalog.sql`. Never replace existing tables or customer records.
3. Configure missing `SESSION_SECRET`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` and optional `OAUTH_ENCRYPTION_KEY` through secret bindings; preserve existing keys. Turnstile must allow auth/admin hostnames. To manage an owner account from Cloudflare, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` as described below, or bootstrap an independent administrator using the private CLI script.

### Owner login configured in Cloudflare

Open the existing **maysacosmetic** Worker → **Settings → Variables and Secrets**. Add `ADMIN_EMAIL` (Text, your own valid email) and `ADMIN_PASSWORD` (**Secret**, a unique password of at least 12 characters and at most 72 UTF-8 bytes). Save/deploy the configuration. Never put the password in public variables, GitHub source, frontend `VITE_*` variables, logs or chat.

Visit **https://ad.maysacosmetic.uk/** and enter that email and password. The email is the login identifier; there is no separate username. After the normal rate limits and Turnstile check, the first successful configured login creates or updates only that email's administrator record in D1, with the `administrator` role and full existing application permissions. Only a bcrypt hash is stored in D1. Other administrator and customer accounts are preserved.

While `ADMIN_EMAIL` is set, that account requires its configured Secret and cannot fall back to an old database password. Change the Secret to rotate the password; the next successful configured login updates its D1 hash and revokes its previous administrator sessions. Already-issued sessions remain valid until that login or their normal expiry; use administrator/session controls for immediate revocation. Cloudflare configuration is authoritative and can restore that configured owner's access. Do not configure an email belonging to somebody else. If neither variable is set, existing D1 administrator login continues unchanged. Removing these variables leaves the provisioned account in D1 with its latest password hash.

Owner credentials never authorize customer/storefront sessions. Real checkout/payment settings are not enabled by configuring an administrator. No database migration, extra Worker or new storage resource is required. 4. `npm run media:plan` inspects migration. `node scripts/migrate-media.mjs --apply` requires `MAYSA_PRODUCTION_APPROVED=yes`. Objects use content hashes, readback checksum verification and additive D1 relationships. Original files remain available in static assets until verified. 5. Set `MAYSA_PRODUCTION_APPROVED=yes` and run `npm run deploy` with the intended profile/account. On Windows use `npm.cmd` and PowerShell `$env:NAME='value'`. Update GitHub main with a normal fast-forward commit; a connected Cloudflare build may redeploy the commit. Build command is `npm run build`; deploy command is `npx wrangler deploy`. 6. Verify health/catalog/product pages/images/feed/sitemap and auth/admin separation on all domains. Record version/commit and actual results in `RELEASE_REPORT.md`.

## Activation

Checkout stays disabled until physical inventory, verified stock, packed measurements, delivery zones/rates, VAT and seller/policy details are confirmed. Fourteen ambiguous image mappings retain their legacy relationships pending owner review. Do not invent quantities or measurements.

PayPal needs client ID/secret, merchant ID, webhook ID and sandbox acceptance before selecting live mode. Confirm the webhook route in `worker/payments.ts` before provider setup. Email needs Resend `EMAIL_API_KEY` and verified `EMAIL_FROM`. Microsoft requires tenant/client credentials, the exact callback from `worker/microsoft.ts`, and the encryption key. Provider credentials never go in Vite variables.

## Recovery

Before migration, schema inspection found only Cloudflare's `_cf_KV` table. D1 recovery bookmark recorded 2026-12-30: `00000001-00000000-00005151-e5f46925c8dc60f97c38191608cf3c8c`. Existing Worker versions included `57042009-a660-42f6-8b9b-97731f45e49f` and `a53a246c-af49-4c8a-aca3-d07b6a4c85be`. Inspect the active deployment before rollback; a listed version is not necessarily active. Roll back application code first; additive tables may remain. A Time Travel restore requires assessing any new orders and explicit approval for data loss. Never delete R2 originals as part of rollback.

Automatic approval review rejected a local export of production records because copying potentially sensitive records was not separately authorized. No export occurred. Schema-only inspection and the in-account Time Travel bookmark provided recovery preparation instead.
