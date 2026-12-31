import type { Context, Row } from "./types.ts";
import {
  admin,
  audit,
  body,
  fail,
  id,
  integer,
  json,
  money,
  one,
  rateLimit,
  rows,
  session,
  sql,
  text,
  timestamp,
} from "./core.ts";
import { orderDetail, setting } from "./commerce.ts";
import { sendMail } from "./mail.ts";
export function paypalConfigured(c: Context) {
  return Boolean(
    !(c.env.PREVIEW_MODE === "true" && c.env.PAYPAL_ENV === "live") &&
    c.env.PAYPAL_CLIENT_ID &&
    c.env.PAYPAL_SECRET &&
    c.env.PAYPAL_MERCHANT_ID &&
    c.env.PAYPAL_WEBHOOK_ID,
  );
}
async function paypal(
  c: Context,
  path: string,
  method = "GET",
  payload?: unknown,
  key?: string,
): Promise<Row> {
  if (c.env.PREVIEW_MODE === "true" && c.env.PAYPAL_ENV === "live")
    fail(503, "Live payments are prohibited in preview.");
  if (!paypalConfigured(c))
    fail(
      503,
      "PayPal credentials, merchant ID and webhook ID are required.",
      "PAYPAL_UNCONFIGURED",
    );
  const base =
    c.env.PAYPAL_ENV === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";
  const tokenResponse = await fetch(base + "/v1/oauth2/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + btoa(c.env.PAYPAL_CLIENT_ID + ":" + c.env.PAYPAL_SECRET),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(15000),
  });
  if (!tokenResponse.ok) fail(502, "Payment provider authentication failed.");
  const t = (await tokenResponse.json()) as Row;
  const r = await fetch(base + path, {
    method,
    headers: {
      Authorization: "Bearer " + t.access_token,
      "Content-Type": "application/json",
      ...(key ? { "PayPal-Request-Id": key } : {}),
      Prefer: "return=representation",
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
    signal: AbortSignal.timeout(20000),
  });
  const data = (await r.json()) as Row;
  if (!r.ok)
    fail(
      502,
      "Payment provider request failed. Your order remains available for reconciliation.",
      "PAYPAL_REQUEST_FAILED",
    );
  return data;
}
export async function completeCapture(
  c: Context,
  order: Row,
  providerOrder: Row,
) {
  const unit = providerOrder.purchase_units?.[0],
    capture = unit?.payments?.captures?.[0];
  if (
    providerOrder.status !== "COMPLETED" ||
    capture?.status !== "COMPLETED" ||
    unit?.reference_id !== order.id ||
    unit?.payee?.merchant_id !== c.env.PAYPAL_MERCHANT_ID ||
    capture.amount?.currency_code !== "GBP" ||
    capture.amount?.value !== money(order.total_pence) ||
    !capture.id
  )
    fail(
      409,
      "Payment details do not match the stored order.",
      "CAPTURE_MISMATCH",
    );
  const payment = await one(
    c,
    "SELECT * FROM mc_payments WHERE order_id=? AND provider='paypal'",
    order.id,
  );
  if (!payment || payment.provider_order_id !== providerOrder.id)
    fail(409, "Payment reference mismatch.");
  if (payment.status === "completed") return;
  if (order.status !== "pending_payment") {
    await sql(
      c,
      "UPDATE mc_payments SET status='review',capture_id=?,updated_at=? WHERE id=?",
      capture.id,
      timestamp(),
      payment.id,
    ).run();
    await audit(c, null, "PAYMENT_REQUIRES_RECONCILIATION", "order", order.id);
    fail(
      409,
      "Payment received for an unavailable order. Contact support.",
      "RECONCILIATION_REQUIRED",
    );
  }
  const now = timestamp();
  const settlement = await c.env.DB.batch([
    sql(
      c,
      "UPDATE mc_payments SET capture_id=?,status='completed',fee_pence=?,updated_at=? WHERE id=?",
      capture.id,
      capture.seller_receivable_breakdown?.paypal_fee?.currency_code === "GBP"
        ? Math.round(
            Number(capture.seller_receivable_breakdown.paypal_fee.value) * 100,
          )
        : null,
      now,
      payment.id,
    ),
    sql(
      c,
      "UPDATE mc_orders SET status='paid',paid_at=?,updated_at=? WHERE id=? AND status='pending_payment'",
      now,
      now,
      order.id,
    ),
  ]);
  if (settlement[1].meta.changes === 0) return;
  await audit(c, null, "PAYMENT_CAPTURED", "order", order.id);
  const customer = await one(
    c,
    "SELECT email FROM mc_customers WHERE id=?",
    order.customer_id,
  );
  await sendMail(
    c,
    customer!.email,
    "order_confirmation",
    "MAYSA order confirmation",
    "Your payment of GBP " +
      money(order.total_pence) +
      " was confirmed for order " +
      order.id +
      ".",
    c.env.STOREFRONT_ORIGIN + "/portal",
    order.customer_id,
  );
}
async function ownedOrder(c: Context, oid: string) {
  const u = (await session(c))!;
  const o = await one(
    c,
    "SELECT * FROM mc_orders WHERE id=? AND customer_id=?",
    oid,
    u.id,
  );
  if (!o) fail(404, "Order not found.");
  return o;
}
export async function paymentRoutes(c: Context): Promise<Response | null> {
  const p = c.url.pathname,
    m = c.request.method;
  const create = p.match(/^\/api\/orders\/([\w-]+)\/paypal$/);
  if (create && m === "POST" && c.host === "store") {
    const o = await ownedOrder(c, create[1]);
    await rateLimit(c, "paypal-create", 20, 3600, o.customer_id);
    if (
      o.payment_method !== "paypal" ||
      o.status !== "pending_payment" ||
      o.expires_at <= timestamp()
    )
      fail(409, "This order cannot start a payment.");
    const payment = await one(
      c,
      "SELECT * FROM mc_payments WHERE order_id=? AND provider='paypal'",
      o.id,
    );
    if (payment!.provider_order_id)
      return json({ id: payment!.provider_order_id, orderId: o.id });
    const a = JSON.parse(o.shipping_address);
    const created = await paypal(
      c,
      "/v2/checkout/orders",
      "POST",
      {
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: o.id,
            custom_id: o.id,
            invoice_id: o.id,
            payee: { merchant_id: c.env.PAYPAL_MERCHANT_ID },
            amount: { currency_code: "GBP", value: money(o.total_pence) },
            shipping: {
              name: { full_name: a.firstName + " " + a.lastName },
              address: {
                address_line_1: a.line1,
                address_line_2: a.line2,
                admin_area_2: a.city,
                admin_area_1: a.region,
                postal_code: a.postcode,
                country_code: a.country,
              },
            },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              shipping_preference: "SET_PROVIDED_ADDRESS",
              user_action: "PAY_NOW",
              return_url: c.env.STOREFRONT_ORIGIN + "/portal",
              cancel_url: c.env.STOREFRONT_ORIGIN + "/checkout",
            },
          },
        },
      },
      "create-" + o.id,
    );
    if (!created.id) fail(502, "PayPal did not return an order reference.");
    await sql(
      c,
      "UPDATE mc_payments SET provider_order_id=?,updated_at=? WHERE id=? AND provider_order_id IS NULL",
      created.id,
      timestamp(),
      payment!.id,
    ).run();
    return json({ id: created.id, orderId: o.id });
  }
  const capture = p.match(/^\/api\/orders\/([\w-]+)\/capture$/);
  if (capture && m === "POST" && c.host === "store") {
    const o = await ownedOrder(c, capture[1]);
    await rateLimit(c, "paypal-capture", 20, 3600, o.customer_id);
    const payment = await one(
      c,
      "SELECT * FROM mc_payments WHERE order_id=? AND provider='paypal'",
      o.id,
    );
    if (payment?.status === "completed")
      return json({ order: await orderDetail(c, o.id) });
    if (o.status !== "pending_payment" || !payment?.provider_order_id)
      fail(409, "This order is not awaiting PayPal capture.");
    await sql(
      c,
      "UPDATE mc_payments SET status='capturing',updated_at=? WHERE id=? AND status='pending'",
      timestamp(),
      payment.id,
    ).run();
    let providerOrder = await paypal(
      c,
      "/v2/checkout/orders/" + encodeURIComponent(payment.provider_order_id),
    );
    if (providerOrder.status !== "COMPLETED")
      providerOrder = await paypal(
        c,
        "/v2/checkout/orders/" +
          encodeURIComponent(payment.provider_order_id) +
          "/capture",
        "POST",
        {},
        "capture-" + o.id,
      );
    await completeCapture(c, o, providerOrder);
    return json({ order: await orderDetail(c, o.id) });
  }
  const cancel = p.match(/^\/api\/customer\/orders\/([\w-]+)\/cancel$/);
  if (cancel && m === "POST" && c.host === "store") {
    const o = await ownedOrder(c, cancel[1]);
    if (o.status !== "pending_payment")
      fail(409, "Contact support to cancel a paid order.");
    const pay = await one(
      c,
      "SELECT * FROM mc_payments WHERE order_id=?",
      o.id,
    );
    if (pay?.provider_order_id)
      fail(
        409,
        "An online payment has started. Support must reconcile it before releasing stock.",
      );
    await sql(
      c,
      "UPDATE mc_orders SET status='cancelled',updated_at=? WHERE id=? AND status='pending_payment'",
      timestamp(),
      o.id,
    ).run();
    return json({ ok: true });
  }
  const refund = p.match(/^\/api\/admin\/orders\/([\w-]+)\/refund$/);
  if (refund && m === "POST" && c.host === "admin") {
    const u = await admin(c, "orders:refund"),
      b = await body(c),
      key = text(
        c.request.headers.get("Idempotency-Key"),
        "Refund request ID",
        80,
      ),
      amount = integer(b.amountPence, "Refund amount", 1),
      reason = text(b.reason, "Reason", 500);
    let r = await one(
      c,
      "SELECT * FROM mc_refunds WHERE idempotency_key=?",
      key,
    );
    if (
      r &&
      (r.order_id !== refund[1] ||
        r.amount_pence !== amount ||
        r.reason !== reason)
    )
      fail(409, "Refund request ID was used with different details.");
    const pay = await one(
      c,
      "SELECT * FROM mc_payments WHERE order_id=? AND status IN('completed','refunded')",
      refund[1],
    );
    if (!pay) fail(409, "No captured payment is available.");
    if (pay.provider === "bank" && (b.manualConfirmed !== true || !b.reference))
      fail(
        422,
        "Confirm the bank refund was actually transferred and provide its statement reference.",
      );
    if (!r) {
      const rid = id(),
        now = timestamp();
      try {
        await sql(
          c,
          "INSERT INTO mc_refunds(id,order_id,payment_id,idempotency_key,amount_pence,reason,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,'pending',?,?,?)",
          rid,
          refund[1],
          pay.id,
          key,
          amount,
          reason,
          u.id,
          now,
          now,
        ).run();
      } catch (e) {
        if (String(e).includes("REFUND_EXCEEDS_PAYMENT"))
          fail(409, "Refund exceeds the remaining paid amount.");
        throw e;
      }
      r = await one(c, "SELECT * FROM mc_refunds WHERE id=?", rid);
    }
    if (r!.status === "completed") return json({ refund: r });
    if (pay.provider === "bank") {
      await sql(
        c,
        "UPDATE mc_refunds SET status='completed',provider_refund_id=?,updated_at=? WHERE id=?",
        "bank-refund:" +
          text(b.reference, "Refund bank statement reference", 180),
        timestamp(),
        r!.id,
      ).run();
      await reconcileRefunds(c, refund[1], pay.id);
      await audit(c, u.id, "MANUAL_BANK_REFUND_CONFIRMED", "order", refund[1], {
        amountPence: amount,
      });
      return json({
        refund: await one(c, "SELECT * FROM mc_refunds WHERE id=?", r!.id),
      });
    }
    const result = await paypal(
      c,
      "/v2/payments/captures/" + encodeURIComponent(pay.capture_id) + "/refund",
      "POST",
      {
        amount: { currency_code: "GBP", value: money(amount) },
        note_to_payer: reason.slice(0, 255),
      },
      "refund-" + r!.id,
    );
    const state = result.status === "COMPLETED" ? "completed" : "pending";
    await sql(
      c,
      "UPDATE mc_refunds SET provider_refund_id=?,status=?,updated_at=? WHERE id=?",
      result.id,
      state,
      timestamp(),
      r!.id,
    ).run();
    await reconcileRefunds(c, refund[1], pay.id);
    await audit(c, u.id, "REFUND_REQUESTED", "order", refund[1], {
      amountPence: amount,
    });
    return json({
      refund: await one(c, "SELECT * FROM mc_refunds WHERE id=?", r!.id),
    });
  }
  const bank = p.match(/^\/api\/admin\/orders\/([\w-]+)\/confirm-bank$/);
  if (bank && m === "POST" && c.host === "admin") {
    const u = await admin(c, "orders:refund"),
      b = await body(c);
    const note = text(b.reference, "Bank statement reference", 180);
    const pay = await one(
      c,
      "SELECT p.*,o.status AS order_status FROM mc_payments p JOIN mc_orders o ON o.id=p.order_id WHERE p.order_id=? AND p.provider='bank'",
      bank[1],
    );
    if (!pay || pay.order_status !== "pending_payment")
      fail(409, "Order is not awaiting bank payment.");
    const now = timestamp();
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_payments SET status='completed',capture_id=?,updated_at=? WHERE id=?",
        "bank:" + note,
        now,
        pay.id,
      ),
      sql(
        c,
        "UPDATE mc_orders SET status='paid',paid_at=?,updated_at=? WHERE id=?",
        now,
        now,
        pay.order_id,
      ),
    ]);
    await audit(c, u.id, "BANK_PAYMENT_CONFIRMED", "order", pay.order_id);
    return json({ order: await orderDetail(c, pay.order_id) });
  }
  if (p === "/api/webhooks/paypal" && m === "POST" && c.host === "store") {
    const event = await body(c);
    if (!event.id || !event.event_type) fail(400, "Invalid event.");
    const verification = await paypal(
      c,
      "/v1/notifications/verify-webhook-signature",
      "POST",
      {
        auth_algo: c.request.headers.get("paypal-auth-algo"),
        cert_url: c.request.headers.get("paypal-cert-url"),
        transmission_id: c.request.headers.get("paypal-transmission-id"),
        transmission_sig: c.request.headers.get("paypal-transmission-sig"),
        transmission_time: c.request.headers.get("paypal-transmission-time"),
        webhook_id: c.env.PAYPAL_WEBHOOK_ID,
        webhook_event: event,
      },
    );
    if (verification.verification_status !== "SUCCESS")
      fail(403, "Invalid webhook signature.");
    const prior = await one(
      c,
      "SELECT * FROM mc_payment_events WHERE provider_event_id=?",
      event.id,
    );
    if (prior?.status === "processed")
      return json({ ok: true, duplicate: true });
    await sql(
      c,
      "INSERT OR IGNORE INTO mc_payment_events(id,provider,provider_event_id,event_type,created_at) VALUES(?,?,?,?,?)",
      id(),
      "paypal",
      text(event.id, "Event ID", 180),
      text(event.event_type, "Event type", 180),
      timestamp(),
    ).run();
    const related = event.resource?.supplementary_data?.related_ids?.order_id;
    const pay = related
      ? await one(
          c,
          "SELECT * FROM mc_payments WHERE provider_order_id=?",
          related,
        )
      : null;
    if (pay && event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const o = await one(
        c,
        "SELECT * FROM mc_orders WHERE id=?",
        pay.order_id,
      );
      await completeCapture(
        c,
        o!,
        await paypal(c, "/v2/checkout/orders/" + encodeURIComponent(related)),
      );
    } else if (event.event_type === "PAYMENT.CAPTURE.REFUNDED") {
      const captureId = event.resource?.links
        ?.find((l: any) => l.rel === "up")
        ?.href?.split("/")
        .pop();
      const payment = await one(
        c,
        "SELECT * FROM mc_payments WHERE capture_id=?",
        captureId || "",
      );
      if (payment) {
        const providerRefund = await paypal(
          c,
          "/v2/payments/refunds/" + encodeURIComponent(event.resource.id),
        );
        if (
          providerRefund.status === "COMPLETED" &&
          providerRefund.amount?.currency_code === "GBP"
        ) {
          const local = await one(
            c,
            "SELECT * FROM mc_refunds WHERE provider_refund_id=?",
            providerRefund.id,
          );
          if (local)
            await sql(
              c,
              "UPDATE mc_refunds SET status='completed',updated_at=? WHERE id=?",
              timestamp(),
              local.id,
            ).run();
          else
            await sql(
              c,
              "INSERT INTO mc_refunds(id,order_id,payment_id,provider_refund_id,idempotency_key,amount_pence,reason,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'completed',?,?)",
              id(),
              payment.order_id,
              payment.id,
              providerRefund.id,
              "external-" + providerRefund.id,
              Math.round(Number(providerRefund.amount.value) * 100),
              "External PayPal refund",
              timestamp(),
              timestamp(),
            ).run();
          await reconcileRefunds(c, payment.order_id, payment.id);
        }
      }
    } else if (pay && event.event_type === "PAYMENT.CAPTURE.DENIED")
      await sql(
        c,
        "UPDATE mc_payments SET status='failed',updated_at=? WHERE id=? AND status<>'completed'",
        timestamp(),
        pay.id,
      ).run();
    await sql(
      c,
      "UPDATE mc_payment_events SET status='processed',processed_at=?,order_id=? WHERE provider_event_id=?",
      timestamp(),
      pay?.order_id || null,
      event.id,
    ).run();
    return json({ ok: true });
  }
  return null;
}
export async function reconcileRefunds(c: Context, oid: string, pid: string) {
  const sum = await one(
      c,
      "SELECT COALESCE(SUM(amount_pence),0) AS amount FROM mc_refunds WHERE order_id=? AND status='completed'",
      oid,
    ),
    o = await one(c, "SELECT * FROM mc_orders WHERE id=?", oid);
  const retained = Math.max(0, 1 - sum!.amount / o!.total_pence);
  await sql(
    c,
    "UPDATE mc_affiliate_sales SET amount_pence=?,commission_pence=CAST(round(?*(SELECT commission_bps FROM mc_affiliates WHERE customer_id=affiliate_customer_id)/10000.0) AS INTEGER),status=? WHERE order_id=? AND status IN('earned','reversed')",
    Math.round((o!.subtotal_pence - o!.discount_pence) * retained),
    Math.round((o!.subtotal_pence - o!.discount_pence) * retained),
    retained === 0 ? "reversed" : "earned",
    oid,
  ).run();
  if (sum!.amount >= o!.total_pence && o!.status !== "refunded")
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_payments SET status='refunded',updated_at=? WHERE id=?",
        timestamp(),
        pid,
      ),
      sql(
        c,
        "UPDATE mc_orders SET status='refunded',updated_at=? WHERE id=?",
        timestamp(),
        oid,
      ),
    ]);
}
