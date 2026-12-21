"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { install } = require("./atlas-dns.cjs");
const cluster = "fixture.review.mongodb.net";
const service = "_mongodb._tcp." + cluster;
const target = { NameTarget: "node-01.review.mongodb.net.", Port: 27017, Priority: 0, Weight: 2 };
const failure = async () => { throw Object.assign(Error("mock DNS refusal"), { code: "ECONNREFUSED" }); };
function fixture(lookup, native = failure, platform = "win32") {
  const dns = { resolveSrv: native, resolveTxt: native };
  const warnings = [];
  install({ dns, platform, lookup, warn: text => warnings.push(text) });
  return { dns, warnings };
}

test("only fall back after failure, preserve TXT segments and allow subsequent polling", async () => {
  const calls = [];
  const { dns, warnings } = fixture(async (type, name) => {
    calls.push([type, name]);
    return type === "SRV" ? [target] : [{ Strings: ["first", "second"] }];
  });
  assert.deepEqual(await dns.resolveTxt(cluster), [["first", "second"]]);
  const first = await dns.resolveSrv(service);
  assert.deepEqual(first, [{ name: "node-01.review.mongodb.net", port: 27017, priority: 0, weight: 2 }]);
  assert.deepEqual(await dns.resolveSrv(service), first);
  assert.deepEqual(calls, [["TXT", cluster], ["SRV", service], ["SRV", service]]);
  assert.equal(warnings.length, 1);
  assert.ok(!warnings[0].includes(cluster));
});

test("no override of healthy, non-Windows or unrelated lookups", async () => {
  let called = false;
  const unexpected = () => { called = true; };
  const healthy = fixture(unexpected, async () => ["native"]).dns;
  assert.deepEqual(await healthy.resolveTxt(cluster), ["native"]);
  assert.equal(fixture(unexpected, failure, "linux").dns.resolveSrv, failure);
  const { dns } = fixture(unexpected);
  for (const host of ["test.invalid", service + ".invalid", "bad;.review.mongodb.net",
    "mongodb.net", "_other._tcp." + cluster]) {
    await assert.rejects(dns.resolveSrv(host), { code: "ECONNREFUSED" });
  }
  await assert.rejects(dns.resolveTxt("other.invalid"), { code: "ECONNREFUSED" });
  assert.equal(called, false);
});

test("authoritative missing-record errors pass through to the driver", async () => {
  const native = async () => { throw Object.assign(Error(), { code: "ENODATA" }); };
  await assert.rejects(fixture(async () => [], native).dns.resolveTxt(cluster), { code: "ENODATA" });
});

test("Mongoose can retry TXT after the native preflight closes its DNS channel", async () => {
  let attempts = 0;
  const native = async () => {
    const code = ++attempts === 1 ? "ECONNREFUSED" : "EDESTRUCTION";
    throw Object.assign(Error(), { code });
  };
  const { dns } = fixture(async () => [{ Strings: ["options"] }], native);
  await dns.resolveTxt(cluster);
  assert.deepEqual(await dns.resolveTxt(cluster), [["options"]]);
});

test("fail closed on malformed results or any SRV target outside the cluster suffix", async () => {
  for (const rows of [[], [target, { ...target, NameTarget: "other.unrelated.mongodb.net" }],
    [{ ...target, Port: 0 }], [{ ...target, Weight: -1 }], [{}]]) {
    await assert.rejects(fixture(async () => rows).dns.resolveSrv(service), { code: "EDNS" });
  }
  await assert.rejects(fixture(async () => [{}]).dns.resolveTxt(cluster), { code: "EDNS" });
});

test("child process errors are not printed or forwarded", async () => {
  const { dns } = fixture(async () => { throw Error("private fixture output"); });
  await assert.rejects(dns.resolveSrv(service), err => err.code === "EDNS" && !err.message.includes("private"));
});
