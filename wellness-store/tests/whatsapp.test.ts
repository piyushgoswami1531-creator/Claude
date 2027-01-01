import assert from "node:assert/strict";
import { test } from "node:test";
import { enquiryMessage, parseWhatsAppNumber, whatsAppLink } from "../lib/whatsapp";

const item = { name: "Oil & Balm", slug: "oil", inStock: true, sizes: ["50 ml"], colours: [], price: 1499 };

test("the owner's number is cleaned up, and a wrong one is never used", () => {
  for (const ok of ["+91 98765 43210", "9876543210", "09876543210", "919876543210"]) assert.equal(parseWhatsAppNumber(ok), "919876543210", ok);
  for (const bad of [undefined, "", "12345", "[number]", "1234567890"]) assert.equal(parseWhatsAppNumber(bad), null, String(bad));
});

test("the message says which item, size, colour and price", () => {
  const m = enquiryMessage({ ...item, colours: ["Navy"] });
  for (const part of ["like to order", "*Oil & Balm*", "Pack or size: 50 ml", "Colour: Navy", "₹1,499", "/product/oil", "18 or older"]) assert.ok(m.includes(part), part);
  assert.ok(!enquiryMessage(item).includes("Colour"));
});

test("it says when a choice is missing or the item is sold out", () => {
  assert.match(enquiryMessage({ ...item, sizes: ["50 ml", "100 ml"], priceFrom: true }), /not chosen yet \(50 ml, 100 ml\)[\s\S]*from ₹1,499/);
  assert.match(enquiryMessage({ ...item, inStock: false }), /back in stock/);
});

test("special characters survive in the link", () => {
  const url = new URL(whatsAppLink("919876543210", item));
  assert.equal(url.origin + url.pathname, "https://wa.me/919876543210");
  assert.equal(url.searchParams.get("text"), enquiryMessage(item));
});
