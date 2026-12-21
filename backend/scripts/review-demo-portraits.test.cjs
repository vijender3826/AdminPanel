"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { reviewPortraits } = require("./review-demo-portraits.cjs");

// Entirely synthetic. No seed script or application configuration is loaded.
function fixture(role = "influencer") {
  const def = { first: "Test", last: "Person", handle: "test.creator" };
  const db = { INFLUENCERS: [], VIDEOGRAPHERS: [], USERS: [] };
  const [group, model, bucket] = {
    influencer: [1, "Influencer", "INFLUENCERS"],
    videographer: [2, "Videographer", "VIDEOGRAPHERS"],
    general_user: [4, null, "USERS"],
  }[role];
  db[bucket].push(def);
  const id = "a".repeat(24), pid = "b".repeat(24);
  const url = "https://images.invalid/demo/avatars/old.jpg";
  const user = { _id: id, role, firstName: "Test", lastName: "Person",
    email: "test.person" + group + "1@example.com",
    username: group === 1 ? "test_creator" : "test.person", avatar: url };
  const profile = { _id: pid, model, userId: id };
  if (group === 1) profile.platforms = { instagram: { profilePic: url } };
  const records = [{ model: "User", ids: [id] }, { model: "_files", files: [url] }];
  if (model) records.push({ model, ids: [pid] });
  const snapshot = { users: [user], records, profiles: model ? [profile] : [] };
  const evidence = {
    origins: ["https://images.invalid"], stockDigests: ["c".repeat(64)],
    files: [{ url, sha256: "c".repeat(64) }],
    replacements: [{ asset: "test-person.jpg", sha256: "d".repeat(64) }],
  };
  return { db, user, profile, records, snapshot, evidence, run: () => reviewPortraits(db, snapshot, evidence) };
}

for (const role of ["influencer", "videographer", "general_user"]) {
  test("exact " + role + " is review-only, deterministic and redacted", () => {
    const f = fixture(role);
    const before = JSON.stringify(f);
    const report = f.run();
    assert.equal(report.reviewOnly, true);
    assert.deepEqual(report, f.run());
    assert.equal(JSON.stringify(f), before);
    assert.equal(report.proposals.length, 1);
    const row = report.proposals[0];
    assert.equal(row.replacement, "test-person.jpg");
    assert.deepEqual(row.fields, role === "influencer" ?
      ["User.avatar", "Influencer.platforms.instagram.profilePic"] : ["User.avatar"]);
    for (const value of [f.user.email, f.user.avatar, f.user._id, f.user.username, f.profile._id]) {
      assert.equal(JSON.stringify(report).includes(value), false);
    }
    f.user.updatedAt = "changed";
    assert.notEqual(f.run().proposals[0].fingerprint, row.fingerprint);
    f.evidence.files[0].sha256 = "d".repeat(64);
    assert.equal(f.run().reasons.alreadyUpdated, 1);
  });
}

const cases = {
  "unlisted account": f => { f.records[0].ids = []; },
  "duplicate id": f => f.records[0].ids.push(f.user._id),
  "edited name": f => { f.user.lastName = "Else"; },
  "changed contact": f => { f.user.email = "x@example.com"; },
  "changed handle": f => { f.user.username = "changed"; },
  "brand": f => { f.user.role = "brand"; },
  "unknown owner": f => { f.profile.userId = "e".repeat(24); },
  "missing role manifest": f => f.records.pop(),
  "duplicate role document": f => f.snapshot.profiles.push({ ...f.profile }),
  "changed Instagram photo": f => { f.profile.platforms.instagram.profilePic = "/uploads/other.jpg"; },
  "another profile uses the photo": f => f.snapshot.profiles.push({
    ...f.profile, _id: "d".repeat(24), userId: "e".repeat(24),
  }),
  "unknown avatar": f => { f.records[1].files = []; },
  "unapproved storage": f => { f.evidence.origins = []; },
  "unverified old contents": f => { f.evidence.stockDigests = []; },
  "ambiguous old checksum": f => f.evidence.files.push({ ...f.evidence.files[0] }),
  "missing replacement": f => { f.evidence.replacements = []; },
  "shared file with another user": f => f.snapshot.users.push({
    _id: "e".repeat(24), avatar: f.user.avatar + "?different=1",
  }),
};
for (const [reason, edit] of Object.entries(cases)) {
  test("exclude " + reason, () => {
    const f = fixture();
    edit(f);
    assert.deepEqual(f.run().proposals, []);
  });
}

test("partial input never silently becomes approval", () => {
  const f = fixture();
  f.records[0].ids.push("e".repeat(24));
  assert.equal(f.run().missingManifestUsers, 1);
  assert.throws(() => reviewPortraits(f.db, f.snapshot, {}), /Incomplete/);
});
test("reject unexpected paths even with a matching file manifest", () => {
  for (const url of ["https://images.invalid/accounts/x.jpg", "https://images.invalid/../demo/avatars/x.jpg",
    "https://images.invalid/demo/avatars/%2E%2E%2Foutside.jpg", "/uploads/demo/logos/x.jpg"]) {
    const f = fixture();
    f.user.avatar = f.profile.platforms.instagram.profilePic = f.records[1].files[0] = f.evidence.files[0].url = url;
    assert.deepEqual(f.run().proposals, []);
  }
});
