import mongoose from "mongoose";
import { config } from "../config/config";
import {
  User,
  UserRole,
  UserStatus,
  Gender,
} from "../modals/user.model";
import Influencer from "../modals/influencer.model";
import Videographer from "../modals/videographer.model";
import Brand from "../modals/brand.model";

const SEED_EMAIL_PREFIX = /^seed\.marketplace\./i;
const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || "";
if (!DEFAULT_PASSWORD) throw new Error("Set SEED_DEFAULT_PASSWORD in backend/.env");
const UserModel = User as any;
const InfluencerModel = Influencer as any;
const VideographerModel = Videographer as any;
const BrandModel = Brand as any;

type SeedUserBase = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  mobile: string;
  city: string;
  state: string;
  country: string;
  avatar: string;
  headline: string;
  bio: string;
};

type InfluencerSeed = SeedUserBase & {
  interests: string[];
  followers: number;
  engagementRate: number;
  instagramHandle: string;
  youtubeHandle: string;
  niches: string[];
  platforms: {
    instagram: {
      handle: string;
      followers: number;
      engagementRate: number;
    };
    youtube: {
      handle: string;
      subscribers: number;
      engagementRate: number;
    };
  };
  shoutoutPrice: number;
  deliveryDays: number;
  voiceMinPrice?: number;
  videoMinPrice?: number;
  textMinPrice?: number;
  portfolio: Array<{
    url: string;
    type: "image" | "video";
    caption: string;
    title: string;
    contentCategory: string;
    contentStyle: string;
    shortBio: string;
    collabType: string;
    visibility: "public";
  }>;
};

type VideographerSeed = SeedUserBase & {
  categories: string[];
  skills: string[];
  languages: string[];
  contentStyle: string;
  collabTypes: string[];
  shoutoutPrice?: number;
  deliveryDays?: number;
  voiceMinPrice?: number;
  videoMinPrice?: number;
  textMinPrice?: number;
  pricingPackages: Array<{
    name: string;
    type: "hourly" | "daily" | "project";
    price: number;
    currency: string;
    description: string;
    deliverables: string[];
    revisionsIncluded: number;
    durationHours?: number;
    durationDays?: number;
    addOns: string[];
  }>;
  equipments: Array<{
    category: "camera" | "lens" | "drone" | "lighting" | "audio" | "accessory" | "other";
    name: string;
    brand: string;
    model: string;
    owned: boolean;
    notes: string;
  }>;
  portfolio: Array<{
    url: string;
    title: string;
    thumbnail: string;
    sourceType: "link";
    category: string;
    durationSeconds: number;
    tags: string[];
    isFeatured: boolean;
  }>;
};

type BrandSeed = SeedUserBase & {
  companyName: string;
  website: string;
  logo: string;
  companyBio: string;
};

const defaultNotifications = {
  sms: true,
  push: true,
  email: true,
  frequency: "immediate" as const,
};

function buildInfluencerShoutout(seed: InfluencerSeed) {
  return {
    price: seed.shoutoutPrice,
    deliveryDays: seed.deliveryDays,
    isEnabled: true,
    voiceMinPrice: seed.voiceMinPrice ?? seed.shoutoutPrice,
    videoMinPrice: seed.videoMinPrice ?? seed.shoutoutPrice,
    textMinPrice: seed.textMinPrice ?? seed.shoutoutPrice,
  };
}

function buildVideographerShoutout(seed: VideographerSeed) {
  const firstPackage = seed.pricingPackages[0];
  const basePrice = seed.shoutoutPrice ?? firstPackage?.price ?? 0;
  const deliveryDays = seed.deliveryDays ?? firstPackage?.durationDays ?? 0;

  return {
    price: basePrice,
    deliveryDays,
    isEnabled: true,
    voiceMinPrice: seed.voiceMinPrice ?? basePrice,
    videoMinPrice:
      seed.videoMinPrice ?? Math.max(basePrice, Math.round(basePrice * 1.25)),
    textMinPrice:
      seed.textMinPrice ?? Math.max(0, Math.round(basePrice * 0.7)),
  };
}

