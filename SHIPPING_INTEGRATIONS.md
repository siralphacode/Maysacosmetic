# Carrier integration verification — 2026-12-31

Carrier booking and checkout remain disabled. No label was purchased, no customer charged and no address transmitted to a carrier during verification.

## Implemented and tested

Shipping validates country, UK postcode syntax, zone exclusions, aggregate weight, configured size limits, fixed/per-kilogram charges, free-delivery thresholds, discounts, inventory and parcel measurements. This is syntax validation, not an address lookup. Shipping zones and methods persist in D1. Enabling an unvalidated Evri/InPost adapter is rejected; no rate is invented.

The order dashboard prepares an Evri/InPost handoff for a paid order using confirmed actual packed weight and three dimensions. It saves a recipient/item/parcel snapshot in `mc_fulfillment_plans` and an audit event, explicitly returning `bookingCreated:false`. Only authorized staff can read customer handoffs. This internal packet is not a carrier API payload or label. Checkout's size filter does not establish an optimal multi-product packing arrangement; actual packing must be confirmed.

Staff can upload private PDF labels, record real carrier/tracking details and shipping expenses, and mark a packed order shipped. Shipment recording does not book a courier. R2 originals remain private and protected.

InPost has a server-only stage OAuth test at `POST /api/admin/shipping/inpost/test-connection`, exposed in Shipping. It uses the documented stage endpoint, returns no access token and cannot buy a label. Missing credentials return 503. `GET /api/admin/shipping/readiness` lists current blockers.

## External requirements

InPost requires stage `INPOST_CLIENT_ID`, `INPOST_CLIENT_SECRET`, `INPOST_ORGANIZATION_ID`, granted scopes, GB service entitlement, sender/return details and agreed rates. These credentials are absent. Automated shipment creation, label retrieval, tracking/webhooks, locker selection and cancellation/reconciliation remain incomplete pending the approved GB service schema and acceptance tests. References: [official authentication](https://developers.inpost-group.com/authentication), [official shipping](https://developers.inpost-group.com/shipping). Stage credentials must remain separate from production.

Evri requires the assigned integration contract/specification, merchant credentials, sender/return details and test-label approval. Credential requirements vary with the assigned integration; no private endpoint or authentication scheme has been guessed. Obtain the approved specification through the account manager at [Evri Business](https://www.evri.com/business/).

The locally testable handoff and manual fulfillment workflow is implemented. Automatic Evri/InPost delivery is not operational and must not be advertised as ready.
