import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fixture, orderBody, shippingAddress } from "./helpers.ts";
import { handle } from "../worker/index.ts";

async function ok(r: Response, status = 200) {
  assert.equal(r.status, status, await r.clone().text());
  return r.json() as Promise<any>;
}

test("all 33 catalog rows preserve names, SKUs, descriptions, prices, categories and existing image files", async () => {
  const f = fixture(),
    catalog = JSON.parse(fs.readFileSync("data/catalog.json", "utf8"));
  const actual = (await ok(await f.request("store", "/api/catalog"))).products;
  assert.equal(actual.length, 33);
  assert.equal(new Set(actual.map((p: any) => p.sku)).size, 33);
  for (const source of catalog) {
    const p = actual.find((p: any) => p.sku === source.sku);
    assert.ok(p, source.sku);
    assert.equal(p.name, source.name);
    assert.equal(p.description, source.desc);
    assert.equal(p.price_pence, Math.round(source.price * 100));
    assert.equal(p.category, source.category);
    assert.ok(p.variants.length);
    assert.equal(p.status, "Out of Stock");
    assert.ok(p.variants.every((v: any) => v.available === 0));
    assert.ok(p.images.length);
    for (const image of p.images) {
      assert.ok(fs.existsSync("public" + image.legacy_url), image.legacy_url);
    }
  }
  assert.deepEqual(f.sqlite.prepare("PRAGMA foreign_key_check").all(), []);
});

test("every admin section reads D1, rejects anonymous access and has no seeded revenue", async () => {
  const f = fixture(),
    a = await f.administrator();
  for (const path of [
    "/api/admin/products",
    "/api/admin/categories",
    "/api/admin/collections",
    "/api/admin/orders",
    "/api/admin/customers",
    "/api/admin/media",
    "/api/admin/content",
    "/api/admin/settings",
    "/api/admin/shipping",
    "/api/admin/coupons",
    "/api/chat",
    "/api/admin/moderation",
    "/api/admin/documents",
    "/api/admin/manufacturers",
    "/api/admin/email-templates",
    "/api/admin/email-drafts",
    "/api/admin/administrators",
    "/api/admin/privacy",
    "/api/admin/audit",
    "/api/admin/integrations",
    "/api/admin/reports",
  ]) {
    assert.equal((await f.request("admin", path)).status, 401, path);
    await ok(await f.request("admin", path, "GET", undefined, a.cookie));
  }
  const report = await ok(
    await f.request("admin", "/api/admin/reports", "GET", undefined, a.cookie),
  );
  assert.equal(report.orders, 0);
  assert.equal(report.receipts_pence, 0);
  assert.equal(
    (await f.request("admin", "/api/admin/mailbox", "GET", undefined, a.cookie))
      .status,
    503,
  );
  for (const period of ["daily", "weekly", "monthly", "annual"])
    await ok(
      await f.request(
        "admin",
        "/api/admin/reports?period=" + period,
        "GET",
        undefined,
        a.cookie,
      ),
    );
  const csv = await f.request(
    "admin",
    "/api/admin/reports?format=csv",
    "GET",
    undefined,
    a.cookie,
  );
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get("content-type")!, /text\/csv/);
});

