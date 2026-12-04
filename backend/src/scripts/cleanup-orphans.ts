/**
 * Removes role profiles (influencer / brand / videographer / educator) and social links whose
 * user no longer exists. Older admin "delete user" calls left these behind, which blocked the
 * same Instagram account from being connected again ("already connected to another account").
 *   npm run cleanup:orphans            -> dry run: only counts
 *   npm run cleanup:orphans -- --apply -> deletes them
 */
import mongoose from "mongoose";
import { config } from "../config/config";
import { User } from "../modals/user.model";
import { cleanupOrphanedUserData } from "../services/accountEvents.service";
import Influencer from "../modals/influencer.model";
import Brand from "../modals/brand.model";
import Videographer from "../modals/videographer.model";
import Educator from "../modals/educator.model";
import SocialAccount from "../modals/socialAccount.model";

const apply = process.argv.includes("--apply");

(async () => {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log("Connected to DB:", config.db.name, apply ? "(APPLY)" : "(dry run)");

  if (apply) {
    console.log("Removed orphaned documents:", await cleanupOrphanedUserData());
  } else {
    const userIds = new Set((await User.find({}).select("_id").lean()).map((u) => String(u._id)));
    const counts: Record<string, number> = {};
    for (const [name, model] of [
      ["influencers", Influencer],
      ["brands", Brand],
      ["videographers", Videographer],
      ["educators", Educator],
      ["socialaccounts", SocialAccount],
    ] as Array<[string, any]>) {
      const docs = await model.find({}).select("userId").lean();
      counts[name] = docs.filter((d: any) => !userIds.has(String(d.userId))).length;
    }
    console.log("Orphaned documents (run with --apply to delete):", counts);
  }
  await mongoose.disconnect();
})().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
