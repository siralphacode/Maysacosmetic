import type { Context, Row } from "./types.ts";
import {
  admin,
  audit,
  body,
  email,
  fail,
  id,
  integer,
  json,
  one,
  permissions,
  rows,
  sql,
  text,
  timestamp,
} from "./core.ts";
import { orderDetail, products, setting } from "./commerce.ts";
const boolean = (v: unknown) => (v === true || v === 1 ? 1 : 0);
const slug = (v: unknown) => {
  const s = text(v, "Slug", 160).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s))
    fail(422, "Use a lowercase URL slug.");
  return s;
};
const optionalInt = (v: unknown, label: string) =>
  v === null || v === undefined || v === ""
    ? null
    : integer(v, label, 1, 1000000);
function productData(b: Row) {
  const price = integer(b.price_pence, "Price in pence", 1),
    sale =
      b.sale_price_pence === null ||
      b.sale_price_pence === undefined ||
      b.sale_price_pence === ""
        ? null
        : integer(b.sale_price_pence, "Sale price in pence", 1, price);
  return {
    sku: text(b.sku, "SKU", 100),
    name: text(b.name, "Product name", 255),
    slug: slug(b.slug),
    description: text(b.description, "Description", 20000, false),
    category_id: b.category_id || null,
    price_pence: price,
    sale_price_pence: sale,
    published: boolean(b.published),
    featured: boolean(b.featured),
    material: text(b.material, "Materials", 2000, false),
    dimensions_text: text(b.dimensions_text, "Dimensions", 255, false),
    weight_g: optionalInt(b.weight_g, "Weight"),
    length_mm: optionalInt(b.length_mm, "Length"),
    width_mm: optionalInt(b.width_mm, "Width"),
    height_mm: optionalInt(b.height_mm, "Height"),
    seo_title: text(b.seo_title, "SEO title", 180, false),
    seo_description: text(b.seo_description, "SEO description", 500, false),
  };
}
async function update(
  c: Context,
  table: string,
  key: string,
  value: string,
  data: Row,
) {
  const keys = Object.keys(data);
  return sql(
    c,
    "UPDATE " +
      table +
      " SET " +
      keys.map((k) => k + "=?").join(",") +
      " WHERE " +
      key +
      "=?",
    ...keys.map((k) => data[k]),
    value,
  ).run();
}
async function insert(c: Context, table: string, data: Row) {
  const keys = Object.keys(data);
  return sql(
    c,
    "INSERT INTO " +
      table +
      "(" +
      keys.join(",") +
      ") VALUES(" +
      keys.map(() => "?").join(",") +
      ")",
    ...keys.map((k) => data[k]),
  ).run();
}
export async function adminRoutes(c: Context): Promise<Response | null> {
  if (c.host !== "admin") return null;
  const p = c.url.pathname,
    m = c.request.method;
  if (p === "/api/admin/products" && m === "GET") {
    await admin(c, "catalog:read");
    return json({ products: await products(c, true) });
  }
  if (p === "/api/admin/products" && m === "POST") {
    const u = await admin(c, "catalog:write"),
      b = await body(c),
      data = productData(b),
      pid = id(),
      vid = id(),
      now = timestamp();
    const keys = Object.keys(data);
    await c.env.DB.batch([
      sql(
        c,
        "INSERT INTO mc_products(id," +
          keys.join(",") +
          ",created_at,updated_at) VALUES(" +
          Array(keys.length + 3)
            .fill("?")
            .join(",") +
          ")",
        pid,
        ...keys.map((k) => (data as Row)[k]),
        now,
        now,
      ),
      sql(
        c,
        "INSERT INTO mc_variants(id,product_id,sku,name,created_at,updated_at) VALUES(?,?,?,?,?,?)",
        vid,
        pid,
        data.sku,
        "Original",
        now,
        now,
      ),
      sql(
        c,
        "INSERT INTO mc_inventory(variant_id,updated_at) VALUES(?,?)",
        vid,
        now,
      ),
    ]);
    await audit(c, u.id, "PRODUCT_CREATED", "product", pid);
    return json({ id: pid }, 201);
  }
  const product = p.match(/^\/api\/admin\/products\/([\w-]+)$/);
  if (product && m === "PUT") {
    const u = await admin(c, "catalog:write");
    if (!(await one(c, "SELECT id FROM mc_products WHERE id=?", product[1])))
      fail(404, "Product not found.");
    const data = productData(await body(c));
    await update(c, "mc_products", "id", product[1], {
      ...data,
      updated_at: timestamp(),
    });
    await audit(c, u.id, "PRODUCT_UPDATED", "product", product[1]);
    return json({ ok: true });
  }
  if (product && m === "DELETE") {
    const u = await admin(c, "catalog:write");
    await sql(
      c,
      "UPDATE mc_products SET published=0,archived_at=?,updated_at=? WHERE id=?",
      timestamp(),
      timestamp(),
      product[1],
    ).run();
    await audit(c, u.id, "PRODUCT_ARCHIVED", "product", product[1]);
    return json({ ok: true });
  }
  const variants = p.match(/^\/api\/admin\/products\/([\w-]+)\/variants$/);
  if (variants && m === "POST") {
    const u = await admin(c, "catalog:write"),
      b = await body(c),
      vid = id(),
      now = timestamp();
    await c.env.DB.batch([
      sql(
        c,
        "INSERT INTO mc_variants(id,product_id,sku,name,colour,size,price_pence,weight_g,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        vid,
        variants[1],
        text(b.sku, "SKU", 100),
        text(b.name, "Variant name", 120),
        text(b.colour, "Colour", 80, false),
        text(b.size, "Size", 80, false),
        b.price_pence == null ? null : integer(b.price_pence, "Price", 1),
        optionalInt(b.weight_g, "Weight"),
        boolean(b.active ?? true),
        now,
        now,
      ),
      sql(
        c,
        "INSERT INTO mc_inventory(variant_id,updated_at) VALUES(?,?)",
        vid,
        now,
      ),
    ]);
    await audit(c, u.id, "VARIANT_CREATED", "variant", vid);
    return json({ id: vid }, 201);
  }
  const variant = p.match(/^\/api\/admin\/variants\/([\w-]+)$/);
  if (variant && m === "PUT") {
    const u = await admin(c, "catalog:write"),
      b = await body(c);
    await update(c, "mc_variants", "id", variant[1], {
      sku: text(b.sku, "SKU", 100),
      name: text(b.name, "Name", 120),
      colour: text(b.colour, "Colour", 80, false),
      size: text(b.size, "Size", 80, false),
      price_pence:
        b.price_pence == null ? null : integer(b.price_pence, "Price", 1),
      weight_g: optionalInt(b.weight_g, "Weight"),
      active: boolean(b.active),
      updated_at: timestamp(),
    });
    await audit(c, u.id, "VARIANT_UPDATED", "variant", variant[1]);
    return json({ ok: true });
  }
  const inventory = p.match(/^\/api\/admin\/inventory\/([\w-]+)$/);
  if (inventory && m === "PUT") {
    const u = await admin(c, "catalog:write"),
      b = await body(c),
      qty = integer(b.on_hand, "Stock quantity"),
      threshold = integer(b.low_stock_threshold ?? 5, "Low stock threshold"),
      reason = text(b.reason, "Inventory reason", 500),
      now = timestamp();
    try {
      await c.env.DB.batch([
        sql(
          c,
          "INSERT INTO mc_inventory_movements(id,variant_id,quantity_delta,reserved_delta,reason,actor_id,created_at) SELECT ?,variant_id,?-on_hand,0,?,?,? FROM mc_inventory WHERE variant_id=?",
          id(),
          qty,
          reason,
          u.id,
          now,
          inventory[1],
        ),
        sql(
          c,
          "UPDATE mc_inventory SET on_hand=?,low_stock_threshold=?,verified_at=?,updated_at=? WHERE variant_id=?",
          qty,
          threshold,
          now,
          now,
          inventory[1],
        ),
      ]);
    } catch (e) {
      if (String(e).includes("CHECK"))
        fail(409, "Stock cannot be less than reserved orders.");
      throw e;
    }
    await audit(c, u.id, "INVENTORY_ADJUSTED", "variant", inventory[1], {
      onHand: qty,
    });
    return json({ ok: true });
  }
  const image = p.match(/^\/api\/admin\/products\/([\w-]+)\/images$/);
  if (image && m === "PUT") {
    const u = await admin(c, "media:write"),
      b = await body(c);
    if (!Array.isArray(b.images) || b.images.length > 20)
      fail(422, "Send at most 20 images.");
    if (
      new Set(b.images.map((i: Row) => i.media_id || i.legacy_url)).size !==
      b.images.length
    )
      fail(422, "Duplicate media.");
    const now = timestamp(),
      statements = [
        sql(c, "DELETE FROM mc_product_images WHERE product_id=?", image[1]),
      ];
    for (const [n, i] of b.images.entries()) {
      let mediaId = null,
        url = null;
      if (i.media_id) {
        const media = await one(
          c,
          "SELECT id FROM mc_media WHERE id=? AND status='active' AND visibility='public'",
          text(i.media_id, "Media ID", 80),
        );
        if (!media) fail(422, "Select active public product media.");
        mediaId = media.id;
      } else {
        url = text(i.legacy_url, "Existing image URL", 500);
        if (!/^\/assets\/[\w ./()_-]+$/.test(url) || url.includes(".."))
          fail(422, "Use an existing local asset or upload media.");
      }
      statements.push(
        sql(
          c,
          "INSERT INTO mc_product_images(id,product_id,media_id,legacy_url,alt,position,is_primary,created_at) VALUES(?,?,?,?,?,?,?,?)",
          id(),
          image[1],
          mediaId,
          url,
          text(i.alt, "Alternative text", 255, false),
          n,
          n === 0 ? 1 : 0,
          now,
        ),
      );
    }
    await c.env.DB.batch(statements);
    await audit(c, u.id, "PRODUCT_IMAGES_UPDATED", "product", image[1]);
    return json({ ok: true });
  }
  if (
    (p === "/api/admin/categories" || p === "/api/admin/collections") &&
    (m === "GET" || m === "POST")
  ) {
    const table = p.endsWith("categories") ? "mc_categories" : "mc_collections";
    const u = await admin(c, m === "GET" ? "catalog:read" : "catalog:write");
    if (m === "GET")
      return json({
        records: await rows(c, "SELECT * FROM " + table + " ORDER BY name"),
      });
    const b = await body(c),
      now = timestamp(),
      data: Row = {
        id: id(),
        name: text(b.name, "Name", 120),
        slug: slug(b.slug),
        description: text(b.description, "Description", 2000, false),
        created_at: now,
        updated_at: now,
      };
    if (table === "mc_collections") data.featured = boolean(b.featured);
    await insert(c, table, data);
    await audit(c, u.id, "TAXONOMY_CREATED", table, data.id);
    return json({ record: data }, 201);
  }
  const taxonomy = p.match(
    /^\/api\/admin\/(categories|collections)\/([\w-]+)$/,
  );
  if (taxonomy && m === "PUT") {
    const u = await admin(c, "catalog:write"),
      b = await body(c),
      table = taxonomy[1] === "categories" ? "mc_categories" : "mc_collections";
    await update(c, table, "id", taxonomy[2], {
      name: text(b.name, "Name", 120),
      slug: slug(b.slug),
      description: text(b.description, "Description", 2000, false),
      updated_at: timestamp(),
      ...(table === "mc_collections" ? { featured: boolean(b.featured) } : {}),
    });
    await audit(c, u.id, "TAXONOMY_UPDATED", table, taxonomy[2]);
    return json({ ok: true });
  }
  const pc = p.match(/^\/api\/admin\/products\/([\w-]+)\/collections$/);
  if (pc && m === "PUT") {
    const u = await admin(c, "catalog:write"),
      b = await body(c);
    if (!Array.isArray(b.collectionIds) || b.collectionIds.length > 30)
      fail(422, "Invalid collections.");
    await c.env.DB.batch([
      sql(c, "DELETE FROM mc_product_collections WHERE product_id=?", pc[1]),
      ...b.collectionIds.map((x: unknown) =>
        sql(
          c,
          "INSERT INTO mc_product_collections VALUES(?,?)",
          pc[1],
          text(x, "Collection ID", 80),
        ),
      ),
    ]);
    await audit(c, u.id, "PRODUCT_COLLECTIONS_UPDATED", "product", pc[1]);
    return json({ ok: true });
  }
  if (p === "/api/admin/orders" && m === "GET") {
    await admin(c, "orders:read");
    const status = c.url.searchParams.get("status"),
      search = (c.url.searchParams.get("search") || "").slice(0, 100);
    const params: any[] = ["%" + search + "%"];
    let where = "WHERE id LIKE ?";
    if (status) {
      where += " AND status=?";
      params.push(status);
    }
    return json({
      orders: await rows(
        c,
        "SELECT id,status,payment_method,total_pence,currency,created_at,paid_at FROM mc_orders " +
          where +
          " ORDER BY created_at DESC LIMIT 200",
        ...params,
      ),
    });
  }
  const od = p.match(/^\/api\/admin\/orders\/([\w-]+)$/);
  if (od && m === "GET") {
    const u = await admin(c, "orders:read"),
      o = await orderDetail(c, od[1]);
    if (
      !(permissions[u.role!] || []).some(
        (x) => x === "*" || x === "customers:read",
      )
    ) {
      delete (o as Row).shipping_address;
      delete (o as Row).billing_address;
      delete (o as Row).customer_id;
    }
    return json({ order: o });
  }
  const transition = p.match(/^\/api\/admin\/orders\/([\w-]+)\/status$/);
  if (transition && m === "POST") {
    const u = await admin(c, "orders:write"),
      b = await body(c),
      to = text(b.status, "Status", 30);
    if (
      !["processing", "packed", "shipped", "delivered", "cancelled"].includes(
        to,
      )
    )
      fail(
        422,
        "Use verified payment/refund operations for financial statuses.",
      );
    const o = await one(c, "SELECT * FROM mc_orders WHERE id=?", transition[1]);
    if (!o) fail(404, "Order not found.");
    if (
      to === "cancelled" &&
      (await one(
        c,
        "SELECT id FROM mc_payments WHERE order_id=? AND provider_order_id IS NOT NULL",
        o.id,
      ))
    )
      fail(409, "Reconcile the provider order before cancellation.");
    try {
      await sql(
        c,
        "UPDATE mc_orders SET status=?,updated_at=? WHERE id=?",
        to,
        timestamp(),
        o.id,
      ).run();
    } catch (e) {
      if (/INVALID_ORDER_TRANSITION|SHIPMENT_REQUIRED/.test(String(e)))
        fail(
          409,
          "This status transition requires the preceding workflow and shipment.",
        );
      throw e;
    }
    await audit(c, u.id, "ORDER_STATUS_CHANGED", "order", o.id, { to });
    return json({ order: await orderDetail(c, o.id) });
  }
  const ship = p.match(/^\/api\/admin\/orders\/([\w-]+)\/shipments$/);
  if (ship && m === "POST") {
    const u = await admin(c, "orders:write"),
      b = await body(c),
      o = await one(c, "SELECT status FROM mc_orders WHERE id=?", ship[1]);
    if (!o || !["packed", "shipped"].includes(o.status))
      fail(409, "Pack the order before recording a shipment.");
    const url = text(b.tracking_url, "Tracking URL", 500, false);
    if (url && !/^https:\/\//.test(url))
      fail(422, "Tracking URL must use HTTPS.");
    let label = null;
    if (b.label_media_id) {
      label = await one(
        c,
        "SELECT id FROM mc_media WHERE id=? AND visibility='private' AND status='active'",
        b.label_media_id,
      );
      if (!label) fail(422, "Choose a private label file.");
    }
    const sid = id(),
      now = timestamp();
    await insert(c, "mc_shipments", {
      id: sid,
      order_id: ship[1],
      provider: "manual",
      carrier: text(b.carrier, "Carrier", 100),
      tracking_number: text(b.tracking_number, "Tracking number", 120),
      tracking_url: url,
      label_media_id: label?.id || null,
      expense_pence:
        b.expense_pence == null
          ? null
          : integer(b.expense_pence, "Shipping expense"),
      status: "created",
      created_at: now,
      updated_at: now,
    });
    await audit(c, u.id, "MANUAL_SHIPMENT_RECORDED", "order", ship[1]);
    return json({ id: sid }, 201);
  }
  if (p === "/api/admin/customers" && m === "GET") {
    await admin(c, "customers:read");
    const s = (c.url.searchParams.get("search") || "").slice(0, 100);
    return json({
      customers: await rows(
        c,
        "SELECT id,name,email,username,status,email_verified_at,created_at FROM mc_customers WHERE name LIKE ? OR email LIKE ? ORDER BY created_at DESC LIMIT 200",
        "%" + s + "%",
        "%" + s + "%",
      ),
    });
  }
  const customer = p.match(/^\/api\/admin\/customers\/([\w-]+)$/);
  if (customer && m === "GET") {
    await admin(c, "customers:read");
    const u = await one(
      c,
      "SELECT id,name,email,username,status,email_verified_at,created_at FROM mc_customers WHERE id=?",
      customer[1],
    );
    if (!u) fail(404, "Customer not found.");
    return json({
      customer: u,
      addresses: await rows(
        c,
        "SELECT * FROM mc_addresses WHERE customer_id=?",
        u.id,
      ),
      notes: await rows(
        c,
        "SELECT * FROM mc_customer_notes WHERE customer_id=? ORDER BY created_at DESC",
        u.id,
      ),
      orders: await rows(
        c,
        "SELECT id,status,total_pence,created_at FROM mc_orders WHERE customer_id=? ORDER BY created_at DESC",
        u.id,
      ),
    });
  }
  if (customer && m === "PUT") {
    const u = await admin(c, "customers:write"),
      b = await body(c);
    if (!["active", "banned"].includes(b.status))
      fail(422, "Invalid account status.");
    const now = timestamp();
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_customers SET status=?,updated_at=? WHERE id=?",
        b.status,
        now,
        customer[1],
      ),
      ...(b.status === "banned"
        ? [
            sql(
              c,
              "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=?",
              now,
              customer[1],
            ),
          ]
        : []),
    ]);
    await audit(c, u.id, "CUSTOMER_STATUS_UPDATED", "customer", customer[1]);
    return json({ ok: true });
  }
  const note = p.match(/^\/api\/admin\/customers\/([\w-]+)\/notes$/);
  if (note && m === "POST") {
    const u = await admin(c, "customers:write"),
      b = await body(c);
    await insert(c, "mc_customer_notes", {
      id: id(),
      customer_id: note[1],
      administrator_id: u.id,
      note: text(b.note, "Note", 5000),
      created_at: timestamp(),
    });
    await audit(c, u.id, "CUSTOMER_NOTE_ADDED", "customer", note[1]);
    return json({ ok: true });
  }
  if (p === "/api/admin/settings" && (m === "GET" || m === "PUT")) {
    const u = await admin(c, m === "GET" ? "content:read" : "settings:write");
    if (m === "GET")
      return json({
        settings: Object.fromEntries(
          (await rows(c, "SELECT key,value FROM mc_settings")).map((r) => [
            r.key,
            JSON.parse(r.value),
          ]),
        ),
      });
    const b = await body(c);
    if (!b.settings || typeof b.settings !== "object")
      fail(422, "Settings object required.");
    const statements = [];
    for (const [key, value] of Object.entries(b.settings)) {
      if (
        !["site", "commerce_enabled", "vat_bps", "bank_transfer"].includes(key)
      )
        fail(422, "Unknown setting.");
      if (key === "commerce_enabled" && typeof value !== "boolean")
        fail(422, "Checkout setting must be boolean.");
      if (key === "vat_bps") integer(value, "VAT basis points", 0, 3000);
      if (key === "site") {
        const site = value as Row;
        if (!site || typeof site !== "object")
          fail(422, "Invalid site settings.");
        for (const [k, v] of Object.entries(site)) {
          if (k === "logoMonochrome" && typeof v !== "boolean")
            fail(422, "Logo appearance must be a boolean.");
          if (typeof v === "string" && v.length > 10000)
            fail(422, "Site setting is too long.");
          if (
            ["logo", "favicon"].includes(k) &&
            !/^\/(?:assets|media)\/[\w./() -]+$|^\/LOGO\.png$/.test(String(v))
          )
            fail(422, "Choose a managed logo/icon.");
        }
        if (site.socialLinks)
          for (const v of Object.values(site.socialLinks))
            if (v && !/^https:\/\//.test(String(v)))
              fail(422, "Social links must use HTTPS.");
      }
      if (key === "bank_transfer" && value && typeof value !== "object")
        fail(422, "Invalid bank configuration.");
      statements.push(
        sql(
          c,
          "INSERT INTO mc_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by",
          key,
          JSON.stringify(value),
          timestamp(),
          u.id,
        ),
      );
    }
    if (statements.length) await c.env.DB.batch(statements);
    await audit(c, u.id, "SETTINGS_UPDATED", "settings", null, {
      keys: Object.keys(b.settings),
    });
    return json({ ok: true });
  }
  if (p === "/api/admin/content" && m === "GET") {
    await admin(c, "content:read");
    return json({
      pages: await rows(c, "SELECT * FROM mc_content_pages ORDER BY slug"),
      banners: await rows(c, "SELECT * FROM mc_banners ORDER BY position"),
    });
  }
  const page = p.match(/^\/api\/admin\/content\/([a-z0-9-]+)$/);
  if (page && m === "PUT") {
    const u = await admin(c, "content:write"),
      b = await body(c);
    if (!Array.isArray(b.blocks) || b.blocks.length > 100)
      fail(422, "Provide content blocks.");
    for (const block of b.blocks) {
      if (!["paragraph", "heading", "image", "link"].includes(block.type))
        fail(422, "Unsupported block type.");
      text(block.text || "", "Block text", 20000, false);
      if (
        block.type === "image" &&
        !/^\/(assets|media)\//.test(block.url || "")
      )
        fail(422, "Use managed images.");
      if (
        block.type === "link" &&
        !/^\/(?!\/)|^https:\/\//.test(block.url || "")
      )
        fail(422, "Use a valid link.");
    }
    await sql(
      c,
      "INSERT INTO mc_content_pages(slug,title,content_json,published,seo_title,seo_description,updated_at,updated_by) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,content_json=excluded.content_json,published=excluded.published,seo_title=excluded.seo_title,seo_description=excluded.seo_description,updated_at=excluded.updated_at,updated_by=excluded.updated_by",
      page[1],
      text(b.title, "Title", 255),
      JSON.stringify(b.blocks),
      boolean(b.published ?? true),
      text(b.seo_title, "SEO title", 180, false),
      text(b.seo_description, "SEO description", 500, false),
      timestamp(),
      u.id,
    ).run();
    await audit(c, u.id, "CONTENT_UPDATED", "page", page[1]);
    return json({ ok: true });
  }
  if (p === "/api/admin/banners" && m === "POST") {
    const u = await admin(c, "content:write"),
      b = await body(c),
      bid = b.id || id();
    if (
      b.media_id &&
      !(await one(
        c,
        "SELECT id FROM mc_media WHERE id=? AND visibility='public' AND status='active'",
        b.media_id,
      ))
    )
      fail(422, "Choose public banner media.");
    const link = text(b.link || "/shop", "Link", 500);
    if (!/^\/(?!\/)/.test(link)) fail(422, "Banner links must be internal.");
    await sql(
      c,
      "INSERT INTO mc_banners(id,title,body,media_id,link,position,active,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,media_id=excluded.media_id,link=excluded.link,position=excluded.position,active=excluded.active,updated_at=excluded.updated_at",
      bid,
      text(b.title, "Title", 255),
      text(b.body, "Body", 2000, false),
      b.media_id || null,
      link,
      integer(b.position ?? 0, "Position"),
      boolean(b.active ?? true),
      timestamp(),
    ).run();
    await audit(c, u.id, "BANNER_SAVED", "banner", bid);
    return json({ id: bid });
  }
  if (p === "/api/admin/shipping" && m === "GET") {
    await admin(c, "orders:read");
    return json({
      zones: await rows(c, "SELECT * FROM mc_shipping_zones"),
      methods: await rows(c, "SELECT * FROM mc_shipping_methods"),
      providers: [
        { id: "manual", configured: true },
        { id: "evri", configured: false },
        { id: "inpost", configured: false },
      ],
    });
  }
  const method = p.match(/^\/api\/admin\/shipping\/methods\/([\w-]+)$/);
  if (method && m === "PUT") {
    const u = await admin(c, "settings:write"),
      b = await body(c);
    if (b.provider !== "manual" && b.enabled)
      fail(
        503,
        "Official carrier credentials and adapter validation are required.",
      );
    await sql(
      c,
      "INSERT INTO mc_shipping_methods(id,zone_id,name,provider,enabled,base_pence,per_kg_pence,free_over_pence,max_weight_g,max_dimension_mm,estimated_days,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET zone_id=excluded.zone_id,name=excluded.name,provider=excluded.provider,enabled=excluded.enabled,base_pence=excluded.base_pence,per_kg_pence=excluded.per_kg_pence,free_over_pence=excluded.free_over_pence,max_weight_g=excluded.max_weight_g,max_dimension_mm=excluded.max_dimension_mm,estimated_days=excluded.estimated_days,updated_at=excluded.updated_at",
      method[1],
      text(b.zone_id, "Zone", 80),
      text(b.name, "Name", 120),
      text(b.provider || "manual", "Provider", 20),
      boolean(b.enabled),
      integer(b.base_pence, "Base charge"),
      integer(b.per_kg_pence ?? 0, "Per kg charge"),
      b.free_over_pence == null
        ? null
        : integer(b.free_over_pence, "Free shipping threshold"),
      integer(b.max_weight_g, "Max weight", 1),
      integer(b.max_dimension_mm, "Max dimension", 1),
      text(b.estimated_days, "Delivery estimate", 120, false),
      timestamp(),
    ).run();
    await audit(
      c,
      u.id,
      "SHIPPING_METHOD_UPDATED",
      "shipping_method",
      method[1],
    );
    return json({ ok: true });
  }
  const zone = p.match(/^\/api\/admin\/shipping\/zones\/([\w-]+)$/);
  if (zone && m === "PUT") {
    const u = await admin(c, "settings:write"),
      b = await body(c);
    if (
      !Array.isArray(b.countries) ||
      !b.countries.length ||
      b.countries.some((x: any) => !/^\b[A-Z]{2}\b$/.test(x))
    )
      fail(422, "Use ISO country codes.");
    if (
      !Array.isArray(b.excluded_postcode_prefixes) ||
      b.excluded_postcode_prefixes.some(
        (x: any) => typeof x !== "string" || x.length > 10,
      )
    )
      fail(422, "Invalid postcode prefixes.");
    await sql(
      c,
      "INSERT INTO mc_shipping_zones VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,countries=excluded.countries,excluded_postcode_prefixes=excluded.excluded_postcode_prefixes,active=excluded.active",
      zone[1],
      text(b.name, "Name", 120),
      JSON.stringify(b.countries),
      JSON.stringify(b.excluded_postcode_prefixes),
      boolean(b.active),
    ).run();
    await audit(c, u.id, "SHIPPING_ZONE_UPDATED", "shipping_zone", zone[1]);
    return json({ ok: true });
  }
  if (p === "/api/admin/coupons" && m === "GET") {
    await admin(c, "catalog:read");
    return json({
      records: await rows(c, "SELECT * FROM mc_coupons ORDER BY code"),
    });
  }
  const coupon = p.match(/^\/api\/admin\/coupons\/([A-Za-z0-9_-]+)$/);
  if (coupon && m === "PUT") {
    const u = await admin(c, "catalog:write"),
      b = await body(c),
      code = coupon[1].toUpperCase();
    await sql(
      c,
      "INSERT INTO mc_coupons(code,discount_bps,product_id,minimum_pence,max_uses,starts_at,ends_at,active,created_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET discount_bps=excluded.discount_bps,product_id=excluded.product_id,minimum_pence=excluded.minimum_pence,max_uses=excluded.max_uses,starts_at=excluded.starts_at,ends_at=excluded.ends_at,active=excluded.active",
      code,
      integer(b.discount_bps, "Discount basis points", 1, 10000),
      b.product_id || null,
      integer(b.minimum_pence ?? 0, "Minimum spend"),
      b.max_uses == null ? null : integer(b.max_uses, "Usage limit", 1),
      b.starts_at || null,
      b.ends_at || null,
      boolean(b.active),
      timestamp(),
    ).run();
    await audit(c, u.id, "COUPON_UPDATED", "coupon", code);
    return json({ ok: true });
  }
  if (p === "/api/admin/audit" && m === "GET") {
    await admin(c, "security:read");
    return json({
      records: await rows(
        c,
        "SELECT * FROM mc_audit_logs ORDER BY created_at DESC LIMIT 200",
      ),
      security: await rows(
        c,
        "SELECT * FROM mc_security_events ORDER BY created_at DESC LIMIT 100",
      ),
    });
  }
  return null;
}
