import assert from "node:assert/strict";
import { test } from "node:test";
import { brands, logo } from "../dist/src/app/logos.js";

test("an app's logo is found by the names it goes by, and our own is in the list others read", () => {
  assert.deepEqual(logo("nobody", "Paperless"), brands.get("paperlessngx"));
  for (const name of ["office", "eigen-office"]) assert.equal(logo(name), brands.get("office"));
  for (const name of ["office", "Eigen CRM", "eigen-erp", "eigen-hr", "eigen-service"]) assert.ok((logo(name) as { own?: true })?.own, name);
  assert.equal(logo("crm"), undefined, "a company's own app called crm is not ours");
  assert.equal(logo("nobody", undefined), undefined);
});
