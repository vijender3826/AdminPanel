import test from "node:test";
import assert from "node:assert/strict";
import { localProxy } from "../vite.config.ts";

// Exercise Vite's request guard without starting a server or loading env files.
const host = "localhost:5173";
const showcase = "/api/web/showcase?limit=2";
const contact = "/api/contact/create";
const json = { origin: "http://" + host, "content-type": "application/json" };
function check(url, method = "GET", headers = {}) {
  const req = { url, method, headers: { host, ...headers } };
  return localProxy.bypass(req);
}

test("local showcase and images go to the loopback API without browser credentials", () => {
  assert.equal(localProxy.target, "http://127.0.0.1:5030");
  const headers = { host, origin: "http://" + host, cookie: "fixture", authorization: "fixture", referer: "fixture" };
  assert.equal(localProxy.bypass({ url: showcase, method: "GET", headers }), undefined);
  assert.deepEqual(headers, { host });
  assert.equal(check("/api/web/plans"), undefined);
  assert.equal(check("/uploads/avatar.jpg", "GET", { host: "127.0.0.1:5174" }), undefined);
});

test("only same-origin JSON form submissions can reach the contact API", () => {
  assert.equal(check(contact, "POST", json), undefined);
  assert.equal(check(contact, "GET"), false);
  assert.equal(check(contact, "POST", { ...json, origin: undefined }), false);
  assert.equal(check(contact, "POST", { ...json, origin: "http://localhost:5000" }), false);
  assert.equal(check(contact, "POST", { ...json, "content-type": "text/plain" }), false);
});

test("reject unrelated paths, other methods and foreign sites", () => {
  for (const path of ["/api/admin", "/api/web/showcase/private", "/api/web/plans/private", "/api/subscription/plans", "/uploads/../api/admin", "/uploads/%2e%2e/api/admin"]) {
    assert.equal(check(path), false);
  }
  assert.equal(check(showcase, "POST", json), false);
  assert.equal(check(showcase, "GET", { host: "example.invalid:5173" }), false);
  assert.equal(check(showcase, "GET", { origin: "https://example.invalid" }), false);
  assert.equal(check(showcase, "GET", { "sec-fetch-site": "cross-site" }), false);
});
