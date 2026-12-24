import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../public/brand/theme.js", import.meta.url), "utf8");
function boot(saved, search = "") {
  const dataset = {};
  const attrs = {};
  const listeners = {};
  runInNewContext(script, {
    document: {
      documentElement: { dataset },
      querySelector: selector => ({ setAttribute: (_, value) => attrs[selector] = value }),
    },
    location: { search }, URLSearchParams, Event,
    localStorage: { getItem: key => {
      assert.equal(key, "cs-theme-v2");
      if (saved instanceof Error) throw saved;
      return saved;
    }},
    window: { addEventListener: (key, fn) => listeners[key] = fn, dispatchEvent() {} },
  });
  return { dataset, attrs, select: detail => listeners["cs-select-theme"]({detail}) };
}

test("fresh, invalid and unavailable storage use Soft Lavender before paint", () => {
  for (const saved of [null, "invalid", "constructor", new Error()]) {
    const {dataset, attrs} = boot(saved);
    assert.equal(dataset.theme, "lavender");
    assert.equal(attrs['meta[name="theme-color"]'], "#faf8ff");
    assert.match(attrs['link[rel="icon"]'], /logo-mark-lavender/);
  }
});

test("explicit green preferences survive and preview and switch update the branding", () => {
  for (const saved of ["light", "dark"]) {
    assert.equal(boot(saved).dataset.theme, saved);
    const page = boot(saved, "?theme=lavender");
    assert.equal(page.dataset.theme, "lavender");
    page.select(saved);
    assert.equal(page.dataset.theme, saved);
    assert.equal(page.attrs['link[rel="icon"]'], "/favicon.ico");
  }
});
