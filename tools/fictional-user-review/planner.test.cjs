"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { review, fingerprint } = require("./planner.cjs");

const tag = s => "mock-" + s;
const sha = text => createHash("sha256").update(text).digest("hex");
const record = (id, kind, owner, refs) => ({ id, kind, owner, refs, revision: 1 });

function person(prefix, origin, role = "influencer") {
  const id = tag(prefix);
  const fileId = tag(prefix + "-portrait");
  const body = tag(prefix + "-pixels");
  const user = {
    ...record(id, "User", id, { avatar: [fileId] }),
    identity: { origin, role, alias: tag(prefix + "-alias"),
      contact: tag(prefix + "-contact"), handle: tag(prefix + "-handle") },
  };
  const file = {
    ...record(fileId, "File", id, {}),
    file: { object: tag(prefix + "-object"), generation: 7, body, checksum: sha(body) },
  };
  const profile = {
    influencer: ["Influencer", { profilePic: [fileId], portfolio: [] }],
    brand: ["Brand", { logo: [fileId] }],
    videographer: ["Videographer", { portfolio: [] }],
  }[role];
  const rows = [user, file];
  if (profile) rows.push(record(tag(prefix + "-role"), profile[0], id, { userId: [id], ...profile[1] }));
  return rows;
}

function fixture(role) {
  const current = person("source", "legacy-demo", role);
  const fictional = person("fresh", "new-fiction", role);
  const manifest = current.map(row => ({
    id: row.id, owner: row.owner, kind: row.kind, revision: row.revision,
    fingerprint: fingerprint(row), demoConfirmed: true,
  }));
  current.push(...person("peer", "outside", "general_user"));
  const input = {
    version: "synthetic-review-v1", current, fictional, manifest,
    pairs: [{ from: tag("source"), to: tag("fresh") }],
    coverage: {
      models: true, reverseLinks: true, snapshots: true, fileAliases: true, external: true,
      retention: true, unknowns: [], inventoryDigest: fingerprint(current),
    },
  };
  return withRecovery(input);
}

function withRecovery(input) {
  // Independent synthetic copies. This helper exists only in the test suite.
  const binding = fingerprint(input);
  const copy = structuredClone(input.current);
  input.backup = {
    binding, independentCopy: true, copy, digest: fingerprint(copy),
    restore: { binding, isolated: true, completed: true, rows: structuredClone(copy), conflicts: 0 },
  };
  return input;
}

function denied(input, reason) {
  assert.deepEqual(review(input), { verdict: "BLOCKED", reason });
}

for (const role of ["influencer", "videographer", "brand", "general_user"]) {
  test("review counts only for an isolated " + role + " fixture", () => {
    const f = fixture(role);
    const original = structuredClone(f);
    const n = role === "general_user" ? 2 : 3;
    const perKind = { User: 1, File: 1 };
    if (role !== "general_user") perKind[f.current[2].kind] = 1;
    assert.deepEqual(review(f), {
      groups: [{ pair: fingerprint(f.pairs[0]), role, observed: perKind, proposed: perKind }],
      verdict: "REVIEW_ONLY", users: 1, current: { rows: n, files: 1 },
      fictional: { rows: n, files: 1 }, unaffected: 2, binding: f.backup.binding,
    });
    assert.deepEqual(review(f), review(original));
    assert.deepEqual(f, original);
    assert.ok(!JSON.stringify(review(f)).includes("mock-"));
  });
}

