"use strict";

require("./dev-atlas-dns.cjs");
const path = require("node:path");
const fs = require("node:fs");
const { config } = require("../src/config/config");

// Only resolve the documented missing local Storage file. Never change
// production config, FCM settings, an explicit alternate path or the key.
const directory = path.resolve(__dirname, "../src/config");
const storage = config.storage.firebase;
if (config.storage.provider === "firebase" && !storage.serviceAccountBase64 &&
    storage.bucket === "collabhire-zxvly4.firebasestorage.app" &&
    path.resolve(storage.serviceAccountPath) === path.join(directory, "firebase-storage-service-account.json") &&
    !fs.existsSync(storage.serviceAccountPath)) {
  const candidates = fs.readdirSync(directory, { withFileTypes: true }).filter(entry =>
    entry.isFile() && /^collabhire-zxvly4-firebase-adminsdk-[a-z0-9-]+\.json$/.test(entry.name));
  if (candidates.length === 1) {
    const file = path.join(directory, candidates[0].name);
    let account;
    try {
      account = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      throw new Error("Cannot read the local Firebase Storage resource. Check its JSON format.");
    }
    if (account.type === "service_account" && account.project_id === "collabhire-zxvly4" &&
        account.client_email?.endsWith("@collabhire-zxvly4.iam.gserviceaccount.com")) {
      storage.serviceAccountPath = file;
    }
  }
}
