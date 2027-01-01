import bcrypt from "bcryptjs";
import type { Context, Row } from "./types.ts";
import { audit, digest, fail, id, one, sql, timestamp } from "./core.ts";

// Only invoked by the admin login route after CSRF, rate limits and Turnstile.
// Cloudflare configuration is authoritative for this one owner account.
export async function configuredOwner(
  c: Context,
  identity: string,
  candidate: unknown,
): Promise<{ managed: boolean; user: Row | null }> {
  const configuredEmail = c.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (c.host !== "admin" || !configuredEmail || identity !== configuredEmail)
    return { managed: false, user: null };
  const secret = c.env.ADMIN_PASSWORD;
  if (
    !secret ||
    secret.length < 12 ||
    new TextEncoder().encode(secret).length > 72 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail)
  )
    fail(503, "Administrator credentials are not configured correctly.");
  if (typeof candidate !== "string") return { managed: true, user: null };
  const expected = await digest(secret),
    supplied = await digest(candidate);
  let difference = 0;
  for (let i = 0; i < expected.length; i++)
    difference |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
  if (difference !== 0) return { managed: true, user: null };

  let user = await one(
    c,
    "SELECT * FROM mc_administrators WHERE email=?",
    identity,
  );
  if (
    user &&
    user.role === "administrator" &&
    user.status === "active" &&
    (await bcrypt.compare(secret, user.password_hash))
  )
    return { managed: true, user };
  const now = timestamp(),
    hash = await bcrypt.hash(secret, 12);
  await c.env.DB.batch([
    sql(
      c,
      "INSERT INTO mc_administrators(id,email,name,password_hash,role,status,created_at,updated_at) VALUES(?,?,?,?, 'administrator','active',?,?) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,role='administrator',status='active',updated_at=excluded.updated_at",
      id(),
      identity,
      "Maysa Owner",
      hash,
      now,
      now,
    ),
    sql(
      c,
      "UPDATE mc_sessions SET revoked_at=? WHERE audience='admin' AND principal_id=(SELECT id FROM mc_administrators WHERE email=?) AND revoked_at IS NULL",
      now,
      identity,
    ),
  ]);
  user = await one(
    c,
    "SELECT * FROM mc_administrators WHERE email=?",
    identity,
  );
  await audit(
    c,
    user!.id,
    "CONFIGURED_OWNER_SYNCHRONIZED",
    "administrator",
    user!.id,
  );
  return { managed: true, user };
}
