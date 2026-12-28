import assert from "node:assert/strict";
import { test } from "node:test";
import { needsAgeCheck, safeNextPath } from "../lib/age";

test("shop pages, and any page not listed as open, need the age check", () => {
  for (const p of ["/", "/shop", "/shop/condoms", "/product/x", "/cart", "/administrator", "/about/x"]) assert.equal(needsAgeCheck(p), true, p);
  for (const p of ["/age", "/about", "/support", "/admin", "/admin/login"]) assert.equal(needsAgeCheck(p), false, p);
});

test("the gate only sends people to pages on this site", () => {
  assert.equal(safeNextPath("/product/a?size=50+ml"), "/product/a?size=50+ml");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "/age", "javascript:alert(1)", "", undefined, ["/shop"]]) {
    assert.equal(safeNextPath(bad), "/", String(bad));
  }
});
