"use strict";

// Deliberately limited to normalized, synthetic fixtures. No configuration,
// persistence, URL resolution, input reader, CLI or executable operations.
const { createHash } = require("node:crypto");

const roles = new Map([
  ["general_user", null], ["influencer", "Influencer"],
  ["brand", "Brand"], ["videographer", "Videographer"],
]);
const profiles = new Set(["Influencer", "Brand", "Videographer"]);

// Each slot must be present, even if its list is empty. Slots are normalized
// relationships, not Mongoose fields. Non-exclusive data is boundary-only.
const slots = new Map([
  ["User", { avatar: "File?" }],
  ["Influencer", { userId: "User", profilePic: "File?", portfolio: "File*" }],
  ["Brand", { userId: "User", logo: "File?" }],
  ["Videographer", { userId: "User", portfolio: "File*" }],
  ["File", {}],
  ["Campaign", { creator: "User", acceptors: "Profile*", images: "File*" }],
  ["Assignment", { campaign: "Campaign", acceptor: "Profile" }],
  ["Metric", { assignment: "Assignment" }],
  ["Message", { sender: "User", receiver: "User", files: "File*" }],
  ["ContentAccess", { user: "User", resource: "Any" }],
  ["Notification", { recipient: "User", subjects: "Any*" }],
  ["Ledger", { user: "User", related: "Any*" }],
  ["Restricted", { subjects: "Any*" }],
]);
const eligible = new Set(["User", ...profiles, "File"]);
const own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
const check = (condition, reason) => { if (!condition) throw new Block(reason); };
class Block extends Error {}

function shape(obj, keys) {
  check(obj && typeof obj === "object" && Object.getPrototypeOf(obj) === Object.prototype &&
    Reflect.ownKeys(obj).length === keys.length &&
    keys.every(k => own(obj, k) && Object.getOwnPropertyDescriptor(obj, k).enumerable &&
      own(Object.getOwnPropertyDescriptor(obj, k), "value")), "UNKNOWN_OR_MISSING_FIELD");
}
function array(value) {
  check(Array.isArray(value) && value.length <= 5000 &&
    Reflect.ownKeys(value).length === value.length + 1, "INVALID_LIST");
  for (let i = 0; i < value.length; i++) {
    check(own(value, i) && own(Object.getOwnPropertyDescriptor(value, i), "value"), "INVALID_LIST");
  }
  return value;
}
const label = value => typeof value === "string" && /^mock-[a-z][a-z0-9-]{0,55}$/.test(value);
const positive = n => Number.isSafeInteger(n) && n > 0;
const hash = text => createHash("sha256").update(text).digest("hex");

// Stable over object-key order. Array order is bound to the review.
function canonical(value) {
  if (Array.isArray(value)) return "[" + array(value).map(canonical).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value).sort();
    shape(value, keys);
    return "{" + keys.map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }
  check(value === null || ["string", "boolean"].includes(typeof value) || Number.isSafeInteger(value),
    "INVALID_VALUE");
  return JSON.stringify(value);
}
const fingerprint = value => hash(canonical(value));

function checkRow(row, unique) {
  const keys = ["id", "kind", "revision", "owner", "refs"];
  if (row?.kind === "User") keys.push("identity");
  if (row?.kind === "File") keys.push("file");
  shape(row, keys);
  check(label(row.id) && label(row.owner) && positive(row.revision), "INVALID_ID_OR_REVISION");
  check(slots.has(row.kind), "UNKNOWN_KIND");
  shape(row.refs, Object.keys(slots.get(row.kind)));
  if (row.kind === "User") {
    const { identity } = row;
    shape(identity, ["alias", "contact", "handle", "role", "origin"]);
    check(roles.has(identity.role) && ["legacy-demo", "new-fiction", "outside"].includes(identity.origin) &&
      row.owner === row.id, "INVALID_IDENTITY");
    for (const field of ["alias", "contact", "handle"]) {
      const tag = identity[field];
      check(label(tag), "INVALID_IDENTITY");
      check(!unique[field].has(tag), "IDENTITY_COLLISION");
      unique[field].add(tag);
    }
  }
  if (row.kind === "File") {
    const f = row.file;
    shape(f, ["object", "generation", "body", "checksum"]);
    check(label(f.object) && positive(f.generation) && label(f.body) && f.checksum === hash(f.body),
      "FILE_INTEGRITY");
    // A stable synthetic object label represents every URL alias of one object.
    check(!unique.objects.has(f.object), "SHARED_OBJECT");
    unique.objects.add(f.object);
  }
}

