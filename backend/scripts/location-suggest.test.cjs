"use strict";
// Import + suggestion API against a throwaway database. Never uses backend/.env's database:
//   LOCATION_TEST_DB=mongodb://127.0.0.1:27999/?directConnection=true node --test scripts/location-suggest.test.cjs
const url = process.env.LOCATION_TEST_DB || "";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const skip = /^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url) ? false : "set LOCATION_TEST_DB to a local test database";

if (!skip) {
  process.env.DB_URL = url;
  process.env.DB_NAME = "location_test";
  require("ts-node/register/transpile-only");
}
let mongoose, M, seed, undo, server, base, up, bihar;
const get = async (path) => (await (await fetch(base + path)).json()).data;

before(async () => {
  if (skip) return;
  mongoose = require("mongoose");
  await mongoose.connect(url, { dbName: "location_test" });
  await mongoose.connection.dropDatabase();
  M = require("../src/modals/statecity.model");
  ({ seedIndiaLocations: seed, undoIndiaLocations: undo } = require("../src/scripts/seed-india-locations"));
  // Like the live database: a few rows and the old unique index on the name alone.
  const india = await M.Country.create({ name: "India", code: "IN" });
  up = await M.State.create({ name: "Uttar Pradesh", code: "UP", countryId: india._id });
  await M.City.createCollection();
  await M.City.collection.createIndex({ name: 1 }, { unique: true });
  await M.City.collection.insertOne({ name: "Lucknow", stateId: up._id, countryId: india._id });
  const app = require("express")();
  app.use("/", require("../src/public/statecity/statecity.routes").default);
  await new Promise((done) => (server = app.listen(0, "127.0.0.1", done)));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (skip) return;
  server?.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("a dry run writes nothing", { skip }, async () => {
  const report = await seed(false);
  assert.ok(report.cities > 6000 && report.states === 35, JSON.stringify(report));
  assert.equal(await M.City.countDocuments(), 1);
  assert.equal(await M.State.countDocuments(), 1);
});
test("the import keeps existing rows and can run twice", { skip }, async () => {
  const lucknow = await M.City.findOne({ name: "Lucknow" }).lean();
  const report = await seed(true);
  assert.equal(report.indexSwapped, true);
  assert.equal(await M.City.countDocuments(), report.cities + 1);
  const again = await M.City.find({ name: "Lucknow", stateId: up._id }).lean();
  assert.equal(again.length, 1);
  assert.equal(String(again[0]._id), String(lucknow._id));
  assert.ok(again[0].population > 1e6);
  assert.deepEqual(await seed(true), { country: 0, states: 0, cities: 0, indexSwapped: false });
});
test("every state has cities, within the app's limit of 1000", { skip }, async () => {
  const states = await get("/suggest/states");
  assert.equal(states.length, 36);
  for (const s of states) {
    const cities = await get(`/suggest/cities?state=${encodeURIComponent(s.name)}`);
    assert.ok(cities.length > 0 && cities.length <= 1000, `${s.name}: ${cities.length}`);
    assert.equal(new Set(cities.map((c) => c.name.toLowerCase())).size, cities.length, s.name);
  }
});
test("search by state name, code, id, old name and without a state", { skip }, async () => {
  const byName = await get("/suggest/cities?state=uttar%20pradesh");
  assert.ok(byName.length > 450);
  assert.deepEqual(await get("/suggest/cities?state=UP"), byName);
  assert.deepEqual(await get(`/suggest/cities?state=${up._id}`), byName);
  assert.equal((await get("/suggest/cities?state=UP&q=allah"))[0].name, "Prayagraj");
  assert.ok((await get("/suggest/cities?q=luck")).some((c) => c.name === "Lucknow" && c.state === "Uttar Pradesh"));
  bihar = await get("/suggest/cities?state=Bihar&q=aurangabad");
  assert.equal(bihar[0].name, "Aurangabad");
  assert.deepEqual(await get("/suggest/cities?state=Atlantis"), []);
  assert.deepEqual(await get("/suggest/cities?q=.*("), []);
  assert.equal((await get("/suggest/cities")).length, 50);
  assert.ok((await get("/suggest/cities?state[$ne]=x&q[$ne]=y")).length <= 50);
});
test("the installed app's request returns the whole state", { skip }, async () => {
  const data = await get(`/city/all?stateId=${up._id}&page=1&limit=1000`);
  assert.equal(data.result.length, await M.City.countDocuments({ stateId: up._id }));
});
test("lists cannot be changed without an admin login", { skip }, async () => {
  for (const [method, path] of [["POST", "/city"], ["PUT", `/city/${up._id}`], ["DELETE", `/state/${up._id}`], ["POST", "/"]]) {
    const res = await fetch(base + path, { method });
    assert.ok([401, 403].includes(res.status), `${method} ${path}: ${res.status}`);
  }
});
test("undo removes only imported cities", { skip }, async () => {
  await undo(true);
  assert.deepEqual((await M.City.find().lean()).map((c) => c.name), ["Lucknow"]);
});
