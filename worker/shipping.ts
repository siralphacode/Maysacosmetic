import type { Context, Env } from "./types.ts";
import {
  admin,
  audit,
  body,
  fail,
  id,
  integer,
  json,
  one,
  rows,
  sql,
  timestamp,
} from "./core.ts";
import { address } from "./commerce.ts";

export function carrierReadiness(env: Env) {
  return {
    evri: {
      connected: false,
      bookingEnabled: false,
      missing: [
        "Evri merchant API contract, assigned credentials and approved service specification",
      ],
      localCapabilities: [
        "validated fulfillment handoff",
        "private label upload",
        "tracking and shipping expense recording",
      ],
    },
    inpost: {
      connected: false,
      bookingEnabled: false,
      credentialsPresent: Boolean(
        env.INPOST_CLIENT_ID &&
        env.INPOST_CLIENT_SECRET &&
        env.INPOST_ORGANIZATION_ID,
      ),
      missing: [
        "InPost stage client ID/secret and organization entitlement",
        "approved GB delivery service and sender address",
        "sandbox label and tracking acceptance",
      ],
      localCapabilities: [
        "stage OAuth connection test",
        "validated fulfillment handoff",
        "private label upload",
        "tracking and shipping expense recording",
      ],
    },
  };
}
export async function shippingRoutes(c: Context): Promise<Response | null> {
  if (c.host !== "admin") return null;
  if (
    c.url.pathname === "/api/admin/shipping/readiness" &&
    c.request.method === "GET"
  ) {
    await admin(c, "orders:read");
    return json({ providers: carrierReadiness(c.env) });
  }
  if (
    c.url.pathname === "/api/admin/shipping/inpost/test-connection" &&
    c.request.method === "POST"
  ) {
    const u = await admin(c, "settings:write");
    if (
      !c.env.INPOST_CLIENT_ID ||
      !c.env.INPOST_CLIENT_SECRET ||
      !c.env.INPOST_ORGANIZATION_ID
    )
      fail(
        503,
        "InPost stage client ID, client secret and organization ID are required.",
      );
    // Connection testing is deliberately stage-only; it cannot buy a label or send customer data.
    const response = await fetch(
      "https://stage-api.inpost-group.com/oauth2/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: c.env.INPOST_CLIENT_ID,
          client_secret: c.env.INPOST_CLIENT_SECRET,
          scope: "openid api:shipments:read",
        }),
        signal: AbortSignal.timeout(15000),
      },
    );
    const token = (await response.json()) as Record<string, unknown>;
    if (!response.ok || typeof token.access_token !== "string")
      fail(
        502,
        "InPost stage authentication failed. Verify credentials and granted scopes.",
      );
    await audit(c, u.id, "INPOST_STAGE_CONNECTION_TESTED", "shipping", null);
    return json({
      authenticated: true,
      environment: "stage",
      bookingEnabled: false,
      message:
        "Authentication verified. Service entitlement, label generation and tracking acceptance remain required.",
    });
  }
  const match = c.url.pathname.match(
    /^\/api\/admin\/orders\/([\w-]+)\/fulfillment-plans$/,
  );
  if (!match) return null;
  const u = await admin(
    c,
    c.request.method === "GET" ? "customers:read" : "orders:write",
  );
  const order = await one(c, "SELECT * FROM mc_orders WHERE id=?", match[1]);
  if (!order) fail(404, "Order not found.");
  if (c.request.method === "GET")
    return json({
      plans: await rows(
        c,
        "SELECT * FROM mc_fulfillment_plans WHERE order_id=? ORDER BY created_at DESC",
        order.id,
      ),
    });
  if (c.request.method !== "POST") return null;
  if (!["paid", "processing", "packed"].includes(order.status))
    fail(409, "Only paid orders can be prepared for carrier handoff.");
  const b = await body(c);
  if (!["evri", "inpost"].includes(b.carrier))
    fail(422, "Choose Evri or InPost.");
  if (b.measurementsConfirmed !== true)
    fail(422, "Confirm the actual packed parcel measurements.");
  const parcel = {
    weightG: integer(b.weightG, "Packed weight (g)", 1, 100000),
    lengthMm: integer(b.lengthMm, "Packed length (mm)", 1, 3000),
    widthMm: integer(b.widthMm, "Packed width (mm)", 1, 3000),
    heightMm: integer(b.heightMm, "Packed height (mm)", 1, 3000),
  };
  const recipient = address(JSON.parse(order.shipping_address));
  const items = await rows(
    c,
    "SELECT sku,name,quantity FROM mc_order_items WHERE order_id=?",
    order.id,
  );
  const packet = {
    orderId: order.id,
    carrier: b.carrier,
    recipient,
    parcel,
    items,
    currency: order.currency,
    status: "prepared",
    bookingCreated: false,
    requires:
      "Merchant-approved service, sender details and external carrier booking. This packet is not a label.",
  };
  const planId = id();
  await sql(
    c,
    "INSERT INTO mc_fulfillment_plans(id,order_id,carrier,packet,status,created_by,created_at) VALUES(?,?,?,?,'prepared',?,?)",
    planId,
    order.id,
    b.carrier,
    JSON.stringify(packet),
    u.id,
    timestamp(),
  ).run();
  await audit(c, u.id, "CARRIER_HANDOFF_PREPARED", "order", order.id, {
    carrier: b.carrier,
    planId,
  });
  return json({ id: planId, packet }, 201);
}
