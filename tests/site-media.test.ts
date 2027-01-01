import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fixture } from "./helpers.ts";
import { handle } from "../worker/index.ts";

test("public website media replaces, hides and restores across URLs and authentication hosts without changing R2 originals", async () => {
  const f = fixture(),
    admin = await f.administrator();
  async function upload(path: string, visibility = "public") {
    const r = await handle(
      new Request(f.env.ADMIN_ORIGIN + "/api/admin/media", {
        method: "POST",
        headers: {
          Origin: f.env.ADMIN_ORIGIN,
          "X-Maysa-Request": "1",
          Cookie: admin.cookie,
          "Content-Type": "image/png",
          "X-Media-Visibility": visibility,
          "X-File-Name": "test.png",
        },
        body: fs.readFileSync(path),
      }),
      f.env,
    );
    assert.equal(r.status, 201);
    return (await r.json()).media;
  }
  const first = await upload("public/icons/icon-192.png"),
    second = await upload("public/icons/icon-512.png");
  f.sqlite
    .prepare("INSERT INTO mc_media_aliases VALUES(?,?,?)")
    .run("/assets/site-logo.png", first.id, new Date().toISOString());
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/products/1/images",
        "PUT",
        { images: [{ media_id: first.id, alt: "Original photo" }] },
        admin.cookie,
      )
    ).status,
    200,
  );
  const change = (action: string, replacementId?: string) =>
    f.request(
      "admin",
      "/api/admin/media/" + first.id + "/usage",
      "PUT",
      { action, replacementId },
      admin.cookie,
    );
  assert.equal((await change("replace", second.id)).status, 200);
  const authImage = await f.request("auth", "/assets/site-logo.png");
  assert.equal(authImage.status, 200);
  assert.deepEqual(
    Buffer.from(await authImage.arrayBuffer()),
    fs.readFileSync("public/icons/icon-512.png"),
  );
  const original = await f.request(
    "admin",
    "/media/" + first.id + "?original=1",
    "GET",
    undefined,
    admin.cookie,
  );
  assert.deepEqual(
    Buffer.from(await original.arrayBuffer()),
    fs.readFileSync("public/icons/icon-192.png"),
  );
  assert.notEqual(
    (await f.request("store", "/media/" + first.id + "?original=1")).status,
    200,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + second.id + "/usage",
        "PUT",
        { action: "replace", replacementId: first.id },
        admin.cookie,
      )
    ).status,
    422,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + second.id,
        "DELETE",
        undefined,
        admin.cookie,
      )
    ).status,
    409,
  );
  assert.equal((await change("hide")).status, 200);
  const site = await (await f.request("store", "/api/site")).json();
  assert.ok(site.hiddenAssets.includes("/assets/site-logo.png"));
  const hidden = await f.request("store", "/assets/site-logo.png");
  assert.equal(hidden.status, 200);
  assert.match(hidden.headers.get("content-type")!, /image\/svg/);
  let catalog = await (await f.request("store", "/api/catalog")).json();
  assert.equal(
    catalog.products.find((p: any) => p.id === "1").images.length,
    0,
  );
  assert.equal((await change("restore")).status, 200);
  catalog = await (await f.request("store", "/api/catalog")).json();
  assert.equal(
    catalog.products.find((p: any) => p.id === "1").images.length,
    1,
  );
  const restored = await f.request("auth", "/assets/site-logo.png");
  assert.deepEqual(
    Buffer.from(await restored.arrayBuffer()),
    fs.readFileSync("public/icons/icon-192.png"),
  );
  const privateMedia = await upload("public/icons/icon-192.png", "private");
  assert.equal((await change("replace", privateMedia.id)).status, 422);
  assert.notEqual(
    (await f.request("auth", "/media/" + privateMedia.id)).status,
    200,
  );
  const viewer = await f.administrator("viewer");
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + first.id + "/usage",
        "PUT",
        { action: "hide" },
        viewer.cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/media/" + first.id,
        "DELETE",
        undefined,
        admin.cookie,
      )
    ).status,
    409,
  );
  assert.equal(f.objects.size, 3);
  f.sqlite.close();
});

test("customer Turnstile widgets are descendants of their real forms, with no sample identity or broken WordPress images", () => {
  const code = fs.readFileSync("pages/UserPortal.tsx", "utf8");
  assert.ok(
    !/e\.g\. Mahya|e\.g\. Maysa|wp-content|MAYSAVELVET|Remember Me|[\u0400-\u04ff]/.test(
      code,
    ),
  );
  // Parse JSX rather than treating an API response as proof of form placement.
  return import("typescript").then(({ default: ts }) => {
    const source = ts.createSourceFile(
        "UserPortal.tsx",
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      ),
      handlers = new Set<string>();
    let count = 0;
    function visit(node: any, handler = "") {
      if (
        ts.isJsxElement(node) &&
        ["form", "motion.form"].includes(
          node.openingElement.tagName.getText(source),
        )
      ) {
        const attribute = node.openingElement.attributes.properties.find(
          (a: any) =>
            ts.isJsxAttribute(a) && a.name.getText(source) === "onSubmit",
        );
        handler = attribute?.initializer?.getText(source) || "";
      }
      if (
        ts.isJsxSelfClosingElement(node) &&
        node.tagName.getText(source) === "Turnstile"
      ) {
        assert.ok(handler, "Security challenge is outside a form");
        handlers.add(handler);
        count++;
      }
      ts.forEachChild(node, (child: any) => visit(child, handler));
    }
    visit(source);
    assert.equal(count, 3);
    assert.deepEqual(
      [...handlers].sort(),
      [
        "{handleForgotSubmit}",
        "{handleLoginSubmit}",
        "{handleRegisterSubmit}",
      ].sort(),
    );
  });
});
