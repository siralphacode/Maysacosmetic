import fs from "node:fs";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^\S+@\S+\.\S+$/.test(email))
  throw new Error(
    "Usage: node scripts/create-admin.mjs administrator@example.com < password-file-outside-repository",
  );
let password = "";
for await (const chunk of process.stdin) password += chunk;
password = password.replace(/[\r\n]+$/, "");
if (password.length < 12 || Buffer.byteLength(password) > 72)
  throw new Error(
    "Password must have at least 12 characters and at most 72 UTF-8 bytes.",
  );
const hash = await bcrypt.hash(password, 12);
password = "";
const quote = (s) => "'" + s.replaceAll("'", "''") + "'";
const now = new Date().toISOString();
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(
  ".local/admin.sql",
  "-- Private bootstrap material. Never commit or publish.\nINSERT INTO mc_administrators(id,email,name,password_hash,role,created_at,updated_at) VALUES(" +
    [
      randomUUID(),
      email,
      "Maysa Administrator",
      hash,
      "administrator",
      now,
      now,
    ]
      .map(quote)
      .join(",") +
    ");\n",
  { mode: 0o600 },
);
console.log(
  "Created .local/admin.sql. Apply only to the intended local or explicitly approved production database. This does not reset existing accounts.",
);
