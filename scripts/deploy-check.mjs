import fs from "node:fs";
const config = JSON.parse(fs.readFileSync("wrangler.jsonc", "utf8"));
const failures = [];
if (
  !config.d1_databases[0].database_id ||
  config.d1_databases[0].database_id === "00000000-0000-0000-0000-000000000000"
)
  failures.push(
    "Replace the placeholder D1 UUID with the UUID of the EXISTING maysacosmetic-db resource.",
  );
if (!fs.existsSync("dist/index.html")) failures.push("Run npm run build.");
if (
  process.argv.includes("--require-approval") &&
  process.env.MAYSA_PRODUCTION_APPROVED !== "yes"
)
  failures.push(
    "Final report approval is required. Set MAYSA_PRODUCTION_APPROVED=yes only after the owner explicitly approves production deployment.",
  );
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Local deployment prerequisites pass. This does not verify remote credentials, migrations, DNS, carrier configuration or payment readiness.",
  );
