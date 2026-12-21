"use strict";

// Preloaded exclusively by npm run dev. Production entrypoints stay unchanged.
require("./atlas-dns.cjs").install({
  dns: require("node:dns").promises,
  platform: process.platform,
});
