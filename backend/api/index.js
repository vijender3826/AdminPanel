// Vercel serverless function: every request is rewritten here (see vercel.json).
// The TypeScript app is compiled to dist/ by the build command ("npm run build").
module.exports = require("../dist/vercel").default;