test("catalog updates, inventory, categories and collections are visible to a second authenticated client without a build", async () => {
  const f = fixture(),
    a = await f.administrator(),
    second = await f.administrator();
  const category = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/categories",
        "POST",
        { name: "Verified category", slug: "verified-category" },
        a.cookie,
      ),
      201,
    )
  ).record;
  const collection = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/collections",
        "POST",
        {
          name: "Preview collection",
          slug: "preview-collection",
          featured: true,
        },
        a.cookie,
      ),
      201,
    )
  ).record;
  const p = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/products",
        "GET",
        undefined,
        a.cookie,
      ),
    )
  ).products.find((p: any) => p.id === "1");
  await ok(
    await f.request(
      "admin",
      "/api/admin/products/1",
      "PUT",
      {
        ...p,
        name: "Verified product edit",
        description: "Persisted edit",
        price_pence: 8123,
        category_id: category.id,
      },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/products/1/collections",
      "PUT",
      { collectionIds: [collection.id] },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/inventory/MA-SC05-8",
      "PUT",
      {
        on_hand: 7,
        verified: true,
        reason: "Synthetic inventory verification",
      },
      a.cookie,
    ),
  );
  const live = (
    await ok(await f.request("store", "/api/catalog"))
  ).products.find((p: any) => p.id === "1");
  assert.equal(live.name, "Verified product edit");
  assert.equal(live.description, "Persisted edit");
  assert.equal(live.price_pence, 8123);
  assert.equal(live.category, "Verified category");
  assert.equal(live.variants[0].available, 7);
  const other = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/products",
        "GET",
        undefined,
        second.cookie,
      ),
    )
  ).products.find((p: any) => p.id === "1");
  assert.equal(other.price_pence, 8123);
});

test("managed images upload, replace, reorder, remove and archive while R2 originals remain", async () => {
  const f = fixture(),
    a = await f.administrator();
  const upload = async (name: string) => {
    const bytes = fs.readFileSync(name);
    return ok(
      await handle(
        new Request(f.env.ADMIN_ORIGIN + "/api/admin/media", {
          method: "POST",
          headers: {
            Origin: f.env.ADMIN_ORIGIN,
            "X-Maysa-Request": "1",
            Cookie: a.cookie,
            "Content-Type": "image/png",
            "X-Media-Visibility": "public",
            "X-File-Name": encodeURIComponent("Preview image.png"),
            "X-Media-Alt": encodeURIComponent("MAYSA image"),
          },
          body: bytes,
        }),
        f.env,
      ),
      201,
    );
  };
  const x = (await upload("public/icons/icon-192.png")).media,
    y = (await upload("public/icons/icon-512.png")).media;
  await ok(
    await f.request(
      "admin",
      "/api/admin/products/1/images",
      "PUT",
      {
        images: [
          { media_id: x.id, alt: "first" },
          { media_id: y.id, alt: "second" },
        ],
      },
      a.cookie,
    ),
  );
  let p = (await ok(await f.request("store", "/api/catalog"))).products.find(
    (p: any) => p.id === "1",
  );
  assert.equal(p.image, "/media/" + x.id);
  await ok(
    await f.request(
      "admin",
      "/api/admin/products/1/images",
      "PUT",
      { images: [{ media_id: y.id }, { media_id: x.id }] },
      a.cookie,
    ),
  );
  p = (await ok(await f.request("store", "/api/catalog"))).products.find(
    (p: any) => p.id === "1",
  );
  assert.equal(p.image, "/media/" + y.id);
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + x.id,
        "DELETE",
        undefined,
        a.cookie,
      )
    ).status,
    409,
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/products/1/images",
      "PUT",
      { images: [{ media_id: y.id }] },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/media/" + x.id,
      "PUT",
      { alt: "Updated alt" },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/media/" + x.id,
      "DELETE",
      undefined,
      a.cookie,
    ),
  );
  assert.equal(f.objects.size, 2);
  assert.equal((await f.request("store", "/media/" + x.id)).status, 404);
  f.sqlite
    .prepare("INSERT INTO mc_media_aliases VALUES(?,?,?)")
    .run("/assets/verified.png", y.id, new Date().toISOString());
  assert.equal((await f.request("store", "/assets/verified.png")).status, 200);
});

