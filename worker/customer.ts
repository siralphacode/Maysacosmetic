import type { Context } from "./types.ts";
import {
  admin,
  audit,
  body,
  digest,
  email,
  fail,
  id,
  integer,
  json,
  one,
  randomToken,
  rateLimit,
  rows,
  session,
  sql,
  text,
  timestamp,
} from "./core.ts";
import { address } from "./commerce.ts";
export async function customerRoutes(c: Context): Promise<Response | null> {
  const p = c.url.pathname,
    m = c.request.method;
  if (
    p === "/api/customer/profile" &&
    c.host === "store" &&
    (m === "GET" || m === "PUT")
  ) {
    const u = (await session(c))!;
    if (m === "PUT") {
      const b = await body(c);
      await sql(
        c,
        "UPDATE mc_customers SET name=?,updated_at=? WHERE id=?",
        text(b.name, "Name", 120),
        timestamp(),
        u.id,
      ).run();
    }
    const profile = await one(
      c,
      "SELECT id,name,email,username,status,email_verified_at,created_at FROM mc_customers WHERE id=?",
      u.id,
    );
    return json({ profile });
  }
  if (
    p === "/api/customer/addresses" &&
    c.host === "store" &&
    (m === "GET" || m === "POST")
  ) {
    const u = (await session(c))!;
    if (m === "GET")
      return json({
        addresses: await rows(
          c,
          "SELECT * FROM mc_addresses WHERE customer_id=? ORDER BY is_default DESC,created_at",
          u.id,
        ),
      });
    const b = await body(c),
      a = address(b),
      aid = id(),
      now = timestamp(),
      def = b.isDefault === true;
    await c.env.DB.batch([
      ...(def
        ? [
            sql(
              c,
              "UPDATE mc_addresses SET is_default=0 WHERE customer_id=?",
              u.id,
            ),
          ]
        : []),
      sql(
        c,
        "INSERT INTO mc_addresses(id,customer_id,first_name,last_name,company,line1,line2,city,region,postcode,country,phone,instructions,is_default,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        aid,
        u.id,
        a.firstName,
        a.lastName,
        a.company,
        a.line1,
        a.line2,
        a.city,
        a.region,
        a.postcode,
        a.country,
        a.phone,
        a.instructions,
        def ? 1 : 0,
        now,
        now,
      ),
    ]);
    return json({ id: aid }, 201);
  }
  const ad = p.match(/^\/api\/customer\/addresses\/([\w-]+)$/);
  if (ad && c.host === "store" && ["PUT", "DELETE"].includes(m)) {
    const u = (await session(c))!;
    if (
      !(await one(
        c,
        "SELECT id FROM mc_addresses WHERE id=? AND customer_id=?",
        ad[1],
        u.id,
      ))
    )
      fail(404, "Address not found.");
    if (m === "DELETE") {
      await sql(
        c,
        "DELETE FROM mc_addresses WHERE id=? AND customer_id=?",
        ad[1],
        u.id,
      ).run();
      return json({ ok: true });
    }
    const b = await body(c),
      a = address(b),
      def = b.isDefault === true;
    await c.env.DB.batch([
      ...(def
        ? [
            sql(
              c,
              "UPDATE mc_addresses SET is_default=0 WHERE customer_id=?",
              u.id,
            ),
          ]
        : []),
      sql(
        c,
        "UPDATE mc_addresses SET first_name=?,last_name=?,company=?,line1=?,line2=?,city=?,region=?,postcode=?,country=?,phone=?,instructions=?,is_default=?,updated_at=? WHERE id=? AND customer_id=?",
        a.firstName,
        a.lastName,
        a.company,
        a.line1,
        a.line2,
        a.city,
        a.region,
        a.postcode,
        a.country,
        a.phone,
        a.instructions,
        def ? 1 : 0,
        timestamp(),
        ad[1],
        u.id,
      ),
    ]);
    return json({ ok: true });
  }
  if (
    p === "/api/customer/notifications" &&
    c.host === "store" &&
    m === "GET"
  ) {
    const u = (await session(c))!;
    return json({
      notifications: await rows(
        c,
        "SELECT * FROM mc_notifications WHERE customer_id=? ORDER BY created_at DESC LIMIT 100",
        u.id,
      ),
    });
  }
  if (
    p === "/api/customer/notifications/read" &&
    c.host === "store" &&
    m === "POST"
  ) {
    const u = (await session(c))!;
    await sql(
      c,
      "UPDATE mc_notifications SET read_at=? WHERE customer_id=? AND read_at IS NULL",
      timestamp(),
      u.id,
    ).run();
    return json({ ok: true });
  }
  if (p === "/api/customer/wishlist" && c.host === "store" && m === "GET") {
    const u = (await session(c))!;
    return json({
      items: await rows(
        c,
        "SELECT product_id,created_at FROM mc_wishlists WHERE customer_id=?",
        u.id,
      ),
    });
  }
  const wl = p.match(/^\/api\/customer\/wishlist\/([\w-]+)$/);
  if (wl && c.host === "store" && ["PUT", "DELETE"].includes(m)) {
    const u = (await session(c))!;
    if (m === "PUT")
      await sql(
        c,
        "INSERT OR IGNORE INTO mc_wishlists VALUES(?,?,?)",
        u.id,
        wl[1],
        timestamp(),
      ).run();
    else
      await sql(
        c,
        "DELETE FROM mc_wishlists WHERE customer_id=? AND product_id=?",
        u.id,
        wl[1],
      ).run();
    return json({ ok: true });
  }
  const review = p.match(/^\/api\/products\/([\w-]+)\/reviews$/);
  if (review && c.host === "store" && m === "GET")
    return json({
      reviews: await rows(
        c,
        "SELECT r.id,r.rating,r.content,r.created_at,c.name AS author FROM mc_reviews r JOIN mc_customers c ON c.id=r.customer_id WHERE r.product_id=? AND r.status='approved' ORDER BY r.created_at DESC LIMIT 100",
        review[1],
      ),
    });
  if (review && c.host === "store" && m === "POST") {
    const u = (await session(c))!,
      b = await body(c);
    await rateLimit(c, "reviews", 5, 3600, u.id);
    if (
      !(await one(
        c,
        "SELECT i.id FROM mc_order_items i JOIN mc_orders o ON o.id=i.order_id WHERE i.product_id=? AND o.customer_id=? AND o.paid_at IS NOT NULL AND o.status<>'refunded'",
        review[1],
        u.id,
      ))
    )
      fail(403, "Reviews are available for verified purchases.");
    await sql(
      c,
      "INSERT INTO mc_reviews(id,customer_id,product_id,rating,content,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(customer_id,product_id) DO UPDATE SET rating=excluded.rating,content=excluded.content,status='pending',created_at=excluded.created_at",
      id(),
      u.id,
      review[1],
      integer(b.rating, "Rating", 1, 5),
      text(b.content, "Review", 5000),
      timestamp(),
    ).run();
    return json({ message: "Review submitted for moderation." }, 201);
  }
  if (p === "/api/customer/export" && c.host === "store" && m === "GET") {
    const u = (await session(c))!;
    await rateLimit(c, "export", 3, 3600, u.id);
    return json(
      {
        profile: await one(
          c,
          "SELECT id,name,email,username,status,email_verified_at,created_at FROM mc_customers WHERE id=?",
          u.id,
        ),
        addresses: await rows(
          c,
          "SELECT * FROM mc_addresses WHERE customer_id=?",
          u.id,
        ),
        orders: await rows(
          c,
          "SELECT * FROM mc_orders WHERE customer_id=?",
          u.id,
        ),
        reviews: await rows(
          c,
          "SELECT * FROM mc_reviews WHERE customer_id=?",
          u.id,
        ),
        messages: await rows(
          c,
          "SELECT * FROM mc_chat_messages WHERE customer_id=?",
          u.id,
        ),
      },
      200,
      {
        "Content-Disposition":
          'attachment; filename="maysa-personal-data.json"',
      },
    );
  }
  if (p === "/api/customer/privacy" && c.host === "store" && m === "POST") {
    const u = (await session(c))!,
      b = await body(c);
    if (!["export", "delete"].includes(b.type))
      fail(422, "Invalid privacy request.");
    await rateLimit(c, "privacy", 3, 86400, u.id);
    await sql(
      c,
      "INSERT INTO mc_privacy_requests(id,customer_id,type,created_at) VALUES(?,?,?,?)",
      id(),
      u.id,
      b.type,
      timestamp(),
    ).run();
    return json(
      {
        message:
          "Your request is recorded for review. Legal transaction retention may apply.",
      },
      201,
    );
  }
  if (p === "/api/chat" && (c.host === "store" || c.host === "admin")) {
    const u =
      c.host === "admin"
        ? await admin(c, m === "GET" ? "support:read" : "support:write")
        : (await session(c))!;
    const customerId =
      c.host === "admin" ? c.url.searchParams.get("customerId") || "" : u.id;
    if (m === "GET") {
      if (c.host === "admin" && !customerId)
        return json({
          threads: await rows(
            c,
            "SELECT c.id AS customer_id,c.name,MAX(m.created_at) AS last_at,SUM(CASE WHEN m.administrator_id IS NULL AND m.read_by_admin=0 THEN 1 ELSE 0 END) AS unread FROM mc_chat_messages m JOIN mc_customers c ON c.id=m.customer_id GROUP BY c.id ORDER BY last_at DESC LIMIT 100",
          ),
        });
      return json({
        messages: await rows(
          c,
          "SELECT id,customer_id,administrator_id,text,read_by_customer,read_by_admin,created_at FROM mc_chat_messages WHERE customer_id=? ORDER BY created_at LIMIT 500",
          customerId,
        ),
      });
    }
    if (m === "POST") {
      const b = await body(c),
        cid = c.host === "admin" ? text(b.customerId, "Customer ID", 80) : u.id;
      if (b.action === "read") {
        await sql(
          c,
          c.host === "admin"
            ? "UPDATE mc_chat_messages SET read_by_admin=1 WHERE customer_id=?"
            : "UPDATE mc_chat_messages SET read_by_customer=1 WHERE customer_id=?",
          cid,
        ).run();
        return json({ ok: true });
      }
      await rateLimit(c, "chat", 30, 60, u.id);
      const mid = id();
      await sql(
        c,
        "INSERT INTO mc_chat_messages(id,customer_id,administrator_id,text,read_by_customer,read_by_admin,created_at) VALUES(?,?,?,?,?,?,?)",
        mid,
        cid,
        c.host === "admin" ? u.id : null,
        text(b.text, "Message", 1200),
        c.host === "admin" ? 0 : 1,
        c.host === "admin" ? 1 : 0,
        timestamp(),
      ).run();
      return json({ id: mid }, 201);
    }
  }
  if (p === "/api/comments" && m === "GET" && c.host === "store")
    return json({
      comments: await rows(
        c,
        "SELECT id,article_id,author,content,created_at FROM mc_news_comments WHERE status='approved' ORDER BY created_at DESC LIMIT 500",
      ),
    });
  if (p === "/api/comments" && m === "POST" && c.host === "store") {
    const u = (await session(c))!,
      b = await body(c);
    await rateLimit(c, "comments", 5, 3600, u.id);
    await sql(
      c,
      "INSERT INTO mc_news_comments(id,article_id,customer_id,author,content,created_at) VALUES(?,?,?,?,?,?)",
      id(),
      text(b.articleId, "Article", 120),
      u.id,
      u.name,
      text(b.content, "Comment", 5000),
      timestamp(),
    ).run();
    return json({ message: "Comment submitted for moderation." }, 201);
  }
  if (p === "/api/customer/affiliate" && c.host === "store") {
    const u = (await session(c))!;
    if (m === "GET") {
      const account = await one(
          c,
          "SELECT * FROM mc_affiliates WHERE customer_id=?",
          u.id,
        ),
        sales = await rows(
          c,
          "SELECT id,order_id,amount_pence,commission_pence,status,created_at FROM mc_affiliate_sales WHERE affiliate_customer_id=? ORDER BY created_at DESC",
          u.id,
        );
      return json({ account, sales });
    }
    if (m === "POST") {
      const b = await body(c),
        code = text(b.coupon, "Coupon", 18).toUpperCase();
      if (!/^[A-Z0-9]{3,18}$/.test(code))
        fail(422, "Use 3-18 letters or digits.");
      if (
        await one(
          c,
          "SELECT customer_id FROM mc_affiliates WHERE customer_id=?",
          u.id,
        )
      )
        fail(409, "An affiliate application already exists.");
      await c.env.DB.batch([
        sql(
          c,
          "INSERT INTO mc_coupons(code,discount_bps,active,created_at) VALUES(?,1500,0,?)",
          code,
          timestamp(),
        ),
        sql(
          c,
          "INSERT INTO mc_affiliates(customer_id,coupon_code,created_at) VALUES(?,?,?)",
          u.id,
          code,
          timestamp(),
        ),
      ]);
      return json({ message: "Application saved for approval." }, 201);
    }
  }
  if (p === "/api/affiliate/visit" && c.host === "store" && m === "POST") {
    const b = await body(c),
      code = text(b.coupon, "Coupon", 18).toUpperCase();
    await rateLimit(c, "affiliate:" + code, 1, 86400);
    await sql(
      c,
      "UPDATE mc_affiliates SET clicks=clicks+1 WHERE coupon_code=? AND status='active'",
      code,
    ).run();
    return json({ ok: true });
  }
  if (p === "/api/admin/moderation" && c.host === "admin" && m === "GET") {
    await admin(c, "support:read");
    return json({
      comments: await rows(
        c,
        "SELECT * FROM mc_news_comments ORDER BY created_at DESC LIMIT 200",
      ),
      reviews: await rows(
        c,
        "SELECT * FROM mc_reviews ORDER BY created_at DESC LIMIT 200",
      ),
      affiliates: await rows(
        c,
        "SELECT * FROM mc_affiliates ORDER BY created_at DESC LIMIT 200",
      ),
    });
  }
  const mod = p.match(
    /^\/api\/admin\/moderation\/(comments|reviews|affiliates)\/([\w-]+)$/,
  );
  if (mod && c.host === "admin" && m === "PUT") {
    const u = await admin(c, "support:write"),
      b = await body(c);
    if (mod[1] === "affiliates") {
      if (!["active", "disabled"].includes(b.status))
        fail(422, "Invalid affiliate status.");
      await c.env.DB.batch([
        sql(
          c,
          "UPDATE mc_affiliates SET status=? WHERE customer_id=?",
          b.status,
          mod[2],
        ),
        sql(
          c,
          "UPDATE mc_coupons SET active=? WHERE code=(SELECT coupon_code FROM mc_affiliates WHERE customer_id=?)",
          b.status === "active" ? 1 : 0,
          mod[2],
        ),
      ]);
    } else {
      if (!["approved", "rejected"].includes(b.status))
        fail(422, "Invalid moderation status.");
      await sql(
        c,
        "UPDATE " +
          (mod[1] === "comments" ? "mc_news_comments" : "mc_reviews") +
          " SET status=? WHERE id=?",
        b.status,
        mod[2],
      ).run();
    }
    await audit(c, u.id, "MODERATION_UPDATED", mod[1], mod[2], {
      status: b.status,
    });
    return json({ ok: true });
  }
  if (p === "/api/admin/privacy" && c.host === "admin" && m === "GET") {
    await admin(c, "privacy:write");
    return json({
      requests: await rows(
        c,
        "SELECT * FROM mc_privacy_requests ORDER BY created_at DESC",
      ),
    });
  }
  const privacy = p.match(/^\/api\/admin\/privacy\/([\w-]+)$/);
  if (privacy && c.host === "admin" && m === "PUT") {
    const u = await admin(c, "privacy:write"),
      b = await body(c),
      r = await one(
        c,
        "SELECT * FROM mc_privacy_requests WHERE id=? AND status='pending'",
        privacy[1],
      );
    if (!r) fail(404, "Pending request not found.");
    if (!["completed", "rejected"].includes(b.status))
      fail(422, "Invalid status.");
    const note = text(b.note, "Retention/fulfillment note", 2000);
    if (b.status === "completed" && r.type === "delete") {
      if (
        await one(
          c,
          "SELECT id FROM mc_orders WHERE customer_id=? AND status IN('pending_payment','paid','processing','packed','shipped')",
          r.customer_id,
        )
      )
        fail(409, "Resolve active orders before account anonymization.");
      const now = timestamp();
      await c.env.DB.batch([
        sql(
          c,
          "UPDATE mc_customers SET name='Deleted customer',email=?,username=?,password_hash=?,status='deleted',updated_at=? WHERE id=?",
          r.customer_id + "@deleted.invalid",
          "deleted-" + r.customer_id,
          await digest(randomToken()),
          now,
          r.customer_id,
        ),
        sql(c, "DELETE FROM mc_addresses WHERE customer_id=?", r.customer_id),
        sql(
          c,
          "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=?",
          now,
          r.customer_id,
        ),
        sql(c, "DELETE FROM mc_wishlists WHERE customer_id=?", r.customer_id),
        sql(
          c,
          "DELETE FROM mc_chat_messages WHERE customer_id=?",
          r.customer_id,
        ),
      ]);
    }
    await sql(
      c,
      "UPDATE mc_privacy_requests SET status=?,note=?,completed_at=? WHERE id=?",
      b.status,
      note,
      timestamp(),
      r.id,
    ).run();
    await audit(c, u.id, "PRIVACY_REQUEST_RESOLVED", "privacy_request", r.id, {
      type: r.type,
      status: b.status,
    });
    return json({ ok: true });
  }
  return null;
}
