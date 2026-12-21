// Isolated local QA. Never import server.ts, app.ts or config/database.ts here.
// The normal boot path performs writes, including index maintenance and admin setup.
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const dns = require("node:dns").promises;
const express = require("express");
const mongoose = require("mongoose");
const host = "127.0.0.1";
const port = 4217;
const origin = "http://" + host + ":" + port;
const root = path.resolve(__dirname, "../../website-v2/video-src/out/readonly");
process.chdir(path.resolve(__dirname, ".."));
require("ts-node/register/transpile-only");
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const { config } = require("../src/config/config");
const { getWebShowcase } = require("../src/public/web/showcase.controller");

// Windows' resolver can work even when direct SRV/TXT queries from Node are
// refused. Limit this opt-in override to this process and this cluster. Keep
// the driver's TLS, SRV and TXT checks. Never pass a URI to a child process.
function useWindowsResolver(uri) {
  const { protocol, hostname } = new URL(uri);
  if (process.platform !== "win32" || protocol !== "mongodb+srv:" ||
      !/^[a-z0-9.-]+$/i.test(hostname) || hostname.split(".").length < 3) throw Error();
  const parent = hostname.slice(hostname.indexOf("."));
  const service = "_mongodb._tcp." + hostname;
  function records(name, type) {
    const script = "$ErrorActionPreference='Stop'; $r=@(Resolve-DnsName -DnsOnly -Type " +
      type + " -Name '" + name + "' | Where-Object Type -eq '" + type +
      "' | Select-Object NameTarget,Port,Priority,Weight,Strings); ConvertTo-Json -InputObject $r -Compress";
    const result = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script],
      { encoding: "utf8", timeout: 9000, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    return JSON.parse(result);
  }
  dns.resolveSrv = async name => {
    if (name !== service) throw Error();
    const rows = records(service, "SRV");
    if (!rows.length) throw Error();
    return rows.map(row => {
      const target = row.NameTarget.replace(/\.$/, "").toLowerCase();
      if (!/^[a-z0-9.-]+$/.test(target) || !target.endsWith(parent) || !Number.isInteger(row.Port)) throw Error();
      return { name: target, port: row.Port, priority: row.Priority, weight: row.Weight };
    });
  };
  dns.resolveTxt = async name => {
    if (name !== hostname) throw Error();
    return records(hostname, "TXT").map(row => row.Strings);
  };
}

async function main() {
  const html = require("node:fs").readFileSync(path.join(root, "index.html"), "utf8");
  const bundle = html.match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
  if (!bundle || !require("node:fs").readFileSync(path.join(root, bundle), "utf8").includes(origin)) throw Error();
  if (process.argv.includes("--windows-dns")) useWindowsResolver(config.db.url);
  // No application startup, model index synchronization, cron, session or POST routes.
  const client = new mongoose.mongo.MongoClient(config.db.url, {
    serverSelectionTimeoutMS: 12000, connectTimeoutMS: 7000, maxPoolSize: 2,
    dbName: config.db.name, monitorCommands: true,
  });
  client.on("commandStarted", ({ commandName }) => console.log("Database command", commandName));
  await client.connect();
  mongoose.connection.setClient(client);
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    if (req.headers.host !== host + ":" + port ||
        (req.headers.origin && req.headers.origin !== origin)) return res.sendStatus(403);
    if (req.method !== "GET") return res.sendStatus(405);
    if (req.path.startsWith("/api/") && req.path !== "/api/web/showcase") return res.sendStatus(404);
    next();
  });
  app.get("/api/web/showcase", getWebShowcase);
  app.use(express.static(root));
  app.get(["/about", "/contact", "/brands", "/influencers", "/videographers", "/p/:role/:id"],
    (_req, res) => res.sendFile(path.join(root, "index.html")));
  app.use((_error, _req, res, _next) => res.status(503).json({ success: false }));
  app.listen(port, host, () => console.log("Local showcase preview", origin))
    .on("error", () => process.exit(1));
}
// Never connect as a side effect of a test, import or ordinary invocation.
if (require.main === module && process.argv.includes("--read-showcase")) main().catch(() => {
  console.error("Preview unavailable. Check the isolated website build, MongoDB access and DNS.");
  process.exit(1);
});
