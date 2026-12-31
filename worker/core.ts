import type { Context, Env, Principal, Row, Statement } from "./types.ts";
export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, message: string, code = "REQUEST_FAILED") {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export function fail(status: number, message: string, code?: string): never {
  throw new HttpError(status, message, code);
}
export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
export const id = () => crypto.randomUUID();
export const timestamp = () => new Date().toISOString();
export const future = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toISOString();
export const randomToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
export async function digest(value: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export const sql = (c: Context, query: string, ...values: unknown[]) =>
  c.env.DB.prepare(query).bind(...values);
export const rows = async (c: Context, query: string, ...values: unknown[]) =>
  (await sql(c, query, ...values).all<Row>()).results;
export const one = (c: Context, query: string, ...values: unknown[]) =>
  sql(c, query, ...values).first<Row>();
export async function body(c: Context): Promise<Row> {
  if (!c.request.headers.get("Content-Type")?.startsWith("application/json"))
    fail(415, "Send application/json.");
  const length = Number(c.request.headers.get("Content-Length") || 0);
  if (length > 256_000) fail(413, "Request too large.");
  const reader = c.request.body?.getReader();
  if (!reader) fail(400, "JSON body required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 256_000) {
      await reader.cancel();
      fail(413, "Request too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || Array.isArray(value) || typeof value !== "object")
      fail(400, "JSON object required.");
    return value;
  } catch {
    return fail(400, "Invalid JSON.");
  }
}
export function text(
  value: unknown,
  label: string,
  max = 255,
  required = true,
): string {
  if (value === undefined || value === null) {
    if (required) fail(422, `${label} is required.`);
    return "";
  }
  if (typeof value !== "string") fail(422, `${label} must be text.`);
  const s = value.trim();
  if (
    (required && !s) ||
    s.length > max ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)
  )
    fail(422, `${label} is invalid.`);
  return s;
}
export function integer(
  value: unknown,
  label: string,
  min = 0,
  max = 100_000_000,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    fail(422, `${label} must be an integer between ${min} and ${max}.`);
  return value;
}
export function email(value: unknown): string {
  const e = text(value, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    fail(422, "Enter a valid email address.");
  return e;
}
export function password(value: unknown): string {
  const p = typeof value === "string" ? value : "";
  if (p.length < 12 || new TextEncoder().encode(p).length > 72)
    fail(
      422,
      "Password must be at least 12 characters and at most 72 UTF-8 bytes.",
    );
  return p;
}
export function safePath(value: unknown, fallback = "/portal") {
  return typeof value === "string" &&
    /^\/(?!\/)[a-zA-Z0-9/_?=&%.#-]*$/.test(value) &&
    !/%(?:2f|5c|0[ad])/i.test(value)
    ? value
    : fallback;
}
export const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ]!,
  );
export const money = (pence: number) => (pence / 100).toFixed(2);
export function cookie(c: Context, name: string) {
  return c.request.headers
    .get("Cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + "="))
    ?.slice(name.length + 1);
}
export function cookieHeader(
  c: Context,
  name: string,
  value: string,
  seconds: number,
) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${c.env.APP_ENV === "development" ? "" : "; Secure"}`;
}
export const sessionCookieName = (c: Context) =>
  c.env.APP_ENV === "development" ? `mc_${c.host}` : `__Host-mc_${c.host}`;
export async function audit(
  c: Context,
  actor: string | null,
  action: string,
  entity: string,
  entityId: string | null = null,
  metadata: Row = {},
) {
  await sql(
    c,
    "INSERT INTO mc_audit_logs(id,actor_id,action,entity,entity_id,metadata,request_id,created_at) VALUES(?,?,?,?,?,?,?,?)",
    id(),
    actor,
    action,
    entity,
    entityId,
    JSON.stringify(metadata),
    c.requestId,
    timestamp(),
  ).run();
}
export async function rateLimit(
  c: Context,
  scope: string,
  limit = 10,
  seconds = 60,
  identity = "",
) {
  const ip = c.request.headers.get("CF-Connecting-IP") || "local";
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  const key = await digest(
    `${c.env.SESSION_SECRET}:${scope}:${identity || ip}:${bucket}`,
  );
  const r = await one(
    c,
    "INSERT INTO mc_rate_limits(key,hits,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
    key,
    future(seconds * 2),
  );
  if (r!.hits > limit)
    fail(429, "Too many requests. Try again later.", "RATE_LIMITED");
}
export async function session(
  c: Context,
  required = true,
): Promise<Principal | null> {
  const raw = cookie(c, sessionCookieName(c));
  if (!raw) {
    if (required) fail(401, "Please sign in.");
    return null;
  }
  const admin = c.host === "admin";
  const result = await one(
    c,
    `SELECT u.id,u.email,u.name,${admin ? "u.role" : "u.email_verified_at"},s.id AS sessionId FROM mc_sessions s JOIN ${admin ? "mc_administrators" : "mc_customers"} u ON u.id=s.principal_id WHERE s.token_hash=? AND s.audience=? AND s.expires_at>? AND s.revoked_at IS NULL AND u.status='active'`,
    await digest(raw),
    c.host,
    timestamp(),
  );
  if (!result) {
    if (required) fail(401, "Session expired. Please sign in.");
    return null;
  }
  return result as Principal;
}
export async function issueSession(
  c: Context,
  principalId: string,
  audience = c.host,
) {
  const token = randomToken();
  const sessionId = id();
  await sql(
    c,
    "INSERT INTO mc_sessions(id,principal_id,audience,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?)",
    sessionId,
    principalId,
    audience,
    await digest(token),
    future(audience === "admin" ? 28_800 : 604_800),
    timestamp(),
  ).run();
  return { token, sessionId };
}
export const permissions: Record<string, string[]> = {
  administrator: ["*"],
  manager: [
    "catalog:read",
    "catalog:write",
    "orders:read",
    "orders:write",
    "customers:read",
    "reports:read",
    "content:read",
    "content:write",
    "media:read",
    "media:write",
    "support:read",
    "support:write",
    "business:read",
    "business:write",
    "business:approve",
  ],
  editor: [
    "catalog:read",
    "catalog:write",
    "content:read",
    "content:write",
    "media:read",
    "media:write",
    "business:read",
    "business:write",
  ],
  viewer: [
    "catalog:read",
    "orders:read",
    "reports:read",
    "content:read",
    "media:read",
    "business:read",
  ],
};
export async function admin(c: Context, permission: string) {
  if (c.host !== "admin") fail(404, "Not found.");
  const p = (await session(c))!;
  if (
    !(permissions[p.role || ""] || []).some(
      (x) => x === "*" || x === permission,
    )
  )
    fail(403, "You do not have permission for this operation.");
  return p;
}
export function assertMutation(c: Context) {
  if (
    ["GET", "HEAD", "OPTIONS"].includes(c.request.method) ||
    c.url.pathname === "/api/webhooks/paypal"
  )
    return;
  const origin = c.request.headers.get("Origin");
  if (
    origin !== c.url.origin ||
    c.request.headers.get("X-Maysa-Request") !== "1"
  )
    fail(403, "Request origin or CSRF protection failed.");
}
export async function turnstile(c: Context, value: unknown) {
  if (c.env.APP_ENV !== "production" && !c.env.TURNSTILE_SECRET) return;
  if (!c.env.TURNSTILE_SECRET)
    fail(503, "Authentication protection is not configured.");
  const token = text(value, "Security challenge", 2048);
  const r = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: c.env.TURNSTILE_SECRET,
        response: token,
        remoteip: c.request.headers.get("CF-Connecting-IP") || "",
      }),
    },
  );
  const data = (await r.json()) as Row;
  if (!data.success || data.hostname !== c.url.hostname)
    fail(403, "Security challenge expired. Please retry.");
}
export function secure(response: Response, c?: Context) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://www.paypal.com https://www.paypalobjects.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://maysacosmetic.uk https://*.paypal.com https://*.paypalobjects.com https://script.viserlab.com; connect-src 'self' https://*.paypal.com https://*.paypalobjects.com https://challenges.cloudflare.com; frame-src https://*.paypal.com https://*.paypalobjects.com https://challenges.cloudflare.com; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  );
  if (!c || c.env.APP_ENV !== "development")
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  if (c) {
    if (c.env.PREVIEW_MODE === "true")
      headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    headers.set("X-Request-ID", c.requestId);
    if (
      c.host !== "store" ||
      /^\/(api|portal|checkout|auth)/.test(c.url.pathname)
    ) {
      headers.set("Cache-Control", "no-store");
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
