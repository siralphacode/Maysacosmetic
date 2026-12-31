// Dry-run by default. Remote writes require owner approval and explicit --apply.
import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
const apply = process.argv.includes("--apply"),
  local = process.argv.includes("--local");
if (apply && !local && process.env.MAYSA_PRODUCTION_APPROVED !== "yes")
  throw new Error(
    "Owner approval is required for remote migration. Use dry-run first.",
  );
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
    );
const paths = walk("public/assets").filter((p) =>
  /\.(png|jpe?g|webp|mp4)$/i.test(p),
);
const records = [];
for (const source of paths) {
  const bytes = fs.readFileSync(source),
    sha256 = createHash("sha256").update(bytes).digest("hex");
  records.push({
    source,
    legacyUrl: "/" + path.relative("public", source).replaceAll("\\", "/"),
    sha256,
    key: "public/" + sha256 + path.extname(source).toLowerCase(),
    bytes: bytes.length,
  });
}
fs.mkdirSync(".local", { recursive: true });
const report = {
  dryRun: !apply,
  local,
  files: records.length,
  objects: new Set(records.map((r) => r.key)).size,
  success: [],
  failed: [],
};
const wrangler = path.resolve("node_modules/wrangler/bin/wrangler.js"),
  config = local ? "wrangler.local.jsonc" : "wrangler.jsonc";
const command = (args) => {
  const r = spawnSync(
    process.execPath,
    [wrangler, ...args, "--config", config],
    {
      encoding: "utf8",
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    },
  );
  if (r.status !== 0)
    throw new Error((r.stderr || r.stdout || "Wrangler failed").slice(0, 1000));
  return r.stdout;
};
const q = (s) => "'" + String(s).replaceAll("'", "''") + "'";
const completed = new Map();
const now = new Date().toISOString();
let migration =
  "-- Additive media registration; never deletes original files or overwrites existing R2 relationships.\n";
for (const record of records) {
  const prior = completed.get(record.key);
  if (prior) {
    migration +=
      "UPDATE mc_product_images SET media_id=(SELECT id FROM mc_media WHERE sha256=" +
      q(record.sha256) +
      " AND visibility='public'),legacy_url=NULL WHERE legacy_url=" +
      q(record.legacyUrl) +
      " AND media_id IS NULL;\n";
    continue;
  }
  const mid = randomUUID(),
    ext = path.extname(record.source).toLowerCase(),
    type =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".mp4"
          ? "video/mp4"
          : ext === ".webp"
            ? "image/webp"
            : "image/png";
  try {
    if (apply) {
      command([
        "r2",
        "object",
        "put",
        "maysacosmetic-media/" + record.key,
        "--file",
        path.resolve(record.source),
        "--content-type",
        type,
        local ? "--local" : "--remote",
      ]);
      const verify = path.resolve(".local", "verify-" + mid + ext);
      command([
        "r2",
        "object",
        "get",
        "maysacosmetic-media/" + record.key,
        "--file",
        verify,
        local ? "--local" : "--remote",
      ]);
      const hash = createHash("sha256")
        .update(fs.readFileSync(verify))
        .digest("hex");
      if (hash !== record.sha256)
        throw new Error(
          "Uploaded object checksum mismatch. Verification file retained.",
        );
      fs.unlinkSync(verify);
    }
    migration +=
      "INSERT OR IGNORE INTO mc_media(id,object_key,original_name,mime_type,byte_size,sha256,alt,visibility,created_at) VALUES(" +
      [
        mid,
        record.key,
        path.basename(record.source),
        type,
        record.bytes,
        record.sha256,
        "",
        "public",
        now,
      ]
        .map(q)
        .join(",") +
      ");\n";
    migration +=
      "UPDATE mc_product_images SET media_id=(SELECT id FROM mc_media WHERE sha256=" +
      q(record.sha256) +
      " AND visibility='public'),legacy_url=NULL WHERE legacy_url=" +
      q(record.legacyUrl) +
      " AND media_id IS NULL;\n";
    completed.set(record.key, mid);
    report.success.push(record);
  } catch (error) {
    report.failed.push({ ...record, error: error.message });
  }
}
fs.writeFileSync(".local/media-registration.sql", migration);
fs.writeFileSync(
  ".local/media-migration-report.json",
  JSON.stringify(report, null, 2),
);
if (apply && !report.failed.length)
  command([
    "d1",
    "execute",
    "maysacosmetic-db",
    local ? "--local" : "--remote",
    "--file",
    path.resolve(".local/media-registration.sql"),
  ]);
console.log(
  JSON.stringify({
    dryRun: !apply,
    files: records.length,
    objects: completed.size,
    failures: report.failed.length,
    report: ".local/media-migration-report.json",
  }),
);
if (report.failed.length) process.exitCode = 1;
