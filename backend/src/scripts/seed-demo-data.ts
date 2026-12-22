/**
 * Realistic demo data for QA / app testing.
 *
 *   npm run seed:demo          -> removes previous demo data, then seeds everything again
 *   npm run seed:demo:clean    -> removes demo data (DB docs + uploaded files) only
 *
 * - Every document created here is recorded in the `demo_seed_records` collection, so cleanup never touches real data.
 * - Images are downloaded from Unsplash (free licence) / generated locally and uploaded through the normal storage
 *   provider (Firebase Storage when STORAGE_PROVIDER=firebase) under collabskool/demo/...
 * - Demo accounts use mobiles starting with the first TEST_LOGIN_MOBILE_PREFIXES entry, so they can log in with
 *   TEST_LOGIN_OTP without any SMS being sent. Emails use the reserved example.com domain.
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose, { Types } from "mongoose";
import { config } from "../config/config";
import { uploadToS3, deleteFromS3 } from "../config/s3Uploader";
import { encryptChatPayload } from "../utils/chatCrypto";
import * as C from "./demo-data/content";

// register every model so they can be used via mongoose.model("Name")
const MODALS_DIR = path.join(__dirname, "..", "modals");
for (const f of fs.readdirSync(MODALS_DIR)) if (/\.(ts|js)$/.test(f)) require(path.join(MODALS_DIR, f));
const M = (name: string) => mongoose.model(name) as mongoose.Model<any>;

const DEMO_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "";
const MOBILE_PREFIX = (process.env.TEST_LOGIN_MOBILE_PREFIXES || "").split(",")[0]?.trim() || "";
const MEDIA_DIR = path.resolve(__dirname, "..", "..", "scripts", "demo-media");
const CACHE_DIR = path.join(MEDIA_DIR, ".cache");

// ------------------------------------------------------------------ helpers
const DAY = 24 * 60 * 60 * 1000;
const days = (n: number, hours = 0) => new Date(Date.now() + n * DAY + hours * 3600 * 1000);
let seed = 20261201;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const randInt = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1));
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
const money = (n: number) => Math.round(n * 100) / 100;
const mobile = (group: number, i: number) => {
  const rest = `${group}${String(i).padStart(4, "0")}`;
  return (MOBILE_PREFIX + rest.padStart(10 - MOBILE_PREFIX.length, "0")).slice(0, 10);
};
const demoId = (p: string) => `${p}_DEMO${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

// ------------------------------------------------------------------ manifest (what to clean up)
const RecordModel =
  mongoose.models.DemoSeedRecord ||
  mongoose.model("DemoSeedRecord", new mongoose.Schema({ model: String, ids: [mongoose.Schema.Types.ObjectId], files: [String] }, { timestamps: true }), "demo_seed_records");
const created: Record<string, Types.ObjectId[]> = {};
const uploadedFiles: string[] = [];
const track = <T extends { _id: any }>(model: string, docs: T | T[]): T | T[] => {
  (created[model] ||= []).push(...(Array.isArray(docs) ? docs : [docs]).map((d) => d._id));
  return docs;
};
async function make(model: string, data: any): Promise<any> {
  const doc = await M(model).create(data);
  track(model, doc);
  return doc;
}
async function makeMany(model: string, rows: any[]): Promise<any[]> {
  if (!rows.length) return [];
  const docs = await M(model).insertMany(rows);
  track(model, docs as any[]);
  return docs as any[];
}

// ------------------------------------------------------------------ media
const mediaCache = new Map<string, string>();
async function download(url: string, cacheName: string): Promise<Buffer> {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const p = path.join(CACHE_DIR, cacheName);
  if (fs.existsSync(p)) return fs.readFileSync(p);
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (CollabSkool demo seeder)" } });
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(p, buf);
  return buf;
}
async function upload(buf: Buffer, name: string, folder: string): Promise<string> {
  const url = await uploadToS3(buf, name, `demo/${folder}`);
  uploadedFiles.push(url);
  return url;
}
/** Unsplash photo by category/index -> uploaded URL (each photo uploaded once per run) */
async function photo(cat: C.PhotoCat, idx: number, folder = "photos"): Promise<string> {
  const list = C.PHOTOS[cat];
  const id = list[((idx % list.length) + list.length) % list.length];
  const key = `${folder}:${id}`;
  if (mediaCache.has(key)) return mediaCache.get(key)!;
  const buf = await download(`https://images.unsplash.com/photo-${id}?w=1080&q=80&fm=jpg&fit=max`, `${id}.jpg`);
  const url = await upload(buf, `${id}.jpg`, folder);
  mediaCache.set(key, url);
  return url;
}
async function localFile(file: string, folder: string): Promise<string> {
  const key = `local:${file}`;
  if (mediaCache.has(key)) return mediaCache.get(key)!;
  const url = await upload(fs.readFileSync(path.join(MEDIA_DIR, file)), file, folder);
  mediaCache.set(key, url);
  return url;
}
async function remoteMedia(url: string, name: string, folder: string): Promise<string> {
  const key = `remote:${url}`;
  if (mediaCache.has(key)) return mediaCache.get(key)!;
  try {
    const out = await upload(await download(url, name), name, folder);
    mediaCache.set(key, out);
    return out;
  } catch (e: any) {
    console.warn(`⚠️  ${name} not available (${e.message}) – skipping`);
    return "";
  }
}
// Fictional seed definitions only. Never infer an avatar from a real user's name.
const portrait = (name: string) => localFile(`${slugify(name)}.jpg`, "avatars");

// ------------------------------------------------------------------ cleanup
const USER_LINKED: Array<[string, string]> = [
  ["Notification", "to.user"], ["Notification", "from.user"], ["Message", "sender"], ["Message", "receiver"],
  ["Wallet", "userId"], ["RewardWallet", "user"], ["RewardTransaction", "user"], ["RewardSpinState", "user"], ["GameRound", "user"],
  ["ReferralCode", "user"], ["ReferralEvent", "referrer"], ["ReferralEvent", "referred"], ["Transaction", "userId"],
  ["UserSubscription", "userId"], ["PayoutRequest", "userId"], ["Kyc", "userId"], ["Ticket", "requester"], ["UserAddress", "user"],
  ["ContentAccess", "user"], ["Campaign", "creatorId"], ["Shoutout", "creatorId"], ["ShoutoutApplication", "applicantId"],
  ["Influencer", "userId"], ["Videographer", "userId"], ["Brand", "userId"], ["AbuseReport", "reportedBy"],
];
async function cleanDemoData() {
  const records = await RecordModel.find().lean();
  if (!records.length) { console.log("🧹 No previous demo data found"); return; }
  const userIds = records.filter((r: any) => r.model === "User").flatMap((r: any) => r.ids);
  // documents the app created later for demo users (wallets, chats, notifications, ...)
  if (userIds.length) {
    for (const [model, field] of USER_LINKED) {
      try { await M(model).deleteMany({ [field]: { $in: userIds } }); } catch { /* model may not exist */ }
    }
    const profileIds = [
      ...(await M("Influencer").find({ userId: { $in: userIds } }).distinct("_id")),
      ...(await M("Videographer").find({ userId: { $in: userIds } }).distinct("_id")),
    ];
    const campaignIds = records.filter((r: any) => r.model === "Campaign").flatMap((r: any) => r.ids);
    await M("CampaignAssignment").deleteMany({ $or: [{ acceptorId: { $in: profileIds } }, { campaign: { $in: campaignIds } }] });
  }
  const users = await M("User").find({ _id: { $in: userIds } }).select("mobile").lean();
  await M("Otp").deleteMany({ mobile: { $in: users.map((u: any) => u.mobile) } });
  let docs = 0;
  for (const r of records as any[]) {
    if (r.ids?.length) { try { docs += (await M(r.model).deleteMany({ _id: { $in: r.ids } })).deletedCount || 0; } catch { /* ignore */ } }
  }
  let files = 0;
  for (const r of records as any[]) for (const f of r.files || []) { try { await deleteFromS3(f); files++; } catch { /* ignore */ } }
  await RecordModel.deleteMany({});
  console.log(`🧹 Removed ${docs} demo documents and ${files} uploaded files`);
}
async function saveManifest() {
  const rows = Object.entries(created).map(([model, ids]) => ({ model, ids }));
  rows.push({ model: "_files", ids: [], files: uploadedFiles } as any);
  await RecordModel.insertMany(rows);
}

