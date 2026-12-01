import mongoose from "mongoose";
import { config } from "../config/config";
import { User, UserRole, UserStatus } from "../modals/user.model";
import Otp from "../modals/otp.model";
import Brand from "../modals/brand.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";

const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "";
if (!SEED_PASSWORD) throw new Error("Set SEED_DEFAULT_PASSWORD in backend/.env");

type SeedRole = {
  label: string;
  role: UserRole;
  mobile: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

type SeedOtpLength = 4 | 6;

const DEFAULT_OTP_LENGTH: SeedOtpLength = 6;
const OTP_BY_LENGTH: Record<SeedOtpLength, string> = {
  4: "1234",
  6: "123456",
};

const USERS: SeedRole[] = [
  {
    label: "general user",
    role: UserRole.GENERAL_USER,
    mobile: "6161616161",
    username: "test_user_6161616161",
    email: "test-user-6161616161@collab.local",
    firstName: "Test",
    lastName: "User",
    password: SEED_PASSWORD,
  },
  {
    label: "influencer",
    role: UserRole.INFLUENCER,
    mobile: "7171717171",
    username: "test_influencer_7171717171",
    email: "test-influencer-7171717171@collab.local",
    firstName: "Test",
    lastName: "Influencer",
    password: SEED_PASSWORD,
  },
  {
    label: "brand",
    role: UserRole.BRAND,
    mobile: "8181818181",
    username: "test_brand_8181818181",
    email: "test-brand-8181818181@collab.local",
    firstName: "Test",
    lastName: "Brand",
    password: SEED_PASSWORD,
  },
  {
    label: "videographer",
    role: UserRole.VIDEOGRAPHER,
    mobile: "9191919191",
    username: "test_videographer_9191919191",
    email: "test-videographer-9191919191@collab.local",
    firstName: "Test",
    lastName: "Videographer",
    password: SEED_PASSWORD,
  },
];

const parseOtpLength = (): SeedOtpLength => {
  const cliIndex = process.argv.indexOf("--otp-length");
  const cliValue = cliIndex >= 0 ? process.argv[cliIndex + 1] : "";
  const raw =
    process.env.SEED_OTP_LENGTH ||
    process.env.OTP_LENGTH ||
    cliValue ||
    process.argv.find((arg) => arg.startsWith("--otp-length="))?.split("=")[1] ||
    "";

  if (raw === "4" || raw === "6") {
    return Number(raw) as SeedOtpLength;
  }

  return DEFAULT_OTP_LENGTH;
};

const getSeedOtp = (length: SeedOtpLength) => OTP_BY_LENGTH[length];

const upsertUser = async (seed: SeedRole) => {
  const user = await User.findOne({ mobile: seed.mobile });

  const payload = {
    firstName: seed.firstName,
    lastName: seed.lastName,
    username: seed.username,
    email: seed.email,
    mobile: seed.mobile,
    countryCode: "+91",
    role: seed.role,
    password: seed.password,
    status: UserStatus.ACTIVE,
    verificationStatus: "verified" as const,
    isEmailVerified: true,
    isMobileVerified: true,
    agreedToTerms: true,
    privacyPolicyAccepted: true,
    notifications: {
      sms: true,
      push: true,
      email: true,
      frequency: "immediate" as const,
    },
  };

  if (user) {
    user.set(payload);
    await user.save();
    return user;
  }

  return User.create(payload);
};

const upsertBrandProfile = async (userId: mongoose.Types.ObjectId) => {
  const brand = await Brand.findOne({ userId });
  const payload = {
    userId,
    companyName: "Test Brand",
    website: "https://test-brand.collab.local",
    companyBio: "Seeded brand profile for local testing.",
    status: "approved" as const,
  };

  if (brand) {
    brand.set(payload);
    await brand.save();
    return brand;
  }

  return Brand.create(payload);
};

const upsertInfluencerProfile = async (userId: mongoose.Types.ObjectId) => {
  const influencer = await Influencer.findOne({ userId });
  const payload = {
    userId,
    bio: "Seeded influencer profile for local testing.",
    niches: ["lifestyle", "demo"],
    languages: ["en"],
    followers: 12500,
    engagementRate: 4.2,
    status: "approved" as const,
    isApproved: true,
  };

  if (influencer) {
    influencer.set(payload);
    await influencer.save();
    return influencer;
  }

  return Influencer.create(payload);
};

const upsertVideographerProfile = async (userId: mongoose.Types.ObjectId) => {
  const videographer = await Videographer.findOne({ userId });
  const payload = {
    userId,
    bio: "Seeded videographer profile for local testing.",
    shortBio: "Demo videographer profile",
    categories: ["travel", "product"],
    skills: ["editing", "shooting", "color grading"],
    languages: ["en"],
    contentStrategies: ["short-form", "brand-storytelling"],
    contentStyle: "cinematic",
    collabTypes: ["product-launch", "sponsored-content"],
    visibility: "public" as const,
    status: "approved" as const,
  };

  if (videographer) {
    videographer.set(payload);
    await videographer.save();
    return videographer;
  }

  return Videographer.create(payload);
};

const upsertOtp = async (mobile: string, role: UserRole, otp: string) => {
  await Otp.findOneAndUpdate(
    { mobile, role },
    {
      mobile,
      role,
      otp,
      verified: false,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

async function main() {
  const otpLength = parseOtpLength();
  const otp = getSeedOtp(otpLength);

  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log(`Connected to DB: ${config.db.name}`);
  console.log(`Seeding test users with ${otpLength}-digit OTP ${otp}`);

  for (const seed of USERS) {
    const user = await upsertUser(seed);
    await upsertOtp(seed.mobile, seed.role, otp);

    if (seed.role === UserRole.BRAND) {
      await upsertBrandProfile(user._id as mongoose.Types.ObjectId);
    }

    if (seed.role === UserRole.INFLUENCER) {
      await upsertInfluencerProfile(user._id as mongoose.Types.ObjectId);
    }

    if (seed.role === UserRole.VIDEOGRAPHER) {
      await upsertVideographerProfile(user._id as mongoose.Types.ObjectId);
    }

    console.log(`Seeded ${seed.label}: ${seed.mobile}`);
  }

  await mongoose.disconnect();
  console.log("Test user seeding complete");
}

main().catch(async (err) => {
  console.error("Error seeding test users:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
