# Security and operations

Passwords use bcrypt cost 12. Production session cookies are host-only, HttpOnly, Secure and SameSite=Lax. The three hosts have independent sessions. Customer sign-in uses a state-bound, single-use exchange code. Administrator roles are checked on protected endpoints. Mutations require matching Origin and a custom request header. PayPal webhooks use PayPal signature verification.

D1 owns identity, prices, stock, coupons, shipping, orders and payments. Client storage is limited to non-authoritative checkout preferences. Prices use integer pence. Database triggers guard reservations, overselling, refund ceilings and shipment requirements. Captures and refunds are reconciled idempotently. Private uploads require administrator authorization; PDFs stay private. Uploads are bounded and signature-checked. Media archive retains R2 originals.

Secrets belong in Worker secret bindings. Never commit `.local/`, `.dev.vars`, private environment files, database files or old private PHP settings. Do not enable authentication-token or request-body logging. Rotate compromised credentials through the provider and invalidate affected sessions. Privacy erasure anonymizes customer records while preserving required transaction history.

Automated tests do not constitute independent penetration testing. Application MFA is not implemented. Administrators need unique passwords. Real payment acceptance, mail delivery, Microsoft integration, comprehensive accessibility review and installed-device PWA verification remain outstanding. Missing email configuration prevents verification/reset delivery. Bank confirmations and refunds record manual transfers; software does not transfer bank funds.