function graph(rows, unique) {
  const nodes = new Map(), adjacent = new Map();
  for (const row of array(rows)) {
    checkRow(row, unique);
    check(!unique.ids.has(row.id), "DUPLICATE_ID");
    unique.ids.add(row.id);
    nodes.set(row.id, row);
    adjacent.set(row.id, new Set());
  }
  for (const row of rows) {
    check(nodes.get(row.owner)?.kind === "User", "UNKNOWN_OWNER");
    for (const [slot, spec] of Object.entries(slots.get(row.kind))) {
      const links = array(row.refs[slot]);
      const kind = spec.replace(/[?*]$/, "");
      check(spec.endsWith("*") || (spec.endsWith("?") ? links.length <= 1 : links.length === 1),
        "BAD_CARDINALITY");
      check(new Set(links).size === links.length, "DUPLICATE_REFERENCE");
      for (const id of links) {
        const target = nodes.get(id);
        check(target, "DANGLING_REFERENCE");
        check(kind === "Any" || target.kind === kind ||
          (kind === "Profile" && profiles.has(target.kind)), "WRONG_REFERENCE_TYPE");
        // Inspect both directions. Ownership assertions alone are not edges.
        adjacent.get(row.id).add(id);
        adjacent.get(id).add(row.id);
      }
    }
    if (profiles.has(row.kind)) {
      check(row.refs.userId[0] === row.owner, "PROFILE_OWNER_MISMATCH");
    }
  }
  return { nodes, adjacent };
}

function component({ nodes, adjacent }, root, origin) {
  const user = nodes.get(root);
  check(user?.kind === "User" && user.identity.origin === origin, "NOT_CONFIRMED_FICTION");
  const reached = new Set([root]), stack = [root];
  while (stack.length) {
    const id = stack.pop();
    for (const next of adjacent.get(id)) {
      if (!reached.has(next)) {
        reached.add(next);
        stack.push(next);
      }
    }
  }
  const rows = Array.from(reached, id => nodes.get(id));
  check(rows.every(r => r.owner === root), "CROSS_OWNER_OR_SHARED");
  check(rows.every(r => eligible.has(r.kind)), "PROTECTED_RELATION");
  check(!Array.from(nodes.values()).some(r => r.owner === root && !reached.has(r.id)), "ORPHANED_CLAIM");
  const linked = rows.filter(r => profiles.has(r.kind));
  const expected = roles.get(user.identity.role);
  check(expected ? linked.length === 1 && linked[0].kind === expected : linked.length === 0,
    "ROLE_PROFILE_MISMATCH");
  return rows;
}

function verifyRecovery(input, binding) {
  const b = input.backup;
  shape(b, ["binding", "independentCopy", "copy", "digest", "restore"]);
  check(b.binding === binding && b.independentCopy === true && b.copy !== input.current,
    "BACKUP_NOT_BOUND");
  check(b.digest === fingerprint(input.current) && fingerprint(b.copy) === b.digest, "BACKUP_MISMATCH");
  const r = b.restore;
  shape(r, ["binding", "isolated", "completed", "rows", "conflicts"]);
  check(r.binding === binding && r.isolated === true && r.completed === true &&
    r.conflicts === 0 && r.rows !== b.copy && r.rows !== input.current, "RESTORE_UNPROVEN");
  // Compare all normalized rows, including unaffected neighbors, relations,
  // synthetic file contents and generations. This never performs a restore.
  check(fingerprint(r.rows) === b.digest, "RESTORE_MISMATCH");
  const seen = new Set();
  function disjoint(value) {
    if (value === null || typeof value !== "object") return;
    check(!seen.has(value), "ALIASED_RECOVERY_DATA");
    seen.add(value);
    for (const child of Object.values(value)) disjoint(child);
  }
  for (const rows of [input.current, b.copy, r.rows]) disjoint(rows);
}

