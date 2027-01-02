import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { fixture } from "./helpers.ts";
import { digest } from "../worker/core.ts";

test("eight-character customer passwords work and normalized email is the only new username", async () => {
  const f = fixture(),
    email = "eight.user+account@example.invalid",
    password = "Eight8!x";
  assert.equal(
    (
      await f.request("auth", "/api/auth/register", "POST", {
        email,
        name: "First Last",
        password: "Seven!7",
        acceptTerms: true,
      })
    ).status,
    422,
  );
  const r = await f.request("auth", "/api/auth/register", "POST", {
    email: "  Eight.User+Account@Example.invalid  ",
    username: "ignored-name",
    name: "First Last",
    password,
    acceptTerms: true,
  });
  assert.equal(r.status, 201);
  assert.equal((await r.json()).user.username, email);
  const record = f.sqlite
    .prepare("SELECT * FROM mc_customers WHERE email=?")
    .get(email)!;
  assert.equal(record.username, email);
  assert.notEqual(record.password_hash, password);
  assert.equal(
    (await f.request("auth", "/api/auth/login", "POST", { email, password }))
      .status,
    200,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/login", "POST", {
        email: "ignored-name",
        password,
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/register", "POST", {
        email,
        name: "Duplicate",
        password,
        acceptTerms: true,
      })
    ).status,
    409,
  );
  const token = "local-eight-character-reset-token";
  f.sqlite
    .prepare(
      "INSERT INTO mc_auth_tokens(id,customer_id,purpose,token_hash,expires_at,created_at) VALUES(?,?,'reset',?,?,?)",
    )
    .run(
      "eight-reset",
      record.id,
      await digest(token),
      new Date(Date.now() + 3600000).toISOString(),
      new Date().toISOString(),
    );
  assert.equal(
    (
      await f.request("auth", "/api/auth/reset", "POST", {
        token,
        password: "Reset8!x",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.request("auth", "/api/auth/login", "POST", {
        email,
        password: "Reset8!x",
      })
    ).status,
    200,
  );
  f.sqlite.close();
});

test("configured owner supports eight-character secrets without altering other admins", async () => {
  const f = fixture();
  const legacy = await f.administrator();
  f.env.ADMIN_EMAIL = "owner-eight@example.invalid";
  f.env.ADMIN_PASSWORD = "Admin8!x";
  const r = await f.request("admin", "/api/admin/auth/login", "POST", {
    email: f.env.ADMIN_EMAIL,
    password: f.env.ADMIN_PASSWORD,
  });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).user.role, "administrator");
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/auth/me",
        "GET",
        undefined,
        legacy.cookie,
      )
    ).status,
    200,
  );
  f.sqlite.close();
});

test("password visibility is a non-submit accessible control and names stay side by side", async () => {
  const directory = await fs.mkdtemp(
    new URL("../.local/password-field-", import.meta.url),
  );
  try {
    const source = await fs.readFile("components/PasswordField.tsx", "utf8");
    const compiled = ts.transpileModule(source, {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.ESNext,
      },
    }).outputText;
    await fs.writeFile(directory + "/field.mjs", compiled);
    const Field = (await import(pathToFileURL(directory + "/field.mjs").href))
      .default;
    const html = renderToStaticMarkup(
      React.createElement(Field, {
        name: "new-password",
        minLength: 8,
        autoComplete: "new-password",
      }),
    );
    assert.match(html, /type="password"/);
    assert.match(html, /type="button"/);
    assert.match(html, /aria-label="Show password"/);
    assert.match(html, /aria-pressed="false"/);
    assert.match(html, /minLength="8"/i);
    const portal = await fs.readFile("pages/UserPortal.tsx", "utf8");
    assert.ok(!portal.includes("regUsername"));
    assert.match(portal, /grid grid-cols-2 gap-3[\s\S]*?First Name/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
