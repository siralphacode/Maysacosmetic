import type { Context } from "./types.ts";
import {
  admin,
  body,
  audit,
  digest,
  fail,
  id,
  json,
  one,
  permissions,
  rows,
  sql,
  text,
  timestamp,
} from "./core.ts";
function decodeHeader(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return fail(422, "Invalid media metadata encoding.");
  }
}
async function boundedBytes(request: Request, max: number) {
  const reader = request.body?.getReader();
  if (!reader) fail(400, "File body required.");
  const chunks: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const r = await reader.read();
    if (r.done) break;
    n += r.value.byteLength;
    if (n > max) {
      await reader.cancel();
      fail(413, "File exceeds upload limit.");
    }
    chunks.push(r.value);
  }
  const bytes = new Uint8Array(n);
  let pos = 0;
  for (const b of chunks) {
    bytes.set(b, pos);
    pos += b.length;
  }
  return bytes;
}
export function sniff(bytes: Uint8Array) {
  if (bytes.length < 12) return null;
  if (
    bytes[0] === 0x89 &&
    new TextDecoder().decode(bytes.slice(1, 4)) === "PNG" &&
    bytes[4] === 13 &&
    bytes[5] === 10
  )
    return { type: "image/png", ext: "png" };
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return { type: "image/jpeg", ext: "jpg" };
  if (
    new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
    new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP"
  )
    return { type: "image/webp", ext: "webp" };
  if (new TextDecoder().decode(bytes.slice(4, 8)) === "ftyp")
    return { type: "video/mp4", ext: "mp4" };
  if (new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-")
    return { type: "application/pdf", ext: "pdf" };
  return null;
}
export async function mediaRoutes(c: Context): Promise<Response | null> {
  let p = c.url.pathname;
  const aliasPath =
    /^\/(?:assets|icons)\/.*\.(?:png|jpe?g|webp|mp4|ico|svg)$/i.test(p) ||
    /^\/(?:LOGO|paypal-button)\.png$/.test(p);
  if (aliasPath && ["GET", "HEAD"].includes(c.request.method)) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(p);
    } catch {
      return fail(400, "Invalid media URL.");
    }
    const alias = await one(
      c,
      "SELECT a.media_id FROM mc_media_aliases a JOIN mc_media m ON m.id=a.media_id WHERE a.path=? AND m.status='active' AND m.visibility='public'",
      decoded,
    );
    if (alias) p = "/media/" + alias.media_id;
  }
  const m = c.request.method;
  if (p === "/api/admin/media" && m === "GET") {
    const u = await admin(c, "media:read");
    const privateAccess = (permissions[u.role || ""] || []).some(
      (p) => p === "*" || p === "customers:read",
    );
    return json({
      media: await rows(
        c,
        "SELECT m.*,o.replacement_id,COALESCE(o.hidden,0) AS hidden,o.updated_at AS override_updated_at,(SELECT COUNT(*) FROM mc_media_aliases a WHERE a.media_id=m.id) AS asset_references,(SELECT COUNT(*) FROM mc_product_images i WHERE i.media_id=m.id) AS product_references FROM mc_media m LEFT JOIN mc_media_overrides o ON o.media_id=m.id" +
          (privateAccess ? "" : " WHERE m.visibility='public'") +
          " ORDER BY m.created_at DESC LIMIT 1000",
      ),
    });
  }
  if (p === "/api/admin/media" && m === "POST") {
    const u = await admin(c, "media:write");
    const bytes = await boundedBytes(c.request, 25 * 1024 * 1024),
      format = sniff(bytes);
    if (!format || format.type !== c.request.headers.get("Content-Type"))
      fail(415, "Upload a genuine JPEG, PNG, WebP, MP4 or private PDF.");
    if (format.type.startsWith("image/") && bytes.length > 10 * 1024 * 1024)
      fail(413, "Image limit is 10 MB.");
    const visibility =
      c.request.headers.get("X-Media-Visibility") === "public"
        ? "public"
        : "private";
    if (format.ext === "pdf" && visibility !== "private")
      fail(422, "PDFs must remain private.");
    if (visibility === "private") await admin(c, "customers:read");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    const existing = await one(
      c,
      "SELECT * FROM mc_media WHERE sha256=? AND visibility=?",
      hash,
      visibility,
    );
    if (
      existing?.status === "active" &&
      (await one(
        c,
        "SELECT media_id FROM mc_media_overrides WHERE media_id=?",
        existing.id,
      ))
    )
      fail(
        409,
        "This file already has a site-wide change. Restore its original in Media before uploading it again.",
      );
    if (existing?.status === "active")
      return json({ media: existing, deduplicated: true });
    const mid = existing?.id || id(),
      key =
        (visibility === "public" ? "public/" : "private/") +
        hash +
        "." +
        format.ext;
    await c.env.MEDIA.put(key, bytes, {
      httpMetadata: { contentType: format.type },
      customMetadata: { sha256: hash },
    });
    const head = await c.env.MEDIA.head(key);
    if (!head || head.size !== bytes.byteLength)
      fail(502, "Uploaded object verification failed.");
    if (existing)
      await sql(c, "UPDATE mc_media SET status='active' WHERE id=?", mid).run();
    else
      await sql(
        c,
        "INSERT INTO mc_media(id,object_key,original_name,mime_type,byte_size,sha256,alt,visibility,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
        mid,
        key,
        text(
          decodeHeader(
            c.request.headers.get("X-File-Name") || "upload." + format.ext,
          ),
          "Filename",
          180,
        ),
        format.type,
        bytes.length,
        hash,
        text(
          decodeHeader(c.request.headers.get("X-Media-Alt") || ""),
          "Alt",
          255,
          false,
        ),
        visibility,
        u.id,
        timestamp(),
      ).run();
    await audit(c, u.id, "MEDIA_UPLOADED", "media", mid, {
      bytes: bytes.length,
      type: format.type,
    });
    return json(
      { media: await one(c, "SELECT * FROM mc_media WHERE id=?", mid) },
      201,
    );
  }
  const usage = p.match(/^\/api\/admin\/media\/([\w-]+)\/usage$/);
  if (usage && m === "PUT") {
    const u = await admin(c, "media:write"),
      b = await body(c);
    const original = await one(
      c,
      "SELECT * FROM mc_media WHERE id=? AND status='active' AND visibility='public'",
      usage[1],
    );
    if (!original)
      fail(
        404,
        "Select active public media. Private documents cannot be changed site-wide.",
      );
    if (!["replace", "hide", "restore"].includes(b.action))
      fail(422, "Choose replace, hide or restore.");
    let replacement: string | null = null;
    if (b.action === "replace") {
      replacement = text(b.replacementId, "Replacement media", 80);
      let next: string | null = replacement;
      const visited = new Set<string>([usage[1]]);
      while (next) {
        if (visited.has(next) || visited.size > 32)
          fail(422, "Circular media replacement is not allowed.");
        visited.add(next);
        const target = await one(
          c,
          "SELECT m.*,o.replacement_id,COALESCE(o.hidden,0) AS hidden FROM mc_media m LEFT JOIN mc_media_overrides o ON o.media_id=m.id WHERE m.id=?",
          next,
        );
        if (
          !target ||
          target.visibility !== "public" ||
          target.status !== "active" ||
          target.hidden
        )
          fail(422, "Choose visible active public media.");
        if (target.mime_type.split("/")[0] !== original.mime_type.split("/")[0])
          fail(422, "Replace images with images and videos with videos.");
        next = target.replacement_id;
      }
    }
    if (b.action === "restore")
      await sql(
        c,
        "DELETE FROM mc_media_overrides WHERE media_id=?",
        usage[1],
      ).run();
    else
      await sql(
        c,
        "INSERT INTO mc_media_overrides(media_id,replacement_id,hidden,updated_at,updated_by) VALUES(?,?,?,?,?) ON CONFLICT(media_id) DO UPDATE SET replacement_id=excluded.replacement_id,hidden=excluded.hidden,updated_at=excluded.updated_at,updated_by=excluded.updated_by",
        usage[1],
        replacement,
        b.action === "hide" ? 1 : 0,
        timestamp(),
        u.id,
      ).run();
    await audit(
      c,
      u.id,
      "MEDIA_SITE_" + b.action.toUpperCase(),
      "media",
      usage[1],
      { replacementId: replacement },
    );
    return json({
      ok: true,
      message:
        "Website media updated. Original R2 files retained for recovery.",
    });
  }
  const item = p.match(/^\/api\/admin\/media\/([\w-]+)$/);
  if (item && ["PUT", "DELETE"].includes(m)) {
    await admin(c, "media:write");
    const meta = await one(
      c,
      "SELECT visibility FROM mc_media WHERE id=?",
      item[1],
    );
    if (!meta) fail(404, "Media not found.");
    if (meta.visibility === "private") await admin(c, "customers:read");
  }
  if (item && m === "DELETE") {
    const u = await admin(c, "media:write");
    const references = await one(
      c,
      "SELECT (SELECT COUNT(*) FROM mc_product_images WHERE media_id=?)+(SELECT COUNT(*) FROM mc_banners WHERE media_id=?)+(SELECT COUNT(*) FROM mc_shipments WHERE label_media_id=?)+(SELECT COUNT(*) FROM mc_generated_pdfs WHERE media_id=?)+(SELECT COUNT(*) FROM mc_media_aliases WHERE media_id=?)+(SELECT COUNT(*) FROM mc_media_overrides WHERE replacement_id=?)+(SELECT COUNT(*) FROM mc_content_pages WHERE content_json LIKE ?)+(SELECT COUNT(*) FROM mc_settings WHERE value LIKE ?) AS count",
      ...Array(6).fill(item[1]),
      "%/media/" + item[1] + "%",
      "%/media/" + item[1] + "%",
    );
    if (references!.count)
      fail(
        409,
        "Detach or replace media references before archiving this file.",
      );
    await sql(
      c,
      "UPDATE mc_media SET status='archived' WHERE id=?",
      item[1],
    ).run();
    await audit(c, u.id, "MEDIA_ARCHIVED", "media", item[1]);
    return json({
      ok: true,
      message: "Archived. R2 original retained for recovery.",
    });
  }
  if (item && m === "PUT") {
    const u = await admin(c, "media:write");
    const b = await body(c);
    const alt = text(b.alt, "Alternative text", 255, false);
    const statements = [];
    if (b.original_name !== undefined)
      statements.push(
        sql(
          c,
          "UPDATE mc_media SET original_name=? WHERE id=?",
          text(b.original_name, "File name", 180),
          item[1],
        ),
      );
    statements.push(
      sql(c, "UPDATE mc_media SET alt=? WHERE id=?", alt, item[1]),
    );
    await c.env.DB.batch(statements);
    await audit(c, u.id, "MEDIA_ALT_UPDATED", "media", item[1]);
    return json({ ok: true });
  }
  const serve = p.match(/^\/media\/([\w-]+)$/);
  if (serve && (m === "GET" || m === "HEAD")) {
    let meta = await one(
      c,
      "SELECT * FROM mc_media WHERE id=? AND status='active'",
      serve[1],
    );
    if (!meta) fail(404, "Media not found.");
    if (meta.visibility === "private") {
      await admin(c, "media:read");
      await admin(c, "customers:read");
    }
    const originalPreview = c.url.searchParams.get("original") === "1";
    if (originalPreview) await admin(c, "media:read");
    const seen = new Set<string>();
    while (meta.visibility === "public" && !originalPreview) {
      if (seen.has(meta.id) || seen.size > 32)
        fail(409, "Invalid media replacement.");
      seen.add(meta.id);
      const override = await one(
        c,
        "SELECT * FROM mc_media_overrides WHERE media_id=?",
        meta.id,
      );
      if (override?.hidden)
        return new Response(
          m === "HEAD"
            ? null
            : '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
          {
            headers: {
              "Content-Type": "image/svg+xml",
              "Cache-Control": "no-store",
              "X-Maysa-Managed-Media": "1",
            },
          },
        );
      if (!override?.replacement_id) break;
      meta = await one(
        c,
        "SELECT * FROM mc_media WHERE id=? AND status='active' AND visibility='public'",
        override.replacement_id,
      );
      if (!meta) fail(404, "Replacement media unavailable.");
    }
    const object = await c.env.MEDIA.get(meta.object_key);
    if (!object) fail(404, "Media not found.");
    const headers = new Headers({
      "Content-Type": meta.mime_type,
      "Content-Length": String(object.size),
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "X-Maysa-Managed-Media": "1",
      "Content-Disposition":
        meta.mime_type === "application/pdf"
          ? 'attachment; filename="document.pdf"'
          : "inline",
    });
    if (c.request.headers.get("If-None-Match") === object.httpEtag)
      return new Response(null, { status: 304, headers });
    return new Response(m === "HEAD" ? null : object.body, { headers });
  }
  return null;
}