test("profiles, saved default addresses, carts, exports and logout isolate customers and support another session", async () => {
  const f = fixture(),
    a = await f.customer(),
    b = await f.customer();
  await ok(
    await f.request(
      "store",
      "/api/customer/profile",
      "PUT",
      { name: "Verified customer" },
      a.cookie,
    ),
  );
  const first = (
    await ok(
      await f.request(
        "store",
        "/api/customer/addresses",
        "POST",
        { ...shippingAddress, isDefault: true },
        a.cookie,
      ),
      201,
    )
  ).id;
  const second = (
    await ok(
      await f.request(
        "store",
        "/api/customer/addresses",
        "POST",
        {
          ...shippingAddress,
          line1: "Synthetic second address",
          isDefault: true,
        },
        a.cookie,
      ),
      201,
    )
  ).id;
  let addresses = (
    await ok(
      await f.request(
        "store",
        "/api/customer/addresses",
        "GET",
        undefined,
        a.cookie,
      ),
    )
  ).addresses;
  assert.equal(addresses.length, 2);
  assert.equal(addresses.filter((x: any) => x.is_default).length, 1);
  assert.equal(addresses[0].id, second);
  assert.equal(
    (
      await f.request(
        "store",
        "/api/customer/addresses/" + first,
        "DELETE",
        undefined,
        b.cookie,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await ok(
        await f.request(
          "store",
          "/api/customer/addresses",
          "GET",
          undefined,
          b.cookie,
        ),
      )
    ).addresses.length,
    0,
  );
  const items = [
    { variantId: "MA-SC05-8", quantity: 2 },
    { variantId: "MA-SC05-7", quantity: 1 },
  ];
  await ok(await f.request("store", "/api/cart", "PUT", { items }, a.cookie));
  assert.equal(
    (
      await ok(
        await f.request("store", "/api/cart", "GET", undefined, a.cookie),
      )
    ).items.length,
    2,
  );
  assert.equal(
    (
      await ok(
        await f.request("store", "/api/cart", "GET", undefined, b.cookie),
      )
    ).items.length,
    0,
  );
  const exported = await f.request(
    "store",
    "/api/customer/export",
    "GET",
    undefined,
    a.cookie,
  );
  assert.equal(exported.status, 200);
  assert.match(await exported.text(), /Verified customer/);
  await ok(await f.request("store", "/api/auth/logout", "POST", {}, a.cookie));
  assert.equal(
    (
      await f.request(
        "store",
        "/api/customer/profile",
        "GET",
        undefined,
        a.cookie,
      )
    ).status,
    401,
  );
});

test("shipping zones, excluded postcodes, aggregate weights, discount thresholds and stock validate on the server", async () => {
  const f = fixture();
  f.ready();
  const a = await f.administrator(),
    u = await f.customer();
  await ok(
    await f.request(
      "admin",
      "/api/admin/shipping/zones/gb-test",
      "PUT",
      {
        name: "Test GB",
        countries: ["GB"],
        excluded_postcode_prefixes: ["BT"],
        active: true,
      },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/shipping/methods/test-weight",
      "PUT",
      {
        zone_id: "gb-test",
        name: "Test weight tariff",
        provider: "manual",
        enabled: true,
        base_pence: 200,
        per_kg_pence: 100,
        free_over_pence: 20000,
        max_weight_g: 1000,
        max_dimension_mm: 1000,
        estimated_days: "Test only",
      },
      a.cookie,
    ),
  );
  const b = {
    ...orderBody(),
    items: [
      { variantId: "MA-SC05-8", quantity: 1 },
      { variantId: "MA-SC05-7", quantity: 1 },
    ],
    shippingMethodId: "test-weight",
    couponCode: "MAYSA15",
  };
  const q = await ok(
    await f.request("store", "/api/checkout/quote", "POST", b, u.cookie),
  );
  assert.equal(q.items.length, 2);
  assert.equal(q.weightG, 600);
  assert.equal(q.shippingPence, 300);
  assert.equal(q.discountPence, 2220);
  assert.equal(q.totalPence, 12880);
  assert.equal(
    (
      await f.request(
        "store",
        "/api/checkout/quote",
        "POST",
        { ...b, shippingAddress: { ...shippingAddress, postcode: "BT1 1AA" } },
        u.cookie,
      )
    ).status,
    422,
  );
  assert.equal(
    (
      await f.request(
        "store",
        "/api/checkout/quote",
        "POST",
        { ...b, items: [{ variantId: "MA-SC05-8", quantity: 4 }] },
        u.cookie,
      )
    ).status,
    422,
  );
  assert.equal(
    (
      await f.request(
        "store",
        "/api/checkout/quote",
        "POST",
        { ...b, shippingAddress: { ...shippingAddress, postcode: "QQ1 1QQ" } },
        u.cookie,
      )
    ).status,
    422,
  );
});

test("settings, content, CRM, contacts, followups and templates persist and no mail is simulated", async () => {
  const f = fixture(),
    a = await f.administrator();
  await ok(
    await f.request(
      "admin",
      "/api/admin/settings",
      "PUT",
      {
        settings: {
          site: { name: "MAYSA persisted site", logo: "/LOGO.png" },
          commerce_enabled: false,
        },
      },
      a.cookie,
    ),
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/content/about",
      "PUT",
      {
        title: "Verified about",
        blocks: [{ type: "paragraph", text: "Persisted content" }],
        published: true,
      },
      a.cookie,
    ),
  );
  const site = await ok(await f.request("store", "/api/site"));
  assert.match(JSON.stringify(site), /Persisted content/);
  const mid = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/manufacturers",
        "POST",
        {
          company_name: "Synthetic supplier",
          email: "supplier@example.invalid",
          website: "https://example.invalid",
          details: { source: "test only" },
        },
        a.cookie,
      ),
    )
  ).id;
  await ok(
    await f.request(
      "admin",
      "/api/admin/manufacturer-contacts",
      "POST",
      {
        manufacturer_id: mid,
        name: "Test contact",
        email: "contact@example.invalid",
      },
      a.cookie,
    ),
    201,
  );
  const follow = (
    await ok(
      await f.request(
        "admin",
        "/api/admin/follow-ups",
        "POST",
        {
          manufacturer_id: mid,
          due_at: "2027-01-02",
          note: "Synthetic follow-up",
        },
        a.cookie,
      ),
      201,
    )
  ).id;
  await ok(
    await f.request(
      "admin",
      "/api/admin/follow-ups/" + follow,
      "PUT",
      { status: "completed" },
      a.cookie,
    ),
  );
  const crm = await ok(
    await f.request(
      "admin",
      "/api/admin/manufacturers",
      "GET",
      undefined,
      a.cookie,
    ),
  );
  assert.equal(crm.records.length, 1);
  assert.equal(crm.contacts.length, 1);
  assert.equal(crm.followUps[0].status, "completed");
  const template = await ok(
    await f.request(
      "admin",
      "/api/admin/email-templates",
      "POST",
      { name: "Test template", subject: "Test", body: "Test body" },
      a.cookie,
    ),
  );
  assert.ok(template.id);
  const integrations = await ok(
    await f.request(
      "admin",
      "/api/admin/integrations",
      "GET",
      undefined,
      a.cookie,
    ),
  );
  assert.equal(integrations.email, false);
  assert.equal(integrations.paypal, false);
  assert.equal(integrations.evri, false);
  assert.equal(integrations.inpost, false);
});

