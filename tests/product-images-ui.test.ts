import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { fixture } from "./helpers.ts";

test("product edit renders current catalog photos, bulk upload and per-photo controls inside the editor without nested forms", async () => {
  const directory = await mkdtemp(
    new URL("../.local/gallery-test-", import.meta.url),
  );
  const f = fixture();
  try {
    for (const [name, sourcePath] of [
      ["ProductImages", "components/ProductImages.tsx"],
      ["AdminShared", "components/AdminShared.tsx"],
      ["PasswordField", "components/PasswordField.tsx"],
      ["api", "lib/api.ts"],
      ["hostSurface", "lib/hostSurface.ts"],
    ]) {
      const source = await readFile(sourcePath, "utf8");
      let compiled = ts.transpileModule(source, {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
        },
      }).outputText;
      for (const [original, replacement] of [
        ["../lib/api", "./api.mjs"],
        ["./AdminShared", "./AdminShared.mjs"],
        ["./PasswordField", "./PasswordField.mjs"],
        ["./hostSurface", "./hostSurface.mjs"],
      ])
        compiled = compiled.replaceAll(
          'from "' + original + '"',
          'from "' + replacement + '"',
        );
      await writeFile(directory + "/" + name + ".mjs", compiled);
    }
    const ProductImages = (
      await import(pathToFileURL(directory + "/ProductImages.mjs").href)
    ).default;
    const { Editor, productFields } = await import(
      pathToFileURL(directory + "/AdminShared.mjs").href
    );
    const admin = await f.administrator();
    const response = await f.request(
      "admin",
      "/api/admin/products",
      "GET",
      undefined,
      admin.cookie,
    );
    const { products } = await response.json();
    assert.equal(products.length, 33);
    for (const product of products) {
      const html = renderToStaticMarkup(
        React.createElement(
          Editor,
          {
            title: "Edit " + product.name,
            fields: productFields,
            initial: product,
            onSave: async () => {},
            onClose: () => {},
          },
          React.createElement(ProductImages, { product }),
        ),
      );
      assert.equal((html.match(/<form\b/g) || []).length, 1);
      assert.equal((html.match(/<img\b/g) || []).length, product.images.length);
      for (const image of product.images)
        assert.ok(
          html.includes('src="' + image.url + '"'),
          product.sku + " is missing an existing photo",
        );
      assert.match(
        html,
        /aria-label="Upload multiple product images"[^>]*multiple=""/,
      );
      assert.equal(
        (html.match(/aria-label="Replace product image /g) || []).length,
        product.images.length,
      );
      assert.equal(
        (html.match(/>Remove photo<\/button>/g) || []).length,
        product.images.length,
      );
      assert.match(html, />Save product images<\/button>/);
      assert.match(html, /Cover image/);
    }
    const empty = renderToStaticMarkup(
      React.createElement(ProductImages, {
        product: { id: "new", name: "New product", images: [] },
      }),
    );
    assert.match(empty, /This product has no images/);
    assert.match(empty, /Upload multiple product images/);
    const video = renderToStaticMarkup(
      React.createElement(ProductImages, {
        product: {
          id: "video",
          name: "Video product",
          images: [
            {
              media_id: "video-file",
              mime_type: "video/mp4",
              url: "/media/video-file",
            },
          ],
        },
      }),
    );
    assert.match(video, /<video[^>]*src="\/media\/video-file"/);
    assert.match(video, /Replace product image 1/);
  } finally {
    f.sqlite.close();
    await rm(directory, { recursive: true, force: true });
  }
});
