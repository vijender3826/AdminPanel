"use strict";
// Node's built-in test runner, with the project's installed TypeScript compiler.
// Never boot Express, Vite, Mongoose, the Flutter app or a browser.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const ts = require("typescript");

function load(relative, imports = {}, browser = {}) {
  const fileName = path.resolve(__dirname, relative);
  const code = fs.readFileSync(fileName, "utf8")
    .replace("import.meta.env.VITE_SITE_DOMAIN", '"collabskool.com"');
  const { outputText } = ts.transpileModule(code, {
    fileName, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const result = {};
  const localRequire = name => {
    assert.ok(Object.hasOwn(imports, name), "Unmocked import " + name);
    return imports[name];
  };
  new Function("exports", "require", ...Object.keys(browser), outputText)(
    result, localRequire, ...Object.values(browser));
  return result;
}

const roles = ["influencer", "brand", "videographer"];
const promotion = load("../src/public/web/promotion.ts");
const owner = "9".repeat(24);
const demo = "0".repeat(24);
const profileId = (role, i) => String(roles.indexOf(role) + 1).repeat(23) + i;

async function showcase(limit, mode = "populated", includeExamples = false) {
  const imports = {
    "./promotion": promotion,
    "../../config/config": { config: { testLogin: { mobiles: [], mobilePrefixes: [] } } },
    "../../modals/user.model": { User: { collection: { name: "users" } } },
    "../../modals/industry.model": { collection: { name: "industries" } },
    mongoose: { connection: { db: { collection(name) {
      assert.equal(name, "demo_seed_records");
      return { async distinct(key, filter) {
        assert.equal(key, "ids");
        if (filter.model !== "User") {
          assert.ok(includeExamples);
          const role = filter.model.toLowerCase();
          assert.ok(roles.includes(role));
          return mode === "unlisted" ? [] : [4, 5, 6].map(i => profileId(role, i));
        }
        if (mode === "down") throw new Error("unavailable");
        return [demo];
      } };
    } } } },
  };
  for (const role of roles) {
    imports["../../modals/" + role + ".model"] = { aggregate(stages) {
      const filter = stages.find(s => s.$match?.["owner.role"]).$match;
      assert.equal(filter["owner.role"], role);
      const example = !!filter.userId.$in;
      if (example) {
        assert.deepEqual(filter.userId.$in, [demo]);
        assert.deepEqual(filter._id.$in, [4, 5, 6].map(i => profileId(role, i)));
        assert.equal(filter.status, "approved");
        assert.equal(filter["owner.status"], "active");
        assert.ok(!filter["owner.email"].test("member@invalid.test"));
        if (role === "videographer") assert.equal(filter.visibility, "public");
        if (role === "influencer") assert.equal(filter["platforms.instagram.isPrivate"].$ne, true);
        if (role !== "brand") {
          assert.ok(filter["owner.avatar"].test("https://example.invalid/demo%2Favatars%2Findian-portraits-20261221%2Favatar.jpg"));
          assert.ok(!filter["owner.avatar"].test("/uploads/stock.jpg"));
        }
      } else assert.deepEqual(filter.userId.$nin, [demo]);
      const project = stages.find(s => s.$project).$project;
      assert.equal(project._id, 1);
      assert.equal(project.avatar, role === "brand" ? "$logo" : "$owner.avatar");
      const rows = (example ? [4, 5, 6] : [1, 2, 3]).map(i => ({
        _id: profileId(role, i), userId: owner, name: "Fixture", mobile: "excluded",
        verified: true, followers: 500, email: "private@invalid.test",
      }));
      return { exec: async () => mode === "empty" ? [] : rows.slice(0, stages.at(-1).$limit) };
    } };
  }
  const { getWebShowcase } = load("../src/public/web/showcase.controller.ts", imports);
  let body;
  await getWebShowcase({ query: { limit, examples: includeExamples ? "1" : undefined } }, {
    status(status) { assert.equal(status, 200); return this; },
    set() {}, json(value) { body = value; },
  }, error => { throw error; });
  if (includeExamples) return body;
  assert.equal(body.examples, undefined);
  return body.data;
}

test("opt-in examples require both registry entries and stay separate from members", async () => {
  const { data, examples } = await showcase("99", "populated", true);
  for (const role of roles) {
    const key = role + "s";
    assert.deepEqual(examples[key].map(c => c.id), [profileId(role, 4), profileId(role, 5)]);
    assert.ok(data[key].every(c => !c.sample));
    for (const card of examples[key]) {
      assert.equal(card.sample, true);
      for (const field of ["verified", "followers", "userId", "email", "mobile"]) {
        assert.ok(!(field in card));
      }
    }
  }
  const missing = await showcase("2", "unlisted", true);
  assert.deepEqual(missing.examples, { influencers: [], brands: [], videographers: [] });
});

const site = "../../website-v2/src/";
const links = hostname => load(site + "profiles.ts", {}, {
  location: { origin: "https://" + hostname, hostname },
});

test("each website link carries the role profile ID, with two cards per role at most", async () => {
  for (const [request, cap] of [["999", 2], ["1", 1], ["-1", 1], ["abc", 2]]) {
    const data = await showcase(request);
    for (const role of roles) {
      const group = data[role + "s"];
      assert.equal(group.length, cap);
      for (const [index, card] of group.entries()) {
        assert.equal(card.id, profileId(role, index + 1));
        assert.equal(card.role, role);
        assert.ok(!("userId" in card || "mobile" in card));
        for (const [from, to] of [
          ["collabskool.com", "www.collabskool.com"],
          ["www.collabskool.com", "collabskool.com"],
          ["preview.invalid", "preview.invalid"],
        ]) {
          assert.equal(links(from).profileLink(card.role, card.id),
            "https://" + to + "/p/" + role + "/" + card.id);
        }
      }
    }
  }
});

test("no invented fallback results when database is empty or unavailable", async () => {
  assert.deepEqual(await showcase("2", "empty"), { influencers: [], brands: [], videographers: [] });
  await assert.rejects(showcase("2", "down"), /unavailable/);
});

test("mobile fallback uses role only, desktop and invalid paths never auto-redirect", () => {
  for (const role of roles) {
    let params;
    const redirects = [];
    const navigator = { userAgent: "" };
    const { default: render } = load(site + "pages/ProfileDownload.tsx", {
      react: { useEffect: fn => fn() }, "react/jsx-runtime": { jsx() {}, jsxs() {} },
      "react-router-dom": { useParams: () => params },
      "../content": { appLink: placement => "play/" + placement, APP_STORE_URL: "apple" },
      "../profiles": links("preview.invalid"), "../components/StoreLinks": {},
      "./usePageTitle": { usePageTitle() {} }, "./NotFound": {},
    }, { navigator, location: { replace: url => redirects.push(url) } });
    params = { role, id: profileId(role, 1) };
    for (const device of ["desktop", "Android", "iPhone"]) {
      navigator.userAgent = device;
      render();
    }
    params = { role, id: "bad" };
    render();
    params = { role: "user", id: owner };
    render();
    assert.deepEqual(redirects, ["play/profile_" + role, "apple"]);
  }
});
