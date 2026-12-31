import test from "node:test";
import assert from "node:assert/strict";
import { fixture, orderBody } from "./helpers.ts";
test("server quote ignores client prices, scopes SUMMER30, and accounts for shipping and VAT", async () => {
  const f = fixture();
  f.ready();
  const u = await f.customer(),
    b = { ...orderBody("MC-SUMMER-CLEAR"), couponCode: "SUMMER30" };
  const r = await f.request(
    "store",
    "/api/checkout/quote",
    "POST",
    b,
    u.cookie,
  );
  assert.equal(r.status, 200, await r.clone().text());
  const q = (await r.json()) as any;
  assert.equal(q.subtotalPence, 6800);
  assert.equal(q.discountPence, 2040);
  assert.equal(q.shippingPence, 399);
  assert.equal(q.totalPence, 5159);
  assert.equal(q.vatPence, 860);
  const invalid = await f.request(
    "store",
    "/api/checkout/quote",
    "POST",
    { ...orderBody(), couponCode: "SUMMER30" },
    u.cookie,
  );
  assert.equal(invalid.status, 422);
});
test("order idempotency, stock reservation, bank confirmation, order history and invoice ownership", async () => {
  const f = fixture();
  f.ready();
  const u = await f.customer(),
    other = await f.customer(),
    a = await f.administrator(),
    b = orderBody("MA-SC05-8", 2);
  const first = await f.request("store", "/api/orders", "POST", b, u.cookie, {
    "Idempotency-Key": "test-order-1",
  });
  assert.equal(first.status, 201, await first.clone().text());
  const o = ((await first.json()) as any).order;
  const repeat = await f.request("store", "/api/orders", "POST", b, u.cookie, {
    "Idempotency-Key": "test-order-1",
  });
  assert.equal(((await repeat.json()) as any).order.id, o.id);
  assert.equal(
    (
      f.sqlite
        .prepare(
          "SELECT reserved FROM mc_inventory WHERE variant_id='MA-SC05-8'",
        )
        .get() as any
    ).reserved,
    2,
  );
  assert.equal(
    (
      await f.request(
        "store",
        "/api/orders",
        "POST",
        { ...b, items: [{ variantId: "MA-SC05-8", quantity: 1 }] },
        u.cookie,
        { "Idempotency-Key": "test-order-1" },
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await f.request(
        "store",
        "/api/customer/orders/" + o.id + "/invoice",
        "GET",
        undefined,
        other.cookie,
      )
    ).status,
    404,
  );
  const paid = await f.request(
    "admin",
    "/api/admin/orders/" + o.id + "/confirm-bank",
    "POST",
    { reference: "LOCAL-TEST-ONLY" },
    a.cookie,
  );
  assert.equal(paid.status, 200, await paid.clone().text());
  const stock = f.sqlite
    .prepare("SELECT * FROM mc_inventory WHERE variant_id='MA-SC05-8'")
    .get() as any;
  assert.equal(stock.on_hand, 8);
  assert.equal(stock.reserved, 0);
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/orders/" + o.id + "/status",
        "POST",
        { status: "shipped" },
        a.cookie,
      )
    ).status,
    409,
  );
  for (const status of ["processing", "packed"])
    assert.equal(
      (
        await f.request(
          "admin",
          "/api/admin/orders/" + o.id + "/status",
          "POST",
          { status },
          a.cookie,
        )
      ).status,
      200,
    );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/orders/" + o.id + "/shipments",
        "POST",
        {
          carrier: "Manual local test",
          tracking_number: "TEST-TRACK-1",
          tracking_url: "https://example.invalid/track",
        },
        a.cookie,
      )
    ).status,
    201,
  );
  for (const status of ["shipped", "delivered"])
    assert.equal(
      (
        await f.request(
          "admin",
          "/api/admin/orders/" + o.id + "/status",
          "POST",
          { status },
          a.cookie,
        )
      ).status,
      200,
    );
  const invoice = await f.request(
    "store",
    "/api/customer/orders/" + o.id + "/invoice",
    "GET",
    undefined,
    u.cookie,
  );
  assert.equal(invoice.status, 200);
  assert.match(await invoice.text(), /Order invoice/);
  const report = await f.request(
    "admin",
    "/api/admin/reports?from=2020-01-01&to=2030-01-01",
    "GET",
    undefined,
    a.cookie,
  );
  assert.equal(report.status, 200);
  const stats = (await report.json()) as any;
  assert.equal(stats.orders, 1);
  assert.equal(stats.receipts_pence, o.total_pence);
});
test("overselling rolls back the entire order including its coupon usage", async () => {
  const f = fixture();
  f.ready();
  const u = await f.customer(),
    b = { ...orderBody("MA-SC05-8", 10), couponCode: "MAYSA15" };
  const first = await f.request("store", "/api/orders", "POST", b, u.cookie, {
    "Idempotency-Key": "all-stock",
  });
  assert.equal(first.status, 201);
  const next = await f.request(
    "store",
    "/api/orders",
    "POST",
    { ...b, items: [{ variantId: "MA-SC05-8", quantity: 1 }] },
    u.cookie,
    { "Idempotency-Key": "too-much" },
  );
  assert.equal(next.status, 409);
  assert.equal(
    (f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_orders").get() as any).n,
    1,
  );
  assert.equal(
    (
      f.sqlite
        .prepare("SELECT used_count FROM mc_coupons WHERE code='MAYSA15'")
        .get() as any
    ).used_count,
    1,
  );
  const oid = ((await first.json()) as any).order.id;
  assert.equal(
    (
      await f.request(
        "store",
        "/api/customer/orders/" + oid + "/cancel",
        "POST",
        {},
        u.cookie,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      f.sqlite
        .prepare(
          "SELECT reserved FROM mc_inventory WHERE variant_id='MA-SC05-8'",
        )
        .get() as any
    ).reserved,
    0,
  );
  assert.equal(
    (
      f.sqlite
        .prepare("SELECT used_count FROM mc_coupons WHERE code='MAYSA15'")
        .get() as any
    ).used_count,
    0,
  );
});
test("out-of-stock, unverified parcel data, malformed address and disabled checkout are rejected", async () => {
  const f = fixture(),
    u = await f.customer();
  assert.equal(
    (
      await f.request("store", "/api/orders", "POST", orderBody(), u.cookie, {
        "Idempotency-Key": "disabled",
      })
    ).status,
    503,
  );
  f.ready();
  assert.equal(
    (
      await f.request(
        "store",
        "/api/checkout/quote",
        "POST",
        {
          ...orderBody(),
          shippingAddress: {
            ...orderBody().shippingAddress,
            postcode: "INVALID",
          },
        },
        u.cookie,
      )
    ).status,
    422,
  );
  f.sqlite.exec("UPDATE mc_products SET weight_g=NULL WHERE id='1'");
  assert.equal(
    (
      await f.request(
        "store",
        "/api/checkout/quote",
        "POST",
        orderBody(),
        u.cookie,
      )
    ).status,
    409,
  );
});
test("persistent guest cart retains multiple products and quantities", async () => {
  const f = fixture();
  const r = await f.request("store", "/api/cart"),
    cookie = r.headers.get("set-cookie")!.split(";")[0],
    items = [
      { variantId: "MA-SC05-8", quantity: 2 },
      { variantId: "MA-SC05-7", quantity: 3 },
    ];
  assert.equal(
    (await f.request("store", "/api/cart", "PUT", { items }, cookie)).status,
    200,
  );
  const saved = (await (
    await f.request("store", "/api/cart", "GET", undefined, cookie)
  ).json()) as any;
  assert.equal(saved.items.length, 2);
  assert.equal(
    saved.items.reduce((n: number, i: any) => n + i.quantity, 0),
    5,
  );
});
