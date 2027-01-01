import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import ts from "typescript";

test("hostname route rendering never shows storefront on authentication hosts", async () => {
  const dir = await mkdtemp(new URL("../.local/route-test-", import.meta.url));
  try {
    const source = await readFile(new URL("../components/HostnameRoutes.tsx", import.meta.url), "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext } }).outputText;
    await writeFile(dir + "/routes.mjs", compiled);
    const Routes = (await import(pathToFileURL(dir + "/routes.mjs").href)).default;
    for (const [surface, paths, expected] of [
      ["store", ["/"], "PUBLIC_STOREFRONT"],
      ["auth", ["/", "/login", "/register", "/forgot-password", "/reset-password"], "CUSTOMER_FORMS"],
      ["admin", ["/", "/login", "/dashboard"], "ADMIN_LOGIN"],
    ] as const) {
      for (const path of paths) {
        const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(Routes, { surface, authentication: "CUSTOMER_FORMS", administration: "ADMIN_LOGIN" }, "PUBLIC_STOREFRONT")));
        assert.equal(html, expected, surface + path);
      }
    }
    const rejected = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ["/register"] }, React.createElement(Routes, { surface: "admin", authentication: "CUSTOMER_FORMS", administration: "ADMIN_LOGIN" }, "PUBLIC_STOREFRONT")));
    assert.ok(!rejected.includes("PUBLIC_STOREFRONT") && !rejected.includes("CUSTOMER_FORMS"));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
