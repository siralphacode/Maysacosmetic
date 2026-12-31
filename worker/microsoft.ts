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
  json,
  one,
  randomToken,
  sql,
  timestamp,
} from "./core.ts";
export const microsoftConfigured = (c: Context) =>
  Boolean(
    c.env.MICROSOFT_CLIENT_ID &&
    c.env.MICROSOFT_CLIENT_SECRET &&
    c.env.OAUTH_ENCRYPTION_KEY?.match(/^[a-f0-9]{64}$/i),
  );
const encode = (b: Uint8Array) =>
  btoa(Array.from(b, (x) => String.fromCharCode(x)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
async function cryptKey(c: Context) {
  if (!c.env.OAUTH_ENCRYPTION_KEY?.match(/^[a-f0-9]{64}$/i))
    fail(503, "Microsoft token encryption is not configured.");
  return crypto.subtle.importKey(
    "raw",
    Uint8Array.from(c.env.OAUTH_ENCRYPTION_KEY.match(/../g)!, (h) =>
      parseInt(h, 16),
    ),
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(c: Context, value: Row, actor: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12)),
    data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(actor) },
      await cryptKey(c),
      new TextEncoder().encode(JSON.stringify(value)),
    );
  return JSON.stringify({
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(data)),
  });
}
async function open(c: Context, encrypted: string, actor: string) {
  const v = JSON.parse(encrypted);
  const data = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(v.iv),
      additionalData: new TextEncoder().encode(actor),
    },
    await cryptKey(c),
    new Uint8Array(v.data),
  );
  return JSON.parse(new TextDecoder().decode(data));
}
async function token(c: Context, values: Record<string, string>) {
  if (!microsoftConfigured(c))
    fail(503, "Microsoft OAuth credentials are not configured.");
  const response = await fetch(
    "https://login.microsoftonline.com/" +
      encodeURIComponent(c.env.MICROSOFT_TENANT_ID || "common") +
      "/oauth2/v2.0/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        ...values,
        client_id: c.env.MICROSOFT_CLIENT_ID!,
        client_secret: c.env.MICROSOFT_CLIENT_SECRET!,
      }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok)
    fail(502, "Microsoft authorization failed. Reconnect your account.");
  return response.json() as Promise<Row>;
}
async function access(c: Context, actor: string) {
  const connection = await one(
    c,
    "SELECT * FROM mc_oauth_connections WHERE administrator_id=?",
    actor,
  );
  if (!connection)
    fail(503, "Connect your Microsoft account before using the mailbox.");
  let credentials = await open(c, connection.encrypted_credentials, actor);
  if (credentials.expiresAt < Date.now() + 60000) {
    const refreshed = await token(c, {
      grant_type: "refresh_token",
      refresh_token: credentials.refresh_token,
    });
    credentials = {
      ...credentials,
      ...refreshed,
      expiresAt: Date.now() + Number(refreshed.expires_in) * 1000,
    };
    await sql(
      c,
      "UPDATE mc_oauth_connections SET encrypted_credentials=?,updated_at=? WHERE administrator_id=?",
      await seal(c, credentials, actor),
      timestamp(),
      actor,
    ).run();
  }
  return credentials.access_token as string;
}
async function graph(
  c: Context,
  actor: string,
  path: string,
  method = "GET",
  payload?: unknown,
) {
  const response = await fetch("https://graph.microsoft.com/v1.0" + path, {
    method,
    headers: {
      Authorization: "Bearer " + (await access(c, actor)),
      "Content-Type": "application/json",
      Prefer: 'IdType="ImmutableId"',
    },
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    fail(
      502,
      "Microsoft Graph request failed. No delivery success has been assumed.",
    );
  return response.status === 202 || response.status === 204
    ? null
    : (response.json() as Promise<Row>);
}
export async function sendGraphDraft(c: Context, actor: string, draft: Row) {
  if (!microsoftConfigured(c))
    fail(503, "Microsoft OAuth credentials and encryption key are required.");
  const delivery = await one(
    c,
    "SELECT * FROM mc_email_deliveries WHERE draft_id=? AND version=?",
    draft.id,
    draft.version,
  );
  if (delivery?.status === "sent") return;
  if (delivery) {
    if (delivery.provider_message_id) {
      const message = await graph(
        c,
        actor,
        "/me/messages/" +
          encodeURIComponent(delivery.provider_message_id) +
          "?$select=isDraft",
      );
      if (message && message.isDraft === false) {
        await sql(
          c,
          "UPDATE mc_email_deliveries SET status='sent',updated_at=? WHERE id=?",
          timestamp(),
          delivery.id,
        ).run();
        await sql(
          c,
          "UPDATE mc_email_drafts SET status='sent',updated_at=? WHERE id=?",
          timestamp(),
          draft.id,
        ).run();
        return;
      }
    }
    fail(
      409,
      "This delivery needs reconciliation before another send can be attempted.",
    );
  }
  const did = id(),
    now = timestamp();
  await sql(
    c,
    "INSERT INTO mc_email_deliveries(id,draft_id,version,status,created_at,updated_at) VALUES(?,?,?,'preparing',?,?)",
    did,
    draft.id,
    draft.version,
    now,
    now,
  ).run();
  try {
    const message = await graph(c, actor, "/me/messages", "POST", {
      subject: draft.subject,
      body: { contentType: "Text", content: draft.body },
      toRecipients: [{ emailAddress: { address: draft.recipient } }],
    });
    if (!message?.id) fail(502, "Microsoft did not create the email draft.");
    await sql(
      c,
      "UPDATE mc_email_deliveries SET provider_message_id=?,status='sending',updated_at=? WHERE id=?",
      message.id,
      timestamp(),
      did,
    ).run();
    await graph(
      c,
      actor,
      "/me/messages/" + encodeURIComponent(message.id) + "/send",
      "POST",
      {},
    );
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_email_deliveries SET status='sent',updated_at=? WHERE id=?",
        timestamp(),
        did,
      ),
      sql(
        c,
        "UPDATE mc_email_drafts SET status='sent',updated_at=? WHERE id=? AND version=?",
        timestamp(),
        draft.id,
        draft.version,
      ),
    ]);
    await audit(c, actor, "BUSINESS_EMAIL_SENT", "email_draft", draft.id);
  } catch (error) {
    await sql(
      c,
      "UPDATE mc_email_deliveries SET status='review',updated_at=? WHERE id=?",
      timestamp(),
      did,
    ).run();
    throw error;
  }
}
export async function microsoftRoutes(c: Context): Promise<Response | null> {
  if (c.host !== "admin") return null;
  const p = c.url.pathname,
    m = c.request.method;
  if (p === "/api/admin/microsoft/status" && m === "GET") {
    const u = await admin(c, "business:approve"),
      connection = await one(
        c,
        "SELECT connected_email,updated_at FROM mc_oauth_connections WHERE administrator_id=?",
        u.id,
      );
    return json({ configured: microsoftConfigured(c), connection });
  }
  if (p === "/api/admin/microsoft/start" && m === "GET") {
    const u = await admin(c, "settings:write");
    if (!microsoftConfigured(c))
      fail(503, "Configure Microsoft credentials and encryption first.");
    const state = randomToken(),
      verifier = randomToken(),
      challenge = encode(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(verifier),
          ),
        ),
      );
    await sql(
      c,
      "INSERT INTO mc_oauth_states VALUES(?,?,?,?,?)",
      await digest(state),
      u.id,
      u.sessionId,
      verifier,
      future(600),
    ).run();
    const query = new URLSearchParams({
      client_id: c.env.MICROSOFT_CLIENT_ID!,
      response_type: "code",
      redirect_uri: c.env.ADMIN_ORIGIN + "/api/admin/microsoft/callback",
      response_mode: "query",
      scope: "User.Read Mail.ReadWrite Mail.Send offline_access",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
    return new Response(null, {
      status: 302,
      headers: {
        Location:
          "https://login.microsoftonline.com/" +
          encodeURIComponent(c.env.MICROSOFT_TENANT_ID || "common") +
          "/oauth2/v2.0/authorize?" +
          query,
        "Set-Cookie": cookieHeader(c, "mc_ms_state", state, 600),
      },
    });
  }
  if (p === "/api/admin/microsoft/callback" && m === "GET") {
    const u = await admin(c, "settings:write"),
      state = c.url.searchParams.get("state") || "";
    if (state !== cookie(c, "mc_ms_state"))
      fail(403, "Microsoft connection state expired.");
    const sh = await digest(state),
      record = await one(
        c,
        "SELECT * FROM mc_oauth_states WHERE state_hash=? AND administrator_id=? AND session_id=? AND expires_at>?",
        sh,
        u.id,
        u.sessionId,
        timestamp(),
      );
    if (!record) fail(403, "Microsoft connection state expired.");
    const code = c.url.searchParams.get("code");
    if (!code) fail(422, "Microsoft authorization was declined.");
    await sql(
      c,
      "INSERT INTO mc_oauth_receipts VALUES(?,?)",
      sh,
      timestamp(),
    ).run();
    const credentials = await token(c, {
      grant_type: "authorization_code",
      code,
      redirect_uri: c.env.ADMIN_ORIGIN + "/api/admin/microsoft/callback",
      code_verifier: record.verifier,
    });
    const response = await fetch(
      "https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName",
      {
        headers: { Authorization: "Bearer " + credentials.access_token },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!response.ok)
      fail(502, "Could not verify the connected Microsoft mailbox.");
    const me = (await response.json()) as Row;
    await sql(
      c,
      "INSERT INTO mc_oauth_connections VALUES(?,'microsoft',?,?,?) ON CONFLICT(administrator_id) DO UPDATE SET connected_email=excluded.connected_email,encrypted_credentials=excluded.encrypted_credentials,updated_at=excluded.updated_at",
      u.id,
      me.mail || me.userPrincipalName,
      await seal(
        c,
        {
          ...credentials,
          expiresAt: Date.now() + Number(credentials.expires_in) * 1000,
        },
        u.id,
      ),
      timestamp(),
    ).run();
    await sql(c, "DELETE FROM mc_oauth_states WHERE state_hash=?", sh).run();
    await audit(c, u.id, "MICROSOFT_CONNECTED", "integration");
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/",
        "Set-Cookie": cookieHeader(c, "mc_ms_state", "", 0),
      },
    });
  }
  if (p === "/api/admin/mailbox" && m === "GET") {
    const u = await admin(c, "business:approve");
    const result = await graph(
      c,
      u.id,
      "/me/mailFolders/inbox/messages?$top=25&$select=id,subject,from,receivedDateTime,isRead,bodyPreview&$orderby=receivedDateTime%20desc",
    );
    return json({ messages: result?.value || [] });
  }
  return null;
}
