"use strict";
// Builds the enquiry mail with a fake mail server. Nothing is sent and no env file is read.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const ts = require("typescript");

function load(email, sendMail) {
  const file = path.resolve(__dirname, "../src/utils/contactEmail.ts");
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const result = {};
  const mocks = { "../config/config": { config: { email } }, "../config/nodeMailerConfig": { transporter: { sendMail } } };
  new Function("exports", "require", outputText)(result, name => mocks[name]);
  return result;
}
const settings = { enabled: true, user: "site@example.invalid", contactTo: "admin@example.invalid" };
const visitor = { name: "Asha <b>", email: "asha@example.invalid", phone: "9000000000", message: "[Brand] <script>x</script>\nHello" };

test("the admin gets the enquiry and replies go to the visitor", async () => {
  let mail;
  const { sendContactMail } = load(settings, async m => { mail = m; return { accepted: [m.to] }; });
  assert.equal(await sendContactMail(visitor), true);
  assert.equal(mail.to, settings.contactTo);
  assert.equal(mail.from.address, settings.user);
  assert.equal(mail.replyTo.address, visitor.email);
  assert.ok(mail.text.includes(visitor.message));
  assert.ok(!mail.html.includes("<script>") && !mail.html.includes("Asha <b>"));
});

test("a mail failure or disabled email never breaks the form", async () => {
  const original = console.error;
  console.error = () => {};
  try {
    assert.equal(await load(settings, async () => { throw new Error("down"); }).sendContactMail(visitor), false);
  } finally { console.error = original; }
  assert.equal(await load({ ...settings, enabled: false }, () => assert.fail("must not send")).sendContactMail(visitor), false);
});