test("PWA manifest icon dimensions and sensitive cache exclusions are valid", () => {
  const manifest = JSON.parse(
    fs.readFileSync("public/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  for (const icon of manifest.icons) {
    const bytes = fs.readFileSync("public" + icon.src),
      [width, height] = icon.sizes.split("x").map(Number);
    assert.equal(bytes.readUInt32BE(16), width);
    assert.equal(bytes.readUInt32BE(20), height);
  }
  const sw = fs.readFileSync("public/sw.js", "utf8");
  assert.match(sw, /api\|auth\|portal\|checkout/);
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /no-store/);
  assert.match(sw, /offline.html/);
});

test("carrier handoff persists actual packed measurements and never fabricates a booking or exposes customer addresses", async () => {
  const f = fixture();
  f.ready();
  const a = await f.administrator(),
    viewer = await f.administrator("viewer"),
    u = await f.customer();
  const created = await ok(
      await f.request("store", "/api/orders", "POST", orderBody(), u.cookie, {
        "Idempotency-Key": "carrier-plan-test",
      }),
      201,
    ),
    oid = created.order.id;
  const packet = {
    carrier: "inpost",
    weightG: 420,
    lengthMm: 300,
    widthMm: 220,
    heightMm: 120,
    measurementsConfirmed: true,
  };
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/orders/" + oid + "/fulfillment-plans",
        "POST",
        packet,
        a.cookie,
      )
    ).status,
    409,
  );
  await ok(
    await f.request(
      "admin",
      "/api/admin/orders/" + oid + "/confirm-bank",
      "POST",
      { reference: "TEST-ONLY-NO-TRANSFER" },
      a.cookie,
    ),
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/orders/" + oid + "/fulfillment-plans",
        "POST",
        { ...packet, measurementsConfirmed: false },
        a.cookie,
      )
    ).status,
    422,
  );
  const prepared = await ok(
    await f.request(
      "admin",
      "/api/admin/orders/" + oid + "/fulfillment-plans",
      "POST",
      packet,
      a.cookie,
    ),
    201,
  );
  assert.equal(prepared.packet.bookingCreated, false);
  assert.equal(
    (
      await ok(
        await f.request(
          "admin",
          "/api/admin/orders/" + oid + "/fulfillment-plans",
          "GET",
          undefined,
          a.cookie,
        ),
      )
    ).plans.length,
    1,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/orders/" + oid + "/fulfillment-plans",
        "GET",
        undefined,
        viewer.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/shipping/inpost/test-connection",
        "POST",
        {},
        a.cookie,
      )
    ).status,
    503,
  );
  const readiness = await ok(
    await f.request(
      "admin",
      "/api/admin/shipping/readiness",
      "GET",
      undefined,
      a.cookie,
    ),
  );
  assert.equal(readiness.providers.inpost.bookingEnabled, false);
});

