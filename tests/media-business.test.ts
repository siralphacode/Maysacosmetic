import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers.ts";
import { handle } from "../worker/index.ts";
test("media upload checks signatures and authorization; private media stays private; duplicate content deduplicates", async () => {
  const f = fixture(),
    u = await f.administrator();
  const upload = async (
    bytes: Uint8Array,
    type: string,
    visibility: string,
    cookie = u.cookie,
  ) =>
    handle(
      new Request(f.env.ADMIN_ORIGIN + "/api/admin/media", {
        method: "POST",
        headers: {
          Origin: f.env.ADMIN_ORIGIN,
          "X-Maysa-Request": "1",
          "Content-Type": type,
          "X-Media-Visibility": visibility,
          "X-File-Name": "local-test.png",
          Cookie: cookie,
        },
        body: bytes,
      }),
      f.env,
    );
  assert.equal(
    (
      await upload(
        new TextEncoder().encode("<html>executable</html>"),
        "image/png",
        "public",
      )
    ).status,
    415,
  );
  const png = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
  ]);
  assert.equal((await upload(png, "image/png", "public", "")).status, 401);
  const first = await upload(png, "image/png", "private");
  assert.equal(first.status, 201, await first.clone().text());
  const media = ((await first.json()) as any).media;
  assert.equal((await f.request("store", "/media/" + media.id)).status, 404);
  assert.equal(
    (await f.request("admin", "/media/" + media.id, "GET", undefined, u.cookie))
      .status,
    200,
  );
  const duplicate = await upload(png, "image/png", "private");
  assert.equal(((await duplicate.json()) as any).deduplicated, true);
  assert.equal(f.objects.size, 1);
});
test("document edits create versions and invalidate approvals; email send is never simulated", async () => {
  const f = fixture(),
    a = await f.administrator(),
    e = await f.administrator("editor");
  const create = await f.request(
    "admin",
    "/api/admin/documents",
    "POST",
    {
      title: "Test document",
      content: "Original business content",
      type: "Company Profile",
    },
    e.cookie,
  );
  assert.equal(create.status, 201);
  const record = ((await create.json()) as any).record;
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/documents/" + record.id + "/approve",
        "POST",
        {},
        e.cookie,
      )
    ).status,
    403,
  );
  await f.request(
    "admin",
    "/api/admin/documents/" + record.id + "/review",
    "POST",
    {},
    e.cookie,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/documents/" + record.id + "/approve",
        "POST",
        {},
        a.cookie,
      )
    ).status,
    200,
  );
  const update = await f.request(
    "admin",
    "/api/admin/documents/" + record.id,
    "PUT",
    { title: "Updated", content: "Revised content", version: 1 },
    e.cookie,
  );
  assert.equal(update.status, 200);
  const changed = ((await update.json()) as any).record;
  assert.equal(changed.status, "draft");
  assert.equal(changed.approved_by, null);
  assert.equal(changed.version, 2);
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/documents/" + record.id,
        "PUT",
        { title: "Stale", content: "Old edit", version: 1 },
        e.cookie,
      )
    ).status,
    409,
  );
  const draft = await f.request(
    "admin",
    "/api/admin/email-drafts",
    "POST",
    {
      recipient: "test@example.invalid",
      subject: "Test subject",
      body: "Business draft",
    },
    e.cookie,
  );
  assert.equal(draft.status, 200);
  const did = ((await draft.json()) as any).id;
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/email-drafts/" + did + "/approve",
        "POST",
        {},
        e.cookie,
      )
    ).status,
    403,
  );
  await f.request(
    "admin",
    "/api/admin/email-drafts/" + did + "/review",
    "POST",
    {},
    e.cookie,
  );
  await f.request(
    "admin",
    "/api/admin/email-drafts/" + did + "/approve",
    "POST",
    {},
    a.cookie,
  );
  assert.equal(
    (
      await f.request(
        "admin",
        "/api/admin/email-drafts/" + did + "/send",
        "POST",
        { confirmed: true },
        a.cookie,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      f.sqlite
        .prepare("SELECT status FROM mc_email_drafts WHERE id=?")
        .get(did) as any
    ).status,
    "approved",
  );
});
test("dynamic catalog changes reach storefront and unknown pages return HTTP 404", async () => {
  const f = fixture(),
    a = await f.administrator();
  const before = (await (
    await f.request("admin", "/api/admin/products", "GET", undefined, a.cookie)
  ).json()) as any;
  const p = before.products[0];
  const update = await f.request(
    "admin",
    "/api/admin/products/" + p.id,
    "PUT",
    { ...p, name: "Updated live title", price_pence: 12345 },
    a.cookie,
  );
  assert.equal(update.status, 200, await update.clone().text());
  const after = (await (
    await f.request("store", "/api/catalog")
  ).json()) as any;
  assert.equal(
    after.products.find((x: any) => x.id === p.id).name,
    "Updated live title",
  );
  assert.equal(after.products.find((x: any) => x.id === p.id).price, 123.45);
  assert.equal((await f.request("store", "/does-not-exist")).status, 404);
  const seo = await f.request("store", "/products/" + p.slug);
  assert.equal(seo.status, 200);
  assert.match(await seo.text(), /Updated live title/);
});