const owner = tag("source"), peer = tag("peer"), profile = tag("source-role");
const cases = [
  ["no selection", "EMPTY_SELECTION", f => { f.pairs = []; }],
  ["wrong version", "UNSUPPORTED_VERSION", f => { f.version = "other"; }],
  ["unrecognized root", "NOT_CONFIRMED_FICTION", f => { f.pairs[0].from = tag("missing"); }],
  ["outside identity", "NOT_CONFIRMED_FICTION", f => { f.pairs[0].from = peer; }],
  ["incorrect source role", "ROLE_PROFILE_MISMATCH", f => { f.current[0].identity.role = "brand"; }],
  ["profile not matched by owner ID", "NOT_CONFIRMED_FICTION", f => { f.pairs[0].from = profile; }],
  ["duplicate request", "AMBIGUOUS_MAPPING", f => f.pairs.push({ ...f.pairs[0] })],
  ["second unsafe request blocks all", "NOT_CONFIRMED_FICTION", f => {
    f.fictional.push(...person("next", "new-fiction", "general_user"));
    f.pairs.push({ from: peer, to: tag("next") });
  }],
  ["many to one", "AMBIGUOUS_MAPPING", f => f.pairs.push({ from: peer, to: tag("fresh") })],
  ["unconfirmed person", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => { f.manifest[0].demoConfirmed = false; }],
  ["omitted file evidence", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => f.manifest.splice(1, 1)],
  ["duplicate evidence", "DUPLICATE_EVIDENCE", f => f.manifest.push({ ...f.manifest[0] })],
  ["foreign manifest entry", "EXTRA_EVIDENCE", f => f.manifest.push({ ...f.manifest[0], id: peer })],
  ["stale revision", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => { f.current[1].revision++; }],
  ["owner mismatch in manifest", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => { f.manifest[1].owner = peer; }],
  ["alias edited", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => { f.current[0].identity.alias = tag("edited"); }],
  ["contact edited", "UNVERIFIED_IDENTITY_OR_OWNERSHIP", f => { f.current[0].identity.contact = tag("different"); }],
  ["contact collision with peer", "IDENTITY_COLLISION", f => { f.fictional[0].identity.contact = f.current[3].identity.contact; }],
  ["not a synthetic handle", "INVALID_IDENTITY", f => { f.current[0].identity.handle = "other"; }],
  ["replacement reuses an ID", "DUPLICATE_ID", f => { f.fictional[1].id = profile; }],
  ["unassigned replacement", "UNASSIGNED_FICTION", f => f.fictional.push(...person("extra", "new-fiction"))],
  ["role mismatch", "ROLE_CHANGE", f => { f.fictional = person("fresh", "new-fiction", "brand"); }],
  ["new user of uncertain origin", "NOT_CONFIRMED_FICTION", f => { f.fictional[0].identity.origin = "outside"; }],
  ["wrong profile owner", "PROFILE_OWNER_MISMATCH", f => { f.current[2].refs.userId = [peer]; }],
  ["two role profiles", "ROLE_PROFILE_MISMATCH", f => f.current.push({ ...f.current[2], id: tag("duplicate") })],
  ["missing role profile", "ROLE_PROFILE_MISMATCH", f => f.current.splice(2, 1)],
  ["missing owner", "UNKNOWN_OWNER", f => { f.current[1].owner = tag("absent"); }],
  ["wrong file owner", "CROSS_OWNER_OR_SHARED", f => { f.current[1].owner = peer; }],
  ["orphaned owned file", "ORPHANED_CLAIM", f => {
    f.current[0].refs.avatar = []; f.current[2].refs.profilePic = [];
  }],
  ["reverse photo link", "CROSS_OWNER_OR_SHARED", f => { f.current[3].refs.avatar = [tag("source-portrait")]; }],
  ["same canonical file under an alias", "SHARED_OBJECT", f => { f.current[4].file.object = f.current[1].file.object; }],
  ["new object reuses old key", "SHARED_OBJECT", f => { f.fictional[1].file.object = f.current[1].file.object; }],
  ["recycled media in a new object", "REUSED_MEDIA", f => {
    const file = f.fictional[1].file;
    file.body = f.current[1].file.body;
    file.checksum = f.current[1].file.checksum;
  }],
  ["unknown file generation", "FILE_INTEGRITY", f => { f.current[1].file.generation = 0; }],
  ["checksum differs", "FILE_INTEGRITY", f => { f.current[1].file.body = tag("drift"); }],
  ["dangling file", "DANGLING_REFERENCE", f => { f.current[0].refs.avatar = [tag("unknown")]; }],
  ["wrong target kind", "WRONG_REFERENCE_TYPE", f => { f.current[0].refs.avatar = [peer]; }],
  ["missing required edge", "BAD_CARDINALITY", f => { f.current[2].refs.userId = []; }],
  ["missing projected edge", "UNKNOWN_OR_MISSING_FIELD", f => { f.current[2].refs = { userId: [owner], profilePic: [] }; }],
  ["unrecognized nested field", "UNKNOWN_OR_MISSING_FIELD", f => { f.current[3].refs.newField = [owner]; }],
  ["unknown kind outside target", "UNKNOWN_KIND", f => f.current.push(record(tag("foreign"), "Unknown", peer, {}))],
  ["unresolved external association", "INCOMPLETE_INVENTORY", f => f.coverage.unknowns.push("unresolved")],
  ["unrelated row changed", "STALE_INVENTORY", f => { f.current[4].revision++; }],
];

