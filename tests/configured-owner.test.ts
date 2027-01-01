import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { fixture } from "./helpers.ts";

const ownerEmail = "owner@example.invalid";
const ownerPassword = "Local-owner-test-password-123";
test("configured owner updates only its existing administrator record", async () => {
  const f = fixture();
  const existing = await f.administrator("manager");
  const untouched = await f.administrator("viewer");
  const row = f.sqlite
    .prepare("SELECT email FROM mc_administrators WHERE id=?")
    .get(existing.id)!;
  f.env.ADMIN_EMAIL = String(row.email);
  f.env.ADMIN_PASSWORD = ownerPassword;
  const r = await f.request("admin", "/api/admin/auth/login", "POST", {
    email: row.email,
    password: ownerPassword,
  });
  assert.equal(r.status, 200);
  const principal = (await r.json()).user;
  assert.equal(principal.id, existing.id);
  assert.equal(principal.role, "administrator");
  assert.equal(
    f.sqlite
      .prepare("SELECT role FROM mc_administrators WHERE id=?")
      .get(untouched.id)!.role,
    "viewer",
  );
  assert.equal(
    f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_administrators").get()!.n,
    2,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/auth/me",
        "GET",
        undefined,
        existing.cookie,
      )
    ).status,
    401,
  );
  f.sqlite.close();
});
test("configured owner requires correct secret and provisions full admin access only on admin host", async () => {
  const f = fixture();
  f.env.ADMIN_EMAIL = ownerEmail;
  f.env.ADMIN_PASSWORD = ownerPassword;
  const wrong = await f.request("admin", "/api/admin/auth/login", "POST", {
    email: ownerEmail,
    password: "incorrect-password",
  });
  assert.equal(wrong.status, 401);
  assert.equal(
    f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_administrators").get()!.n,
    0,
  );
  const r = await f.request("admin", "/api/admin/auth/login", "POST", {
    email: ownerEmail,
    password: ownerPassword,
  });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).user.role, "administrator");
  const cookie = r.headers.get("set-cookie")!.split(";")[0];
  assert.match(cookie, /^__Host-mc_admin=/);
  const user = f.sqlite
    .prepare("SELECT * FROM mc_administrators WHERE email=?")
    .get(ownerEmail)!;
  assert.notEqual(user.password_hash, ownerPassword);
  assert.equal(
    await bcrypt.compare(ownerPassword, String(user.password_hash)),
    true,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/administrators",
        "GET",
        undefined,
        cookie,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await (
        await f.request("auth", "/api/auth/me", "GET", undefined, cookie)
      ).json()
    ).user,
    null,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/login", "POST", {
        email: ownerEmail,
        password: ownerPassword,
      })
    ).status,
    401,
  );
  const log = f.sqlite
    .prepare(
      "SELECT metadata FROM mc_audit_logs WHERE action='CONFIGURED_OWNER_SYNCHRONIZED'",
    )
    .get()!;
  assert.ok(!JSON.stringify(log).includes(ownerPassword));
  f.sqlite.close();
});

test("configured secret rotation rejects old password, preserves account and revokes old admin sessions on login", async () => {
  const f = fixture();
  f.env.ADMIN_EMAIL = ownerEmail;
  f.env.ADMIN_PASSWORD = ownerPassword;
  const login = () =>
    f.request("admin", "/api/admin/auth/login", "POST", {
      email: ownerEmail,
      password: f.env.ADMIN_PASSWORD,
    });
  const first = await login();
  const cookie = first.headers.get("set-cookie")!.split(";")[0];
  const original = f.sqlite
    .prepare("SELECT id FROM mc_administrators WHERE email=?")
    .get(ownerEmail)!.id;
  f.env.ADMIN_PASSWORD = "Local-rotated-owner-password-456";
  assert.equal(
    (
      await f.request("admin", "/api/admin/auth/login", "POST", {
        email: ownerEmail,
        password: ownerPassword,
      })
    ).status,
    401,
  );
  const second = await login();
  assert.equal(second.status, 200);
  assert.equal(
    (await f.request("admin", "/api/admin/auth/me", "GET", undefined, cookie))
      .status,
    401,
  );
  assert.equal(
    f.sqlite
      .prepare("SELECT id FROM mc_administrators WHERE email=?")
      .get(ownerEmail)!.id,
    original,
  );
  assert.equal(
    f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_administrators").get()!.n,
    1,
  );
  f.sqlite.close();
});

test("existing independent admins remain usable; invalid configured password never provisions an account", async () => {
  const f = fixture();
  f.env.ADMIN_EMAIL = ownerEmail;
  f.env.ADMIN_PASSWORD = "short";
  assert.equal(
    (
      await f.request("admin", "/api/admin/auth/login", "POST", {
        email: ownerEmail,
        password: "short",
      })
    ).status,
    503,
  );
  assert.equal(
    f.sqlite.prepare("SELECT COUNT(*) AS n FROM mc_administrators").get()!.n,
    0,
  );
  assert.equal((await f.administrator()).response.status, 200);
  f.sqlite.close();
});