const influencerSeeds: InfluencerSeed[] = [
  {
    firstName: "Aanya",
    lastName: "Verma",
    username: "aanya.verma",
    email: "seed.marketplace.aanya@collab.com",
    mobile: "9000001001",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "Fashion and lifestyle creator",
    bio: "Bright, polished lifestyle stories with a premium brand-safe aesthetic.",
    interests: ["fashion", "beauty", "travel"],
    followers: 1245000,
    engagementRate: 4.8,
    instagramHandle: "@aanya.verma",
    youtubeHandle: "@aanyacreates",
    niches: ["fashion", "beauty", "travel"],
    platforms: {
      instagram: { handle: "@aanya.verma", followers: 840000, engagementRate: 5.2 },
      youtube: { handle: "@aanyacreates", subscribers: 420000, engagementRate: 4.1 },
    },
    shoutoutPrice: 18000,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/image4.jpg",
        type: "image",
        caption: "Luxury street style for a premium launch.",
        title: "Fashion launch edit",
        contentCategory: "fashion",
        contentStyle: "elegant",
        shortBio: "Launch visuals for premium fashion labels.",
        collabType: "product-launch",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Arjun",
    lastName: "Sethi",
    username: "arjun.sethi",
    email: "seed.marketplace.arjun@collab.com",
    mobile: "9000001002",
    city: "Delhi",
    state: "Delhi",
    country: "India",
    avatar: "public/images/image.png",
    headline: "Tech reviewer and gadget storyteller",
    bio: "Clear, high-retention tech reviews with crisp demo-first storytelling.",
    interests: ["tech", "gaming", "education"],
    followers: 982000,
    engagementRate: 5.4,
    instagramHandle: "@arjun.tech",
    youtubeHandle: "@arjuntech",
    niches: ["tech", "gaming", "education"],
    platforms: {
      instagram: { handle: "@arjun.tech", followers: 410000, engagementRate: 4.7 },
      youtube: { handle: "@arjuntech", subscribers: 620000, engagementRate: 5.6 },
    },
    shoutoutPrice: 15000,
    deliveryDays: 3,
    portfolio: [
      {
        url: "public/images/phone2.png",
        type: "video",
        caption: "Hands-on product demo with feature breakdown.",
        title: "Tech demo reel",
        contentCategory: "tech",
        contentStyle: "professional",
        shortBio: "Product demos built for conversion.",
        collabType: "product-review",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Meera",
    lastName: "Iyer",
    username: "meera.iyer",
    email: "seed.marketplace.meera@collab.com",
    mobile: "9000001003",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    avatar: "public/images/gift.png",
    headline: "Food, travel and clean visuals",
    bio: "Warm creator energy with polished travel diaries and food-first storytelling.",
    interests: ["food", "travel", "lifestyle"],
    followers: 764000,
    engagementRate: 6.1,
    instagramHandle: "@meera.iyer",
    youtubeHandle: "@meeraonmove",
    niches: ["food", "travel", "lifestyle"],
    platforms: {
      instagram: { handle: "@meera.iyer", followers: 520000, engagementRate: 5.9 },
      youtube: { handle: "@meeraonmove", subscribers: 240000, engagementRate: 6.4 },
    },
    shoutoutPrice: 12000,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/phone.png",
        type: "image",
        caption: "Cafe guide with immersive travel frames.",
        title: "Destination story",
        contentCategory: "travel",
        contentStyle: "aesthetic",
        shortBio: "Food and travel stories that feel cinematic.",
        collabType: "sponsored-content",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Kabir",
    lastName: "Nair",
    username: "kabir.nair",
    email: "seed.marketplace.kabir@collab.com",
    mobile: "9000001004",
    city: "Kochi",
    state: "Kerala",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "Fitness and wellness educator",
    bio: "High-trust wellness content with repeatable habits and strong saves.",
    interests: ["fitness", "health", "sports"],
    followers: 1132000,
    engagementRate: 4.5,
    instagramHandle: "@kabir.moves",
    youtubeHandle: "@kabirfitness",
    niches: ["fitness", "health", "sports"],
    platforms: {
      instagram: { handle: "@kabir.moves", followers: 690000, engagementRate: 4.9 },
      youtube: { handle: "@kabirfitness", subscribers: 330000, engagementRate: 4.2 },
    },
    shoutoutPrice: 20000,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/payments.png",
        type: "video",
        caption: "90-second workout routine for a wellness brand.",
        title: "Fitness campaign",
        contentCategory: "fitness",
        contentStyle: "cinematic",
        shortBio: "Action-led fitness storytelling.",
        collabType: "campaign",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Sana",
    lastName: "Khan",
    username: "sana.khan",
    email: "seed.marketplace.sana@collab.com",
    mobile: "9000001005",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    avatar: "public/images/image4.jpg",
    headline: "Beauty, makeup and short-form trends",
    bio: "Modern beauty creator with polished tutorials and brand-ready delivery.",
    interests: ["beauty", "fashion", "lifestyle"],
    followers: 1550000,
    engagementRate: 5.7,
    instagramHandle: "@sana.khan",
    youtubeHandle: "@sanabeauty",
    niches: ["beauty", "fashion", "lifestyle"],
    platforms: {
      instagram: { handle: "@sana.khan", followers: 980000, engagementRate: 5.5 },
      youtube: { handle: "@sanabeauty", subscribers: 360000, engagementRate: 5.9 },
    },
    shoutoutPrice: 25000,
    deliveryDays: 1,
    portfolio: [
      {
        url: "public/images/verified.png",
        type: "image",
        caption: "Beauty close-up with product callouts.",
        title: "Beauty spotlight",
        contentCategory: "beauty",
        contentStyle: "vibrant",
        shortBio: "Clean beauty content with high conversion energy.",
        collabType: "testimonial",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Rohan",
    lastName: "Malhotra",
    username: "rohan.malhotra",
    email: "seed.marketplace.rohan@collab.com",
    mobile: "9000001006",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    avatar: "public/images/image.png",
    headline: "Entertainment and meme creator",
    bio: "Fast-paced entertainment content with shareable punchy storytelling.",
    interests: ["entertainment", "gaming", "music"],
    followers: 2015000,
    engagementRate: 7.2,
    instagramHandle: "@rohan.vibes",
    youtubeHandle: "@rohanhits",
    niches: ["entertainment", "gaming", "music"],
    platforms: {
      instagram: { handle: "@rohan.vibes", followers: 1140000, engagementRate: 6.9 },
      youtube: { handle: "@rohanhits", subscribers: 510000, engagementRate: 6.6 },
    },
    shoutoutPrice: 22000,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/wallet.png",
        type: "video",
        caption: "Comedy-led product placement with punchy hook.",
        title: "Entertainment reel",
        contentCategory: "entertainment",
        contentStyle: "fun",
        shortBio: "High-energy videos that get shared.",
        collabType: "campaign",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Ishita",
    lastName: "Bansal",
    username: "ishita.bansal",
    email: "seed.marketplace.ishita@collab.com",
    mobile: "9000001007",
    city: "Jaipur",
    state: "Rajasthan",
    country: "India",
    avatar: "public/images/about/phone-about.png",
    headline: "Business and entrepreneurship creator",
    bio: "Useful, practical business education content with clear takeaways.",
    interests: ["business", "education", "lifestyle"],
    followers: 680000,
    engagementRate: 4.3,
    instagramHandle: "@ishita.builds",
    youtubeHandle: "@ishitabusiness",
    niches: ["business", "education", "lifestyle"],
    platforms: {
      instagram: { handle: "@ishita.builds", followers: 260000, engagementRate: 4.0 },
      youtube: { handle: "@ishitabusiness", subscribers: 210000, engagementRate: 4.8 },
    },
    shoutoutPrice: 14000,
    deliveryDays: 3,
    portfolio: [
      {
        url: "public/images/about/phone-about.png",
        type: "image",
        caption: "Founder-style educational carousel.",
        title: "Business insights",
        contentCategory: "business",
        contentStyle: "professional",
        shortBio: "Practical creator for brand education.",
        collabType: "tutorial",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Dev",
    lastName: "Chopra",
    username: "dev.chopra",
    email: "seed.marketplace.dev@collab.com",
    mobile: "9000001008",
    city: "Chandigarh",
    state: "Punjab",
    country: "India",
    avatar: "public/images/phone2.png",
    headline: "Travel and adventure storyteller",
    bio: "Location-led storytelling with dramatic hooks and scenic edits.",
    interests: ["travel", "sports", "adventure"],
    followers: 905000,
    engagementRate: 5.1,
    instagramHandle: "@dev.trips",
    youtubeHandle: "@devadventure",
    niches: ["travel", "sports", "adventure"],
    platforms: {
      instagram: { handle: "@dev.trips", followers: 390000, engagementRate: 4.7 },
      youtube: { handle: "@devadventure", subscribers: 280000, engagementRate: 5.0 },
    },
    shoutoutPrice: 16500,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/phone2.png",
        type: "video",
        caption: "Scenic travel montage with strong pacing.",
        title: "Adventure reel",
        contentCategory: "travel",
        contentStyle: "cinematic",
        shortBio: "Adventure-led travel content.",
        collabType: "partnership",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Nia",
    lastName: "Fernandes",
    username: "nia.fernandes",
    email: "seed.marketplace.nia@collab.com",
    mobile: "9000001009",
    city: "Goa",
    state: "Goa",
    country: "India",
    avatar: "public/images/gift.png",
    headline: "Music, vibes and event content",
    bio: "Aesthetic event recaps and music-first content for lifestyle brands.",
    interests: ["music", "art", "lifestyle"],
    followers: 558000,
    engagementRate: 6.0,
    instagramHandle: "@nia.sound",
    youtubeHandle: "@nialive",
    niches: ["music", "art", "lifestyle"],
    platforms: {
      instagram: { handle: "@nia.sound", followers: 310000, engagementRate: 5.8 },
      youtube: { handle: "@nialive", subscribers: 145000, engagementRate: 5.6 },
    },
    shoutoutPrice: 11000,
    deliveryDays: 1,
    portfolio: [
      {
        url: "public/images/gift.png",
        type: "image",
        caption: "Event ambience with music-driven mood.",
        title: "Music mood board",
        contentCategory: "music",
        contentStyle: "aesthetic",
        shortBio: "Music-led visuals for branded moments.",
        collabType: "brand-collaboration",
        visibility: "public",
      },
    ],
  },
  {
    firstName: "Aryan",
    lastName: "Joshi",
    username: "aryan.joshi",
    email: "seed.marketplace.aryan@collab.com",
    mobile: "9000001010",
    city: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "All-round lifestyle and product creator",
    bio: "Balanced content mix with reliable timelines and polished delivery.",
    interests: ["lifestyle", "tech", "food"],
    followers: 732000,
    engagementRate: 4.9,
    instagramHandle: "@aryan.daily",
    youtubeHandle: "@aryancreates",
    niches: ["lifestyle", "tech", "food"],
    platforms: {
      instagram: { handle: "@aryan.daily", followers: 340000, engagementRate: 4.6 },
      youtube: { handle: "@aryancreates", subscribers: 210000, engagementRate: 5.1 },
    },
    shoutoutPrice: 13000,
    deliveryDays: 2,
    portfolio: [
      {
        url: "public/images/image4.jpg",
        type: "video",
        caption: "Lifestyle reel with product-led narrative.",
        title: "Lifestyle campaign",
        contentCategory: "lifestyle",
        contentStyle: "creative",
        shortBio: "Flexible content partner for many categories.",
        collabType: "sponsored-content",
        visibility: "public",
      },
    ],
  },
];

const videographerSeeds: VideographerSeed[] = [
  {
    firstName: "Aditya",
    lastName: "Rao",
    username: "aditya.rao",
    email: "seed.marketplace.aditya.vg@collab.com",
    mobile: "9000002001",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    avatar: "public/images/image.png",
    headline: "Commercial and brand film editor",
    bio: "Premium brand films with sharp pacing and cinematic color.",
    categories: ["commercial", "brand films", "ads"],
    skills: ["directing", "editing", "color grading", "storyboarding"],
    languages: ["English", "Hindi"],
    contentStyle: "cinematic",
    collabTypes: ["brand-collaboration", "sponsored-content", "product-launch"],
    pricingPackages: [
      {
        name: "Starter Shoot",
        type: "project",
        price: 18000,
        currency: "INR",
        description: "One shoot day with edited highlight reel.",
        deliverables: ["shoot", "basic edit", "thumbnail"],
        revisionsIncluded: 1,
        durationDays: 2,
        addOns: ["subtitles", "motion graphics"],
      },
    ],
    equipments: [
      {
        category: "camera",
        name: "Sony FX3",
        brand: "Sony",
        model: "FX3",
        owned: true,
        notes: "Primary cinema body",
      },
    ],
    portfolio: [
      {
        url: "public/images/phone2.png",
        title: "Brand launch teaser",
        thumbnail: "public/images/phone2.png",
        sourceType: "link",
        category: "commercial",
        durationSeconds: 45,
        tags: ["brand", "launch", "cinematic"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Karan",
    lastName: "Singh",
    username: "karan.singh",
    email: "seed.marketplace.karan.vg@collab.com",
    mobile: "9000002002",
    city: "Delhi",
    state: "Delhi",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "Wedding and event filmmaker",
    bio: "Story-led event films with emotional edits and fast turnaround.",
    categories: ["wedding", "event", "documentary"],
    skills: ["shooting", "lighting", "editing", "audio"],
    languages: ["English", "Hindi", "Punjabi"],
    contentStyle: "documentary",
    collabTypes: ["testimonial", "brand-collaboration", "other"],
    pricingPackages: [
      {
        name: "Event Coverage",
        type: "daily",
        price: 22000,
        currency: "INR",
        description: "Full-day event coverage with highlight cut.",
        deliverables: ["event coverage", "highlight video", "social edits"],
        revisionsIncluded: 2,
        durationDays: 1,
        addOns: ["drone shot", "same-day teaser"],
      },
    ],
    equipments: [
      {
        category: "camera",
        name: "Canon R5",
        brand: "Canon",
        model: "R5",
        owned: true,
        notes: "Reliable stills + video hybrid",
      },
    ],
    portfolio: [
      {
        url: "public/images/verified.png",
        title: "Wedding highlight reel",
        thumbnail: "public/images/verified.png",
        sourceType: "link",
        category: "wedding",
        durationSeconds: 82,
        tags: ["wedding", "highlight", "emotional"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Neel",
    lastName: "Patel",
    username: "neel.patel",
    email: "seed.marketplace.neel.vg@collab.com",
    mobile: "9000002003",
    city: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    avatar: "public/images/phone2.png",
    headline: "Product demo and explainer video creator",
    bio: "Clear explainer visuals for apps, SaaS and product marketing.",
    categories: ["product demos", "explainer", "saas"],
    skills: ["motion design", "editing", "sound design"],
    languages: ["English", "Hindi"],
    contentStyle: "professional",
    collabTypes: ["tutorial", "product-review", "sponsored-content"],
    pricingPackages: [
      {
        name: "Explainer Pack",
        type: "project",
        price: 16000,
        currency: "INR",
        description: "Short-form explainer with callout graphics.",
        deliverables: ["script support", "edit", "callout graphics"],
        revisionsIncluded: 2,
        durationDays: 3,
        addOns: ["voiceover", "captions"],
      },
    ],
    equipments: [
      {
        category: "lighting",
        name: "Aputure 300d",
        brand: "Aputure",
        model: "300d",
        owned: true,
        notes: "Soft key lighting setup",
      },
    ],
    portfolio: [
      {
        url: "public/images/phone.png",
        title: "App launch explainer",
        thumbnail: "public/images/phone.png",
        sourceType: "link",
        category: "explainer",
        durationSeconds: 59,
        tags: ["product", "app", "motion"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Tara",
    lastName: "Menon",
    username: "tara.menon",
    email: "seed.marketplace.tara.vg@collab.com",
    mobile: "9000002004",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    avatar: "public/images/image4.jpg",
    headline: "Fashion and social content filmmaker",
    bio: "Sharp social videos with polished fashion and beauty framing.",
    categories: ["fashion", "beauty", "social content"],
    skills: ["editing", "camera movement", "grading"],
    languages: ["English", "Malayalam"],
    contentStyle: "aesthetic",
    collabTypes: ["product-launch", "testimonial"],
    pricingPackages: [
      {
        name: "Social Reel Pack",
        type: "project",
        price: 14000,
        currency: "INR",
        description: "Vertical video bundle for campaigns.",
        deliverables: ["2 reels", "thumbnails", "basic grade"],
        revisionsIncluded: 1,
        durationDays: 2,
        addOns: ["captions", "subtle animation"],
      },
    ],
    equipments: [
      {
        category: "camera",
        name: "Sony A7S III",
        brand: "Sony",
        model: "A7S III",
        owned: true,
        notes: "Low-light friendly hybrid setup",
      },
    ],
    portfolio: [
      {
        url: "public/images/image4.jpg",
        title: "Fashion social reel",
        thumbnail: "public/images/image4.jpg",
        sourceType: "link",
        category: "fashion",
        durationSeconds: 31,
        tags: ["fashion", "reel", "social"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Vikram",
    lastName: "Shah",
    username: "vikram.shah",
    email: "seed.marketplace.vikram.vg@collab.com",
    mobile: "9000002005",
    city: "Surat",
    state: "Gujarat",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "Event and corporate videographer",
    bio: "Reliable coverage for corporate shoots, conferences and launches.",
    categories: ["corporate", "event", "conference"],
    skills: ["audio sync", "editing", "multicam", "lighting"],
    languages: ["English", "Hindi"],
    contentStyle: "professional",
    collabTypes: ["brand-collaboration", "other"],
    pricingPackages: [
      {
        name: "Corporate Day",
        type: "daily",
        price: 24000,
        currency: "INR",
        description: "Corporate event day coverage and edit.",
        deliverables: ["coverage", "key moments edit", "promo cut"],
        revisionsIncluded: 2,
        durationDays: 1,
        addOns: ["interview setup", "drone"],
      },
    ],
    equipments: [
      {
        category: "audio",
        name: "Rode Wireless Pro",
        brand: "Rode",
        model: "Wireless Pro",
        owned: true,
        notes: "Clean interview audio",
      },
    ],
    portfolio: [
      {
        url: "public/images/payments.png",
        title: "Corporate summit recap",
        thumbnail: "public/images/payments.png",
        sourceType: "link",
        category: "corporate",
        durationSeconds: 74,
        tags: ["corporate", "event", "recap"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Priya",
    lastName: "Dutta",
    username: "priya.dutta",
    email: "seed.marketplace.priya.vg@collab.com",
    mobile: "9000002006",
    city: "Kolkata",
    state: "West Bengal",
    country: "India",
    avatar: "public/images/gift.png",
    headline: "Music video and brand story filmmaker",
    bio: "Stylish storytelling for music drops and branded narratives.",
    categories: ["music videos", "brand stories", "creative"],
    skills: ["directing", "editing", "camera", "lighting"],
    languages: ["English", "Bengali"],
    contentStyle: "creative",
    collabTypes: ["brand-collaboration", "sponsored-content", "other"],
    pricingPackages: [
      {
        name: "Creative Film",
        type: "project",
        price: 27000,
        currency: "INR",
        description: "Cinematic branded narrative with stylized edit.",
        deliverables: ["pre-production", "shoot", "final film"],
        revisionsIncluded: 2,
        durationDays: 4,
        addOns: ["scriptwriting", "motion titles"],
      },
    ],
    equipments: [
      {
        category: "drone",
        name: "DJI Air 3",
        brand: "DJI",
        model: "Air 3",
        owned: true,
        notes: "Aerial storytelling support",
      },
    ],
    portfolio: [
      {
        url: "public/images/gift.png",
        title: "Music video teaser",
        thumbnail: "public/images/gift.png",
        sourceType: "link",
        category: "music",
        durationSeconds: 51,
        tags: ["music", "teaser", "cinematic"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Omar",
    lastName: "Ali",
    username: "omar.ali",
    email: "seed.marketplace.omar.vg@collab.com",
    mobile: "9000002007",
    city: "Lucknow",
    state: "Uttar Pradesh",
    country: "India",
    avatar: "public/images/about/phone-about.png",
    headline: "Documentary and interview specialist",
    bio: "Interview-driven edits with story-first documentation and calm visuals.",
    categories: ["documentary", "interview", "news"],
    skills: ["interviewing", "editing", "sound", "lighting"],
    languages: ["English", "Hindi", "Urdu"],
    contentStyle: "documentary",
    collabTypes: ["testimonial", "tutorial"],
    pricingPackages: [
      {
        name: "Interview Session",
        type: "hourly",
        price: 4500,
        currency: "INR",
        description: "Focused interview setup and delivery.",
        deliverables: ["shoot", "clean audio", "basic edit"],
        revisionsIncluded: 1,
        durationHours: 3,
        addOns: ["teleprompter", "subtitles"],
      },
    ],
    equipments: [
      {
        category: "audio",
        name: "Zoom H5",
        brand: "Zoom",
        model: "H5",
        owned: true,
        notes: "Backup interview recorder",
      },
    ],
    portfolio: [
      {
        url: "public/images/about/phone-about.png",
        title: "Founder interview",
        thumbnail: "public/images/about/phone-about.png",
        sourceType: "link",
        category: "interview",
        durationSeconds: 65,
        tags: ["interview", "documentary", "talk"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Anika",
    lastName: "Bose",
    username: "anika.bose",
    email: "seed.marketplace.anika.vg@collab.com",
    mobile: "9000002008",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    avatar: "public/images/image4.jpg",
    headline: "Short-form product video creator",
    bio: "Scroll-stopping short-form content with crisp transitions and hooks.",
    categories: ["short form", "product demos", "social"],
    skills: ["editing", "transition design", "copy timing"],
    languages: ["English", "Hindi"],
    contentStyle: "vibrant",
    collabTypes: ["product-review", "tutorial", "sponsored-content"],
    pricingPackages: [
      {
        name: "Reels Bundle",
        type: "project",
        price: 12500,
        currency: "INR",
        description: "Two short-form edits for launch weeks.",
        deliverables: ["2 reels", "cover frames", "caption cut"],
        revisionsIncluded: 1,
        durationDays: 2,
        addOns: ["hook edits", "text animation"],
      },
    ],
    equipments: [
      {
        category: "lighting",
        name: "Nanlite Forza 60",
        brand: "Nanlite",
        model: "Forza 60",
        owned: true,
        notes: "Compact key light",
      },
    ],
    portfolio: [
      {
        url: "public/images/image4.jpg",
        title: "Reel-first product launch",
        thumbnail: "public/images/image4.jpg",
        sourceType: "link",
        category: "short form",
        durationSeconds: 24,
        tags: ["reel", "product", "hook"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Farhan",
    lastName: "Qureshi",
    username: "farhan.qureshi",
    email: "seed.marketplace.farhan.vg@collab.com",
    mobile: "9000002009",
    city: "Bhopal",
    state: "Madhya Pradesh",
    country: "India",
    avatar: "public/images/image.png",
    headline: "Travel brand content filmmaker",
    bio: "Atmospheric travel and brand content with smooth visual movement.",
    categories: ["travel", "brand films", "adventure"],
    skills: ["drone", "color", "edit", "field direction"],
    languages: ["English", "Hindi"],
    contentStyle: "cinematic",
    collabTypes: ["brand-collaboration", "other"],
    pricingPackages: [
      {
        name: "Travel Film",
        type: "project",
        price: 26000,
        currency: "INR",
        description: "Hero travel film with social cutdowns.",
        deliverables: ["main film", "3 cutdowns", "thumbnail"],
        revisionsIncluded: 2,
        durationDays: 5,
        addOns: ["drone", "travel stills"],
      },
    ],
    equipments: [
      {
        category: "drone",
        name: "DJI Mini 4 Pro",
        brand: "DJI",
        model: "Mini 4 Pro",
        owned: true,
        notes: "Light travel aerials",
      },
    ],
    portfolio: [
      {
        url: "public/images/phone2.png",
        title: "Travel campaign film",
        thumbnail: "public/images/phone2.png",
        sourceType: "link",
        category: "travel",
        durationSeconds: 88,
        tags: ["travel", "adventure", "cinematic"],
        isFeatured: true,
      },
    ],
  },
  {
    firstName: "Kavya",
    lastName: "Reddy",
    username: "kavya.reddy",
    email: "seed.marketplace.kavya.vg@collab.com",
    mobile: "9000002010",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    avatar: "public/images/image2.jpg",
    headline: "Brand reels and product launch filmmaker",
    bio: "Clean, conversion-ready launch videos with premium framing.",
    categories: ["launches", "product reels", "brand"],
    skills: ["camera", "direction", "edit", "sound"],
    languages: ["English", "Tamil", "Telugu"],
    contentStyle: "professional",
    collabTypes: ["product-launch", "brand-collaboration", "testimonial"],
    pricingPackages: [
      {
        name: "Launch Bundle",
        type: "project",
        price: 30000,
        currency: "INR",
        description: "Launch film plus social highlights and stills.",
        deliverables: ["launch film", "reel edit", "still frames"],
        revisionsIncluded: 2,
        durationDays: 4,
        addOns: ["voiceover", "motion titles"],
      },
    ],
    equipments: [
      {
        category: "camera",
        name: "Blackmagic Pocket 6K",
        brand: "Blackmagic",
        model: "Pocket 6K",
        owned: true,
        notes: "Cinema-grade launch setup",
      },
    ],
    portfolio: [
      {
        url: "public/images/payments.png",
        title: "Product launch reel",
        thumbnail: "public/images/payments.png",
        sourceType: "link",
        category: "product launch",
        durationSeconds: 42,
        tags: ["launch", "brand", "premium"],
        isFeatured: true,
      },
    ],
  },
];

const brandSeeds: BrandSeed[] = [
  {
    firstName: "Pulse",
    lastName: "Team",
    username: "pulse.street",
    email: "seed.marketplace.pulse@collab.com",
    mobile: "9000003001",
    companyName: "PulseStreet",
    website: "https://pulsestreet.example",
    logo: "public/images/logo/logo.png",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    headline: "D2C fashion and streetwear brand",
    bio: "Bold streetwear drops with creator-led campaigns and community launches.",
    companyBio: "A young streetwear label focused on drops, creators, and strong visual identity.",
    avatar: "public/images/logo/logo.png",
  },
  {
    firstName: "Luma",
    lastName: "Team",
    username: "luma.skin",
    email: "seed.marketplace.luma@collab.com",
    mobile: "9000003002",
    companyName: "LumaSkin",
    website: "https://lumaskin.example",
    logo: "public/images/verified.png",
    city: "Delhi",
    state: "Delhi",
    country: "India",
    headline: "Dermatology-inspired skincare brand",
    bio: "Clinical skincare visuals with trustworthy education-first campaigns.",
    companyBio: "Skincare built around simplicity, education and measurable results.",
    avatar: "public/images/verified.png",
  },
  {
    firstName: "Brew",
    lastName: "Team",
    username: "brew.house",
    email: "seed.marketplace.brew@collab.com",
    mobile: "9000003003",
    companyName: "BrewHouse",
    website: "https://brewhouse.example",
    logo: "public/images/gift.png",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    headline: "Specialty coffee and cafe brand",
    bio: "Coffee storytelling, cafe launches and community collaborations.",
    companyBio: "A modern coffee brand with a strong café culture and storytelling focus.",
    avatar: "public/images/gift.png",
  },
  {
    firstName: "Nova",
    lastName: "Team",
    username: "nova.fit",
    email: "seed.marketplace.nova@collab.com",
    mobile: "9000003004",
    companyName: "NovaFit",
    website: "https://novafit.example",
    logo: "public/images/payments.png",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    headline: "Fitness and wellness brand",
    bio: "Performance-focused fitness products with creator-led demos.",
    companyBio: "A wellness brand built for active lifestyles and social storytelling.",
    avatar: "public/images/payments.png",
  },
  {
    firstName: "Haven",
    lastName: "Team",
    username: "haven.home",
    email: "seed.marketplace.haven@collab.com",
    mobile: "9000003005",
    companyName: "HavenHome",
    website: "https://havenhome.example",
    logo: "public/images/about/phone-about.png",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    headline: "Home decor and lifestyle brand",
    bio: "Warm interiors with tasteful creator partnerships and product styling.",
    companyBio: "Home and lifestyle products with a soft, modern design language.",
    avatar: "public/images/about/phone-about.png",
  },
  {
    firstName: "Zen",
    lastName: "Team",
    username: "zen.tea",
    email: "seed.marketplace.zen@collab.com",
    mobile: "9000003006",
    companyName: "ZenTea",
    website: "https://zentea.example",
    logo: "public/images/image.png",
    city: "Kolkata",
    state: "West Bengal",
    country: "India",
    headline: "Tea and wellness beverage brand",
    bio: "Relaxing beverage stories with creator-led lifestyle content.",
    companyBio: "A beverage brand focused on premium tea experiences and wellness.",
    avatar: "public/images/image.png",
  },
  {
    firstName: "Orbit",
    lastName: "Team",
    username: "orbit.travel",
    email: "seed.marketplace.orbit@collab.com",
    mobile: "9000003007",
    companyName: "OrbitTravel",
    website: "https://orbittravel.example",
    logo: "public/images/phone2.png",
    city: "Goa",
    state: "Goa",
    country: "India",
    headline: "Travel and experiences brand",
    bio: "Destination-led marketing and creator trips that inspire bookings.",
    companyBio: "Travel experiences packaged with creator storytelling and partnerships.",
    avatar: "public/images/phone2.png",
  },
  {
    firstName: "Glow",
    lastName: "Team",
    username: "glow.beauty",
    email: "seed.marketplace.glow@collab.com",
    mobile: "9000003008",
    companyName: "GlowBeauty",
    website: "https://glowbeauty.example",
    logo: "public/images/image4.jpg",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    headline: "Beauty and skincare brand",
    bio: "Creator-friendly beauty launches with clean visuals and tutorials.",
    companyBio: "Beauty products made for tutorial-friendly discovery and trust.",
    avatar: "public/images/image4.jpg",
  },
  {
    firstName: "Peak",
    lastName: "Team",
    username: "peak.threads",
    email: "seed.marketplace.peak@collab.com",
    mobile: "9000003009",
    companyName: "PeakThreads",
    website: "https://peakthreads.example",
    logo: "public/images/image2.jpg",
    city: "Surat",
    state: "Gujarat",
    country: "India",
    headline: "Athleisure and activewear brand",
    bio: "High-energy athlete and creator partnerships for activewear drops.",
    companyBio: "Athleisure designed for performance, movement, and visual storytelling.",
    avatar: "public/images/image2.jpg",
  },
  {
    firstName: "Mosaic",
    lastName: "Team",
    username: "mosaic.studio",
    email: "seed.marketplace.mosaic@collab.com",
    mobile: "9000003010",
    companyName: "MosaicStudio",
    website: "https://mosaicstudio.example",
    logo: "public/images/wallet.png",
    city: "Ahmedabad",
    state: "Gujarat",
    country: "India",
    headline: "Creative studio and campaign brand",
    bio: "Visual-first campaign brand working with creators and filmmakers.",
    companyBio: "A creative studio brand that collaborates across content and production.",
    avatar: "public/images/wallet.png",
  },
];

async function deletePreviousSeedData() {
  const seedUsers: Array<{ _id: mongoose.Types.ObjectId }> =
    await UserModel.find({ email: SEED_EMAIL_PREFIX }).select("_id").lean();
  const userIds = seedUsers.map(
    (user: { _id: mongoose.Types.ObjectId }) => user._id
  );

  if (!userIds.length) {
    return;
  }

  await Promise.all([
    InfluencerModel.deleteMany({ userId: { $in: userIds } }),
    VideographerModel.deleteMany({ userId: { $in: userIds } }),
    BrandModel.deleteMany({ userId: { $in: userIds } }),
    UserModel.deleteMany({ _id: { $in: userIds } }),
  ]);

  console.log(`🧹 Removed ${userIds.length} previously seeded users`);
}

function buildUserPayload(seed: SeedUserBase, role: UserRole) {
  return {
    firstName: seed.firstName,
    lastName: seed.lastName,
    username: seed.username,
    email: seed.email,
    mobile: seed.mobile,
    countryCode: "+91",
    password: DEFAULT_PASSWORD,
    role,
    bio: seed.bio,
    headline: seed.headline,
    avatar: seed.avatar,
    city: seed.city,
    state: seed.state,
    country: seed.country,
    gender: Gender.PREFER_NOT_TO_SAY,
    status: UserStatus.ACTIVE,
    verificationStatus: "verified" as const,
    isEmailVerified: true,
    isMobileVerified: true,
    agreedToTerms: true,
    privacyPolicyAccepted: true,
    notifications: defaultNotifications,
    rating: 4.8,
  };
}

async function seedMarketplaceProfiles() {
  try {
    console.log("🌱 Starting marketplace profile seed...");

    if (mongoose.connection.readyState !== 1) {
      throw new Error("MongoDB connection not established");
    }

    await deletePreviousSeedData();

    const createdInfluencers = [];
    for (const seed of influencerSeeds) {
      const user = await UserModel.create(buildUserPayload(seed, UserRole.INFLUENCER));
      const influencer = await InfluencerModel.create({
        userId: user._id,
        city: seed.city,
        state: seed.state,
        country: seed.country,
        bio: seed.bio,
        niches: seed.niches,
        languages: ["English", "Hindi"],
        platforms: seed.platforms,
        followers: seed.followers,
        engagementRate: seed.engagementRate,
        portfolio: seed.portfolio,
        shoutout: buildInfluencerShoutout(seed),
        isApproved: true,
        birthdayWishesEnabled: true,
        earnings: {
          total: Math.round(seed.followers / 8),
          pending: Math.round(seed.followers / 20),
          available: Math.round(seed.followers / 14),
        },
        status: "approved",
      });
      createdInfluencers.push({ user, influencer });
    }

    const createdVideographers = [];
    for (const seed of videographerSeeds) {
      const user = await UserModel.create(buildUserPayload(seed, UserRole.VIDEOGRAPHER));
      const videographer = await VideographerModel.create({
        userId: user._id,
        city: seed.city,
        state: seed.state,
        country: seed.country,
        bio: seed.bio,
        shortBio: seed.headline,
        categories: seed.categories,
        portfolio: seed.portfolio,
        workExperience: [
          {
            title: "Lead Videographer",
            role: "Filmmaker",
            years: 5,
            organization: "Collab Studio",
            description: "Commercial, event, and brand content production.",
          },
        ],
        equipments: seed.equipments,
        skills: seed.skills,
        languages: seed.languages,
        pricingPackages: seed.pricingPackages,
        shoutout: buildVideographerShoutout(seed),
        contentStyle: seed.contentStyle,
        collabTypes: seed.collabTypes,
        visibility: "public",
        availability: {
          timezone: "Asia/Kolkata",
        },
        earnings: {
          total: 185000,
          pending: 32000,
          released: 153000,
          rejected: 0,
        },
        campaignStats: {
          approved: 18,
          revisions: 4,
          activeProjects: 3,
          pendingSubmissions: 2,
        },
        status: "approved",
      });
      createdVideographers.push({ user, videographer });
    }

    const createdBrands = [];
    for (const seed of brandSeeds) {
      const user = await UserModel.create(buildUserPayload(seed, UserRole.BRAND));
      const brand = await BrandModel.create({
        userId: user._id,
        companyName: seed.companyName,
        logo: seed.logo,
        website: seed.website,
        companyBio: seed.companyBio,
        city: seed.city,
        state: seed.state,
        country: seed.country,
        status: "approved",
      });
      createdBrands.push({ user, brand });
    }

    console.log("✨ Marketplace profile seeding completed successfully!");
    console.log(
      [
        "",
        "📊 Summary:",
        `- Influencers: ${createdInfluencers.length}`,
        `- Videographers: ${createdVideographers.length}`,
        `- Brands: ${createdBrands.length}`,
        `- Total Users: ${createdInfluencers.length + createdVideographers.length + createdBrands.length}`,
        `- Default Password: ${DEFAULT_PASSWORD}`,
        "",
      ].join("\n")
    );
  } catch (error) {
    console.error("❌ Error seeding marketplace profiles:", error);
    throw error;
  }
}

export async function syncInfluencerShoutoutMinimums() {
  console.log("🔁 Syncing influencer shoutout pricing only...");

  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB connection not established");
  }

  let updatedCount = 0;
  let skippedCount = 0;

  for (const seed of influencerSeeds) {
    const user = await UserModel.findOne({ email: seed.email }).select("_id").lean();
    if (!user?._id) {
      skippedCount += 1;
      continue;
    }

    const result = await InfluencerModel.updateOne(
      { userId: user._id },
      {
        $set: {
          shoutout: buildInfluencerShoutout(seed),
        },
      },
    );

    if ((result.matchedCount || 0) > 0) {
      updatedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  console.log(
    `✅ Synced shoutout pricing for ${updatedCount} influencer profiles${skippedCount ? `, skipped ${skippedCount}` : ""}`,
  );
}

export async function syncVideographerShoutoutMinimums() {
  console.log("🔁 Syncing videographer shoutout pricing only...");

  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB connection not established");
  }

  let updatedCount = 0;
  let skippedCount = 0;

  for (const seed of videographerSeeds) {
    const user = await UserModel.findOne({ email: seed.email }).select("_id").lean();
    if (!user?._id) {
      skippedCount += 1;
      continue;
    }

    const result = await VideographerModel.updateOne(
      { userId: user._id },
      {
        $set: {
          shoutout: buildVideographerShoutout(seed),
        },
      },
    );

    if ((result.matchedCount || 0) > 0) {
      updatedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  console.log(
    `✅ Synced shoutout pricing for ${updatedCount} videographer profiles${skippedCount ? `, skipped ${skippedCount}` : ""}`,
  );
}

async function main() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log(`Connected to DB: ${config.db.name}`);

  try {
    if (process.argv.includes("--update-shoutout-pricing")) {
      await syncInfluencerShoutoutMinimums();
      await syncVideographerShoutoutMinimums();
    } else {
      await seedMarketplaceProfiles();
    }
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("❌ Marketplace seed failed:", error);
    process.exit(1);
  });
}
