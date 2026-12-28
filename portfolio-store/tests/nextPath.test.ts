import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNextPath } from "../lib/nextPath";

test("logging in only sends people to pages on this site", () => {
  assert.equal(safeNextPath("/checkout?a=1"), "/checkout?a=1");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "javascript:alert(1)", "", undefined, ["/shop"]]) {
    assert.equal(safeNextPath(bad), "/", String(bad));
  }
});
