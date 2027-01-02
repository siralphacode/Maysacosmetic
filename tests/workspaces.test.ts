import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import React from "react";
import { MemoryRouter } from "react-router-dom";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { customerSections, adminSections } from "../lib/workspaceNavigation.ts";

test("every existing administration endpoint remains reachable from the icon navigation", async () => {
  const code = await readFile("pages/AdminDashboard.tsx", "utf8"),
    source = ts.createSourceFile(
      "AdminDashboard.tsx",
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
  let names: string[] = [];
  function visit(node: ts.Node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(source) === "endpoints" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    )
      names = node.initializer.properties.map((p) =>
        p.name!.getText(source).replaceAll('"', ""),
      );
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(names.length > 20);
  assert.deepEqual(adminSections.map((s) => s.id).sort(), names.sort());
  assert.equal(
    new Set(customerSections.map((s) => s.id)).size,
    customerSections.length,
  );
  for (const id of [
    "orders",
    "addresses",
    "payments",
    "wishlist",
    "notifications",
    "support",
    "affiliate",
    "security",
    "privacy",
    "profile",
  ])
    assert.ok(customerSections.some((s) => s.id === id));
});

test("workspaces render icon destinations and fixed action docks without duplicate storefront or account menus", async () => {
  const directory = await mkdtemp(
    new URL("../.local/workspace-render-", import.meta.url),
  );
  try {
    const modules = [
      ["CustomerDashboard", "components/CustomerDashboard.tsx"],
      ["AffiliatePortal", "pages/AffiliatePortal.tsx"],
      ["AdminWorkspace", "components/AdminWorkspace.tsx"],
      ["StorefrontSurface", "components/StorefrontSurface.tsx"],
      ["AccountTools", "components/AccountTools.tsx"],
      ["AdminShared", "components/AdminShared.tsx"],
      ["PasswordField", "components/PasswordField.tsx"],
      ["BrandIdentity", "components/BrandIdentity.tsx"],
      ["ManagedContent", "components/ManagedContent.tsx"],
      ["api", "lib/api.ts"],
      ["hostSurface", "lib/hostSurface.ts"],
      ["workspaceNavigation", "lib/workspaceNavigation.ts"],
    ];
    const replacements = [
      ["../App", "./App.mjs"],
      ["../pages/UserPortal", "./Portal.mjs"],
      ["../pages/AffiliatePortal", "./AffiliatePortal.mjs"],
      ["../lib/api", "./api.mjs"],
      ["../lib/workspaceNavigation", "./workspaceNavigation.mjs"],
      ...[
        "AccountTools",
        "AdminShared",
        "PasswordField",
        "BrandIdentity",
        "ManagedContent",
        "hostSurface",
      ].map((s) => ["./" + s, "./" + s + ".mjs"]),
    ];
    for (const [name, path] of modules) {
      let compiled = ts.transpileModule(await readFile(path, "utf8"), {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
        },
      }).outputText;
      for (const [original, replacement] of replacements)
        compiled = compiled.replaceAll(
          'from "' + original + '"',
          'from "' + replacement + '"',
        );
      await writeFile(directory + "/" + name + ".mjs", compiled);
    }
    await writeFile(
      directory + "/App.mjs",
      'import React from "react"; export const AuthContext=React.createContext({user:null,login(){},logout(){}});',
    );
    await writeFile(
      directory + "/Portal.mjs",
      'import React from "react"; export default function Portal(){return React.createElement("section",null,"ACCOUNT_WORKSPACE");}',
    );
    const { AuthContext } = await import(
        pathToFileURL(directory + "/App.mjs").href
      ),
      Customer = (
        await import(pathToFileURL(directory + "/CustomerDashboard.mjs").href)
      ).default,
      Admin = (
        await import(pathToFileURL(directory + "/AdminWorkspace.mjs").href)
      ).default,
      Surface = (
        await import(pathToFileURL(directory + "/StorefrontSurface.mjs").href)
      ).default;
    const renderCustomer = (path: string) =>
      renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: [path] },
          React.createElement(
            AuthContext.Provider,
            {
              value: {
                user: {
                  id: "fixture-customer",
                  name: "Customer",
                  email: "fixture@example.invalid",
                  emailVerified: false,
                },
                login() {},
                logout() {},
              },
            },
            React.createElement(Customer),
          ),
        ),
      );
    const overview = renderCustomer("/portal");
    assert.match(overview, /Important account actions/);
    assert.match(overview, /Account sections/);
    assert.ok(!overview.includes("Account services"));
    assert.match(overview, /Verify email/);
    for (const section of customerSections)
      assert.ok(overview.includes(">" + section.label + "<"), section.id);
    const profile = renderCustomer("/portal?view=profile");
    assert.ok(!profile.includes("Account services"));
    assert.ok(profile.includes("Edit name"));
    const admin = renderToStaticMarkup(
      React.createElement(
        Admin,
        {
          view: "Dashboard",
          user: { role: "administrator" },
          onNavigate: () => true,
          onRefresh() {},
          onSignOut() {},
        },
        "LIVE_SECTION_CONTENT",
      ),
    );
    assert.match(admin, /Important administration actions/);
    assert.match(admin, /LIVE_SECTION_CONTENT/);
    for (const section of adminSections)
      assert.ok(
        admin.includes(">" + section.id.replaceAll("&", "&amp;") + "<"),
        section.id,
      );
    for (const path of ["/portal", "/portal?view=orders", "/portal/orders"]) {
      const account = renderToStaticMarkup(
        React.createElement(
          MemoryRouter,
          { initialEntries: [path] },
          React.createElement(Surface, null, "STOREFRONT_HEADER_AND_FOOTER"),
        ),
      );
      assert.equal(account, "<section>ACCOUNT_WORKSPACE</section>");
    }
    const store = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/shop"] },
        React.createElement(Surface, null, "STOREFRONT_HEADER_AND_FOOTER"),
      ),
    );
    assert.equal(store, "STOREFRONT_HEADER_AND_FOOTER");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
