"use strict";

// Development only. Both installed MongoDB drivers (including Mongoose's
// nested driver) call dns.promises for discovery and later SRV polling.
const { execFile } = require("node:child_process");
const { win32 } = require("node:path");
const { promisify } = require("node:util");

const label = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const atlas = new RegExp("^" + label + "\\." + label + "\\.mongodb\\.net$", "i");
const service = "_mongodb._tcp.";
// The second driver can see EDESTRUCTION when Node tears down a refused
// resolver channel between the preflight ping and Mongoose's TXT lookup.
const retryable = new Set(["ECONNREFUSED", "EREFUSED", "ETIMEOUT", "ESERVFAIL", "EDESTRUCTION"]);

function clusterFor(type, name) {
  if (typeof name !== "string") return;
  const lower = name.toLowerCase();
  if (type === "SRV" && !lower.startsWith(service)) return;
  const cluster = type === "SRV" ? lower.slice(service.length) : lower;
  return atlas.test(cluster) ? cluster : undefined;
}

// Fixed script, no shell interpolation of input, no connection string, no
// inherited application secrets. Windows uses its existing DNS configuration.
const query = [
  "$ErrorActionPreference = 'Stop'",
  "$rows = @(Resolve-DnsName -DnsOnly -Name $env:QUERY_NAME -Type $env:QUERY_TYPE |",
  "  Where-Object { $_.Type -eq $env:QUERY_TYPE } |",
  "  Select-Object NameTarget,Port,Priority,Weight,Strings)",
  "ConvertTo-Json -InputObject $rows -Compress -Depth 4",
].join("\n");

async function windowsQuery(type, name) {
  const root = process.env.SystemRoot;
  const executable = win32.join(root, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const { stdout } = await promisify(execFile)(executable, [
    "-NoLogo", "-NoProfile", "-NonInteractive", "-Command", query,
  ], {
    env: { SystemRoot: root, WINDIR: root, QUERY_NAME: name, QUERY_TYPE: type },
    timeout: 9000, windowsHide: true, maxBuffer: 65536,
  });
  return JSON.parse(stdout);
}

function normalize(type, cluster, rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw Error();
  if (type === "TXT") {
    // Leave parsing of options and multiple-record checks to the driver.
    return rows.map(row => {
      const parts = row.Strings;
      if (!Array.isArray(parts) || !parts.length || parts.some(x => typeof x !== "string")) throw Error();
      return parts;
    });
  }
  const suffix = cluster.slice(cluster.indexOf("."));
  const validNumber = n => Number.isInteger(n) && n >= 0 && n <= 65535;
  return rows.map(row => {
    const name = row.NameTarget.toLowerCase().replace(/\.$/, "");
    if (!atlas.test(name) || !name.endsWith(suffix) ||
        !validNumber(row.Port) || row.Port === 0 ||
        !validNumber(row.Priority) || !validNumber(row.Weight)) throw Error();
    return { name, port: row.Port, priority: row.Priority, weight: row.Weight };
  });
}

function install({ dns, platform, lookup = windowsQuery, warn = console.warn }) {
  if (platform !== "win32") return;
  let notified = false;
  for (const [method, type] of [["resolveSrv", "SRV"], ["resolveTxt", "TXT"]]) {
    const native = dns[method].bind(dns);
    dns[method] = async function (name, ...rest) {
      try {
        return await native(name, ...rest);
      } catch (error) {
        const cluster = clusterFor(type, name);
        if (!cluster || !retryable.has(error?.code)) throw error;
        try {
          const result = normalize(type, cluster, await lookup(type, name));
          if (!notified) {
            notified = true;
            warn("[dev] MongoDB Atlas discovery is using the Windows DNS resolver.");
          }
          return result;
        } catch {
          // Do not expose driver URLs, hostnames, TXT contents or child errors.
          throw Object.assign(new Error("MongoDB Atlas " + type +
            " lookup failed in Node and Windows DNS. Check the network or VPN."), { code: "EDNS" });
        }
      }
    };
  }
}

module.exports = { install };
