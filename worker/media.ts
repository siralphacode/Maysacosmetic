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
  if (
    aliasPath &&
    c.host !== "auth" &&
    ["GET", "HEAD"].includes(c.request.method)
  ) {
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
        "SELECT * FROM mc_media" +
          (privateAccess ? "" : " WHERE visibility='public'") +
          " ORDER BY created_at DESC LIMIT 300",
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
      "SELECT (SELECT COUNT(*) FROM mc_product_images WHERE media_id=?)+(SELECT COUNT(*) FROM mc_banners WHERE media_id=?)+(SELECT COUNT(*) FROM mc_shipments WHERE label_media_id=?)+(SELECT COUNT(*) FROM mc_generated_pdfs WHERE media_id=?) AS count",
      ...Array(4).fill(item[1]),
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
    await sql(
      c,
      "UPDATE mc_media SET alt=? WHERE id=?",
      text(b.alt, "Alternative text", 255, false),
      item[1],
    ).run();
    await audit(c, u.id, "MEDIA_ALT_UPDATED", "media", item[1]);
    return json({ ok: true });
  }
  const serve = p.match(/^\/media\/([\w-]+)$/);
  if (serve && (m === "GET" || m === "HEAD")) {
    const meta = await one(
      c,
      "SELECT * FROM mc_media WHERE id=? AND status='active'",
      serve[1],
    );
    if (!meta) fail(404, "Media not found.");
    if (meta.visibility === "private") {
      await admin(c, "media:read");
      await admin(c, "customers:read");
    } else if (c.host === "auth") fail(404, "Not found.");
    const object = await c.env.MEDIA.get(meta.object_key);
    if (!object) fail(404, "Media not found.");
    const headers = new Headers({
      "Content-Type": meta.mime_type,
      "Content-Length": String(object.size),
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control":
        meta.visibility === "public" ? "public, max-age=300" : "no-store",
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
