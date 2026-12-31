// Produces a reviewable source tree only. Does not commit, push, or deploy.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const roots = [
  "components",
  "lib",
  "pages",
  "worker",
  "tests",
  "migrations",
  "seeds",
  "data",
  "scripts",
  "slider",
];
const top = [
  "App.tsx",
  "index.tsx",
  "index.html",
  "index.css",
  "types.ts",
  "LOGO.png",
  "paypal-button.png",
  "package.json",
  "package-lock.json",
  "postcss.config.js",
  "tailwind.config.js",
  "tsconfig.json",
  "vite.config.ts",
  ".gitignore",
  ".env.example",
  ".dev.vars.example",
  "wrangler.jsonc",
  "wrangler.local.jsonc",
  "wrangler.preview.jsonc",
  "wrangler.preview.auth.jsonc",
  "wrangler.preview.admin.jsonc",
  "README.md",
  "SECURITY.md",
  "TESTING.md",
  "DEPLOYMENT.md",
  "AUDIT_REPORT.md",
  "IMPLEMENTATION_REPORT.md",
  "FINAL_VERIFICATION_REPORT.md",
  "CATALOG_VERIFICATION.csv",
  "SHIPPING_INTEGRATIONS.md",
  "DATABASE_TABLES.md",
  "PRODUCTION_LAUNCH_REPORT.md",
];
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
    );
const files = [
  ...top.filter((p) => fs.existsSync(p)),
  ...roots.flatMap(walk),
  ...walk("public").filter((p) => {
    const n = p.replaceAll("\\", "/");
    return (
      !n.startsWith("public/api/") &&
      !/\.php$|(?:^|\/)\./i.test(n) &&
      /\.(?:png|jpe?g|webp|svg|ico|woff2?|mp4|webmanifest|html|js|txt|xml)$/i.test(
        n,
      )
    );
  }),
].sort();
const secrets = [];
for (const p of [
  ".local/production-secrets.json",
  ".local/preview-secrets.json",
  ".local/preview-admin-credentials.json",
])
  if (fs.existsSync(p)) {
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    for (const [k, v] of Object.entries(j))
      if (
        /SECRET|KEY|password/.test(k) &&
        typeof v === "string" &&
        v.length >= 20
      )
        secrets.push(v);
  }
const initial = ".local/initial-admin-credentials.txt";
if (fs.existsSync(initial)) {
  const match = fs.readFileSync(initial, "utf8").match(/^Password: (.+)$/m);
  if (match) secrets.push(match[1]);
}
const forbidden =
  /(?:^|\/)(?:\.local|\.git|\.wrangler|node_modules|legacy|laravel|backend-stage)(?:\/|$)|\.(?:php|sqlitedb|sqlite|db|pem|key)$/i;
const manifest = [];
for (const file of files) {
  const name = file.replaceAll("\\", "/");
  if (forbidden.test(name)) throw Error("Forbidden release path: " + name);
  const bytes = fs.readFileSync(file);
  if (
    /\.(?:tsx?|m?js|cjs|jsonc?|html|css|md|sql|csv|txt|example|xml|webmanifest)$/.test(
      name,
    ) ||
    name.startsWith(".")
  ) {
    const text = bytes.toString("utf8");
    if (
      secrets.some((s) => text.includes(s)) ||
      /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(
        text,
      )
    )
      throw Error("Sensitive material detected; file withheld: " + name);
  }
  const target = path.join(".local/release-source", name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(file, target);
  manifest.push({
    path: name,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}
const report = {
  preparedAt: new Date().toISOString(),
  repository: "siralphacode/Maysacosmetic",
  branch: "main",
  pushPerformed: false,
  expectedRemoteParent: "be6cd221bb68f0d3d88e086879af37875d69484a",
  files: manifest,
  secretScan:
    "passed against known local app/admin credentials and common credential patterns",
};
fs.writeFileSync(
  ".local/release-manifest.json",
  JSON.stringify(report, null, 2),
);
fs.writeFileSync(
  ".local/release-source/RELEASE_MANIFEST.json",
  JSON.stringify(report, null, 2),
);
console.log(
  JSON.stringify({
    files: files.length,
    bytes: manifest.reduce((n, r) => n + r.bytes, 0),
    source: ".local/release-source",
    manifest: ".local/release-manifest.json",
    pushPerformed: false,
  }),
);