test("manual bank refunds require a confirmed real transfer reference and reconcile totals once", async () => {
  const f = fixture();
  f.ready();
  const a = await f.administrator(),
    u = await f.customer();
  const order = (
    await ok(
      await f.request("store", "/api/orders", "POST", orderBody(), u.cookie, {
        "Idempotency-Key": "refund-confirmation-test",
      }),
      201,
    )
  ).order;
  await ok(
    await f.request(
      "admin",
      "/api/admin/orders/" + order.id + "/confirm-bank",
      "POST",
      { reference: "TEST-ONLY" },
      a.cookie,
    ),
  );
  const endpoint = "/api/admin/orders/" + order.id + "/refund",
    headers = { "Idempotency-Key": "bank-refund-test" },
    b = { amountPence: 100, reason: "Test only" };
  assert.equal(
    (await f.request("admin", endpoint, "POST", b, a.cookie, headers)).status,
    422,
  );
  await ok(
    await f.request(
      "admin",
      endpoint,
      "POST",
      { ...b, manualConfirmed: true, reference: "TEST-ONLY-REFUND" },
      a.cookie,
      headers,
    ),
  );
  await ok(
    await f.request(
      "admin",
      endpoint,
      "POST",
      { ...b, manualConfirmed: true, reference: "TEST-ONLY-REFUND" },
      a.cookie,
      headers,
    ),
  );
  assert.equal(
    (
      f.sqlite
        .prepare(
          "SELECT SUM(amount_pence) AS total FROM mc_refunds WHERE status='completed'",
        )
        .get() as any
    ).total,
    100,
  );
});

test("large multi-product quote stays within binding query budgets and uses the selected variant SKU and price", async () => {
  const f = fixture();
  f.ready();
  const u = await f.customer();
  f.sqlite.exec(
    "UPDATE mc_variants SET sku='VERIFIED-VARIANT-SKU',price_pence=6666 WHERE id='MA-SC05-8'",
  );
  const items = f.sqlite
    .prepare(
      "SELECT id AS variantId,1 AS quantity FROM mc_variants WHERE active=1",
    )
    .all();
  let calls = 0;
  const prepare = f.env.DB.prepare.bind(f.env.DB);
  f.env.DB.prepare = (query: string) => {
    calls++;
    return prepare(query);
  };
  const q = await ok(
    await f.request(
      "store",
      "/api/checkout/quote",
      "POST",
      { ...orderBody(), items },
      u.cookie,
    ),
  );
  assert.equal(q.items.length, 33);
  assert.ok(calls < 50, "Quote exceeded free-tier D1 query allowance");
  const selected = q.items.find((i: any) => i.variantId === "MA-SC05-8");
  assert.equal(selected.sku, "VERIFIED-VARIANT-SKU");
  assert.equal(selected.unitPricePence, 6666);
});

