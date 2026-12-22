// Run from backend with node --test scripts/promotion.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("ts-node/register/transpile-only");

const { PROMO_LIMIT, promotionFilter, roles, toCard } = require("../src/public/web/promotion");
const { INFLUENCERS, USERS, VIDEOGRAPHERS, AGENTS } = require("../src/scripts/demo-data/content");

test("public cards keep role IDs, remove private fields and cap metadata", () => {
  assert.equal(PROMO_LIMIT, 2);
  for (const role of roles) {
    const id = "1234567890abcdef12345678";
    const card = toCard(role, {
      _id: { toString: () => id }, userId: "owner", name: " Test ",
      email: "hidden", mobile: "hidden", platformToken: "hidden", avatar: "javascript:invalid",
      tags: ["Travel", "Travel", "Food", "Art"], verified: false, followers: 5,
    });
    assert.deepEqual(JSON.parse(JSON.stringify(card)), { id, role, name: "Test", tags: ["Travel", "Food"] });
  }
  const row = { _id: "id", name: "Example", verified: true, followers: 12, avatar: "/uploads/a.jpg" };
  assert.equal(toCard("influencer", row).followers, 12);
  assert.equal(toCard("brand", row).followers, undefined);
  assert.equal(toCard("videographer", row).avatar, "/uploads/a.jpg");
});

test("all promotional queries require active, approved, non-demo owners", () => {
  for (const role of roles) {
    const filter = promotionFilter(role, ["demo"], ["123"], ["+45"]);
    assert.equal(filter.status, "approved");
    assert.equal(filter["owner.status"], "active");
    assert.equal(filter["owner.role"], role);
    assert.deepEqual(filter.userId.$nin, ["demo"]);
    assert.ok(filter["owner.email"].$not.test("fixture@example.com"));
    assert.ok(filter["owner.mobile"].$nin[1].test("+456"));
    if (role === "videographer") assert.equal(filter.visibility, "public");
    if (role === "influencer") assert.equal(filter["platforms.instagram.isPrivate"].$ne, true);
  }
});

test("the offline demo portrait set covers every fictional person", () => {
  const names = [...INFLUENCERS, ...VIDEOGRAPHERS, ...USERS].map(u => u.first + " " + u.last)
    .concat(AGENTS.map(a => a.name));
  assert.equal(new Set(names).size, names.length);
  const inventory = require("./demo-portraits.sha256.json");
  assert.equal(inventory.length, names.length);
  assert.equal(new Set(inventory.map(file => file.sha256)).size, names.length);
  for (const name of names) {
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const image = fs.readFileSync(path.join(__dirname, "demo-media", slug + ".jpg"));
    assert.equal(image.readUInt16BE(0), 0xffd8);
    const hash = require("node:crypto").createHash("sha256").update(image).digest("hex");
    assert.equal(inventory.find(file => file.asset === slug + ".jpg")?.sha256, hash);
  }
});
