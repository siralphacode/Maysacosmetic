import type { Context } from "./types.ts";
import { id, sql, timestamp, escapeHtml, fail } from "./core.ts";
export const mailConfigured = (c: Context) =>
  Boolean(c.env.EMAIL_API_KEY && c.env.EMAIL_FROM);
export async function sendMail(
  c: Context,
  recipient: string,
  template: string,
  subject: string,
  message: string,
  link?: string,
  customerId?: string,
) {
  const key = id();
  await sql(
    c,
    "INSERT INTO mc_email_logs(id,customer_id,recipient,template,status,created_at) VALUES(?,?,?,?,?,?)",
    key,
    customerId || null,
    recipient,
    template,
    mailConfigured(c) ? "queued" : "unconfigured",
    timestamp(),
  ).run();
  if (!mailConfigured(c)) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + c.env.EMAIL_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        from: c.env.EMAIL_FROM,
        to: [recipient],
        subject,
        html:
          '<div style="font-family:Arial;background:#101012;color:white;padding:32px"><h1>MAYSA COSMETIC</h1><p>' +
          escapeHtml(message) +
          "</p>" +
          (link
            ? '<p><a style="color:#fbbf24" href="' +
              escapeHtml(link) +
              '">Continue securely</a></p>'
            : "") +
          "</div>",
      }),
    });
    if (!response.ok) throw new Error("MAIL_PROVIDER_ERROR");
    const result = (await response.json()) as { id?: string };
    await sql(
      c,
      "UPDATE mc_email_logs SET status='sent',provider_id=?,sent_at=? WHERE id=?",
      result.id || null,
      timestamp(),
      key,
    ).run();
    return true;
  } catch {
    await sql(
      c,
      "UPDATE mc_email_logs SET status='failed',error_code='PROVIDER_UNAVAILABLE' WHERE id=?",
      key,
    ).run();
    return false;
  }
}
export function requireMail(c: Context) {
  if (!mailConfigured(c))
    fail(
      503,
      "Email delivery is not configured. Please contact support.",
      "EMAIL_UNCONFIGURED",
    );
}
