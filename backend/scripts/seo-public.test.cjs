"use strict";
// The public SEO API must never point search engines at the admin panel. No database, no env file.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const ts = require("typescript");

function load(records) {
  const file = path.resolve(__dirname, "../src/admin/seo/seo.controller.ts");
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  });
  const lean = value => ({ lean: async () => value, select: () => ({ lean: async () => value }) });
  const SeoMeta = { findOne: ({ pageSlug }) => lean(records.find(r => r.pageSlug === pageSlug) || null), find: () => lean(records) };
  const mocks = {
    "../../modals/seo.model": { SeoMeta },
    "../../utils/ApiError": class {},
    "../../utils/ApiResponse": class { constructor(code, data) { this.data = data; } },
    "../../services/common.services": { CommonService: class {} },
    "../../config/config": { config: { frontendUrl: "https://admin.example.invalid" } },
  };
  const result = {};
  new Function("exports", "require", outputText)(result, name => mocks[name] ?? require(name));
  return async (method, params = {}) => {
    let body;
    const res = { setHeader() {}, status: () => res, json: v => { body = v.data; }, send: v => { body = v; } };
    await result.SeoController[method]({ params }, res, error => { throw error; });
    return body;
  };
}

test("without SEO records the website keeps its own title and canonical", async () => {
  const call = load([]);
  const seo = await call("getSeoBySlug", { pageSlug: "home" });
  assert.equal(seo.canonicalUrl, "");
  assert.equal(seo.title, "");
  assert.ok(!JSON.stringify([seo, await call("getRobotsTxt"), await call("getSitemapXml")]).includes("admin.example"));
});

test("only a page's own canonical is used", async () => {
  const call = load([
    { pageSlug: "global", metaTitle: "CollabSkool", canonicalUrl: "https://site.example.invalid/" },
    { pageSlug: "about-us", metaTitle: "About", canonicalUrl: "https://site.example.invalid/about" },
    { pageSlug: "blogs", metaTitle: "Blogs" },
  ]);
  assert.equal((await call("getSeoBySlug", { pageSlug: "about-us" })).canonicalUrl, "https://site.example.invalid/about");
  assert.equal((await call("getSeoBySlug", { pageSlug: "blogs" })).canonicalUrl, "");
  const map = await call("getSitemapXml");
  assert.equal(map.match(/<loc>/g).length, 1);
  assert.ok(!map.includes("admin.example"));
});