test("production HTTP redirects only recognized hosts to HTTPS without open redirects", async () => {
  const f = fixture();
  f.env.APP_ENV = "production";
  for (const origin of [
    f.env.STOREFRONT_ORIGIN,
    f.env.AUTH_ORIGIN,
    f.env.ADMIN_ORIGIN,
  ]) {
    const r = await handle(
      new Request(origin.replace("https:", "http:") + "/shop?from=test"),
      f.env,
    );
    assert.equal(r.status, 308);
    assert.equal(r.headers.get("Location"), origin + "/shop?from=test");
  }
  assert.equal(
    (await handle(new Request("http://untrusted.invalid/"), f.env)).status,
    421,
  );
});

test("admin Turnstile public configuration works while customer authentication routes remain blocked", async () => {
  const f = fixture();
  f.env.TURNSTILE_SITE_KEY = "public-site-key";
  f.env.TURNSTILE_SECRET = "private-widget-secret";
  for (const path of ["/api/auth/config", "/api/admin/auth/config"]) {
    const c = await ok(await f.request("admin", path));
    assert.equal(c.turnstileSiteKey, "public-site-key");
    assert.equal(JSON.stringify(c).includes("private-widget-secret"), false);
  }
  assert.equal(
    (
      await f.request("admin", "/api/auth/login", "POST", {
        email: "test@example.invalid",
        password: "Test-password-123",
      })
    ).status,
    404,
  );
  assert.equal(
    (await f.request("store", "/api/admin/auth/config")).status,
    404,
  );
});

test("private labels cannot leak through viewer/editor media permissions", async () => {
  const f = fixture(),
    a = await f.administrator(),
    viewer = await f.administrator("viewer"),
    editor = await f.administrator("editor");
  const bytes = fs.readFileSync("public/icons/icon-192.png");
  const upload = (cookie: string) =>
    handle(
      new Request(f.env.ADMIN_ORIGIN + "/api/admin/media", {
        method: "POST",
        headers: {
          Origin: f.env.ADMIN_ORIGIN,
          "X-Maysa-Request": "1",
          Cookie: cookie,
          "Content-Type": "image/png",
          "X-Media-Visibility": "private",
        },
        body: bytes,
      }),
      f.env,
    );
  const item = (await ok(await upload(a.cookie), 201)).media;
  assert.equal(
    (
      await ok(
        await f.request(
          "admin",
          "/api/admin/media",
          "GET",
          undefined,
          viewer.cookie,
        ),
      )
    ).media.length,
    0,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/media/" + item.id,
        "GET",
        undefined,
        viewer.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/media/" + item.id,
        "GET",
        undefined,
        editor.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + item.id,
        "PUT",
        { alt: "Unauthorized edit" },
        editor.cookie,
      )
    ).status,
    403,
  );
  assert.equal((await upload(editor.cookie)).status, 403);
  assert.equal(
    (await f.request("admin", "/media/" + item.id, "GET", undefined, a.cookie))
      .status,
    200,
  );
});

test("authentication configuration keeps storefront handoff in its own environment", async () => {
  const f = fixture();
  f.env.STOREFRONT_ORIGIN = "https://isolated-preview.example.invalid";
  const config = await ok(await f.request("auth", "/api/auth/config"));
  assert.equal(
    config.storefrontOrigin,
    "https://isolated-preview.example.invalid",
  );
  const start = await f.request("store", "/auth/start?next=%2Fportal");
  assert.ok(start.headers.get("location")?.startsWith(f.env.AUTH_ORIGIN));
});
