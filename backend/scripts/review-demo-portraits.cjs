"use strict";

// Pure review planner. No application boot, environment, disk, network, storage
// client, executable migration or CLI. Callers provide plain objects in memory.
const { createHash } = require("node:crypto");
const sha = value => createHash("sha256").update(value).digest("hex");
const objectId = value => typeof value === "string" && /^[0-9a-f]{24}$/.test(value);
const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const slug = value => value.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "")
  .trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
const one = values => values.length === 1 ? values[0] : undefined;

function catalog({ INFLUENCERS, VIDEOGRAPHERS, USERS }) {
  return [
    ["influencer", 1, INFLUENCERS],
    ["videographer", 2, VIDEOGRAPHERS],
    ["general_user", 4, USERS],
  ].flatMap(([role, group, people]) => people.map(({ first, last, handle }, index) => {
    const base = slug(first) + "." + slug(last);
    return {
      role, firstName: first, lastName: last,
      username: role === "influencer" ? handle.replace(/\./g, "_") : base.replace(/-/g, ""),
      email: base + group + (index + 1) + "@example.com",
      asset: slug(first + " " + last) + ".jpg",
    };
  }));
}

// Only trust an exact manifest entry, with a demo path on an approved origin.
// Derive a stable key for duplicate checks without returning a private URL.
function fileKey(raw, origins) {
  if (typeof raw !== "string" || /[\\\s#]/.test(raw) || /(?:^|\/)\.\.?(?:\/|$)/.test(raw)) return;
  try {
    const local = raw.startsWith("/uploads/");
    if (!local && !raw.startsWith("https://")) return;
    const url = new URL(raw, "https://local.invalid");
    if (url.username || url.password || (!local && !origins.includes(url.origin))) return;
    const path = decodeURIComponent(url.pathname);
    if (path.includes("%") || path.includes("\\") || /(?:^|\/)\.\.?(?:\/|$)/.test(path)) return;
    if (!/\/demo\/avatars\/[a-zA-Z0-9_-]+\.jpg$/.test(path)) return;
    return url.origin + path;
  } catch {
    return undefined;
  }
}

function reviewPortraits(definitions, snapshot, evidence) {
  const { users, records, profiles } = snapshot;
  const { origins, files, stockDigests, replacements } = evidence;
  if (![users, records, profiles, origins, files, stockDigests, replacements].every(Array.isArray)) {
    throw new TypeError("Incomplete review input");
  }
  const people = catalog(definitions);
  if (new Set(people.map(p => p.asset)).size !== people.length) throw new Error("Duplicate demo asset");
  const manifest = model => records.filter(r => r.model === model)
    .flatMap(r => model === "_files" ? r.files : r.ids);
  const listedOnce = (model, value) => manifest(model).filter(v => v === value).length === 1;
  const snapshotIds = new Set(users.map(u => u._id));
  const reasons = {};
  const proposals = [];
  const skip = reason => { reasons[reason] = (reasons[reason] || 0) + 1; };

  for (const user of users) {
    if (!objectId(user._id) || !listedOnce("User", user._id) ||
        !one(users.filter(u => u._id === user._id))) {
      skip("missingOrAmbiguousManifest"); continue;
    }
    const expected = one(people.filter(d => ["role", "firstName", "lastName", "username", "email"]
      .every(k => user[k] === d[k])));
    if (!expected || !one(users.filter(u => u.email === user.email || u.username === user.username))) {
      skip("identityMismatch"); continue;
    }
    const key = fileKey(user.avatar, origins);
    if (!key || !listedOnce("_files", user.avatar) ||
        !one(manifest("_files").filter(f => fileKey(f, origins) === key)) ||
        !one(users.filter(u => fileKey(u.avatar, origins) === key))) {
      skip("unverifiedOrSharedAvatar"); continue;
    }

    const links = profiles.filter(p => p.userId === user._id);
    const model = { influencer: "Influencer", videographer: "Videographer" }[user.role];
    const profile = one(links);
    if (model ? !profile || profile.model !== model || !objectId(profile._id) ||
        !listedOnce(model, profile._id) || !one(profiles.filter(p => p._id === profile._id)) :
        links.length !== 0) {
      skip("ambiguousProfile"); continue;
    }
    const ig = profile?.platforms?.instagram?.profilePic;
    const sharedProfile = profiles.some(p => p !== profile &&
      fileKey(p.platforms?.instagram?.profilePic, origins) === key);
    if (sharedProfile || (ig != null && (model !== "Influencer" || ig !== user.avatar))) {
      skip("linkedPhotoChanged"); continue;
    }
    const current = one(files.filter(f => f.url === user.avatar));
    const replacement = one(replacements.filter(r => r.asset === expected.asset));
    if (!digest(current?.sha256) || !digest(replacement?.sha256) ||
        !one(replacements.filter(r => r.sha256 === replacement.sha256))) {
      skip("missingOrAmbiguousEvidence"); continue;
    }
    if (current.sha256 === replacement.sha256) { skip("alreadyUpdated"); continue; }
    if (!stockDigests.includes(current.sha256) || stockDigests.includes(replacement.sha256)) {
      skip("unverifiedStock"); continue;
    }
    // Bind the proposal to the observed values. Never include raw snapshot
    // identifiers, contact data or storage URLs in a review report.
    const fingerprint = sha(JSON.stringify([
      "portrait-review-v1", user._id, user.role, user.firstName, user.lastName, user.username,
      user.email, user.avatar, user.updatedAt, profile?._id, profile?.updatedAt, ig,
      current.sha256, expected.asset, replacement.sha256,
    ]));
    proposals.push({
      fingerprint, role: user.role, replacement: expected.asset,
      fields: ig ? ["User.avatar", "Influencer.platforms.instagram.profilePic"] : ["User.avatar"],
    });
  }
  proposals.sort((a, b) => a.fingerprint.localeCompare(b.fingerprint));
  return {
    reviewOnly: true, examined: users.length,
    missingManifestUsers: manifest("User").filter(id => !snapshotIds.has(id)).length,
    reasons, proposals,
  };
}

module.exports = { reviewPortraits };
