import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fixture } from "./helpers.ts";
import { digest } from "../worker/core.ts";
test("migrations are additive, foreign keys valid, and seed is retry-safe", () => {
  const f = fixture();
  f.sqlite.exec("UPDATE mc_products SET name='Edited product' WHERE id='1'");
  f.sqlite.exec(fs.readFileSync("seeds/catalog.sql", "utf8"));
  assert.equal(
    (f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_products").get() as any).n,
    33,
  );
  assert.equal(
    (f.sqlite.prepare("SELECT name FROM mc_products WHERE id='1'").get() as any)
      .name,
    "Edited product",
  );
  assert.deepEqual(f.sqlite.prepare("PRAGMA foreign_key_check").all(), []);
  f.sqlite.close();
});
test("administrator cookies are host-only, authenticated, and cannot authorize customer domains", async () => {
  const f = fixture(),
    u = await f.administrator();
  assert.equal(u.response.status, 200);
  const set = u.response.headers.get("set-cookie")!;
  assert.match(set, /HttpOnly/);
  assert.match(set, /Secure/);
  assert.match(set, /SameSite=Lax/);
  assert.doesNotMatch(set, /Domain=/);
  assert.equal(
    (
      await f.request(
        "store",
        "/api/admin/products",
        "GET",
        undefined,
        u.cookie,
      )
    ).status,
    404,
  );
  assert.equal(
    (await f.request("auth", "/api/admin/products", "GET", undefined, u.cookie))
      .status,
    404,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/products",
        "GET",
        undefined,
        "__Host-mc_admin=made-up",
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/products",
        "GET",
        undefined,
        u.cookie,
      )
    ).status,
    200,
  );
});
test("cross-origin mutations, weak passwords, and obsolete PHP routes fail closed", async () => {
  const f = fixture();
  assert.equal(
    (
      await f.request("auth", "/api/auth/register", "POST", {}, {}, {
        Origin: "https://evil.invalid",
      } as any)
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/register", "POST", {
        email: "test@example.invalid",
        username: "testing",
        name: "Test",
        password: "short",
        acceptTerms: true,
      })
    ).status,
    422,
  );
  assert.equal((await f.request("store", "/api/admin-auth.php")).status, 410);
  assert.equal((await f.request("store", "/api/live-chat.php")).status, 410);
});
test("customer credentials are hashed and an auth cookie is not a storefront session", async () => {
  const f = fixture();
  const r = await f.request("auth", "/api/auth/register", "POST", {
    email: "test@example.invalid",
    username: "testing",
    name: "Test Customer",
    password: "Very-long-password-123",
    acceptTerms: true,
  });
  assert.equal(r.status, 201);
  const row = f.sqlite.prepare("SELECT * FROM mc_customers").get() as any;
  assert.match(row.password_hash, /^\$2[aby]\$/);
  assert.notEqual(row.password_hash, "Very-long-password-123");
  const cookie = r.headers.get("set-cookie")!.split(";")[0];
  const me = (await (
    await f.request("store", "/api/auth/me", "GET", undefined, cookie)
  ).json()) as any;
  assert.equal(me.user, null);
  assert.doesNotMatch(await r.text(), /password_hash|Very-long-password/);
});
test("expired reset codes and token replay are rejected", async () => {
  const f = fixture(),
    u = await f.customer(),
    raw = "token-for-local-integration-test",
    hash = await digest(raw);
  f.sqlite
    .prepare(
      "INSERT INTO mc_auth_tokens(id,customer_id,purpose,token_hash,expires_at,created_at) VALUES('expired',?,'reset',?,'2000-01-01','2000-01-01')",
    )
    .run(u.id, hash);
  assert.equal(
    (
      await f.request("auth", "/api/auth/reset", "POST", {
        token: raw,
        password: "Another-strong-password",
      })
    ).status,
    422,
  );
  f.sqlite
    .prepare(
      "UPDATE mc_auth_tokens SET expires_at='2099-01-01' WHERE id='expired'",
    )
    .run();
  assert.equal(
    (
      await f.request("auth", "/api/auth/reset", "POST", {
        token: raw,
        password: "Another-strong-password",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/reset", "POST", {
        token: raw,
        password: "Another-strong-password",
      })
    ).status,
    422,
  );
  assert.equal(
    (
      await f.request(
        "store",
        "/api/customer/orders",
        "GET",
        undefined,
        u.cookie,
      )
    ).status,
    401,
  );
});
test("one-time customer exchange requires state, resists redirects, and does not share admin cookies", async () => {
  const f = fixture();
  const registration = await f.request("auth", "/api/auth/register", "POST", {
    email: "flow@example.invalid",
    username: "flow",
    name: "Flow",
    password: "Very-long-password-123",
    acceptTerms: true,
  });
  const authCookie = registration.headers.get("set-cookie")!.split(";")[0];
  const start = await f.request(
    "store",
    "/auth/start?next=" + encodeURIComponent("//evil.invalid"),
  );
  const location = start.headers.get("location")!,
    state = new URL(location).searchParams.get("state")!,
    stateCookie = start.headers.get("set-cookie")!.split(";")[0];
  const authorize = await f.request(
    "auth",
    "/api/auth/authorize?state=" + state + "&next=%2Fportal",
    "GET",
    undefined,
    authCookie,
  );
  assert.equal(authorize.status, 303);
  const callback = new URL(authorize.headers.get("location")!);
  assert.equal(
    (await f.request("store", callback.pathname + callback.search)).status,
    403,
  );
  const done = await f.request(
    "store",
    callback.pathname + callback.search,
    "GET",
    undefined,
    stateCookie,
  );
  assert.equal(done.status, 303);
  assert.equal(done.headers.get("location"), "/portal");
  assert.equal(
    (
      await f.request(
        "store",
        callback.pathname + callback.search,
        "GET",
        undefined,
        stateCookie,
      )
    ).status,
    403,
  );
  assert.doesNotMatch(done.headers.get("set-cookie")!, /Domain=/);
});
test("viewer cannot mutate catalog or see customer PII, and editor cannot approve documents", async () => {
  const f = fixture(),
    viewer = await f.administrator("viewer"),
    editor = await f.administrator("editor");
  assert.equal(
    (await f.request("admin", "/api/admin/products", "POST", {}, viewer.cookie))
      .status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/customers",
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
        "/api/admin/documents/missing/approve",
        "POST",
        {},
        editor.cookie,
      )
    ).status,
    403,
  );
});
test("chat ownership and sender roles are derived from sessions", async () => {
  const f = fixture(),
    a = await f.customer(),
    b = await f.customer();
  assert.equal((await f.request("store", "/api/chat")).status, 401);
  assert.equal(
    (
      await f.request(
        "store",
        "/api/chat",
        "POST",
        { text: "Private test", sender: "admin", customerId: b.id },
        a.cookie,
      )
    ).status,
    201,
  );
  const mine = (await (
    await f.request(
      "store",
      "/api/chat?customerId=" + b.id,
      "GET",
      undefined,
      a.cookie,
    )
  ).json()) as any;
  assert.equal(mine.messages.length, 1);
  assert.equal(mine.messages[0].administrator_id, null);
  const theirs = (await (
    await f.request("store", "/api/chat", "GET", undefined, b.cookie)
  ).json()) as any;
  assert.equal(theirs.messages.length, 0);
});
