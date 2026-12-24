/**
 * Fills the Country/State/City collections with all states and cities of India.
 *
 *   npm run seed:locations               -> only shows what would be added
 *   npm run seed:locations -- --apply    -> writes it
 *   npm run seed:locations -- --undo     -> shows how many cities a previous --apply added; with --apply removes them
 *
 * In the production container: node dist/scripts/seed-india-locations.js [--apply]
 * Nothing that already exists is renamed or deleted, so it is safe to run again.
 */
import mongoose from "mongoose";
import { config } from "../config/config";
import { indianStates } from "../config/data";
import { INDIA_CITIES } from "../config/indiaCities";
import { City, Country, State } from "../modals/statecity.model";

/** Marks the rows this script created (kept out of the schema: only this script uses it). */
const SOURCE = "india-locations";
const key = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");

export async function seedIndiaLocations(apply: boolean) {
  const report = { country: 0, states: 0, cities: 0, indexSwapped: false };
  const now = new Date();

  let india: any = await Country.findOne({ name: "India" }).lean();
  if (!india) {
    report.country = 1;
    if (apply) india = (await Country.create({ name: "India", code: "IN" })).toObject();
  }

  const stateIds = new Map<string, mongoose.Types.ObjectId>();
  for (const s of await State.find({}, { name: 1 }).lean()) stateIds.set(key(s.name), s._id as any);
  for (const s of indianStates.India) {
    if (stateIds.has(key(s.name))) continue;
    report.states++;
    if (apply) stateIds.set(key(s.name), (await State.create({ ...s, countryId: india._id }))._id as any);
  }

  if (apply) {
    // Create the new index first, so names are never without a uniqueness rule.
    await City.createCollection();
    await City.collection.createIndex({ stateId: 1, name: 1 }, { unique: true });
    const old = (await City.collection.indexes()).find((i) => i.name === "name_1" && i.unique);
    if (old) {
      await City.collection.dropIndex("name_1");
      report.indexSwapped = true;
    }
  }

  const known = new Set<string>();
  for (const c of await City.find({}, { name: 1, aliases: 1, stateId: 1 }).lean())
    for (const name of [c.name, ...(c.aliases || [])]) known.add(`${c.stateId}|${key(name)}`);

  for (const [stateName, rows] of Object.entries(INDIA_CITIES)) {
    const stateId = stateIds.get(key(stateName));
    const docs: any[] = [];
    for (const [name, population, ...aliases] of rows) {
      if (stateId && [name, ...aliases].some((n) => known.has(`${stateId}|${key(n)}`))) {
        // Already there (perhaps added by an admin): only fill in what suggestions need.
        if (apply)
          await City.collection.updateOne(
            { stateId, name: { $in: [name, ...aliases] }, population: { $exists: false } },
            { $set: { population, ...(aliases.length ? { aliases } : {}) } }
          );
        continue;
      }
      docs.push({
        name, population, stateId, countryId: india?._id, isCapital: false, source: SOURCE,
        createdAt: now, updatedAt: now, ...(aliases.length ? { aliases } : {}),
      });
    }
    report.cities += docs.length;
    if (apply && docs.length) await City.collection.insertMany(docs, { ordered: false });
  }
  return report;
}

export async function undoIndiaLocations(apply: boolean) {
  const cities = await City.collection.countDocuments({ source: SOURCE });
  if (apply) await City.collection.deleteMany({ source: SOURCE });
  return { cities };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const undo = process.argv.includes("--undo");
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  try {
    const report = undo ? await undoIndiaLocations(apply) : await seedIndiaLocations(apply);
    console.log(`Database: ${config.db.name} | ${undo ? "undo" : "add"} | ${apply ? "WRITTEN" : "dry run, nothing written (add --apply)"}`);
    console.log(report);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module)
  main().catch((error) => {
    console.error("Failed:", error.message);
    process.exit(1);
  });
