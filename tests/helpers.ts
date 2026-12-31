import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import type { Env } from "../worker/types.ts";
import { handle } from "../worker/index.ts";
export function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON");
  for (const name of fs
    .readdirSync("migrations")
    .filter((n) => n.endsWith(".sql"))
    .sort())
    sqlite.exec(fs.readFileSync("migrations/" + name, "utf8"));
  sqlite.exec(fs.readFileSync("seeds/catalog.sql", "utf8"));
  const execute = (query: string, values: unknown[]) => {
    const results = sqlite.prepare(query).all(...(values as any[]));
    const changes = (sqlite.prepare("SELECT changes() AS n").get() as any).n;
    return { results, success: true, meta: { changes } };
  };
  const DB: any = {
    prepare(query: string) {
      const statement = {
        values: [] as unknown[],
        bind(...values: unknown[]) {
          return {
            ...statement,
            values,
            first: async (column?: string) => {
              const r = sqlite.prepare(query).get(...(values as any[])) as any;
              return column ? (r?.[column] ?? null) : (r ?? null);
            },
            all: async () => execute(query, values),
            run: async () => execute(query, values),
          };
        },
        first: async () => sqlite.prepare(query).get() ?? null,
        all: async () => execute(query, []),
        run: async () => execute(query, []),
      };
      return statement;
    },
    async batch(statements: any[]) {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const results = [];
        for (const stmt of statements) results.push(await stmt.all());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  const objects = new Map<string, Uint8Array>();
  const MEDIA: any = {
    async put(k: string, b: Uint8Array) {
      objects.set(k, new Uint8Array(b));
    },
    async head(k: string) {
      const b = objects.get(k);
      return b ? { size: b.length, etag: k } : null;
    },
    async get(k: string) {
      const b = objects.get(k);
      return b
        ? {
            body: new Blob([b]).stream(),
            size: b.length,
            httpEtag: '"' + k + '"',
            writeHttpMetadata() {},
          }
        : null;
    },
    async delete(k: string) {
      objects.delete(k);
    },
  };
  const env: Env = {
    DB,
    MEDIA,
    ASSETS: {
      async fetch() {
        return new Response(
          '<!doctype html><html><head><title>MAYSA</title><meta name="description" content=""><link rel="canonical" href="/"></head><body><div id="root"></div></body></html>',
          { headers: { "Content-Type": "text/html" } },
        );
      },
    },
    APP_ENV: "test",
    STOREFRONT_ORIGIN: "https://maysacosmetic.uk",
    AUTH_ORIGIN: "https://auth.maysacosmetic.uk",
    ADMIN_ORIGIN: "https://ad.maysacosmetic.uk",
    SESSION_SECRET: "memory-only-test-secret-never-used-in-production",
  };
  async function request(
    host: "store" | "auth" | "admin",
    url: string,
    method = "GET",
    data?: any,
    cookies = "",
    headers: Record<string, string> = {},
  ) {
    const origin =
      host === "store"
        ? env.STOREFRONT_ORIGIN
        : host === "auth"
          ? env.AUTH_ORIGIN
          : env.ADMIN_ORIGIN;
    return handle(
      new Request(origin + url, {
        method,
        headers: {
          ...(data === undefined ? {} : { "Content-Type": "application/json" }),
          ...(method === "GET"
            ? {}
            : { Origin: origin, "X-Maysa-Request": "1" }),
          ...(cookies ? { Cookie: cookies } : {}),
          ...headers,
        },
        ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      }),
      env,
    );
  }
  async function administrator(role = "administrator") {
    const uid = crypto.randomUUID(),
      now = new Date().toISOString();
    sqlite
      .prepare(
        "INSERT INTO mc_administrators(id,email,name,password_hash,role,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
      )
      .run(
        uid,
        uid + "@example.invalid",
        "Audit Administrator",
        await bcrypt.hash("Local-test-password-123", 4),
        role,
        now,
        now,
      );
    const r = await request("admin", "/api/admin/auth/login", "POST", {
      email: uid + "@example.invalid",
      password: "Local-test-password-123",
    });
    return {
      id: uid,
      cookie: r.headers.get("set-cookie")!.split(";")[0],
      response: r,
    };
  }
  async function customer() {
    const uid = crypto.randomUUID(),
      now = new Date().toISOString();
    sqlite
      .prepare(
        "INSERT INTO mc_customers(id,email,username,name,password_hash,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        uid,
        uid + "@example.invalid",
        uid,
        "Customer",
        await bcrypt.hash("Local-test-password-123", 4),
        now,
        now,
        now,
      );
    const raw = crypto.randomUUID(),
      hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)),
        ),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
    sqlite
      .prepare("INSERT INTO mc_sessions VALUES(?,?,'store',?,?,NULL,?)")
      .run(
        crypto.randomUUID(),
        uid,
        hash,
        new Date(Date.now() + 3600000).toISOString(),
        now,
      );
    return { id: uid, cookie: "__Host-mc_store=" + raw };
  }
  function ready() {
    sqlite.exec(
      'UPDATE mc_inventory SET on_hand=10,verified_at=\'2026-01-01T00:00:00.000Z\';UPDATE mc_products SET weight_g=300,length_mm=250,width_mm=200,height_mm=100;UPDATE mc_settings SET value=\'true\' WHERE key=\'commerce_enabled\';UPDATE mc_shipping_methods SET enabled=1;UPDATE mc_settings SET value=\'{"enabled":true,"accountHolder":"TEST ONLY","accountNumber":"TEST ONLY","sortCode":"TEST ONLY"}\' WHERE key=\'bank_transfer\';',
    );
  }
  return { sqlite, env, request, administrator, customer, ready, objects };
}
export const shippingAddress = {
  firstName: "Test",
  lastName: "Customer",
  line1: "86 Paul Street",
  line2: "",
  company: "",
  city: "London",
  region: "London",
  postcode: "EC2A 4NE",
  country: "GB",
  phone: "+447700900000",
  instructions: "",
};
export const orderBody = (variant = "MA-SC05-8", quantity = 1) => ({
  items: [{ variantId: variant, quantity, price: 0.01 }],
  shippingAddress,
  billingAddress: shippingAddress,
  shippingMethodId: "standard",
  paymentMethod: "bank",
});
