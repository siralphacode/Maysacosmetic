import path from "node:path";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  base: "/",
  server: { port: 3000, host: "127.0.0.1" },
  plugins: [
    react(),
    {
      name: "maysa-public-allowlist",
      closeBundle() {
        const root = path.resolve("public"),
          out = path.resolve("dist");
        const walk = (dir: string) => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const source = path.join(dir, entry.name),
              relative = path.relative(root, source);
            if (entry.isDirectory()) {
              if (entry.name !== "api" && !entry.name.startsWith("."))
                walk(source);
            } else if (
              !entry.name.startsWith(".") &&
              /\.(png|jpe?g|webp|svg|ico|woff2?|mp4|webmanifest|html|js|txt|xml)$/i.test(
                entry.name,
              )
            ) {
              const target = path.join(out, relative);
              fs.mkdirSync(path.dirname(target), { recursive: true });
              fs.copyFileSync(source, target);
            }
          }
        };
        walk(root);
        for (const name of ["LOGO.png", "paypal-button.png"]) {
          if (!fs.existsSync(path.join(out, name)))
            fs.copyFileSync(name, path.join(out, name));
        }
        const assets = fs
          .readdirSync(path.join(out, "assets"))
          .filter((name) => /\.(?:js|css)$/.test(name))
          .sort()
          .join("|");
        const version = createHash("sha256")
          .update(assets)
          .digest("hex")
          .slice(0, 16);
        const sw = path.join(out, "sw.js");
        fs.writeFileSync(
          sw,
          fs
            .readFileSync(sw, "utf8")
            .replace("maysa-public-v1", "maysa-public-" + version),
        );
      },
    },
  ],
  build: { copyPublicDir: false, chunkSizeWarningLimit: 700 },
  resolve: { alias: { "@": path.resolve(".") } },
});
