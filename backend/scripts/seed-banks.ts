import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import { config } from "../src/config/config";
import { Bank } from "../src/modals/bank.model";

type BankSeedInput = string | { name?: string };

const BANK_JSON_PATH = path.join(process.cwd(), "bank.json");

const normalizeName = (value: unknown) => String(value || "").trim();

const extractBankNames = (payload: any): string[] => {
  const rawBanks: BankSeedInput[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data?.result)
      ? payload.data.result
      : [];

  const seen = new Set<string>();
  const names: string[] = [];

  for (const item of rawBanks) {
    const name =
      typeof item === "string"
        ? normalizeName(item)
        : normalizeName(item?.name);
    if (!name) continue;

    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }

  return names;
};

async function main() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log("Connected to DB:", config.db.name);

  const fileContent = await fs.readFile(BANK_JSON_PATH, "utf8");
  const parsed = JSON.parse(fileContent);
  const bankNames = extractBankNames(parsed);

  if (bankNames.length === 0) {
    console.log("No bank names found in bank.json");
    await mongoose.disconnect();
    return;
  }

  const operations = bankNames.map((name) => ({
    updateOne: {
      filter: { name },
      update: {
        $setOnInsert: {
          name,
          isActive: true,
        },
      },
      upsert: true,
    },
  }));

  const result = await Bank.bulkWrite(operations, { ordered: false });

  console.log(`Seeded banks from ${path.basename(BANK_JSON_PATH)}`);
  console.log(`Total source banks: ${bankNames.length}`);
  console.log(`Inserted: ${result.upsertedCount ?? 0}`);
  console.log(`Matched: ${result.matchedCount ?? 0}`);

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Bank seeding failed:", error);
  process.exit(1);
});
