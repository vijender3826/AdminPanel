"use strict";

// Local website preview only. The full server bootstrap performs DB maintenance.
require("./dev-atlas-dns.cjs");
require("ts-node/register/transpile-only");
const express = require("express");
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const { config } = require("../src/config/config");
const { getWebPlans } = require("../src/public/web/plans.controller");
const { getWebShowcase } = require("../src/public/web/showcase.controller");

async function main() {
  if (!config.db.url || !config.db.name) throw new Error("Missing database configuration");
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    if (!["127.0.0.1", "localhost"].includes(req.hostname) || req.method !== "GET")
      return res.sendStatus(403);
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/web/plans", getWebPlans);
  app.get("/api/web/showcase", getWebShowcase);
  app.use((_err, _req, res, _next) => {
    res.status(503).json({ success: false, message: "Preview data unavailable" });
  });
  await mongoose.connect(config.db.url + "/" + config.db.name, {
    autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 12000,
  });
  app.listen(5030, "127.0.0.1", () => console.log("Website API ready on http://127.0.0.1:5030"))
    .on("error", err => {
      console.error("Preview listener failed:", err.code);
      process.exit(1);
    });
}

main().catch(err => {
  console.error("Check backend/.env and database access. Preview failed:", err.name);
  process.exit(1);
});
