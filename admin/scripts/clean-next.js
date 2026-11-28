const fs = require("fs");
const path = require("path");

const target = path.join(__dirname, "..", ".next");

try {
  fs.rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  console.log("[clean-next] Removed .next folder");
} catch (err) {
  if (err && err.code === "EPERM") {
    console.warn("[clean-next] Warning: .next cleanup skipped due to EPERM (file lock).");
    // Swallow to avoid breaking build; Next will overwrite files it needs.
    process.exit(0);
  } else {
    console.warn("[clean-next] Warning: .next cleanup skipped:", err.message || err);
    process.exit(0);
  }
}
