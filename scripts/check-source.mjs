import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const roots = ["worker", "components", "lib", "pages"];
const files = roots
  .flatMap((root) => walk(root))
  .filter((f) => /\.(?:ts|tsx)$/.test(f));
function walk(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
    );
}
let errors = [];
for (const file of files) {
  const text = fs.readFileSync(file, "utf8"),
    source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
  for (const d of source.parseDiagnostics)
    errors.push(
      file + ": " + ts.flattenDiagnosticMessageText(d.messageText, " "),
    );
  if (file.startsWith("worker") && /console\.(log|error|debug)\(/.test(text))
    errors.push(file + ": unreviewed backend logging");
}
const sensitive = [
  "lib/maysaStore.ts",
  "lib/adminApi.ts",
  "lib/liveChatStore.ts",
  "lib/emailService.ts",
];
for (const file of sensitive)
  if (/localStorage|sessionStorage/.test(fs.readFileSync(file, "utf8")))
    errors.push(file + ": browser persistence in an authoritative service");
const config = JSON.parse(fs.readFileSync("wrangler.jsonc", "utf8"));
if (
  config.name !== "maysacosmetic" ||
  config.d1_databases[0].database_name !== "maysacosmetic-db" ||
  config.r2_buckets[0].bucket_name !== "maysacosmetic-media"
)
  errors.push("Unexpected production resource names");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Source syntax and security publication checks passed (" +
      files.length +
      " files).",
  );
