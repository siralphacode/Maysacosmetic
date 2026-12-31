import test from "node:test";
import assert from "node:assert/strict";
import { fixture, orderBody } from "./helpers.ts";
test("PayPal server creates fixed-total payments, captures idempotently, and verifies webhook signatures (mock transport)", async () => {
  const f = fixture();
  f.ready();
  Object.assign(f.env, {
    PAYPAL_CLIENT_ID: "test-client",
    PAYPAL_SECRET: "test-secret",
    PAYPAL_MERCHANT_ID: "merchant-test",
    PAYPAL_WEBHOOK_ID: "webhook-test",
    PAYPAL_ENV: "sandbox",
  });
  const u = await f.customer(),
    b = { ...orderBody(), paymentMethod: "paypal" },
    created = await f.request("store", "/api/orders", "POST", b, u.cookie, {
      "Idempotency-Key": "paypal-test",
    });
  assert.equal(created.status, 201);
  const order = ((await created.json()) as any).order;
  let amount = "",
    captures = 0,
    signature = "FAILURE";
  const original = globalThis.fetch;
  globalThis.fetch = async (input: any, init: any) => {
    const url = String(input);
    if (url.endsWith("/v1/oauth2/token"))
      return Response.json({ access_token: "mock-access" });
    if (url.endsWith("/v1/notifications/verify-webhook-signature"))
      return Response.json({ verification_status: signature });
    if (url.endsWith("/v2/checkout/orders") && init.method === "POST") {
      const payload = JSON.parse(init.body);
      amount = payload.purchase_units[0].amount.value;
      assert.equal(payload.purchase_units[0].reference_id, order.id);
      return Response.json({ id: "MOCK-PAYPAL-ORDER" });
    }
    if (url.endsWith("/capture")) {
      captures++;
      assert.equal(init.headers["PayPal-Request-Id"], "capture-" + order.id);
      return Response.json({
        id: "MOCK-PAYPAL-ORDER",
        status: "COMPLETED",
        purchase_units: [
          {
            reference_id: order.id,
            payee: { merchant_id: "merchant-test" },
            payments: {
              captures: [
                {
                  id: "MOCK-CAPTURE",
                  status: "COMPLETED",
                  amount: { currency_code: "GBP", value: amount },
                },
              ],
            },
          },
        ],
      });
    }
    if (url.endsWith("/MOCK-PAYPAL-ORDER"))
      return Response.json({ id: "MOCK-PAYPAL-ORDER", status: "APPROVED" });
    throw new Error("Unexpected external request " + url);
  };
  try {
    const payment = await f.request(
      "store",
      "/api/orders/" + order.id + "/paypal",
      "POST",
      { expectedAmount: "0.01" },
      u.cookie,
    );
    assert.equal(payment.status, 200);
    assert.equal(amount, (order.total_pence / 100).toFixed(2));
    const captured = await f.request(
      "store",
      "/api/orders/" + order.id + "/capture",
      "POST",
      { expectedAmount: "0.01" },
      u.cookie,
    );
    assert.equal(captured.status, 200, await captured.clone().text());
    assert.equal(((await captured.json()) as any).order.status, "paid");
    assert.equal(
      (
        await f.request(
          "store",
          "/api/orders/" + order.id + "/capture",
          "POST",
          {},
          u.cookie,
        )
      ).status,
      200,
    );
    assert.equal(captures, 1);
    assert.equal(
      (
        f.sqlite
          .prepare(
            "SELECT on_hand FROM mc_inventory WHERE variant_id='MA-SC05-8'",
          )
          .get() as any
      ).on_hand,
      9,
    );
    const event = {
      id: "MOCK-EVENT",
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: {
        supplementary_data: { related_ids: { order_id: "MOCK-PAYPAL-ORDER" } },
      },
    };
    assert.equal(
      (await f.request("store", "/api/webhooks/paypal", "POST", event)).status,
      403,
    );
    signature = "SUCCESS"; // Already captured payments do not create another stock movement.
    assert.equal(
      (
        await f.request("store", "/api/webhooks/paypal", "POST", {
          id: "MOCK-IGNORED",
          event_type: "TEST.UNHANDLED",
        })
      ).status,
      200,
    );
    const replay = await f.request("store", "/api/webhooks/paypal", "POST", {
      id: "MOCK-IGNORED",
      event_type: "TEST.UNHANDLED",
    });
    assert.equal(((await replay.json()) as any).duplicate, true);
  } finally {
    globalThis.fetch = original;
  }
});
test("PayPal does not advertise configured when merchant or webhook credentials are missing", async () => {
  const f = fixture();
  f.env.PAYPAL_CLIENT_ID = "client";
  f.env.PAYPAL_SECRET = "secret";
  const config = (await (
    await f.request("store", "/api/checkout/config")
  ).json()) as any;
  assert.equal(config.paypalConfigured, false);
  assert.equal(
    (
      await f.request("store", "/api/webhooks/paypal", "POST", {
        id: "x",
        event_type: "x",
      })
    ).status,
    503,
  );
});
