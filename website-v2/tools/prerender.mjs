// Runs after `vite build`. Writes a finished HTML file for every page, so search engines and link previews
// get the text without running JavaScript. Also writes robots.txt, sitemap.xml and 404.html.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), server = resolve(root, "node_modules/.prerender");
const { headHtml, PRERENDER, render, robots, sitemap } = await import(pathToFileURL(resolve(server, "entry-server.js")).href);
const out = resolve(root, process.argv[2] || "dist");
const template = readFileSync(resolve(out, "index.html"), "utf8");
const HEAD = /<!--seo-->[\s\S]*<!--\/seo-->/, BODY = '<div id="root"></div>';
if (!HEAD.test(template) || !template.includes(BODY)) throw new Error("index.html lost its <!--seo--> block or #root");

const write = (file, html) => { const to = resolve(out, file); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, html); };
const page = (path, body) => template.replace(HEAD, () => headHtml(path)).replace(BODY, () => `<div id="root">${body}</div>`);

for (const path of PRERENDER) {
  const body = render(path);
  if (!/<h1/.test(body)) throw new Error(`${path} has no h1`);
  write(path === "/" ? "index.html" : `${path.slice(1)}.html`, page(path, body));
}
write("404.html", page("/404", render("/404")));
write("app-link.html", page("/p/", "")); // empty shell for /p/<role>/<id>, which depends on the visitor's phone
write("robots.txt", robots());
write("sitemap.xml", sitemap());
rmSync(server, { recursive: true, force: true });
console.log(`prerendered ${PRERENDER.length} pages, 404, robots.txt and sitemap.xml`);