// ------------------------------------------------------------------ text helpers
function policyText(file: string): string {
  try {
    const s = fs.readFileSync(path.resolve(__dirname, "..", "..", "..", "website", file), "utf-8");
    const body = (s.match(/<main[\s\S]*?<\/main>/i) || s.match(/<section[\s\S]*<\/section>/i) || [s])[0]
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<br\s*\/?>|<\/(p|h[1-6]|li|div)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    return body.split("\n").map((l) => l.trim()).filter((l, i, a) => l || (a[i - 1] ?? "") !== "").join("\n").replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    return "";
  }
}

// ================================================================== main seed
async function seedAll() {
  if (!DEMO_PASSWORD) throw new Error("Set SEED_DEFAULT_PASSWORD in backend/.env");
  if (!/^\d{1,6}$/.test(MOBILE_PREFIX)) throw new Error("Set TEST_LOGIN_MOBILE_PREFIXES (e.g. 90000) in backend/.env so demo accounts can log in");
  console.log(`📦 Storage: ${config.storage.provider || "local"}  |  DB: ${config.db.name}  |  demo mobiles: ${MOBILE_PREFIX}xxxxx`);

  const admin: any = await M("Admin").findOne().lean();
  const adminRef = admin ? { user: admin._id, model: "Admin", role: "admin" } : null;

  // ---------------------------------------------------------------- geography
  console.log("🗺️  Locations…");
  let india = await M("Country").findOne({ name: "India" });
  if (!india) india = await make("Country", { name: "India", code: "IN" });
  for (const st of C.STATES) {
    let state = await M("State").findOne({ name: st.name });
    if (!state) state = await make("State", { name: st.name, code: st.code, countryId: india._id });
    for (const city of st.cities) {
      if (!(await M("City").findOne({ name: city }))) await make("City", { name: city, stateId: state._id, countryId: india._id, isCapital: false });
    }
  }

  // ---------------------------------------------------------------- lookups
  console.log("🏷️  Categories, industries, plans…");
  const industries: Record<string, any> = {};
  for (const ind of C.INDUSTRIES) {
    const existing = await M("Industry").findOne({ name: ind.name });
    industries[ind.name] = existing || (await make("Industry", { name: ind.name, description: ind.description, img: await photo(ind.photo[0], ind.photo[1], "industries") }));
  }
  for (const cat of C.CAMPAIGN_CATEGORIES) {
    const slug = slugify(cat.name);
    if (!(await M("CampaignCategory").findOne({ slug }))) await make("CampaignCategory", { name: cat.name, slug, description: cat.description, isActive: true });
  }
  const videoCats: Record<string, any> = {};
  for (const vc of C.VIDEO_CATEGORIES) {
    const slug = slugify(vc.name);
    videoCats[vc.name] = (await M("VideoCategory").findOne({ slug })) || (await make("VideoCategory", { name: vc.name, slug, description: vc.description, isActive: true }));
  }
  const plans: Record<string, any> = {};
  for (const p of C.SUBSCRIPTION_PLANS) {
    plans[p.name] = (await M("SubscriptionPlan").findOne({ name: p.name })) || (await make("SubscriptionPlan", {
      name: p.name, description: p.features.join(" • "), tier: p.tier, price: p.price, currency: "INR", billingCycle: p.cycle, durationDays: p.days,
      features: p.features.map((name) => ({ name, enabled: true })), limitType: p.limitType, applicationLimit: (p as any).limit, canApplyToCampaigns: true, canEditProfile: true,
      canSetCustomRates: p.customRates, canAccessAnalytics: p.analytics, premiumSupport: p.support, status: "active", isVisible: true, isDefault: !!(p as any).isDefault,
    }));
  }

  // ---------------------------------------------------------------- users
  const notifDefaults = { sms: true, push: true, email: true, frequency: "immediate" };
  const allUsers: any[] = [];
  async function createUser(group: number, i: number, d: { first: string; last: string; gender: "male" | "female"; city: string; state: string; role: string; bio?: string; headline?: string; interests?: string[]; avatar?: string; status?: string; username?: string; email?: string; website?: string; instagram?: string }) {
    const u = await make("User", {
      firstName: d.first, lastName: d.last, countryCode: "+91", mobile: mobile(group, i),
      email: d.email || `${slugify(d.first)}.${slugify(d.last)}${group}${i}@example.com`,
      username: d.username || `${slugify(d.first)}.${slugify(d.last)}`.replace(/-/g, ""), password: DEMO_PASSWORD, role: d.role,
      interests: d.interests || [], bio: d.bio, headline: d.headline, location: `${d.city}, ${d.state}`, website: d.website,
      avatar: d.avatar || (await portrait(`${d.first} ${d.last}`)), gender: d.gender, city: d.city, state: d.state, country: "India",
      social: d.instagram ? { instagram: `https://instagram.com/${d.instagram}` } : undefined,
      rating: Math.round((4 + rand()) * 10) / 10, status: d.status || "active", verificationStatus: d.status === "pending_verification" ? "pending" : "verified",
      isEmailVerified: true, isMobileVerified: true, agreedToTerms: true, privacyPolicyAccepted: true, notifications: notifDefaults,
      dateOfBirth: new Date(randInt(1990, 2004), randInt(0, 11), randInt(1, 28)), lastLoginAt: days(-randInt(0, 6), -randInt(1, 20)), lastActiveAt: days(-randInt(0, 2)),
      referralCode: `CS${slugify(d.first).slice(0, 4).toUpperCase()}${group}${String(i).padStart(2, "0")}`,
    });
    allUsers.push(u);
    return u;
  }

  // influencers
  console.log("⭐ Influencers (with portfolio photos)…");
  const influencers: Array<{ user: any; profile: any; def: C.InfluencerDef }> = [];
  for (const [i, d] of C.INFLUENCERS.entries()) {
    const avatar = await portrait(`${d.first} ${d.last}`);
    const user = await createUser(1, i + 1, { ...d, role: "influencer", headline: d.headline, bio: d.bio, interests: d.niches, avatar, username: d.handle.replace(/\./g, "_"), instagram: d.handle, status: d.status === "approved" ? "active" : "pending_verification" });
    const portfolio = [];
    const recentMedia = [];
    for (const [k, cat] of d.photos.entries()) {
      const url = await photo(cat, i + k, "portfolio");
      const niche = ["fashion", "lifestyle", "tech", "food", "travel", "fitness", "beauty", "gaming", "education", "entertainment", "business", "health", "sports", "music", "art"].includes(d.niches[0]) ? d.niches[0] : "other";
      portfolio.push({ url, type: "image", portfolioType: k === 0 ? "collaboration" : "post", caption: d.captions[k], title: d.captions[k].replace(/[^\p{L}\p{N}\s'?!-]/gu, "").trim().slice(0, 40), contentCategory: niche, contentStyle: pick(["casual", "aesthetic", "vibrant", "fun", "elegant"]), shortBio: d.headline, collabType: k === 0 ? "brand-collaboration" : "none", visibility: "public" });
      const reach = d.followers * (d.er / 100);
      recentMedia.push({ id: `demo_${d.handle}_${k}`, mediaType: "IMAGE", mediaUrl: url, thumbnailUrl: url, caption: d.captions[k], likeCount: Math.round(reach * (0.7 + rand() * 0.6)), commentsCount: Math.round(reach * 0.03 * (0.5 + rand())), timestamp: days(-(k * 4 + randInt(0, 3))) });
    }
    const female = d.gender === "female" ? randInt(58, 74) : randInt(28, 45);
    const profile = await make("Influencer", {
      userId: user._id, city: d.city, state: d.state, country: "India", bio: d.bio, niches: d.niches, languages: d.languages,
      platforms: {
        instagram: { handle: `@${d.handle}`, username: d.handle, fullName: `${d.first} ${d.last}`, profileBio: d.bio, followers: d.followers, following: randInt(180, 1400), posts: randInt(120, 1500), profilePic: avatar, isPrivate: false, isVerified: d.followers > 1000000, source: "api", lastFetchedAt: days(-1), verificationStatus: d.status === "approved" ? "verified" : "unverified", isInstagramVerified: d.status === "approved", instagramVerifiedAt: d.status === "approved" ? days(-randInt(20, 200)) : null, recentMedia, recentMediaFetchedAt: days(-1) },
        ...(d.yt ? { youtube: { handle: d.yt.handle, subscribers: d.yt.subs, engagementRate: d.yt.er } } : {}),
      },
      followers: d.followers + (d.yt?.subs || 0), engagementRate: d.er,
      insights: { topCountries: ["India", "United Arab Emirates", "United States"], genderSplit: { female, male: 100 - female - 1, other: 1 }, ageGroups: [{ range: "13-17", percent: 6 }, { range: "18-24", percent: 41 }, { range: "25-34", percent: 37 }, { range: "35-44", percent: 12 }, { range: "45+", percent: 4 }] },
      portfolio, shoutout: { price: d.shoutout.price, deliveryDays: d.shoutout.days, isEnabled: d.status === "approved", voiceMinPrice: d.shoutout.voice, videoMinPrice: d.shoutout.video, textMinPrice: d.shoutout.text },
      birthdayWishesEnabled: true, isApproved: d.status === "approved", status: d.status,
      earnings: { total: 0, pending: 0, available: 0 },
    });
    influencers.push({ user, profile, def: d });
  }

  // videographers
  console.log("🎥 Videographers…");
  const sampleVideo = await remoteMedia(C.SAMPLE_VIDEO_URL, "sample-reel.mp4", "videos");
  const sampleAudio = await remoteMedia(C.SAMPLE_AUDIO_URL, "sample-voice.mp3", "audio");
  const videographers: Array<{ user: any; profile: any; def: C.VideographerDef }> = [];
  for (const [i, d] of C.VIDEOGRAPHERS.entries()) {
    const user = await createUser(2, i + 1, { ...d, role: "videographer", headline: d.headline, bio: d.bio, interests: d.categories.map((c) => c.toLowerCase()), status: d.status === "approved" ? "active" : "pending_verification" });
    const portfolio = [];
    for (const [k, cat] of d.photos.entries()) {
      const thumb = await photo(cat, i * 2 + k, "portfolio");
      const isVideo = k % 2 === 0 && !!sampleVideo;
      portfolio.push({ url: isVideo ? sampleVideo : thumb, portfolioType: isVideo ? "video" : "post", title: [`${d.categories[0]} – showreel`, "Behind the scenes", "Client project", "Personal project"][k] || "Project", thumbnail: thumb, sourceType: "upload", category: d.categories[k % d.categories.length], durationSeconds: isVideo ? randInt(30, 180) : undefined, tags: [d.style, ...d.skills.slice(0, 2)], isFeatured: k === 0 });
    }
    const profile = await make("Videographer", {
      userId: user._id, city: d.city, state: d.state, country: "India", bio: d.bio, shortBio: d.headline.slice(0, 160), categories: d.categories,
      contentStrategies: ["Hook in first 2 seconds", "Story-first edits"], contentStyle: d.style, collabTypes: d.collabTypes, visibility: "public", portfolio,
      workExperience: [
        { title: d.studio, role: "Founder & Lead Filmmaker", years: d.years, startDate: new Date(2026 - d.years, 3, 1), organization: d.studio, description: d.bio },
        { title: "Assistant Cinematographer", role: "Camera Assistant", years: 2, startDate: new Date(2024 - d.years, 0, 1), endDate: new Date(2026 - d.years, 2, 1), organization: "Freelance", description: "Assisted on ad films and music videos." },
      ],
      equipments: d.gear.map((g) => ({ ...g, owned: true, notes: "Owned, insured" })),
      pricingPackages: d.packages.map((p) => ({ name: p.name, type: p.type, price: p.price, currency: "INR", description: p.description, deliverables: p.deliverables, revisionsIncluded: p.revisions, durationDays: p.days, durationHours: p.hours, addOns: p.addOns })),
      shoutout: { price: Math.round(d.packages[0].price / 10), deliveryDays: 5, isEnabled: d.status === "approved", voiceMinPrice: 1500, videoMinPrice: Math.round(d.packages[0].price / 10), textMinPrice: 800 },
      skills: d.skills, languages: d.languages, availability: { availableFrom: days(-30), availableTo: days(120), blockedDates: [days(9), days(10)], timezone: "Asia/Kolkata" },
      paymentConfig: { preferredGateway: "bank" }, status: d.status,
    });
    videographers.push({ user, profile, def: d });
  }

  // brands
  console.log("🏢 Brands (with logos)…");
  const brands: Record<string, { user: any; profile: any; def: C.BrandDef }> = {};
  for (const [i, d] of C.BRANDS.entries()) {
    const logo = await localFile(`logo-${d.slug}.png`, "logos");
    const website = `https://${d.slug.replace(/-/g, "")}.example.com`;
    const user = await createUser(3, i + 1, { first: d.contactFirst, last: d.contactLast, gender: d.gender, city: d.city, state: d.state, role: "brand", bio: d.bio, headline: d.headline, avatar: logo, username: d.slug.replace(/-/g, "_"), email: `hello@${d.slug.replace(/-/g, "")}.example.com`, website, status: d.status === "approved" ? "active" : "pending_verification" });
    const profile = await make("Brand", { userId: user._id, companyName: d.company, logo, website, industry: industries[d.industry]?._id, companyBio: d.bio, gstin: d.gstin, pan: d.gstin.slice(2, 12), city: d.city, state: d.state, country: "India", status: d.status });
    brands[d.slug] = { user, profile, def: d };
  }

  // general users
  console.log("🙋 General users…");
  const users: any[] = [];
  for (const [i, d] of C.USERS.entries()) users.push(await createUser(4, i + 1, { ...d, role: "general_user" }));

  // ---------------------------------------------------------------- wallets, rewards, referrals, subscriptions
  console.log("💰 Wallets, coins, referrals, subscriptions…");
  for (const u of allUsers) {
    await make("ReferralCode", { user: u._id, code: u.referralCode });
    const coins = randInt(20, 900);
    await make("RewardWallet", { user: u._id, balanceCoins: coins, spinCredits: randInt(0, 3), lifetimeEarned: coins + randInt(0, 400), lifetimeRedeemed: randInt(0, 200), lifetimeSpinEarned: randInt(10, 300), status: "active" });
    const txns = [];
    let bal = 0;
    for (let k = 0; k < randInt(2, 5); k++) {
      const c = pick([5, 10, 15, 25, 50, 100]);
      bal += c;
      txns.push({ user: u._id, type: "earn", source: "spin", coins: c, balanceAfter: bal, referenceId: `spin-${k}`, idempotencyKey: `demo:spin:${u._id}:${k}`, metadata: { segment: String(c) }, createdAt: days(-k * 2 - 1), updatedAt: days(-k * 2 - 1) });
    }
    await makeMany("RewardTransaction", txns);
    await make("RewardSpinState", { user: u._id, lastSpinDateKey: days(-1).toISOString().slice(0, 10), spinsUsedToday: 0, totalSpinsUsed: txns.length + randInt(0, 10), totalCoinsWon: bal, lastSpinAt: days(-1), lastPrizeCoins: txns[0]?.coins || 0, lastOutcome: "win" });
  }
  for (let k = 0; k < 6; k++) {
    const referrer = allUsers[k * 3];
    const referred = allUsers[k * 3 + 1];
    await make("ReferralEvent", { referrer: referrer._id, referred: referred._id, code: referrer.referralCode, bonusCoins: 100 });
    await M("User").updateOne({ _id: referred._id }, { $set: { referredBy: referrer.referralCode } });
  }
  for (const inf of influencers) {
    if (!inf.def.subscription) continue;
    const plan = plans[inf.def.subscription];
    const start = days(-randInt(3, 20));
    await make("UserSubscription", { userId: inf.user._id, planId: plan._id, startDate: start, endDate: new Date(start.getTime() + plan.durationDays * DAY), renewalDate: new Date(start.getTime() + plan.durationDays * DAY), status: "active", isActive: true, paymentMethod: "razorpay", paymentGateway: "razorpay", paymentId: demoId("pay"), orderId: demoId("order"), amountPaid: plan.price, currency: "INR", autoRenew: true, source: "app" });
  }

  // ---------------------------------------------------------------- bank details, KYC
  const kycDoc = await localFile("kyc-sample-document.png", "kyc");
  const banks = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra Bank"];
  const ifsc = ["HDFC0001234", "ICIC0004567", "SBIN0007890", "UTIB0001122", "KKBK0003344"];
  for (const [k, p] of [...influencers, ...videographers].entries()) {
    const b = k % banks.length;
    await M("User").updateOne({ _id: p.user._id }, { $set: { bankDetails: { bankName: banks[b], accountHolderName: `${p.def.first} ${p.def.last}`, accountNumber: `50100${String(100000 + k * 7919).slice(0, 6)}${String(k).padStart(4, "0")}`, ifscCode: ifsc[b], branchName: `${p.def.city} Main`, branchLocation: p.def.city, upiId: `${slugify(p.def.first)}${k}@okdemo` }, pan: `ABCDE${String(1000 + k)}F`, accountVerificationId: "Pan", accountVerificationDocument: kycDoc } });
  }
  for (const inf of influencers.slice(0, 8)) await make("Kyc", { userId: inf.user._id, ownerType: "influencer", documents: [{ type: "pan", url: kycDoc, verified: inf.def.status === "approved" }], status: inf.def.status === "approved" ? "approved" : "pending" });
  for (const b of Object.values(brands)) await make("Kyc", { userId: b.user._id, ownerType: "brand", documents: [{ type: "gst", url: kycDoc, verified: b.def.status === "approved" }, { type: "pan", url: kycDoc, verified: b.def.status === "approved" }], status: b.def.status === "approved" ? "approved" : "pending" });

  // ---------------------------------------------------------------- campaigns + applications + payments
  console.log("📣 Campaigns, applications, payments…");
  const pricing: any = await M("PlatformPricingSettings").findOne({ key: "global" }).lean();
  const gstPct = pricing?.gst?.percentage ?? 18;
  const feePct = pricing?.campaign?.feeValue ?? 10;
  const approvedInf = influencers.filter((x) => x.def.status === "approved");
  const approvedVid = videographers.filter((x) => x.def.status === "approved");
  const campaigns: any[] = [];
  const earnings = new Map<string, number>();

  for (const [ci, d] of C.CAMPAIGNS.entries()) {
    const brand = brands[d.brand];
    const start = days(d.startOffset);
    const end = new Date(start.getTime() + d.durationDays * DAY);
    const budget = d.perAcceptor * d.maxAcceptors;
    const platformFee = money((budget * feePct) / 100);
    const gstAmount = money((platformFee * gstPct) / 100);
    const total = money(budget + platformFee + gstAmount);
    const isLive = ["active", "completed"].includes(d.status);
    const paid = isLive && d.type !== "barter";
    const productImages = [];
    for (const [cat, idx] of d.product.photos) productImages.push(await photo(cat, idx, "products"));
    const payId = paid ? demoId("pay") : undefined;
    const campaign = await make("Campaign", {
      name: d.name, description: d.description, product: { name: d.product.name, price: d.product.price, images: productImages, description: d.product.description },
      coverImage: await photo(d.cover[0], d.cover[1], "campaigns"), gender: d.gender || "any", creatorId: brand.user._id, maxAcceptors: d.maxAcceptors,
      campaignCategoryId: d.category, targetUser: d.target, campaignType: d.type, startDate: start, endDate: end, deadlineDate: new Date(end.getTime() - 3 * DAY),
      audienceScope: d.scope, audienceLocations: d.locations || [], interests: d.interests, followerRange: d.followerRange, locationPreferences: d.locations || [],
      perAcceptorAmount: d.perAcceptor, budget, budgetType: d.budgetType,
      paymentDetails: { amount: total, currency: "INR", status: paid ? "paid" : d.type === "barter" && isLive ? "paid" : "unpaid", method: paid ? "razorpay" : undefined, transactionId: payId, gstPercentage: gstPct, gstAmount, breakdown: { baseAmount: budget, platformFee, gstPercentage: gstPct, gstAmount, tax: gstAmount, totalAmount: total, coinDiscountAmount: 0 } },
      commissionPaymentStatus: isLive ? "paid" : "pending", commissionPaymentPaidAt: isLive ? start : undefined,
      budgetPaymentStatus: paid ? "paid" : "pending", budgetPaymentPaidAt: paid ? start : undefined, budgetPaymentPending: !paid,
      deliverables: { reelsCount: d.deliverables?.reels || 0, storiesCount: d.deliverables?.stories || 0, postsCount: d.deliverables?.posts || 0, videosCount: d.deliverables?.videos || 0 },
      deliverableType: d.deliverableType, platforms: d.platforms || [], visibility: "public", directMessage: "allowed", status: d.status,
      ...(d.video ? { videographerExperience: d.video.experience, shootLocation: d.video.shootLocation, noOfShootDays: d.video.days, deliveredVideoType: d.video.delivered, videoDuration: d.video.duration, deliveredVideoDuration: d.video.duration, projectType: d.video.projectType, conceptBrief: d.video.brief, videoCategoryId: d.video.categories.map((n) => videoCats[n]?._id).filter(Boolean) } : {}),
      createdAt: new Date(start.getTime() - 2 * DAY),
    });
    campaigns.push(campaign);

    // payments for live paid campaigns
    if (paid) {
      const order = await make("CampaignPaymentOrder", { campaignId: campaign._id, creatorId: brand.user._id, paymentType: "budget", budgetForAcceptors: budget, totalAmount: total, adminCommissionType: "percentage", adminCommissionValue: feePct, adminCommissionAmount: platformFee, gstPercentage: gstPct, gstAmount, acceptorShareAmount: budget, currency: "INR", maxAcceptors: d.maxAcceptors, status: d.status === "completed" ? "distributed" : "received", orderDate: start, paymentReceivedDate: start, distributionDate: d.status === "completed" ? end : undefined });
      await make("Transaction", { transactionId: demoId("TXN"), type: "campaign_payment", source: "campaign", status: "completed", paymentStatus: "paid", userId: brand.user._id, campaignId: campaign._id, paymentOrderId: order._id, amount: total, currency: "INR", paymentMethod: "razorpay", razorpayOrderId: demoId("order"), razorpayPaymentId: payId, breakdown: { baseAmount: budget, platformFee, tax: gstAmount, discount: 0 }, recipientType: "admin", initiatedAt: start, completedAt: start, description: `Payment for campaign "${d.name}"` });
      (campaign as any)._order = order;
    }

    // applications / assignments
    if (!isLive) continue;
    const pool: any[] = d.target === "influencer" ? approvedInf : approvedVid;
    const preferred = pool.filter((p: any) => (d.target === "influencer" ? p.def.niches.some((n: string) => d.interests.includes(n)) : true));
    const applicants = [...preferred, ...pool.filter((p) => !preferred.includes(p))].slice(0, Math.min(pool.length, d.target === "influencer" ? randInt(3, 6) : 3));
    const acceptors: any[] = [];
    let acceptedCount = 0;
    for (const [k, a] of applicants.entries()) {
      const inviting = k === applicants.length - 1 && d.status === "active";
      let status: string | undefined;
      if (d.status === "completed") status = k < d.maxAcceptors ? "paid" : "rejected";
      else status = inviting ? "invited" : [ "approved", "submitted", "in_progress", "accepted", undefined, "rejected" ][k] as any;
      if (acceptedCount >= d.maxAcceptors && status && !["rejected", "invited"].includes(status)) status = undefined;
      const accepted = !!status && !["invited", "rejected"].includes(status);
      if (accepted) acceptedCount++;
      const submitted = ["submitted", "approved", "paid"].includes(status || "");
      const files = submitted ? [d.target === "videographer" && sampleVideo ? sampleVideo : await photo(d.cover[0], d.cover[1] + k + 1, "submissions")] : [];
      const appliedAt = new Date(start.getTime() + (k + 1) * 0.5 * DAY);
      const assignment = await make("CampaignAssignment", {
        campaign: campaign._id, acceptorId: a.profile._id, acceptorRole: d.target, assigneeType: d.target,
        ...(d.target === "influencer" ? { influencer: a.profile._id } : { videographer: a.profile._id }),
        deliverables: Object.entries(d.deliverables || { videos: 1 }).map(([type, count]) => ({ type, count })),
        agreedFee: d.perAcceptor, commissionRate: feePct, escrowReleased: status === "paid", status,
        ...(submitted ? { submission: { files, links: d.target === "influencer" ? [`https://www.instagram.com/${a.def.handle}/`] : [], type: "edited", notes: "Final version attached 🙌 Let me know if you need any changes!", status: status === "submitted" ? "pending" : "approved", submittedAt: days(d.startOffset + 6 + k), reviewedAt: status !== "submitted" ? days(d.startOffset + 7 + k) : undefined, reviewerNote: status !== "submitted" ? "Looks great, approved ✅" : undefined }, submittedAt: days(d.startOffset + 6 + k), contentDeliveredAt: days(d.startOffset + 6 + k) } : {}),
        ...(["approved", "paid"].includes(status || "") ? { contentApprovedAt: days(d.startOffset + 7 + k), contentApprovedBy: brand.user._id, contentApprovalNotes: "Approved – thank you!", acceptorApproval: "approved", creatorApproval: "approved", reviewStatus: "approved" } : {}),
        createdAt: appliedAt,
      });
      acceptors.push({ acceptorId: a.profile._id, acceptorRole: d.target, acceptorName: `${a.def.first} ${a.def.last}`, acceptorProfileImage: a.user.avatar, invitationType: inviting ? "invited" : "applied", acceptanceStatus: status === "rejected" ? "rejected" : status === "paid" ? "completed" : accepted ? "accepted" : "pending", appliedAt, acceptedAt: accepted ? new Date(appliedAt.getTime() + DAY) : undefined });

      // shipment for barter / hybrid
      if (accepted && d.type !== "paid" && d.target === "influencer") {
        await make("Shipping", { assignment: assignment._id, campaign: campaign._id, influencer: a.profile._id, provider: "shiprocket", awb: `DEMO${randInt(10000000, 99999999)}`, trackingId: `SR${randInt(1000000, 9999999)}`, status: submitted ? "delivered" : "in_transit", address: { name: `${a.def.first} ${a.def.last}`, phone: a.user.mobile, address: `Flat ${randInt(101, 904)}, Demo Residency`, city: a.def.city, state: a.def.state, pincode: String(randInt(110001, 700099)) } });
      }
      // payouts for approved/paid work
      if (["approved", "paid"].includes(status || "") && d.perAcceptor > 0) {
        const order = (campaign as any)._order;
        if (order) await make("CampaignPaymentTransaction", { paymentOrderId: order._id, campaignId: campaign._id, transactionType: "acceptor_payment", recipientId: a.profile._id, recipientType: "acceptor", amount: d.perAcceptor, currency: "INR", status: status === "paid" ? "completed" : "pending", processedAt: status === "paid" ? end : undefined, paymentMethod: "wallet", creatorId: brand.user._id, acceptorId: a.user._id, deliveryApprovedAt: days(d.startOffset + 7 + k) });
        const key = String(a.user._id);
        earnings.set(key, (earnings.get(key) || 0) + d.perAcceptor);
      }
    }
    await M("Campaign").updateOne({ _id: campaign._id }, { $set: { acceptors, totalAcceptorsCount: acceptors.length, approvedAcceptorsCount: acceptedCount, ...(d.status === "completed" ? { finalApprovedAt: end, finalApprovalNotes: "All deliverables received. Great work everyone! 🎉" } : {}) } });
  }

  // creator wallets + earnings + payout requests
  for (const p of [...influencers, ...videographers]) {
    const earned = earnings.get(String(p.user._id)) || 0;
    const extra = p.def.status === "approved" ? randInt(2, 12) * 1000 : 0;
    const total = earned + extra;
    const withdrawn = Math.round(total * 0.4 / 100) * 100;
    const txns = [];
    if (extra) txns.push({ type: "credit", source: "shoutout", amount: extra, currency: "INR", meta: { note: "Shoutout earnings" }, createdAt: days(-25) });
    if (earned) txns.push({ type: "credit", source: "campaign", amount: earned, currency: "INR", meta: { note: "Campaign payouts" }, createdAt: days(-6) });
    if (withdrawn) txns.push({ type: "debit", source: "withdrawal", amount: withdrawn, currency: "INR", meta: { note: "Bank withdrawal" }, createdAt: days(-3) });
    await make("Wallet", { userId: p.user._id, balance: total - withdrawn, coins: randInt(0, 500), transactions: txns });
    const earningsField = p.user.role === "influencer" ? { "earnings.total": total, "earnings.pending": Math.round(total * 0.15), "earnings.available": total - withdrawn } : { "earnings.total": total, "earnings.pending": Math.round(total * 0.15), "earnings.released": total - Math.round(total * 0.15) };
    await M(p.user.role === "influencer" ? "Influencer" : "Videographer").updateOne({ _id: p.profile._id }, { $set: earningsField });
    if (withdrawn) {
      await make("Transaction", { transactionId: demoId("TXN"), type: "wallet_debit", source: "wallet", status: "completed", paymentStatus: "paid", userId: p.user._id, amount: withdrawn, currency: "INR", paymentMethod: "bank_transfer", referenceNumber: `UTR${randInt(100000000, 999999999)}`, completedAt: days(-3), description: "Withdrawal to bank account" });
    }
  }
  const payoutStatuses = ["pending", "approved", "completed", "rejected", "in_progress"] as const;
  for (const [k, p] of [...influencers.slice(0, 4), videographers[0]].entries()) {
    const st = payoutStatuses[k];
    await make("PayoutRequest", { userId: p.user._id, amount: [3500, 8000, 12000, 25000, 5000][k], currency: "INR", status: st, method: "bank", destination: `${["HDFC", "ICICI", "SBI", "Axis", "Kotak"][k]} ••••${String(4321 + k * 111).slice(-4)}`, notes: st === "rejected" ? "Bank account name mismatch – please update KYC" : undefined, processedAt: ["approved", "completed", "rejected"].includes(st) ? days(-1) : undefined, paymentReference: st === "completed" ? `UTR${randInt(100000000, 999999999)}` : undefined, processedBy: ["approved", "completed", "rejected"].includes(st) ? admin?._id : undefined, createdAt: days(-k - 2) });
  }

  // ---------------------------------------------------------------- shoutouts
  console.log("🎉 Shoutouts…");
  for (const s of C.CELEBRITY_SHOUTOUTS) {
    const user = users[s.user];
    const inf = influencers[s.influencer];
    const delivered = s.status === "completed";
    const breakdown = { baseAmount: s.budget, platformFee: money(s.budget * 0.1), gstAmount: money(s.budget * 0.1 * gstPct / 100) };
    const shout = await make("Shoutout", {
      creatorId: user._id, creatorRole: "user", shoutoutType: "celebrity", targetUserType: "influencer", name: s.name, mode: s.mode, message: s.message,
      // celebrity shoutouts point at the creator PROFILE id (same as ShoutoutService.createShoutout)
      shoutoutForId: inf.profile._id, occasion: s.occasion, tone: s.tone, wishTypes: [s.delivered === "voice" ? "voice" : "video"], budget: s.budget, deliveryDate: days(s.deliveryOffset),
      ...(["recording", "completed"].includes(s.status) && sampleVideo ? { videoUrl: s.delivered === "voice" && sampleAudio ? sampleAudio : sampleVideo } : {}),
      status: s.status, creatorApproval: delivered ? "approved" : "pending", acceptorApproval: ["accepted", "recording", "completed"].includes(s.status) ? "approved" : "pending",
      paymentStatus: s.paid ? "paid" : "pending", paymentDetails: s.paid ? { orderId: demoId("order"), paymentId: demoId("pay"), amount: money(breakdown.baseAmount + breakdown.platformFee + breakdown.gstAmount), currency: "INR", breakdown } : undefined,
      commissionPaymentStatus: s.paid ? "paid" : "pending", budgetPaymentStatus: s.paid ? "paid" : "pending", budgetPaymentPending: !s.paid,
      createdAt: days(s.deliveryOffset - 6),
    });
    if (s.paid) await make("Transaction", { transactionId: demoId("TXN"), type: "shoutout_payment", source: "shoutout", status: "completed", paymentStatus: "paid", userId: user._id, relatedUserId: inf.user._id, shoutoutId: shout._id, amount: s.budget, currency: "INR", paymentMethod: pick(["upi", "card", "razorpay"]), razorpayPaymentId: demoId("pay"), breakdown: { baseAmount: s.budget, platformFee: breakdown.platformFee, tax: breakdown.gstAmount }, recipientId: inf.user._id, recipientType: "influencer", initiatedAt: days(s.deliveryOffset - 6), completedAt: days(s.deliveryOffset - 6), description: `Shoutout: ${s.name}` });
  }
  for (const g of C.GENERAL_SHOUTOUTS) {
    const brand = brands[g.creator];
    const done = g.status === "completed";
    const shout = await make("Shoutout", {
      creatorId: brand.user._id, creatorRole: "brand", shoutoutType: "general", targetUserType: g.target, name: g.name, mode: g.mode, message: g.message,
      eventType: g.eventType, eventTypes: g.eventType ? [g.eventType] : [], location: g.location, contactNumber: brand.user.mobile, referenceImage: await photo(g.photo[0], g.photo[1], "shoutouts"),
      tone: g.tone, budget: g.budget, deliveryDate: days(g.deliveryOffset), status: done ? "completed" : "pending", creatorApproval: done ? "approved" : "pending", acceptorApproval: done ? "approved" : "pending",
      paymentStatus: "paid", commissionPaymentStatus: "paid", budgetPaymentStatus: "paid", budgetPaymentPending: false, createdAt: days(g.deliveryOffset - 8),
    });
    const pool: any[] = g.target === "videographer" ? approvedVid : approvedInf;
    const apps = [];
    for (const [k, a] of pool.slice(0, done ? 2 : 3).entries()) {
      apps.push(await make("ShoutoutApplication", { shoutoutId: shout._id, applicantId: a.user._id, applicantRole: g.target, applicationType: "applied", status: done ? (k === 0 ? "completed" : "rejected") : "pending", acceptedAt: done && k === 0 ? days(g.deliveryOffset - 6) : undefined, videoUrl: done && k === 0 ? sampleVideo || undefined : undefined, submissionDate: done && k === 0 ? days(g.deliveryOffset - 1) : undefined, paymentStatus: done && k === 0 ? "paid" : "pending" }));
    }
    await M("Shoutout").updateOne({ _id: shout._id }, { $set: { applications: apps.map((x) => x._id) } });
  }

  // ---------------------------------------------------------------- chats
  console.log("💬 Chats…");
  const resolve = (ref: string) => {
    const [kind, key] = ref.split(":");
    if (kind === "brand") return brands[key].user;
    if (kind === "inf") return influencers[Number(key)].user;
    if (kind === "vid") return videographers[Number(key)].user;
    return users[Number(key)];
  };
  for (const [ci, chat] of C.CHATS.entries()) {
    const a = resolve(chat.a);
    const b = resolve(chat.b);
    const startAt = days(-(ci + 2), -6);
    let t = startAt.getTime();
    const msgs = chat.messages.map(([who, text], k) => {
      t += randInt(2, 75) * 60 * 1000; // strictly increasing, so the last message really is the latest
      const at = new Date(t);
      const last = k >= chat.messages.length - 2;
      return { sender: who === 0 ? a._id : b._id, receiver: who === 0 ? b._id : a._id, text: encryptChatPayload({ text, messageType: "text", attachments: [], metadata: { clientMessageId: crypto.randomUUID() } }), status: last && ci % 3 === 0 ? "delivered" : "read", readAt: last && ci % 3 === 0 ? null : new Date(at.getTime() + 5 * 60 * 1000), createdAt: at, updatedAt: at };
    });
    await makeMany("Message", msgs);
  }

  // ---------------------------------------------------------------- notifications
  console.log("🔔 Notifications…");
  const ref = (u: any) => ({ user: u._id, model: "User", role: u.role });
  const sys = (u: any) => adminRef || ref(u);
  const notes: any[] = [];
  const note = (to: any, from: any, type: string, title: string, message: string, ago: number, read: boolean, related?: { entity: string; ref: any }) =>
    notes.push({ type, title, message, status: read ? "read" : "unread", from, to: ref(to), related, readAt: read ? days(-ago + 0.1) : undefined, createdAt: days(-ago), updatedAt: days(-ago) });
  for (const u of allUsers) note(u, sys(u), "account_created", "Welcome to CollabSkool 🎉", "Your account is ready. Complete your profile to get discovered by brands and creators.", 30, true);
  for (const c of campaigns) {
    const brand = Object.values(brands).find((b) => String(b.user._id) === String(c.creatorId))!;
    const asg = await M("CampaignAssignment").find({ campaign: c._id }).lean();
    for (const a of asg as any[]) {
      const p = [...influencers, ...videographers].find((x) => String(x.profile._id) === String(a.acceptorId))!;
      if (a.status === "invited") note(p.user, ref(brand.user), "campaign_invitation", `${brand.def.company} invited you 💌`, `You've been invited to "${c.name}". Tap to view details and respond.`, 1, false, { entity: "Campaign", ref: c._id });
      else note(brand.user, ref(p.user), "campaign_application", "New application received", `${p.def.first} ${p.def.last} applied to "${c.name}".`, 3, Math.random() > 0.4, { entity: "Campaign", ref: c._id });
      if (["accepted", "in_progress", "submitted", "approved", "paid"].includes(a.status)) note(p.user, ref(brand.user), "campaign_application_status", "Application accepted ✅", `${brand.def.company} accepted your application for "${c.name}". Let's create! 🚀`, 2, true, { entity: "Campaign", ref: c._id });
      if (a.status === "rejected") note(p.user, ref(brand.user), "campaign_application_status", "Application update", `${brand.def.company} has gone ahead with other creators for "${c.name}". Keep applying!`, 2, true, { entity: "Campaign", ref: c._id });
      if (["approved", "paid"].includes(a.status)) note(p.user, ref(brand.user), "campaign_updated", "Content approved 🎉", `Your content for "${c.name}" was approved. Payment will be credited to your wallet.`, 1, false, { entity: "Campaign", ref: c._id });
    }
  }
  for (const s of await M("Shoutout").find({ _id: { $in: created.Shoutout } }).lean() as any[]) {
    const creator = allUsers.find((u) => String(u._id) === String(s.creatorId));
    if (s.shoutoutForId) {
      const targetProfile = [...influencers, ...videographers].find((x) => String(x.profile._id) === String(s.shoutoutForId));
      if (!targetProfile) continue;
      const target = targetProfile.user;
      note(target, ref(creator), "shoutout_created", "New shoutout request 🎤", `${creator.firstName} requested: "${s.name}"`, 4, s.status !== "pending", { entity: "Shoutout", ref: s._id });
      if (s.status === "completed") note(creator, ref(target), "shoutout_status_update", "Your shoutout is ready! 🎁", `${target.firstName} delivered "${s.name}". Tap to watch it now.`, 1, false, { entity: "Shoutout", ref: s._id });
    }
  }
  for (const u of allUsers.filter((x) => ["influencer", "videographer"].includes(x.role))) note(u, sys(u), "system_alert", "Daily spin is live 🎡", "Spin the wheel today and win up to 100 coins!", 0.2, false);
  await makeMany("Notification", notes);

  // ---------------------------------------------------------------- support
  console.log("🛟 Support agents & tickets…");
  const role: any = await M("Role").findOne().lean();
  const agents: any[] = [];
  if (role) {
    for (const [k, a] of C.AGENTS.entries()) {
      const existing = await M("Agent").findOne({ email: `${slugify(a.name).replace(/-/g, ".")}@example.com` });
      agents.push(existing || (await make("Agent", { name: a.name, role: role._id, email: `${slugify(a.name).replace(/-/g, ".")}@example.com`, mobile: mobile(5, k + 1), password: DEMO_PASSWORD, department: a.department, profilePictureUrl: await portrait(a.name), bio: `${a.department} specialist`, location: "Hyderabad", availability: true, activeTickets: randInt(2, 9), resolvedTickets: randInt(40, 300), skills: a.skills })));
    }
  }
  for (const [k, t] of C.TICKETS.entries()) {
    const requester = resolve(t.by);
    const agent = agents[k % Math.max(agents.length, 1)];
    const interactions = agent ? [
      { initiator: requester._id, receiver: agent._id, initiatorType: "User", receiverType: "Agent", action: "commented", content: t.description, timestamp: days(-k - 2), createdAt: days(-k - 2) },
      ...(t.status !== "open" ? [{ initiator: agent._id, receiver: requester._id, initiatorType: "Agent", receiverType: "User", action: "commented", content: `Hi ${requester.firstName}, thanks for reaching out! We're looking into this and will update you shortly 🙏`, timestamp: days(-k - 1.5), createdAt: days(-k - 1.5) }] : []),
      ...(["resolved", "closed"].includes(t.status) ? [{ initiator: agent._id, receiver: requester._id, initiatorType: "Agent", receiverType: "User", action: "resolved", content: "This has been resolved. Please reopen the ticket if you need anything else.", timestamp: days(-k - 1), createdAt: days(-k - 1) }] : []),
    ] : [];
    await make("Ticket", { title: t.title, description: t.description, requester: requester._id, assignee: agent?._id, priority: t.priority, status: t.status, tags: t.tags, dueDate: days(3 - k), resolutionDate: ["resolved", "closed"].includes(t.status) ? days(-k - 1) : undefined, interactions, createdAt: days(-k - 2) });
  }

  // ---------------------------------------------------------------- CMS: banners, offers, blogs, FAQs, policies
  console.log("📰 Banners, offers, blogs, FAQs, policies…");
  for (const b of C.BANNERS) await make("Banner", { title: b.title, description: b.description, image: await photo(b.photo[0], b.photo[1], "banners"), type: "homepage", buttonText: b.buttonText, linkUrl: "", priority: b.priority, status: "active" });
  for (const o of C.OFFERS) await make("Offer", { title: o.title, description: o.description, image: await photo(o.photo[0], o.photo[1], "offers"), type: o.type, startDate: days(-5), endDate: days(25), isActive: true });
  const blogCats = [];
  for (const bc of C.BLOG_CATEGORIES) {
    const slug = slugify(bc.name);
    blogCats.push((await M("BlogCategory").findOne({ slug })) || (await make("BlogCategory", { name: bc.name, slug, description: bc.description, isActive: true })));
  }
  for (const [k, b] of C.BLOGS.entries()) {
    const slug = slugify(b.title);
    if (await M("Blog").findOne({ slug })) continue;
    await make("Blog", { title: b.title, slug, summary: b.summary, content: b.content, featureImage: await photo(b.photo[0], b.photo[1], "blogs"), category: blogCats[b.category]._id, tags: b.tags, isPublished: true, publishedAt: days(-(k * 6 + 2)), createdAt: days(-(k * 6 + 2)) });
  }
  const faqCats = [];
  for (const fc of C.FAQ_CATEGORIES) faqCats.push((await M("FaqCategory").findOne({ name: fc.name })) || (await make("FaqCategory", fc)));
  for (const f of C.FAQS) if (!(await M("Faq").findOne({ question: f.q }))) await make("Faq", { question: f.q, answer: f.a, category: faqCats[f.cat]._id, visibilityFor: f.for, isActive: true });
  const policies: Array<[string, string, string, any]> = [
    ["PrivacyPolicy", "Privacy Policy", "privacy-policy.html", {}],
    ["TermsAndConditions", "Terms & Conditions", "terms-and-conditions.html", {}],
    ["RefundPolicy", "Refund & Cancellation", "refund-policy.html", { cancellationContent: "Shoutouts can be cancelled for a full refund until the creator accepts them. Campaign fees are refundable if no creator is accepted." }],
  ];
  for (const [model, title, file, extra] of policies) {
    if (await M(model).findOne({ isActive: true })) continue;
    const content = policyText(file);
    if (content) await make(model, { title, content, status: "ACTIVE", isActive: true, seo: { metaTitle: `${title} | CollabSkool`, metaDescription: `${title} for the CollabSkool app and website.` }, ...extra });
  }

  const count = (m: string) => created[m]?.length || 0;
  console.log(`
✅ Demo data ready!
   Users: ${count("User")} (influencers ${influencers.length}, videographers ${videographers.length}, brands ${Object.keys(brands).length}, users ${users.length})
   Campaigns: ${count("Campaign")}  |  Applications: ${count("CampaignAssignment")}  |  Shoutouts: ${count("Shoutout")}
   Chats: ${count("Message")} messages  |  Notifications: ${count("Notification")}  |  Transactions: ${count("Transaction")}
   Uploaded files: ${uploadedFiles.length}

🔑 Log in to any demo account with its mobile number + TEST_LOGIN_OTP (no SMS is sent):
   Influencer   ${influencers[0].user.mobile}  (${influencers[0].def.first} ${influencers[0].def.last})
   Videographer ${videographers[0].user.mobile}  (${videographers[0].def.first} ${videographers[0].def.last})
   Brand        ${brands["saanjh-ethnics"].user.mobile}  (${brands["saanjh-ethnics"].def.company})
   User         ${users[1].mobile}  (${users[1].firstName} ${users[1].lastName})
   Full list: npm run seed:demo:accounts
`);
}

async function listAccounts() {
  const rec = await RecordModel.findOne({ model: "User" }).lean() as any;
  const ids = (await RecordModel.find({ model: "User" }).lean()).flatMap((r: any) => r.ids);
  if (!rec) { console.log("No demo accounts. Run npm run seed:demo first."); return; }
  const list = await M("User").find({ _id: { $in: ids } }).select("firstName lastName role mobile status").sort({ role: 1, mobile: 1 }).lean();
  console.table(list.map((u: any) => ({ role: u.role, mobile: u.mobile, name: `${u.firstName} ${u.lastName}`, status: u.status })));
}

async function main() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  try {
    if (process.argv.includes("--accounts")) return await listAccounts();
    await cleanDemoData();
    if (!process.argv.includes("--clean")) {
      try {
        await seedAll();
      } finally {
        // always record what was created, so a failed run can still be cleaned up
        if (Object.keys(created).length || uploadedFiles.length) await saveManifest();
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((e) => {
  console.error("❌ Demo seed failed:", e?.message || e);
  if (e?.errors) for (const [k, v] of Object.entries<any>(e.errors)) console.error(`   • ${k}: ${v?.message}`);
  process.exit(1);
});
