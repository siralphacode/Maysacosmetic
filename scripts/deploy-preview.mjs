import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
const configs = [
  "wrangler.preview.jsonc",
  "wrangler.preview.auth.jsonc",
  "wrangler.preview.admin.jsonc",
];
const names = [
  "maysacosmetic-preview",
  "maysacosmetic-auth-preview",
  "maysacosmetic-admin-preview",
];
await import("./prepare-preview-assets.mjs");
for (const [i, file] of configs.entries()) {
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  if (
    c.name !== names[i] ||
    c.account_id !== "fbb22425b2bce4305011b3cf31daf111" ||
    c.routes.length ||
    !c.workers_dev ||
    c.vars.PREVIEW_MODE !== "true" ||
    c.vars.PAYPAL_ENV !== "sandbox" ||
    c.d1_databases[0].database_name !== "maysacosmetic-preview-db" ||
    c.d1_databases[0].database_id === "1e1ce9c4-0526-46f0-b1cf-ce66252b1cd8" ||
    c.r2_buckets[0].bucket_name !== "maysacosmetic-preview-media" ||
    c.r2_buckets[0].binding !== "MEDIA"
  )
    throw Error("Unsafe preview configuration: " + file);
}
if (
  !process.argv.includes("--apply") ||
  process.env.MAYSA_PREVIEW_APPROVED !== "yes"
)
  throw Error(
    "Requires --apply and MAYSA_PREVIEW_APPROVED=yes. This command never deploys production.",
  );
const secrets = ".local/preview-secrets.json";
if (!fs.existsSync(secrets))
  throw Error("Prepare private preview secrets first.");
const values = JSON.parse(fs.readFileSync(secrets, "utf8"));
if (
  Object.keys(values).some(
    (k) =>
      ![
        "SESSION_SECRET",
        "OAUTH_ENCRYPTION_KEY",
        "TURNSTILE_SITE_KEY",
        "TURNSTILE_SECRET",
      ].includes(k),
  )
)
  throw Error(
    "Preview secret file contains unexpected integration credentials.",
  );
for (const config of configs) {
  for (const args of [
    ["deploy", "--config", config],
    ["secret", "bulk", secrets, "--config", config],
  ]) {
    const r = spawnSync(
      process.execPath,
      [path.resolve("node_modules/wrangler/bin/wrangler.js"), ...args],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          CLOUDFLARE_AUTH_PROFILE: "maysa",
          CLOUDFLARE_ACCOUNT_ID: "fbb22425b2bce4305011b3cf31daf111",
          WRANGLER_HIDE_BANNER: "true",
          WRANGLER_SEND_METRICS: "false",
          WRANGLER_LOG_PATH: path.resolve(".local/wrangler-preview-deploy.log"),
        },
      },
    );
    if (r.status !== 0) process.exit(r.status || 1);
  }
}
