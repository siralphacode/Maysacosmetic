import type { Context, Row } from "./types.ts";
import {
  admin,
  audit,
  body,
  cookie,
  cookieHeader,
  digest,
  fail,
  future,
  id,
  integer,
  json,
  money,
  one,
  randomToken,
  rateLimit,
  rows,
  session,
  sql,
  text,
  timestamp,
} from "./core.ts";
export async function setting(c: Context, key: string, fallback: any = null) {
  const r = await one(c, "SELECT value FROM mc_settings WHERE key=?", key);
  return r ? JSON.parse(r.value) : fallback;
}
export function address(input: any) {
  if (!input || typeof input !== "object")
    fail(422, "Shipping address is required.");
  const a = {
    firstName: text(input.firstName, "First name", 80),
    lastName: text(input.lastName, "Last name", 80),
    company: text(input.company, "Company", 120, false),
    line1: text(input.line1, "Address line 1", 180),
    line2: text(input.line2, "Address line 2", 180, false),
    city: text(input.city, "City", 100),
    region: text(input.region, "County/region", 100),
    postcode: text(input.postcode, "Postcode", 20)
      .toUpperCase()
      .replace(/\s+/g, ""),
    country: text(input.country, "Country", 2).toUpperCase(),
    phone: text(input.phone, "Phone", 30),
    instructions: text(input.instructions, "Delivery instructions", 500, false),
  };
  if (!/^[A-Z]{2}$/.test(a.country) || !/^\+?[\d ()-]{7,30}$/.test(a.phone))
    fail(422, "Country or phone is invalid.");
  if (a.country === "GB") {
    if (
      !/^(?:GIR0AA|(?:[A-PR-UWYZ]\d\d?|[A-PR-UWYZ][A-HK-Y]\d\d?|[A-PR-UWYZ]\d[A-HJKPSTUW]|[A-PR-UWYZ][A-HK-Y]\d[ABEHMNPRVWXY])\d[ABD-HJLNP-UW-Z]{2})$/.test(
        a.postcode,
      )
    )
      fail(422, "Enter a valid UK postcode.");
    a.postcode = a.postcode.slice(0, -3) + " " + a.postcode.slice(-3);
  } else if (!/^[A-Z0-9 -]{2,20}$/.test(a.postcode))
    fail(422, "Enter a valid postal code.");
  return a;
}
async function hiddenMedia(c: Context) {
  return (
    await rows(
      c,
      "WITH RECURSIVE hidden(media_id) AS (SELECT media_id FROM mc_media_overrides WHERE hidden=1 UNION SELECT o.media_id FROM mc_media_overrides o JOIN hidden h ON o.replacement_id=h.media_id) SELECT media_id FROM hidden",
    )
  ).map((r) => r.media_id);
}
export async function products(
  c: Context,
  includeUnpublished = false,
): Promise<Row[]> {
  const list = await rows(
    c,
    "SELECT p.*,c.name AS category FROM mc_products p LEFT JOIN mc_categories c ON c.id=p.category_id" +
      (includeUnpublished
        ? ""
        : " WHERE p.published=1 AND p.archived_at IS NULL") +
      " ORDER BY p.featured DESC,p.name",
  );
  const variants = await rows(
    c,
    "SELECT v.*,i.on_hand,i.reserved,i.verified_at,i.low_stock_threshold FROM mc_variants v JOIN mc_inventory i ON i.variant_id=v.id",
  );
  const images = await rows(
    c,
    "SELECT i.*,m.status AS media_status,m.visibility,m.mime_type,COALESCE(o.hidden,0) AS media_hidden FROM mc_product_images i LEFT JOIN mc_media m ON m.id=i.media_id LEFT JOIN mc_media_overrides o ON o.media_id=i.media_id ORDER BY i.is_primary DESC,i.position",
  );
  const hidden = new Set(await hiddenMedia(c));
  return list.map((p) => {
    const vs = variants.filter(
      (v) => v.product_id === p.id && (includeUnpublished || v.active === 1),
    );
    const imgs: Row[] = images
      .filter(
        (i) =>
          i.product_id === p.id &&
          !hidden.has(i.media_id) &&
          (!i.media_id ||
            (i.media_status === "active" &&
              !i.media_hidden &&
              (includeUnpublished || i.visibility === "public"))),
      )
      .map((i) => ({
        ...i,
        url: i.media_id ? "/media/" + i.media_id : i.legacy_url,
      }));
    return {
      ...p,
      price: (p.sale_price_pence ?? p.price_pence) / 100,
      variants: vs.map((v): Row => ({
        ...v,
        available: v.verified_at ? Math.max(0, v.on_hand - v.reserved) : 0,
      })),
      image:
        imgs.find((i) => !i.mime_type?.startsWith("video/"))?.url ||
        "/LOGO.png",
      galleryImages: imgs
        .filter((i) => !i.mime_type?.startsWith("video/"))
        .map((i) => i.url),
      images: imgs,
      desc: p.description,
      faName: "",
      faDesc: "",
      dimensionsEn: p.dimensions_text,
      dimensionsFa: "",
      materialEn: p.material,
      materialFa: "",
      status: vs.some((v) => v.verified_at && v.on_hand - v.reserved > 0)
        ? "In Stock"
        : "Out of Stock",
    };
  });
}
export async function cart(c: Context) {
  const u = await session(c, false),
    raw = cookie(c, "mc_cart"),
    hash = raw ? await digest(raw) : null;
  let found = hash
    ? await one(
        c,
        "SELECT * FROM mc_carts WHERE token_hash=? AND converted_at IS NULL",
        hash,
      )
    : null;
  if (found?.customer_id && found.customer_id !== u?.id) found = null;
  if (!found && u)
    found = await one(
      c,
      "SELECT * FROM mc_carts WHERE customer_id=? AND converted_at IS NULL ORDER BY updated_at DESC LIMIT 1",
      u.id,
    );
  let setCookie: string | undefined;
  if (!found) {
    const token = randomToken(),
      cid = id(),
      now = timestamp();
    await sql(
      c,
      "INSERT INTO mc_carts(id,customer_id,token_hash,created_at,updated_at) VALUES(?,?,?,?,?)",
      cid,
      u?.id || null,
      await digest(token),
      now,
      now,
    ).run();
    found = { id: cid, customer_id: u?.id || null };
    setCookie = cookieHeader(c, "mc_cart", token, 2592000);
  } else if (u && !found.customer_id) {
    await sql(
      c,
      "UPDATE mc_carts SET customer_id=? WHERE id=? AND customer_id IS NULL",
      u.id,
      found.id,
    ).run();
    found.customer_id = u.id;
  }
  return { record: found!, setCookie };
}
export async function cartPayload(c: Context, cid: string) {
  const all = await products(c),
    items = await rows(c, "SELECT * FROM mc_cart_items WHERE cart_id=?", cid);
  return items.map((i) => {
    const p = all.find((p) =>
      p.variants.some((v: Row) => v.id === i.variant_id),
    );
    return {
      variantId: i.variant_id,
      quantity: i.quantity,
      product: p
        ? {
            ...p,
            price:
              (p.variants.find((v: Row) => v.id === i.variant_id)
                ?.price_pence ??
                p.sale_price_pence ??
                p.price_pence) / 100,
          }
        : null,
    };
  });
}
export async function quote(c: Context, b: Row) {
  const a = address(b.shippingAddress);
  let requested = b.items;
  if (
    !Array.isArray(requested) ||
    requested.length < 1 ||
    requested.length > 50
  )
    fail(422, "Choose between 1 and 50 cart items.");
  const merged = new Map<string, number>();
  for (const i of requested) {
    const vid = text(i.variantId, "Variant", 120),
      qty = integer(i.quantity, "Quantity", 1, 99);
    merged.set(vid, integer((merged.get(vid) || 0) + qty, "Quantity", 1, 99));
  }
  const variantIds = [...merged.keys()];
  const stocked = await rows(
    c,
    "SELECT v.id AS variant_id,v.name AS variant_name,v.sku AS variant_sku,v.price_pence AS variant_price,v.weight_g AS variant_weight,p.*,i.on_hand,i.reserved,i.verified_at FROM mc_variants v JOIN mc_products p ON p.id=v.product_id JOIN mc_inventory i ON i.variant_id=v.id WHERE v.id IN (" +
      variantIds.map(() => "?").join(",") +
      ") AND v.active=1 AND p.published=1 AND p.archived_at IS NULL",
    ...variantIds,
  );
  const productIds = [...new Set(stocked.map((p) => p.id))];
  const imageRows = productIds.length
    ? await rows(
        c,
        "SELECT product_id,media_id,legacy_url FROM mc_product_images WHERE product_id IN (" +
          productIds.map(() => "?").join(",") +
          ") ORDER BY is_primary DESC,position",
        ...productIds,
      )
    : [];
  const items: Row[] = [];
  let subtotal = 0,
    weight = 0,
    maxDimension = 0;
  for (const [vid, qty] of merged) {
    const p = stocked.find((p) => p.variant_id === vid);
    if (!p) fail(422, "A product is no longer available.");
    if (!p.verified_at || p.on_hand - p.reserved < qty)
      fail(409, "Insufficient stock for " + p.name + ".", "INSUFFICIENT_STOCK");
    const grams = p.variant_weight ?? p.weight_g;
    if (!grams || !p.length_mm || !p.width_mm || !p.height_mm)
      fail(
        409,
        "Parcel measurements need confirmation for " + p.name + ".",
        "MEASUREMENTS_REQUIRED",
      );
    const price = p.variant_price ?? p.sale_price_pence ?? p.price_pence;
    subtotal += price * qty;
    weight += grams * qty;
    maxDimension = Math.max(maxDimension, p.length_mm, p.width_mm, p.height_mm);
    const img = imageRows.find((image) => image.product_id === p.id);
    items.push({
      variantId: vid,
      productId: p.id,
      sku: p.variant_sku,
      name:
        p.name + (p.variant_name === "Original" ? "" : " - " + p.variant_name),
      quantity: qty,
      unitPricePence: price,
      image: img?.media_id ? "/media/" + img.media_id : img?.legacy_url || "",
      discountPence: 0,
    });
  }
  let coupon: Row | null = null,
    discount = 0;
  const code =
    typeof b.couponCode === "string" ? b.couponCode.trim().toUpperCase() : "";
  if (code) {
    coupon = await one(
      c,
      "SELECT * FROM mc_coupons WHERE code=? AND active=1",
      code,
    );
    const now = timestamp();
    if (
      !coupon ||
      (coupon.starts_at && coupon.starts_at > now) ||
      (coupon.ends_at && coupon.ends_at <= now) ||
      (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) ||
      subtotal < coupon.minimum_pence
    )
      fail(422, "This discount code is unavailable.");
    for (const item of items)
      if (!coupon.product_id || item.productId === coupon.product_id) {
        item.discountPence = Math.round(
          (item.unitPricePence * item.quantity * coupon.discount_bps) / 10000,
        );
        discount += item.discountPence;
      }
    if (!discount) fail(422, "This discount does not apply to these products.");
  }
  const methods = await rows(
    c,
    "SELECT m.*,z.countries,z.excluded_postcode_prefixes FROM mc_shipping_methods m JOIN mc_shipping_zones z ON z.id=m.zone_id WHERE m.enabled=1 AND z.active=1",
  );
  const available = methods
    .filter(
      (m) =>
        JSON.parse(m.countries).includes(a.country) &&
        !JSON.parse(m.excluded_postcode_prefixes).some((p: string) =>
          a.postcode
            .replace(/ /g, "")
            .startsWith(p.toUpperCase().replace(/ /g, "")),
        ) &&
        weight <= m.max_weight_g &&
        maxDimension <= m.max_dimension_mm,
    )
    .map((m) => ({
      id: m.id,
      name: m.name,
      provider: m.provider,
      estimatedDays: m.estimated_days,
      pricePence:
        m.free_over_pence !== null && subtotal - discount >= m.free_over_pence
          ? 0
          : m.base_pence + Math.ceil(weight / 1000) * m.per_kg_pence,
    }));
  const method =
    available.find((m) => m.id === b.shippingMethodId) ||
    (!b.shippingMethodId ? available[0] : null);
  if (!method)
    fail(422, "No configured shipping method serves this parcel and address.");
  if (method.provider !== "manual")
    fail(
      503,
      "This carrier requires a configured official API. Choose a manual delivery method.",
    );
  const vatBps = integer(
      await setting(c, "vat_bps", 0),
      "VAT basis points",
      0,
      3000,
    ),
    total = subtotal - discount + method.pricePence;
  return {
    items,
    subtotalPence: subtotal,
    discountPence: discount,
    shippingPence: method.pricePence,
    vatPence: Math.round((total * vatBps) / (10000 + vatBps)),
    totalPence: total,
    currency: "GBP",
    shippingMethods: available,
    shippingMethod: method,
    shippingAddress: a,
    billingAddress: b.billingAddress ? address(b.billingAddress) : a,
    couponCode: coupon?.code || null,
    weightG: weight,
  };
}
export async function orderDetail(c: Context, oid: string): Promise<Row> {
  const o = await one(c, "SELECT * FROM mc_orders WHERE id=?", oid);
  if (!o) fail(404, "Order not found.");
  return {
    ...o,
    shipping_address: JSON.parse(o.shipping_address),
    billing_address: JSON.parse(o.billing_address),
    items: await rows(c, "SELECT * FROM mc_order_items WHERE order_id=?", oid),
    history: await rows(
      c,
      "SELECT * FROM mc_order_history WHERE order_id=? ORDER BY created_at",
      oid,
    ),
    payments: await rows(
      c,
      "SELECT id,provider,provider_order_id,capture_id,amount_pence,currency,status,fee_pence,created_at FROM mc_payments WHERE order_id=?",
      oid,
    ),
    shipments: await rows(
      c,
      "SELECT * FROM mc_shipments WHERE order_id=?",
      oid,
    ),
    refunds: await rows(
      c,
      "SELECT id,amount_pence,status,created_at FROM mc_refunds WHERE order_id=?",
      oid,
    ),
  };
}
export async function createOrder(c: Context, b: Row) {
  const u = (await session(c))!;
  if (!u.email_verified_at)
    fail(403, "Verify your email before checkout.", "EMAIL_UNVERIFIED");
  if (!(await setting(c, "commerce_enabled", false)))
    fail(
      503,
      "Checkout is awaiting final business configuration.",
      "CHECKOUT_DISABLED",
    );
  await rateLimit(c, "checkout", 10, 3600, u.id);
  const key = text(
    c.request.headers.get("Idempotency-Key"),
    "Checkout request ID",
    80,
  );
  const hash = await digest(JSON.stringify(b));
  const existing = await one(
    c,
    "SELECT id,request_hash FROM mc_orders WHERE customer_id=? AND idempotency_key=?",
    u.id,
    key,
  );
  if (existing) {
    if (existing.request_hash !== hash)
      fail(
        409,
        "This checkout request has already been used with different details.",
      );
    return orderDetail(c, existing.id);
  }
  if (!["paypal", "bank"].includes(b.paymentMethod))
    fail(422, "Choose a supported payment method.");
  const q = await quote(c, b),
    method = b.paymentMethod === "bank" ? "bank" : "paypal";
  if (q.totalPence <= 0) fail(422, "Order total must be positive.");
  if (method === "bank") {
    const bank = await setting(c, "bank_transfer", {});
    if (
      !bank.enabled ||
      !bank.accountHolder ||
      !bank.accountNumber ||
      !bank.sortCode
    )
      fail(503, "Bank transfer is not configured.");
  }
  const oid = id(),
    now = timestamp();
  const statements = [
    sql(
      c,
      "INSERT INTO mc_orders(id,customer_id,idempotency_key,request_hash,payment_method,subtotal_pence,discount_pence,shipping_pence,vat_pence,total_pence,coupon_code,shipping_method_id,shipping_address,billing_address,expires_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      oid,
      u.id,
      key,
      hash,
      method,
      q.subtotalPence,
      q.discountPence,
      q.shippingPence,
      q.vatPence,
      q.totalPence,
      q.couponCode,
      q.shippingMethod.id,
      JSON.stringify(q.shippingAddress),
      JSON.stringify(q.billingAddress),
      future(method === "bank" ? 86400 : 3600),
      now,
      now,
    ),
    ...q.items.map((i) =>
      sql(
        c,
        "INSERT INTO mc_order_items(id,order_id,variant_id,product_id,sku,name,image_url,quantity,unit_price_pence,discount_pence) VALUES(?,?,?,?,?,?,?,?,?,?)",
        id(),
        oid,
        i.variantId,
        i.productId,
        i.sku,
        i.name,
        i.image,
        i.quantity,
        i.unitPricePence,
        i.discountPence,
      ),
    ),
    sql(
      c,
      "INSERT INTO mc_payments(id,order_id,provider,amount_pence,created_at,updated_at) VALUES(?,?,?,?,?,?)",
      id(),
      oid,
      method,
      q.totalPence,
      now,
      now,
    ),
    sql(
      c,
      "INSERT INTO mc_order_history(id,order_id,to_status,actor_id,created_at) VALUES(?,?,'pending_payment',?,?)",
      id(),
      oid,
      u.id,
      now,
    ),
  ];
  try {
    await c.env.DB.batch(statements);
  } catch (error) {
    const retry = await one(
      c,
      "SELECT id,request_hash FROM mc_orders WHERE customer_id=? AND idempotency_key=?",
      u.id,
      key,
    );
    if (retry && retry.request_hash === hash) return orderDetail(c, retry.id);
    if (String(error).includes("INSUFFICIENT_STOCK"))
      fail(409, "Stock changed. Refresh your cart.");
    if (String(error).includes("COUPON_UNAVAILABLE"))
      fail(409, "Discount availability changed.");
    throw error;
  }
  await audit(c, u.id, "ORDER_CREATED", "order", oid);
  return orderDetail(c, oid);
}
export async function commerceRoutes(c: Context): Promise<Response | null> {
  const p = c.url.pathname,
    m = c.request.method;
  const couponInfo = p.match(/^\/api\/coupons\/([A-Za-z0-9_-]+)$/);
  if (couponInfo && m === "GET" && c.host === "store") {
    const r = await one(
      c,
      "SELECT discount_bps,product_id,starts_at,ends_at,active,max_uses,used_count FROM mc_coupons WHERE code=?",
      couponInfo[1],
    );
    if (
      !r ||
      !r.active ||
      (r.starts_at && r.starts_at > timestamp()) ||
      (r.ends_at && r.ends_at <= timestamp()) ||
      (r.max_uses !== null && r.used_count >= r.max_uses)
    )
      fail(422, "Discount code unavailable.");
    return json({ discountBps: r.discount_bps, productId: r.product_id });
  }
  if (p === "/api/branding" && m === "GET") {
    const site = await setting(c, "site", {});
    return json({
      site: {
        logo: site.logo || "/assets/maysa-mark-transparent.png",
        logoMonochrome: site.logoMonochrome ?? !site.logo,
        companyName: "MAYSA COSMETIC",
      },
    });
  }
  if (p === "/api/catalog" && m === "GET" && c.host === "store")
    return json({
      products: await products(c),
      categories: await rows(c, "SELECT * FROM mc_categories ORDER BY name"),
      collections: await rows(c, "SELECT * FROM mc_collections ORDER BY name"),
    });
  if (p === "/api/site" && m === "GET" && c.host === "store") {
    const hidden = await hiddenMedia(c);
    return json({
      site: await setting(c, "site", {}),
      hiddenAssets: hidden.length
        ? (
            await rows(
              c,
              "WITH RECURSIVE hidden(media_id) AS (SELECT media_id FROM mc_media_overrides WHERE hidden=1 UNION SELECT o.media_id FROM mc_media_overrides o JOIN hidden h ON o.replacement_id=h.media_id) SELECT a.path FROM mc_media_aliases a JOIN hidden h ON h.media_id=a.media_id",
            )
          ).map((r) => r.path)
        : [],
      banners: (
        await rows(
          c,
          "SELECT b.*,CASE WHEN b.media_id IS NOT NULL THEN ?||b.media_id ELSE b.legacy_url END AS image FROM mc_banners b WHERE active=1 ORDER BY position",
          "/media/",
        )
      ).filter((b) => !hidden.includes(b.media_id)),
      pages: await rows(c, "SELECT * FROM mc_content_pages WHERE published=1"),
      checkoutEnabled: await setting(c, "commerce_enabled", false),
    });
  }
  if (p === "/api/checkout/config" && m === "GET" && c.host === "store")
    return json({
      paypalClientId: c.env.PAYPAL_CLIENT_ID || "",
      paypalEnvironment: c.env.PAYPAL_ENV || "sandbox",
      paypalConfigured: Boolean(
        !(c.env.PREVIEW_MODE === "true" && c.env.PAYPAL_ENV === "live") &&
        c.env.PAYPAL_CLIENT_ID &&
        c.env.PAYPAL_SECRET &&
        c.env.PAYPAL_MERCHANT_ID &&
        c.env.PAYPAL_WEBHOOK_ID,
      ),
      bank: await setting(c, "bank_transfer", { enabled: false }),
      checkoutEnabled: await setting(c, "commerce_enabled", false),
    });
  if (p === "/api/cart" && c.host === "store" && (m === "GET" || m === "PUT")) {
    const cr = await cart(c);
    if (m === "PUT") {
      const b = await body(c);
      if (!Array.isArray(b.items) || b.items.length > 50)
        fail(422, "Invalid cart.");
      const map = new Map<string, number>();
      for (const item of b.items) {
        const v = text(item.variantId, "Variant", 120);
        if (map.has(v)) fail(422, "Duplicate cart item.");
        map.set(v, integer(item.quantity, "Quantity", 1, 99));
        if (
          !(await one(
            c,
            "SELECT v.id FROM mc_variants v JOIN mc_products p ON p.id=v.product_id WHERE v.id=? AND v.active=1 AND p.published=1 AND p.archived_at IS NULL",
            v,
          ))
        )
          fail(422, "Product unavailable.");
      }
      await c.env.DB.batch([
        sql(c, "DELETE FROM mc_cart_items WHERE cart_id=?", cr.record.id),
        ...Array.from(map, ([v, q]) =>
          sql(c, "INSERT INTO mc_cart_items VALUES(?,?,?)", cr.record.id, v, q),
        ),
        sql(
          c,
          "UPDATE mc_carts SET updated_at=? WHERE id=?",
          timestamp(),
          cr.record.id,
        ),
      ]);
    }
    return json(
      { id: cr.record.id, items: await cartPayload(c, cr.record.id) },
      200,
      cr.setCookie ? { "Set-Cookie": cr.setCookie } : {},
    );
  }
  if (p === "/api/checkout/quote" && m === "POST" && c.host === "store") {
    await session(c);
    return json(await quote(c, await body(c)));
  }
  if (p === "/api/orders" && m === "POST" && c.host === "store")
    return json({ order: await createOrder(c, await body(c)) }, 201);
  if (p === "/api/customer/orders" && m === "GET" && c.host === "store") {
    const u = (await session(c))!;
    const list = await rows(
      c,
      "SELECT id FROM mc_orders WHERE customer_id=? ORDER BY created_at DESC LIMIT 100",
      u.id,
    );
    return json({
      orders: await Promise.all(list.map((o) => orderDetail(c, o.id))),
    });
  }
  const detail = p.match(/^\/api\/customer\/orders\/([\w-]+)$/);
  if (detail && m === "GET" && c.host === "store") {
    const u = (await session(c))!;
    if (
      !(await one(
        c,
        "SELECT id FROM mc_orders WHERE id=? AND customer_id=?",
        detail[1],
        u.id,
      ))
    )
      fail(404, "Order not found.");
    return json({ order: await orderDetail(c, detail[1]) });
  }
  return null;
}
