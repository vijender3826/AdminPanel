import mongoose from "mongoose";
import { config } from "../src/config/config";
import { User, UserRole, UserStatus } from "../src/modals/user.model";
import Brand from "../src/modals/brand.model";
import Influencer from "../src/modals/influencer.model";
import Educator from "../src/modals/educator.model";

const STATUSES_USER = [
  UserStatus.ACTIVE,
  UserStatus.INACTIVE,
  UserStatus.SUSPENDED,
  UserStatus.PENDING_VERIFICATION,
];

const STATUSES_ROLE = ["pending", "approved", "rejected", "suspended"] as const;

const rand = () => Math.random().toString(36).slice(2, 7);

type ObjectId = mongoose.Types.ObjectId;

const createUsersByStatus = async (): Promise<Record<string, ObjectId[]>> => {
  const created: Record<string, ObjectId[]> = {};

  for (const status of STATUSES_USER) {
    created[status] = [];
    for (let i = 0; i < 5; i++) {
      const suffix = `${status}-${i}-${rand()}`;
      const user = await User.create({
        email: `${suffix}@example.com`,
        username: `user_${suffix}`,
        mobile: `9${Date.now().toString().slice(-9)}${i}`.slice(0, 10),
        password: "Passw0rd!",
        firstName: `User ${status}`,
        lastName: `${i}`,
        agreedToTerms: true,
        privacyPolicyAccepted: true,
        role: UserRole.GENERAL_USER,
        status,
      });
      created[status].push(user._id as ObjectId);
    }
  }

  return created;
};

const createBrands = async (userIds: ObjectId[]) => {
  const docs: ObjectId[] = [];
  STATUSES_ROLE.forEach(() => {}); // keep lint happy if any
  for (let s = 0; s < STATUSES_ROLE.length; s++) {
    const status = STATUSES_ROLE[s];
    for (let i = 0; i < 5; i++) {
      const idx = (s * 5 + i) % userIds.length;
      const suffix = `brand-${status}-${i}-${rand()}`;
      const userId = userIds[idx];
      const exists = await Brand.findOne({ userId });
      if (exists) continue;
      const brand = await Brand.create({
        userId,
        companyName: `Brand ${suffix}`,
        website: `https://brand-${suffix}.com`,
        industry: "demo",
        companyBio: "Demo brand",
        status,
      });
      docs.push(brand._id as ObjectId);
      if (status === "approved") {
        await User.updateOne(
          { _id: userId },
          { $set: { role: UserRole.BRAND, status: UserStatus.ACTIVE } },
        );
      }
    }
  }
  return docs;
};

const createInfluencers = async (userIds: ObjectId[]) => {
  const docs: ObjectId[] = [];
  for (let s = 0; s < STATUSES_ROLE.length; s++) {
    const status = STATUSES_ROLE[s];
    for (let i = 0; i < 5; i++) {
      const idx = (STATUSES_ROLE.length * 5 + s * 5 + i) % userIds.length;
      const suffix = `infl-${status}-${i}-${rand()}`;
      const userId = userIds[idx];
      const exists = await Influencer.findOne({ userId });
      if (exists) continue;
      const influencer = await Influencer.create({
        userId,
        bio: "Demo influencer",
        niches: ["demo"],
        languages: ["en"],
        followers: 1000 + i,
        engagementRate: 3 + i * 0.1,
        status,
        isApproved: status === "approved",
      });
      docs.push(influencer._id as ObjectId);
      if (status === "approved") {
        await User.updateOne(
          { _id: userId },
          { $set: { role: UserRole.INFLUENCER, status: UserStatus.ACTIVE } },
        );
      }
    }
  }
  return docs;
};

const createEducators = async (userIds: ObjectId[]) => {
  const docs: ObjectId[] = [];
  for (let s = 0; s < STATUSES_ROLE.length; s++) {
    const status = STATUSES_ROLE[s];
    for (let i = 0; i < 5; i++) {
      const idx = (STATUSES_ROLE.length * 10 + s * 5 + i) % userIds.length;
      const suffix = `edu-${status}-${i}-${rand()}`;
      const userId = userIds[idx];
      const exists = await Educator.findOne({ userId });
      if (exists) continue;
      const educator = await Educator.create({
        userId,
        bio: "Demo educator",
        specialization: "Demo subject",
        qualifications: ["Demo Qualification"],
        experienceYears: 3 + i,
        status,
      });
      docs.push(educator._id as ObjectId);
      if (status === "approved") {
        await User.updateOne(
          { _id: userId },
          { $set: { role: UserRole.EDUCATOR, status: UserStatus.ACTIVE } },
        );
      }
    }
  }
  return docs;
};

async function main() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log("Connected to DB:", config.db.name);

  const userMap = await createUsersByStatus();
  const allUserIds = Object.values(userMap).flat() as ObjectId[];

  await createBrands(allUserIds);
  await createInfluencers(allUserIds);
  await createEducators(allUserIds);

  console.log("Seeding complete");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
