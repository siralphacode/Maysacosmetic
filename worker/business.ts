import { sendGraphDraft, microsoftConfigured } from "./microsoft.ts";
import bcrypt from "bcryptjs";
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
  password,
  rows,
  sql,
  text,
  timestamp,
} from "./core.ts";
export async function businessRoutes(c: Context): Promise<Response | null> {
  if (c.host !== "admin") return null;
  const p = c.url.pathname,
    m = c.request.method;
  if (p === "/api/admin/administrators" && m === "GET") {
    await admin(c, "security:write");
    return json({
      records: await rows(
        c,
        "SELECT id,email,name,role,status,created_at FROM mc_administrators",
      ),
    });
  }
  if (p === "/api/admin/administrators" && m === "POST") {
    const u = await admin(c, "security:write"),
      b = await body(c);
    if (!["administrator", "manager", "editor", "viewer"].includes(b.role))
      fail(422, "Invalid role.");
    const uid = id(),
      now = timestamp();
    await sql(
      c,
      "INSERT INTO mc_administrators(id,email,name,password_hash,role,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
      uid,
      email(b.email),
      text(b.name, "Name", 120),
      await bcrypt.hash(password(b.password), 12),
      b.role,
      now,
      now,
    ).run();
    await audit(c, u.id, "ADMINISTRATOR_CREATED", "administrator", uid);
    return json({ id: uid }, 201);
  }
  const user = p.match(/^\/api\/admin\/administrators\/([\w-]+)$/);
  if (user && m === "PUT") {
    const u = await admin(c, "security:write"),
      b = await body(c);
    if (
      !["administrator", "manager", "editor", "viewer"].includes(b.role) ||
      !["active", "disabled"].includes(b.status)
    )
      fail(422, "Invalid role or status.");
    if (
      u.id === user[1] &&
      (b.status === "disabled" || b.role !== "administrator")
    )
      fail(409, "You cannot remove your own administrator access.");
    await c.env.DB.batch([
      sql(
        c,
        "UPDATE mc_administrators SET role=?,status=?,updated_at=? WHERE id=?",
        b.role,
        b.status,
        timestamp(),
        user[1],
      ),
      sql(
        c,
        "UPDATE mc_sessions SET revoked_at=? WHERE principal_id=?",
        timestamp(),
        user[1],
      ),
    ]);
    await audit(c, u.id, "ADMINISTRATOR_UPDATED", "administrator", user[1], {
      role: b.role,
      status: b.status,
    });
    return json({ ok: true });
  }
  if (p === "/api/admin/documents" && m === "GET") {
    await admin(c, "business:read");
    return json({
      records: await rows(
        c,
        "SELECT * FROM mc_documents ORDER BY updated_at DESC LIMIT 200",
      ),
      templates: await rows(c, "SELECT * FROM mc_document_templates"),
    });
  }
  if (p === "/api/admin/documents" && m === "POST") {
    const u = await admin(c, "business:write"),
      b = await body(c),
      did = id(),
      now = timestamp();
    const record = {
      id: did,
      title: text(b.title, "Title", 255),
      subtitle: text(b.subtitle, "Subtitle", 255, false),
      type: text(b.type || "Custom Document", "Type", 100),
      number:
        "MC-" +
        new Date().getUTCFullYear() +
        "-" +
        did.slice(0, 8).toUpperCase(),
      status: "draft",
      content: text(b.content, "Content", 100000),
      version: 1,
      language: text(b.language || "en", "Language", 20),
      notes: text(b.notes, "Notes", 10000, false),
      created_by: u.id,
      created_at: now,
      updated_at: now,
    };
    const keys = Object.keys(record);
    await c.env.DB.batch([
      sql(
        c,
        "INSERT INTO mc_documents(" +
          keys.join(",") +
          ") VALUES(" +
          keys.map(() => "?").join(",") +
          ")",
        ...keys.map((k) => (record as Row)[k]),
      ),
      sql(
        c,
        "INSERT INTO mc_document_versions VALUES(?,?,?,?,?)",
        did,
        1,
        JSON.stringify(record),
        u.id,
        now,
      ),
    ]);
    await audit(c, u.id, "DOCUMENT_CREATED", "document", did);
    return json({ record }, 201);
  }
  const document = p.match(/^\/api\/admin\/documents\/([\w-]+)$/);
  if (document && m === "GET") {
    await admin(c, "business:read");
    return json({
      record: await one(
        c,
        "SELECT * FROM mc_documents WHERE id=?",
        document[1],
      ),
      versions: await rows(
        c,
        "SELECT * FROM mc_document_versions WHERE document_id=? ORDER BY version DESC",
        document[1],
      ),
    });
  }
  if (document && m === "PUT") {
    const u = await admin(c, "business:write"),
      b = await body(c),
      old = await one(c, "SELECT * FROM mc_documents WHERE id=?", document[1]);
    if (!old) fail(404, "Document not found.");
    if (b.version !== old.version)
      fail(409, "Document changed. Reload before saving.");
    const now = timestamp(),
      record = {
        ...old,
        title: text(b.title, "Title", 255),
        subtitle: text(b.subtitle, "Subtitle", 255, false),
        content: text(b.content, "Content", 100000),
        notes: text(b.notes, "Notes", 10000, false),
        version: old.version + 1,
        status: "draft",
        approved_by: null,
        updated_at: now,
      };
    await c.env.DB.batch([
      sql(
        c,
        "INSERT INTO mc_document_versions VALUES(?,?,?,?,?)",
        old.id,
        record.version,
        JSON.stringify(record),
        u.id,
        now,
      ),
      sql(
        c,
        "UPDATE mc_documents SET title=?,subtitle=?,content=?,notes=?,version=?,status='draft',approved_by=NULL,updated_at=? WHERE id=? AND version=?",
        record.title,
        record.subtitle,
        record.content,
        record.notes,
        record.version,
        now,
        old.id,
        old.version,
      ),
    ]);
    await audit(c, u.id, "DOCUMENT_UPDATED", "document", old.id, {
      version: record.version,
    });
    return json({ record });
  }
  const docAction = p.match(
    /^\/api\/admin\/documents\/([\w-]+)\/(approve|archive|review|duplicate)$/,
  );
  if (docAction && m === "POST") {
    const u = await admin(
      c,
      ["approve", "archive"].includes(docAction[2])
        ? "business:approve"
        : "business:write",
    );
    const o = await one(
      c,
      "SELECT * FROM mc_documents WHERE id=?",
      docAction[1],
    );
    if (!o) fail(404, "Document not found.");
    if (docAction[2] === "duplicate") {
      const now = timestamp(),
        did = id();
      await c.env.DB.batch([
        sql(
          c,
          "INSERT INTO mc_documents(id,title,subtitle,type,number,content,language,notes,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
          did,
          o.title + " - Copy",
          o.subtitle,
          o.type,
          "MC-" + did.slice(0, 8).toUpperCase(),
          o.content,
          o.language,
          o.notes,
          u.id,
          now,
          now,
        ),
        sql(
          c,
          "INSERT INTO mc_document_versions VALUES(?,?,?,?,?)",
          did,
          1,
          JSON.stringify({ ...o, id: did, status: "draft", version: 1 }),
          u.id,
          now,
        ),
      ]);
      await audit(c, u.id, "DOCUMENT_DUPLICATED", "document", did);
      return json({ id: did });
    }
    const status =
      docAction[2] === "approve"
        ? "approved"
        : docAction[2] === "archive"
          ? "archived"
          : "in_review";
    if (status === "approved" && o.status !== "in_review")
      fail(409, "Submit the document for review first.");
    await sql(
      c,
      "UPDATE mc_documents SET status=?,approved_by=?,updated_at=? WHERE id=?",
      status,
      status === "approved" ? u.id : null,
      timestamp(),
      o.id,
    ).run();
    await audit(c, u.id, "DOCUMENT_" + status.toUpperCase(), "document", o.id);
    return json({ ok: true });
  }
  if (p === "/api/admin/manufacturers" && m === "GET") {
    await admin(c, "business:read");
    return json({
      records: await rows(
        c,
        "SELECT * FROM mc_manufacturers ORDER BY updated_at DESC LIMIT 500",
      ),
      contacts: await rows(c, "SELECT * FROM mc_manufacturer_contacts"),
      followUps: await rows(c, "SELECT * FROM mc_follow_ups ORDER BY due_at"),
    });
  }
  if (
    (p === "/api/admin/manufacturers" ||
      /^\/api\/admin\/manufacturers\/[\w-]+$/.test(p)) &&
    ["POST", "PUT"].includes(m)
  ) {
    const u = await admin(c, "business:write"),
      b = await body(c),
      mid = m === "POST" ? id() : p.split("/").pop()!,
      now = timestamp(),
      name = text(b.company_name, "Company", 255),
      website = text(b.website, "Website", 500, false);
    if (website && !/^https:\/\//.test(website))
      fail(422, "Website must use HTTPS.");
    if (b.details && typeof b.details !== "object")
      fail(422, "Details must be an object.");
    await sql(
      c,
      "INSERT INTO mc_manufacturers(id,company_name,normalized_name,website,email,country,contact_name,status,priority,next_follow_up,details,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET company_name=excluded.company_name,normalized_name=excluded.normalized_name,website=excluded.website,email=excluded.email,country=excluded.country,contact_name=excluded.contact_name,status=excluded.status,priority=excluded.priority,next_follow_up=excluded.next_follow_up,details=excluded.details,updated_at=excluded.updated_at",
      mid,
      name,
      name.toLowerCase().replace(/\s+/g, " "),
      website,
      b.email ? email(b.email) : "",
      text(b.country, "Country", 100, false),
      text(b.contact_name, "Contact", 120, false),
      text(b.status || "new_lead", "Status", 60),
      text(b.priority || "medium", "Priority", 30),
      b.next_follow_up || null,
      JSON.stringify(b.details || {}),
      now,
      now,
    ).run();
    await audit(c, u.id, "MANUFACTURER_SAVED", "manufacturer", mid);
    return json({ id: mid });
  }
  if (p === "/api/admin/manufacturer-contacts" && m === "POST") {
    const u = await admin(c, "business:write"),
      b = await body(c),
      cid = id();
    await sql(
      c,
      "INSERT INTO mc_manufacturer_contacts VALUES(?,?,?,?,?,?,?)",
      cid,
      text(b.manufacturer_id, "Manufacturer", 80),
      text(b.name, "Name", 120),
      b.email ? email(b.email) : "",
      text(b.phone, "Phone", 80, false),
      text(b.position, "Position", 120, false),
      timestamp(),
    ).run();
    await audit(c, u.id, "CONTACT_CREATED", "manufacturer_contact", cid);
    return json({ id: cid }, 201);
  }
  if (p === "/api/admin/follow-ups" && m === "POST") {
    const u = await admin(c, "business:write"),
      b = await body(c),
      fid = id(),
      due = text(b.due_at, "Due date", 40);
    if (Number.isNaN(Date.parse(due))) fail(422, "Invalid follow-up date.");
    await sql(
      c,
      "INSERT INTO mc_follow_ups(id,manufacturer_id,due_at,note,assigned_to,created_at) VALUES(?,?,?,?,?,?)",
      fid,
      b.manufacturer_id || null,
      new Date(due).toISOString(),
      text(b.note, "Note", 5000),
      u.id,
      timestamp(),
    ).run();
    await audit(c, u.id, "FOLLOW_UP_CREATED", "follow_up", fid);
    return json({ id: fid }, 201);
  }
  const follow = p.match(/^\/api\/admin\/follow-ups\/([\w-]+)$/);
  if (follow && m === "PUT") {
    const u = await admin(c, "business:write"),
      b = await body(c);
    if (!["completed", "cancelled"].includes(b.status))
      fail(422, "Invalid follow-up status.");
    await sql(
      c,
      "UPDATE mc_follow_ups SET status=? WHERE id=?",
      b.status,
      follow[1],
    ).run();
    await audit(c, u.id, "FOLLOW_UP_UPDATED", "follow_up", follow[1]);
    return json({ ok: true });
  }
  if (p === "/api/admin/email-templates" && m === "GET") {
    await admin(c, "business:read");
    return json({
      records: await rows(c, "SELECT * FROM mc_email_templates ORDER BY name"),
    });
  }
  if (p === "/api/admin/email-templates" && m === "POST") {
    const u = await admin(c, "business:approve"),
      b = await body(c),
      tid = b.id || id();
    await sql(
      c,
      "INSERT INTO mc_email_templates(id,name,subject,body,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,subject=excluded.subject,body=excluded.body,version=version+1,updated_at=excluded.updated_at",
      tid,
      text(b.name, "Name", 180),
      text(b.subject, "Subject", 500),
      text(b.body, "Body", 100000),
      timestamp(),
      timestamp(),
    ).run();
    await audit(c, u.id, "EMAIL_TEMPLATE_SAVED", "email_template", tid);
    return json({ id: tid });
  }
  if (p === "/api/admin/email-drafts" && m === "GET") {
    await admin(c, "business:read");
    return json({
      records: await rows(
        c,
        "SELECT * FROM mc_email_drafts ORDER BY updated_at DESC LIMIT 200",
      ),
      logs: await rows(
        c,
        "SELECT id,template,status,error_code,created_at,sent_at FROM mc_email_logs ORDER BY created_at DESC LIMIT 100",
      ),
    });
  }
  if (p === "/api/admin/email-drafts" && m === "POST") {
    const u = await admin(c, "business:write"),
      b = await body(c),
      did = b.id || id();
    await sql(
      c,
      "INSERT INTO mc_email_drafts(id,manufacturer_id,recipient,subject,body,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET recipient=excluded.recipient,subject=excluded.subject,body=excluded.body,status='draft',version=version+1,approved_by=NULL,approved_version=NULL,updated_at=excluded.updated_at",
      did,
      b.manufacturer_id || null,
      email(b.recipient),
      text(b.subject, "Subject", 500),
      text(b.body, "Body", 100000),
      u.id,
      timestamp(),
      timestamp(),
    ).run();
    await audit(c, u.id, "EMAIL_DRAFT_SAVED", "email_draft", did);
    return json({ id: did });
  }
  const draft = p.match(
    /^\/api\/admin\/email-drafts\/([\w-]+)\/(review|approve|send)$/,
  );
  if (draft && m === "POST") {
    const u = await admin(
        c,
        draft[2] === "review" ? "business:write" : "business:approve",
      ),
      r = await one(c, "SELECT * FROM mc_email_drafts WHERE id=?", draft[1]);
    if (!r) fail(404, "Draft not found.");
    if (/\{\{\w+\}\}/.test(r.subject + r.body))
      fail(422, "Resolve template variables before review.");
    if (draft[2] === "send") {
      const confirmation = await body(c);
      if (confirmation.confirmed !== true)
        fail(422, "Explicit send confirmation is required.");
      if (r.status !== "approved" || r.approved_version !== r.version)
        fail(409, "The current email version requires approval.");
      await sendGraphDraft(c, u.id, r);
      return json({ ok: true });
    }
    if (draft[2] === "approve" && r.status !== "in_review")
      fail(409, "Submit the draft for review first.");
    await sql(
      c,
      "UPDATE mc_email_drafts SET status=?,approved_by=?,approved_version=?,updated_at=? WHERE id=?",
      draft[2] === "review" ? "in_review" : "approved",
      draft[2] === "approve" ? u.id : null,
      draft[2] === "approve" ? r.version : null,
      timestamp(),
      r.id,
    ).run();
    await audit(
      c,
      u.id,
      "EMAIL_DRAFT_" + draft[2].toUpperCase(),
      "email_draft",
      r.id,
    );
    return json({ ok: true });
  }
  if (p === "/api/admin/integrations" && m === "GET") {
    await admin(c, "content:read");
    return json({
      email: Boolean(c.env.EMAIL_API_KEY && c.env.EMAIL_FROM),
      paypal: Boolean(
        c.env.PAYPAL_SECRET &&
        c.env.PAYPAL_CLIENT_ID &&
        c.env.PAYPAL_WEBHOOK_ID &&
        c.env.PAYPAL_MERCHANT_ID,
      ),
      paypalEnvironment: c.env.PAYPAL_ENV || "sandbox",
      turnstile: Boolean(c.env.TURNSTILE_SECRET && c.env.TURNSTILE_SITE_KEY),
      microsoftGraph: microsoftConfigured(c),
      serverPdf: false,
      evri: false,
      inpost: false,
      message:
        "Carrier APIs and Microsoft Graph are not connected; use the explicit manual shipping and document printing workflows.",
    });
  }
  return null;
}