for (const key of ["models", "reverseLinks", "snapshots", "fileAliases", "external", "retention"]) {
  cases.push(["incomplete " + key, "INCOMPLETE_INVENTORY", f => { f.coverage[key] = false; }]);
}
cases.push(
  ["shared chat participant", "CROSS_OWNER_OR_SHARED", f => f.current.push(
    record(tag("message"), "Message", peer, { sender: [peer], receiver: [owner], files: [] }))],
  ["shared attachment", "CROSS_OWNER_OR_SHARED", f => f.current.push(
    record(tag("message"), "Message", peer, { sender: [peer], receiver: [peer], files: [tag("source-portrait")] }))],
  ["other user unlocked portfolio", "CROSS_OWNER_OR_SHARED", f => f.current.push(
    record(tag("access"), "ContentAccess", peer, { user: [peer], resource: [profile] }))],
  ["financial dependency even if owner agrees", "PROTECTED_RELATION", f => f.current.push(
    record(tag("wallet"), "Ledger", owner, { user: [owner], related: [] }))],
  ["indirect inbound metric through assignment and campaign", "CROSS_OWNER_OR_SHARED", f => f.current.push(
    record(tag("metric"), "Metric", peer, { assignment: [tag("assignment")] }),
    record(tag("assignment"), "Assignment", owner, { campaign: [tag("campaign")], acceptor: [profile] }),
    record(tag("campaign"), "Campaign", owner, { creator: [owner], acceptors: [profile], images: [] }))],
  ["indirect cyclic references terminate", "CROSS_OWNER_OR_SHARED", f => f.current.push(
    record(tag("first"), "Restricted", owner, { subjects: [profile, tag("second")] }),
    record(tag("second"), "Restricted", peer, { subjects: [tag("first")] }))],
  ["a blocked relation inside the replacement", "PROTECTED_RELATION", f => f.fictional.push(
    record(tag("new-ledger"), "Ledger", tag("fresh"), { user: [tag("fresh")], related: [] }))],
  ["no backup", "UNKNOWN_OR_MISSING_FIELD", f => { f.backup = null; }],
  ["backup bound to earlier replacements", "BACKUP_NOT_BOUND", f => { f.fictional[1].file.generation++; }],
  ["backup not independent", "BACKUP_NOT_BOUND", f => { f.backup.independentCopy = false; }],
  ["aliased copy", "BACKUP_NOT_BOUND", f => { f.backup.copy = f.current; }],
  ["aliased nested rows", "ALIASED_RECOVERY_DATA", f => { f.backup.copy[0] = f.current[0]; }],
  ["backup excludes neighbor", "BACKUP_MISMATCH", f => f.backup.copy.pop()],
  ["backup media corrupted", "BACKUP_MISMATCH", f => { f.backup.copy[1].file.body = tag("drift"); }],
  ["wrong copy digest", "BACKUP_MISMATCH", f => { f.backup.digest = sha("wrong"); }],
  ["unverified rollback", "RESTORE_UNPROVEN", f => { f.backup.restore.completed = false; }],
  ["wrong rehearsal scope", "RESTORE_UNPROVEN", f => { f.backup.restore.binding = sha("other"); }],
  ["nonisolated rehearsal", "RESTORE_UNPROVEN", f => { f.backup.restore.isolated = false; }],
  ["conflicting writes during rollback", "RESTORE_UNPROVEN", f => { f.backup.restore.conflicts = 1; }],
  ["restore misses an indirect profile reference", "RESTORE_MISMATCH", f => { f.backup.restore.rows[2].refs.profilePic = []; }],
  ["rollback would overwrite peer changes", "RESTORE_MISMATCH", f => { f.backup.restore.rows[3].revision++; }],
  ["rehearsal leaves extra rows", "RESTORE_MISMATCH", f => f.backup.restore.rows.push(f.fictional[0])],
);
for (const [description, reason, change] of cases) {
  test("block " + description, () => {
    const f = fixture();
    change(f);
    const copy = structuredClone(f);
    denied(f, reason);
    assert.deepEqual(f, copy);
  });
}


test("two independent bundles, plus a file reachable only through portfolio", () => {
  const { backup: ignored, ...f } = fixture();
  const other = person("second", "legacy-demo", "videographer");
  other[0].refs.avatar = [];
  other[2].refs.portfolio = [other[1].id];
  for (const row of other) {
    f.current.push(row);
    f.manifest.push({ id: row.id, kind: row.kind, revision: row.revision,
      owner: row.owner, fingerprint: fingerprint(row), demoConfirmed: true });
  }
  f.fictional.push(...person("another", "new-fiction", "videographer"));
  f.pairs.push({ from: tag("second"), to: tag("another") });
  f.coverage.inventoryDigest = fingerprint(f.current);
  const result = review(withRecovery(f));
  assert.equal(result.verdict, "REVIEW_ONLY");
  assert.equal(result.users, 2);
  assert.equal(result.unaffected, 2);
  assert.equal(result.current.rows, 6);
  assert.equal(result.groups[1].observed.File, 1);
  // An entire batch is held even when both identities are fictional.
  other[2].refs.portfolio.push(tag("source-portrait"));
  denied(f, "CROSS_OWNER_OR_SHARED");
});

test("reject additional unmodelled evidence and malformed lists", () => {
  const f = fixture();
  f.backup.restore.unspecified = true;
  denied(f, "UNKNOWN_OR_MISSING_FIELD");
  const g = fixture();
  g.current.length += 1;
  denied(g, "INVALID_LIST");
  denied(null, "UNKNOWN_OR_MISSING_FIELD");
});
