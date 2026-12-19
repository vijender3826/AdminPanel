import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { User, UserRole, UserStatus } from "../modals/user.model";
import Influencer from "../modals/influencer.model";
import Brand from "../modals/brand.model";
import Videographer from "../modals/videographer.model";
import Educator from "../modals/educator.model";

const roles = [UserRole.GENERAL_USER, UserRole.INFLUENCER, UserRole.BRAND, UserRole.VIDEOGRAPHER, UserRole.EDUCATOR];
const dbName = "collabskool_staging_demo";
const profile = (userId: mongoose.Types.ObjectId, role: UserRole) => {
  switch (role) {
    case UserRole.INFLUENCER: return new Influencer({ userId, bio: "Fictional staging profile", niches: ["lifestyle"], status: "approved", isApproved: true });
    case UserRole.BRAND: return new Brand({ userId, companyName: "Demo Brand (Staging)", status: "approved" });
    case UserRole.VIDEOGRAPHER: return new Videographer({ userId, bio: "Fictional staging profile", status: "approved" });
    case UserRole.EDUCATOR: return new Educator({ userId, specialization: "Demo campaign planning", status: "approved" });
    default: return null;
  }
};
function testUser(role: UserRole, index: number) {
  const username = "staging_demo_" + role;
  return new User({
    username, firstName: "Demo", lastName: role, role, status: UserStatus.ACTIVE,
    email: username + "@collabskool.example",
    mobile: "000000000" + (index + 1), countryCode: "+91",
    password: randomBytes(32).toString("hex"),
    agreedToTerms: true, privacyPolicyAccepted: true,
    isEmailVerified: false, isMobileVerified: false,
    notifications: { sms: false, push: false, email: false },
  });
}
async function main() {
  if (process.argv.includes("--validate-only")) {
    for (const [index, role] of roles.entries()) {
      const user = testUser(role, index);
      await user.validate();
      await profile(user._id as mongoose.Types.ObjectId, role)?.validate();
    }
    console.log("Validated five fictional users and four role profiles without connecting to MongoDB.");
    return;
  }
  const uri = process.env.COLLABSKOOL_DEMO_MONGO_URI || "";
  if (!process.argv.includes("--apply") || process.env.NODE_ENV !== "development" ||
    !/^mongodb:\/\/(?:127\.0\.0\.1|localhost):[0-9]{1,5}\/collabskool_staging_demo\?replicaSet=[A-Za-z0-9_-]+$/.test(uri))
    throw new Error("Demo seeding requires --apply, NODE_ENV=development and a dedicated loopback staging replica set.");
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 3500, directConnection: true });
  // Ensure collections and unique user indexes exist before transactions.
  await User.init();
  await Promise.all([Influencer.init(), Brand.init(), Videographer.init(), Educator.init()]);
  let added = 0;
  for (const [index, role] of roles.entries()) {
    const user = testUser(role, index);
    const session = await mongoose.startSession();
    try {
      const inserted = await session.withTransaction(async () => {
        const found = await User.findOne({ $or: [{username: user.username}, {email: user.email}, {mobile: user.mobile}] }).session(session);
        if (found) {
          if (found.username !== user.username || found.email !== user.email || found.mobile !== user.mobile || found.role !== role)
            throw new Error("Existing record collision; no account was overwritten.");
          return false;
        }
        await user.save({ session });
        await profile(user._id as mongoose.Types.ObjectId, role)?.save({ session });
        return true;
      });
      if (inserted) added++;
    } finally { await session.endSession(); }
  }
  console.log("Staging-only demo users added: " + added + "; already present: " + (roles.length - added));
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Demo seed failed.");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
