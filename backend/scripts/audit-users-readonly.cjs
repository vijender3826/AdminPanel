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

async function main() { if (process.argv.includes("--windows-dns")) useWindowsResolver(config.db.url); const client = new mongoose.mongo.MongoClient(config.db.url, { serverSelectionTimeoutMS: 12000, connectTimeoutMS: 7000, maxPoolSize: 2, dbName: config.db.name, monitorCommands: false }); try { await client.connect(); const db = client.db(config.db.name); console.log("DATABASE:", db.databaseName); const cols = (await db.listCollections({}, { nameOnly: true }).toArray()).sort((a,b) => a.name.localeCompare(b.name)); for (const c of cols) { const col = db.collection(c.name); const count = await col.countDocuments({}); const sample = await col.find({}, { limit: 20 }).toArray(); const keys = [...new Set(sample.flatMap(d => Object.keys(d)))].sort(); console.log(JSON.stringify({ collection: c.name, count, sampleKeys: keys })); } for (const x of await db.collection("demo_seed_records").find({}, {projection:{model:1,ids:1}}).toArray()) console.log("DEMO", x.model, (x.ids || []).length, ["User","Influencer","Videographer","Brand"].includes(x.model) ? await db.collection(({User:"users",Influencer:"influencers",Videographer:"videographers",Brand:"brands"})[x.model]).countDocuments({_id:{$in:x.ids || []}}) : "-"); const manifests = await db.collection("demo_seed_records").find({model:"User"}, {projection:{ids:1}}).toArray(); const demoIds = new Set(manifests.flatMap(m => m.ids || []).map(String)); const allUsers = await db.collection("users").find({}, {projection:{_id:1}}).toArray(); const oldIds = new Set(allUsers.map(u => String(u._id)).filter(id => !demoIds.has(id))); console.log("NONDEMO", oldIds.size); const candidates = [...oldIds].flatMap(id => [id,new mongoose.Types.ObjectId(id)]); for (const [name,field] of [["brands","userId"],["influencers","userId"],["shoutouts","creatorId"],["transactions","userId"],["socialaccounts","userId"],["wallets","userId"],["rewardwallets","user"]]) { const roots = await db.collection(name).find({[field]:{$in:candidates}},{projection:{_id:1}}).toArray(); console.log("ROOT",name,roots.length); for (const r of roots) oldIds.add(String(r._id)); } function scan(v,p,out) { if (v == null) return; if (typeof v === "string" || v._bsontype) { if (oldIds.has(String(v))) out.add(p); return; } if (v instanceof Date || Buffer.isBuffer(v)) return; if (Array.isArray(v)) { for (const e of v) scan(e,p+"[]",out); return; } if (typeof v === "object") for (const [k,w] of Object.entries(v)) scan(w,p ? p+"."+k : k,out); } for (const c of cols) { if (c.name === "demo_seed_records") continue; let count = 0; const paths = new Set(); for await (const d of db.collection(c.name).find({})) { const found = new Set(); scan(d,"",found); found.delete("_id"); if (found.size) { count++; for (const p of found) paths.add(p); } } if (count) console.log("REF",c.name,count,[...paths].sort().join(",")); } } finally { await client.close(); } }
main().catch(() => { console.error("Read-only inventory failed; check the connection."); process.exitCode = 1; });