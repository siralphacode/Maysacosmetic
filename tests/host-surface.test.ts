import test from "node:test";
import assert from "node:assert/strict";
import { resolveSurface } from "../lib/hostSurface.ts";

test("production hostnames override stale storefront metadata", () => {
  assert.equal(resolveSurface("auth.maysacosmetic.uk", "store"), "auth");
  assert.equal(resolveSurface("ad.maysacosmetic.uk", "store"), "admin");
  assert.equal(resolveSurface("maysacosmetic.uk", "admin"), "store");
});

test("preview hosts retain independent interfaces", () => {
  assert.equal(
    resolveSurface(
      "maysacosmetic-auth-preview.info-amirt-graphic.workers.dev",
      "store",
    ),
    "auth",
  );
  assert.equal(
    resolveSurface(
      "maysacosmetic-admin-preview.info-amirt-graphic.workers.dev",
      "store",
    ),
    "admin",
  );
  assert.equal(
    resolveSurface(
      "maysacosmetic-preview.info-amirt-graphic.workers.dev",
      "admin",
    ),
    "store",
  );
});
