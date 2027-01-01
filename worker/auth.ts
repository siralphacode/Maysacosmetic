import bcrypt from "bcryptjs";
import { configuredOwner } from "./owner.ts";
import type { Context } from "./types.ts";
import {
  admin,
  audit,
  body,
  cookie,
  cookieHeader,
  digest,
  email,
  fail,
  future,
  id,
  issueSession,
  json,
  one,
  password,
  randomToken,
  rateLimit,
  safePath,
  session,
  sessionCookieName,
  sql,
  text,
  timestamp,
  turnstile,
} from "./core.ts";
import { sendMail, requireMail, mailConfigured } from "./mail.ts";
const publicCustomer = (u: any) => ({
  id: u.id,
  email: u.email,
  username: u.username,
  name: u.name,
  status: u.status,
  createdAt: u.created_at,
  emailVerified: Boolean(u.email_verified_at),
});
async function security(c: Context, event: string, identity: string) {
  await sql(
    c,
    "INSERT INTO mc_security_events(id,event,identity_hash,request_id,created_at) VALUES(?,?,?,?,?)",
    id(),
    event,
    await digest(c.env.SESSION_SECRET + identity),
    c.requestId,
    timestamp(),
  ).run();
}
async function deliverToken(c: Context, u: any, purpose: "verify" | "reset") {
  const raw = randomToken();
  await sql(
    c,
    "INSERT INTO mc_auth_tokens(id,customer_id,purpose,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?)",
    id(),
    u.id,
    purpose,
    await digest(raw),
    future(purpose === "verify" ? 86400 : 1800),
    timestamp(),
  ).run();
  return sendMail(
    c,
    u.email,
    purpose,
    purpose === "verify"
      ? "Verify your MAYSA account"
      : "Reset your MAYSA password",
    purpose === "verify"
      ? "Confirm your email address to activate checkout."
      : "A password reset was requested for your account.",
    c.env.AUTH_ORIGIN + "/?action=" + purpose + "&token=" + raw,
    u.id,
  );
}
export async function authRoutes(c: Context): Promise<Response | null> {
  const p = c.url.pathname,
    m = c.request.method;
  if (p === "/auth/start" && c.host === "store" && m === "GET") {
    if (c.url.searchParams.get("manage") === "1")
      return new Response(null, {
        status: 302,
        headers: { Location: c.env.AUTH_ORIGIN + "/" },
      });
    const state = randomToken();
    const next = safePath(c.url.searchParams.get("next"));
    return new Response(null, {
      status: 302,
      headers: {
        Location:
          c.env.AUTH_ORIGIN +
          "/?state=" +
          state +
          "&next=" +
          encodeURIComponent(next),
        "Set-Cookie": cookieHeader(c, "mc_auth_state", state, 600),
      },
    });
  }
  if (p === "/auth/callback" && c.host === "store" && m === "GET") {
    const state = cookie(c, "mc_auth_state");
    if (!state || state !== c.url.searchParams.get("state"))
      fail(403, "Authentication state expired. Start sign-in again.");
    const code = c.url.searchParams.get("code") || "";
    const token = await one(
      c,
      "SELECT * FROM mc_auth_tokens WHERE token_hash=? AND purpose='exchange' AND state_hash=? AND used_at IS NULL AND expires_at>?",
      await digest(code),
      await digest(state),
      timestamp(),
    );
    if (!token) fail(403, "Authentication code expired.");
    const sessionToken = randomToken(),
      sid = id(),
      now = timestamp();
    const result = await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_auth_tokens SET used_at=? WHERE id=? AND used_at IS NULL RETURNING id",
        now,
        token.id,
      ),
      sql(
        c,
        "INSERT INTO mc_sessions(id,principal_id,audience,token_hash,expires_at,created_at) SELECT ?,?,'store',?,?,? WHERE EXISTS(SELECT 1 FROM mc_auth_tokens WHERE id=? AND used_at=?)",
        sid,
        token.customer_id,
        await digest(sessionToken),
        future(604800),
        now,
        token.id,
        now,
      ),
    ]);
    if (!result[0].results.length)
      fail(403, "Authentication code was already used.");
    const headers = new Headers({ Location: safePath(token.redirect_path) });
    headers.append(
      "Set-Cookie",
      cookieHeader(c, sessionCookieName(c), sessionToken, 604800),
    );
    headers.append("Set-Cookie", cookieHeader(c, "mc_auth_state", "", 0));
    return new Response(null, { status: 303, headers });
  }
  if (p === "/api/auth/me" && m === "GET" && c.host !== "admin") {
    const u = await session(c, false);
    return json({
      user: u
        ? publicCustomer(
            (await one(c, "SELECT * FROM mc_customers WHERE id=?", u.id))!,
          )
        : null,
    });
  }
  if (
    (p === "/api/auth/config" ||
      (c.host === "admin" && p === "/api/admin/auth/config")) &&
    m === "GET"
  )
    return json({
      turnstileSiteKey: c.env.TURNSTILE_SITE_KEY || "",
      emailConfigured: mailConfigured(c),
      environment: c.env.APP_ENV,
      storefrontOrigin: c.env.STOREFRONT_ORIGIN,
    });
  if (p === "/api/admin/auth/me" && m === "GET") {
    const u = await admin(c, "catalog:read");
    return json({ user: u });
  }
  if (
    ((p === "/api/auth/logout" && c.host !== "admin") ||
      (p === "/api/admin/auth/logout" && c.host === "admin")) &&
    m === "POST"
  ) {
    const u = await session(c);
    await sql(
      c,
      "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=? AND audience " +
        (c.host === "admin" ? "='admin'" : "IN('store','auth')"),
      timestamp(),
      u!.id,
    ).run();
    return json({ ok: true }, 200, {
      "Set-Cookie": cookieHeader(c, sessionCookieName(c), "", 0),
    });
  }
  if (p === "/api/auth/authorize" && c.host === "auth" && m === "GET") {
    const u = (await session(c))!,
      state = text(c.url.searchParams.get("state"), "State", 64);
    if (!/^[a-f0-9]{64}$/.test(state)) fail(422, "Invalid sign-in state.");
    const code = randomToken();
    await sql(
      c,
      "INSERT INTO mc_auth_tokens(id,customer_id,purpose,token_hash,state_hash,redirect_path,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?)",
      id(),
      u.id,
      "exchange",
      await digest(code),
      await digest(state),
      safePath(c.url.searchParams.get("next")),
      future(120),
      timestamp(),
    ).run();
    return new Response(null, {
      status: 303,
      headers: {
        Location:
          c.env.STOREFRONT_ORIGIN +
          "/auth/callback?code=" +
          code +
          "&state=" +
          state,
      },
    });
  }
  if (
    ((p === "/api/auth/login" && c.host === "auth") ||
      (p === "/api/admin/auth/login" && c.host === "admin")) &&
    m === "POST"
  ) {
    const b = await body(c),
      identity =
        c.host === "admin"
          ? email(b.email)
          : text(b.email, "Email or username", 254).toLowerCase();
    await rateLimit(c, "login-ip", 20, 900);
    await rateLimit(c, "login-user", 5, 900, identity);
    await turnstile(c, b.turnstileToken);
    const table = c.host === "admin" ? "mc_administrators" : "mc_customers";
    const owner =
      c.host === "admin"
        ? await configuredOwner(c, identity, b.password)
        : { managed: false, user: null };
    const u = owner.managed
      ? owner.user
      : await one(
          c,
          "SELECT * FROM " +
            table +
            (c.host === "admin"
              ? " WHERE email=?"
              : " WHERE email=? OR username=?"),
          ...(c.host === "admin" ? [identity] : [identity, identity]),
        );
    // Constant-cost comparison also for unknown accounts.
    const hash =
      u?.password_hash ||
      "$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW";
    const valid = owner.managed
      ? Boolean(owner.user)
      : typeof b.password === "string" &&
        (await bcrypt.compare(b.password, hash));
    if (!u || !valid || u.status !== "active") {
      await security(c, "LOGIN_FAILED", identity);
      fail(401, "Email or password is incorrect.");
    }
    const s = await issueSession(c, u.id);
    await security(c, "LOGIN_SUCCEEDED", identity);
    return json(
      {
        user:
          c.host === "admin"
            ? { id: u.id, email: u.email, name: u.name, role: u.role }
            : publicCustomer(u),
      },
      200,
      {
        "Set-Cookie": cookieHeader(
          c,
          sessionCookieName(c),
          s.token,
          c.host === "admin" ? 28800 : 604800,
        ),
      },
    );
  }
  if (p === "/api/auth/register" && c.host === "auth" && m === "POST") {
    const b = await body(c);
    await rateLimit(c, "register", 5, 3600);
    await turnstile(c, b.turnstileToken);
    const e = email(b.email),
      pass = password(b.password),
      name = text(b.name, "Name", 120),
      username = text(b.username, "Username", 40).toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(username) || b.acceptTerms !== true)
      fail(422, "Choose a valid username and accept the terms.");
    if (
      await one(
        c,
        "SELECT id FROM mc_customers WHERE email=? OR username=?",
        e,
        username,
      )
    )
      fail(409, "An account already uses that email or username.");
    const uid = id(),
      now = timestamp();
    await sql(
      c,
      "INSERT INTO mc_customers(id,email,username,name,password_hash,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
      uid,
      e,
      username,
      name,
      await bcrypt.hash(pass, c.env.APP_ENV === "test" ? 4 : 12),
      now,
      now,
    ).run();
    const u = await one(c, "SELECT * FROM mc_customers WHERE id=?", uid);
    const delivered = await deliverToken(c, u, "verify");
    const s = await issueSession(c, uid);
    await security(c, "REGISTERED", e);
    return json(
      { user: publicCustomer(u), verificationEmailSent: delivered },
      201,
      { "Set-Cookie": cookieHeader(c, sessionCookieName(c), s.token, 604800) },
    );
  }
  if (p === "/api/auth/forgot" && c.host === "auth" && m === "POST") {
    requireMail(c);
    const b = await body(c),
      e = email(b.email);
    await rateLimit(c, "reset-ip", 5, 3600);
    await rateLimit(c, "reset-user", 3, 3600, e);
    await turnstile(c, b.turnstileToken);
    const u = await one(
      c,
      "SELECT * FROM mc_customers WHERE email=? AND status='active'",
      e,
    );
    if (u && !(await deliverToken(c, u, "reset")))
      fail(503, "Email service unavailable. Please retry later.");
    return json({
      message: "If that account exists, a reset link has been sent.",
    });
  }
  if (
    p === "/api/auth/resend-verification" &&
    c.host === "auth" &&
    m === "POST"
  ) {
    requireMail(c);
    const u = (await session(c))!;
    await rateLimit(c, "verify", 3, 3600, u.id);
    const record = await one(c, "SELECT * FROM mc_customers WHERE id=?", u.id);
    if (
      !record!.email_verified_at &&
      !(await deliverToken(c, record, "verify"))
    )
      fail(503, "Email service unavailable.");
    return json({ ok: true });
  }
  if (
    (p === "/api/auth/verify" || p === "/api/auth/reset") &&
    c.host === "auth" &&
    m === "POST"
  ) {
    await rateLimit(c, "token-consume", 10, 900);
    const b = await body(c),
      purpose = p.endsWith("reset") ? "reset" : "verify",
      token = text(b.token, "Token", 128),
      now = timestamp();
    const record = await one(
      c,
      "SELECT * FROM mc_auth_tokens WHERE token_hash=? AND purpose=? AND used_at IS NULL AND expires_at>?",
      await digest(token),
      purpose,
      now,
    );
    if (!record) fail(422, "This link expired or was already used.");
    const update =
      purpose === "reset"
        ? sql(
            c,
            "UPDATE mc_customers SET password_hash=?,updated_at=? WHERE id=?",
            await bcrypt.hash(
              password(b.password),
              c.env.APP_ENV === "test" ? 4 : 12,
            ),
            now,
            record.customer_id,
          )
        : sql(
            c,
            "UPDATE mc_customers SET email_verified_at=?,updated_at=? WHERE id=?",
            now,
            now,
            record.customer_id,
          );
    // A unique receipt turns a concurrent token replay into a rollback, including password changes.
    await c.env.DB.batch([
      sql(
        c,
        "INSERT INTO mc_token_receipts(token_id,consumed_at) VALUES(?,?)",
        record.id,
        now,
      ),
      sql(c, "UPDATE mc_auth_tokens SET used_at=? WHERE id=?", now, record.id),
      update,
      ...(purpose === "reset"
        ? [
            sql(
              c,
              "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=?",
              now,
              record.customer_id,
            ),
          ]
        : []),
    ]);
    await security(
      c,
      purpose === "reset" ? "PASSWORD_RESET" : "EMAIL_VERIFIED",
      record.customer_id,
    );
    return json({
      ok: true,
      message:
        purpose === "reset"
          ? "Password changed. Sign in again."
          : "Email verified.",
    });
  }
  if (p === "/api/customer/password" && c.host === "store" && m === "POST") {
    const u = (await session(c))!,
      b = await body(c);
    await rateLimit(c, "change-password", 5, 900, u.id);
    const record = await one(
      c,
      "SELECT password_hash FROM mc_customers WHERE id=?",
      u.id,
    );
    if (
      typeof b.currentPassword !== "string" ||
      !(await bcrypt.compare(b.currentPassword, record!.password_hash))
    )
      fail(403, "Current password is incorrect.");
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_customers SET password_hash=?,updated_at=? WHERE id=?",
        await bcrypt.hash(password(b.password), 12),
        timestamp(),
        u.id,
      ),
      sql(
        c,
        "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=?",
        timestamp(),
        u.id,
      ),
    ]);
    return json({ ok: true }, 200, {
      "Set-Cookie": cookieHeader(c, sessionCookieName(c), "", 0),
    });
  }
  return null;
}
