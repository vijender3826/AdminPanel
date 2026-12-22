export const PLAY_STORE_URL = import.meta.env.VITE_PLAY_STORE_URL as string;
export const APP_STORE_URL = import.meta.env.VITE_APP_STORE_URL as string;
const configuredApi = import.meta.env.VITE_API_URL as string;
export const API_URL = import.meta.env.DEV && /^http:\/\/(?:127\.0\.0\.1|localhost):5030\/?$/.test(configuredApi)
  ? "" : configuredApi;
export const CONTACT_EMAIL = "team@collabskool.com";
export const INSTAGRAM_URL = "https://www.instagram.com/collabskool/";

// Keep campaign attribution generic. Never include a person's name or database ID.
export function appLink(placement: string) {
  const url = new URL(PLAY_STORE_URL);
  url.searchParams.set("referrer", new URLSearchParams({
    utm_source: "website", utm_medium: "referral", utm_content: placement,
  }).toString());
  return url.toString();
}

export type RoleKey = "influencers" | "brands" | "videographers";
export interface Role {
  key: RoleKey;
  num: string;
  name: string;
  short: string;
  headline: string;
  intro: string;
  perks: { title: string; text: string }[];
  steps: string[];
}

export const ROLES: Role[] = [
  {
    key: "influencers", num: "01", name: "Influencer",
    short: "Find brand campaigns",
    headline: "Put your work in front of brands.",
    intro: "Connect your Instagram professional account, build a portfolio and apply for campaigns that fit your audience.",
    perks: [
      { title: "Instagram insights", text: "Connect a Creator or Business account to share profile and audience insights." },
      { title: "Paid and barter campaigns", text: "Check what the brand needs and what it offers before you apply." },
      { title: "Shoutout requests", text: "Set your rates for personalised messages and respond to requests in the app." },
      { title: "Wallet and withdrawals", text: "Track your earnings and request a withdrawal to your bank account." },
    ],
    steps: ["Choose Influencer and verify your mobile", "Set up your profile and connect Instagram", "Review a brief and apply"],
  },
  {
    key: "brands", num: "02", name: "Brand",
    short: "Hire creators and crew",
    headline: "Build a team for your campaign.",
    intro: "Post a brief for influencers or videographers. Review their work, choose applicants and discuss the details in chat.",
    perks: [
      { title: "Creator profiles", text: "Look through portfolios and connected Instagram insights to find a fit for your audience." },
      { title: "Campaign briefs", text: "Describe the product, set a budget and specify the content you need." },
      { title: "Video production", text: "Find videographers and editors for product shoots, events and reels." },
      { title: "Applications and chat", text: "Review applicants and work out the details with your chosen creators." },
    ],
    steps: ["Choose Brand and verify your mobile", "Complete your brand profile and post a brief", "Review applications and select your team"],
  },
  {
    key: "videographers", num: "03", name: "Videographer",
    short: "Discover shoot briefs",
    headline: "Find your next shoot.",
    intro: "Show brands how you film and edit. Add your best work to your portfolio and explore campaign briefs for video projects.",
    perks: [
      { title: "Video portfolio", text: "Upload your reels, edits and past projects from your phone." },
      { title: "Shoot opportunities", text: "Explore requests for product shoots, reels, launches and edits." },
      { title: "Project details", text: "Review the location, deliverables and dates before applying to a brief." },
      { title: "Payments", text: "Track your earnings and request withdrawals from your wallet." },
    ],
    steps: ["Choose Videographer and verify your mobile", "Add your skills and portfolio", "Explore shoots and apply to a brief"],
  },
];

export const FAQ = [
  { q: "Which role should I choose?", a: "Choose Influencer to work with brands, Brand to post a brief, or Videographer to film and edit. Choose User to browse creators and book shoutouts. Each mobile number is linked to one role." },
  { q: "Do I need Instagram?", a: "Influencers connect an Instagram Creator or Business account to share profile and audience insights. You can review permissions at sign-in and disconnect in the app." },
  { q: "How do paid and barter campaigns differ?", a: "A paid campaign offers money for agreed work. A barter campaign offers a product or service in exchange for content. Review the brief and confirm the terms before you start." },
  { q: "Does the app cost anything?", a: "You can download CollabSkool for free. Creators can subscribe to a plan for more features. See the Pricing page for current plans." },
  { q: "How do I delete my account or data?", a: "Follow the steps on the account deletion page or email us from your registered email address." },
];