function summarize(rows) {
  const kinds = rows.map(row => row.kind);
  return Object.fromEntries(Array.from(new Set(kinds)).sort().map(kind =>
    [kind, kinds.filter(k => k === kind).length]));
}

function inspect(input) {
  shape(input, ["version", "coverage", "current", "fictional", "pairs", "manifest", "backup"]);
  check(input.version === "synthetic-review-v1", "UNSUPPORTED_VERSION");
  const required = ["models", "reverseLinks", "snapshots", "fileAliases", "external", "retention"];
  shape(input.coverage, [...required, "unknowns", "inventoryDigest"]);
  check(required.every(k => input.coverage[k] === true) &&
    array(input.coverage.unknowns).length === 0, "INCOMPLETE_INVENTORY");
  const unique = { ids: new Set(), objects: new Set(), alias: new Set(), contact: new Set(), handle: new Set() };
  const old = graph(input.current, unique);
  const next = graph(input.fictional, unique);
  const currentImages = new Set(input.current.filter(r => r.kind === "File").map(r => r.file.checksum));
  const fictionalImages = input.fictional.filter(r => r.kind === "File").map(r => r.file.checksum);
  check(!fictionalImages.some(digest => currentImages.has(digest)) &&
    new Set(fictionalImages).size === fictionalImages.length, "REUSED_MEDIA");
  const manifest = new Map();
  for (const entry of array(input.manifest)) {
    shape(entry, ["id", "owner", "kind", "revision", "fingerprint", "demoConfirmed"]);
    check(!manifest.has(entry.id), "DUPLICATE_EVIDENCE");
    manifest.set(entry.id, entry);
  }
  check(array(input.pairs).length > 0, "EMPTY_SELECTION");
  const groups = [];
  const sources = new Set(), replacements = new Set();
  let oldCount = 0, newCount = 0, filesBefore = 0, filesAfter = 0;
  for (const pair of input.pairs) {
    shape(pair, ["from", "to"]);
    check(!sources.has(pair.from) && !replacements.has(pair.to), "AMBIGUOUS_MAPPING");
    sources.add(pair.from);
    replacements.add(pair.to);
    const before = component(old, pair.from, "legacy-demo");
    const after = component(next, pair.to, "new-fiction");
    check(old.nodes.get(pair.from).identity.role === next.nodes.get(pair.to).identity.role,
      "ROLE_CHANGE");
    for (const row of before) {
      const evidence = manifest.get(row.id);
      check(evidence?.demoConfirmed === true && evidence.kind === row.kind &&
        evidence.owner === row.owner && evidence.revision === row.revision &&
        evidence.fingerprint === fingerprint(row), "UNVERIFIED_IDENTITY_OR_OWNERSHIP");
    }
    groups.push({
      pair: fingerprint(pair),
      role: old.nodes.get(pair.from).identity.role,
      observed: summarize(before),
      proposed: summarize(after),
    });
    oldCount += before.length;
    newCount += after.length;
    filesBefore += before.filter(r => r.kind === "File").length;
    filesAfter += after.filter(r => r.kind === "File").length;
  }
  check(manifest.size === oldCount, "EXTRA_EVIDENCE");
  check(input.fictional.length === newCount, "UNASSIGNED_FICTION");
  check(input.coverage.inventoryDigest === fingerprint(input.current), "STALE_INVENTORY");
  const { version, coverage, current, fictional, pairs, manifest: attestations } = input;
  const binding = fingerprint({ version, coverage, current, fictional, pairs, manifest: attestations });
  verifyRecovery(input, binding);
  return {
    verdict: "REVIEW_ONLY", binding, users: sources.size, groups,
    current: { rows: oldCount, files: filesBefore },
    fictional: { rows: newCount, files: filesAfter },
    unaffected: current.length - oldCount,
  };
}

function review(input) {
  try {
    return inspect(input);
  } catch (error) {
    // No partial success, identifiers, file paths, exception details or commands.
    return { verdict: "BLOCKED", reason: error instanceof Block ? error.message : "MALFORMED_INPUT" };
  }
}

module.exports = { review, fingerprint };
