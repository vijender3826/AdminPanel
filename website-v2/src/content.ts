// All site copy in one place. Voice: name the product, say what people can do, one clear next step.
// Only claims the team can verify — no invented numbers or testimonials.

export const PLAY_STORE_URL = import.meta.env.VITE_PLAY_STORE_URL as string;
export const API_URL = import.meta.env.VITE_API_URL as string;

/**
 * Link that "opens the app": the Play Store listing shows Open when CollabSkool is installed, Install when not.
 * The install referrer (utm_*) says which website card was tapped, e.g. "influencer_<id>".
 */
export const appLink = (content: string) => {
  if (!PLAY_STORE_URL) return "#";
  const url = new URL(PLAY_STORE_URL);
  url.searchParams.set("referrer", `utm_source=website&utm_medium=showcase&utm_content=${content}`);
  return url.toString();
};
export const CONTACT_EMAIL = "team@collabskool.com";
export const INSTAGRAM_URL = "https://www.instagram.com/collabskool/";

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
  cta: string;
}

export const ROLES: Role[] = [
  {
    key: "influencers",
    num: "01",
    name: "Influencer",
    short: "Get paid brand collabs and shoutout requests.",
    headline: "Your feed is your portfolio.",
    intro:
      "Connect your Instagram professional account once. Brands see your real followers, posts and reach — so you get offers that match your audience.",
    perks: [
      { title: "Verified with Instagram", text: "One tap with the official Instagram login. No screenshots, no manual follower counts." },
      { title: "Campaigns that pay", text: "Apply to brand campaigns from your phone and track every application in one list." },
      { title: "Shoutout requests", text: "Fans and brands can book paid video shoutouts. You set the price." },
      { title: "Wallet and withdrawals", text: "Earnings land in your CollabSkool wallet. Withdraw to your bank account." },
    ],
    steps: ["Sign up as an Influencer", "Connect Instagram", "Apply to campaigns and get paid"],
    cta: "Join as an influencer",
  },
  {
    key: "brands",
    num: "02",
    name: "Brand",
    short: "Launch campaigns with verified creators.",
    headline: "Find creators who actually move your numbers.",
    intro:
      "Post a campaign, review applications from creators with verified Instagram data, and hire videographers for the shoot — without a single cold DM.",
    perks: [
      { title: "Real audience data", text: "Followers, posts and insights come straight from Instagram, not from a pitch deck." },
      { title: "Campaigns in minutes", text: "Set the brief, budget and deliverables. Creators apply; you pick." },
      { title: "Shoots on demand", text: "Book videographers and editors for reels, product shoots and launches." },
      { title: "Chat in one place", text: "Talk to creators and crew in the app, with every campaign kept together." },
    ],
    steps: ["Sign up as a Brand", "Post a campaign brief", "Pick creators and go live"],
    cta: "Start a campaign",
  },
  {
    key: "videographers",
    num: "03",
    name: "Videographer",
    short: "Get hired for shoots, reels and edits.",
    headline: "Get booked for the shoot, not the follow-up.",
    intro:
      "Show your best work in a portfolio built for mobile. Brands and creators find you, book you and pay through the app.",
    perks: [
      { title: "Portfolio that sells", text: "Upload reels and edits straight from your phone. Your work does the talking." },
      { title: "Brand and creator gigs", text: "Get requests for product shoots, reels, launches and edits." },
      { title: "Clear briefs", text: "Every job comes with the brief, deliverables and budget up front." },
      { title: "Paid in the app", text: "Earnings go to your wallet. Withdraw to your bank account." },
    ],
    steps: ["Sign up as a Videographer", "Upload your portfolio", "Accept gigs and get paid"],
    cta: "Join as a videographer",
  },
];

export const FEATURES = [
  { label: "Instagram", title: "Verified profiles", text: "Creators connect with the official Instagram login, so the numbers brands see are real." },
  { label: "Campaigns", title: "Brief to live", text: "Brands post, creators apply, everyone tracks progress in one place." },
  { label: "Shoutouts", title: "Paid video messages", text: "Book a personalised shoutout from a creator for a launch, birthday or event." },
  { label: "Chat", title: "Talk in the app", text: "Messages and updates stay with the campaign they belong to." },
  { label: "Wallet", title: "Get paid", text: "Earnings collect in your wallet and withdraw to your bank account." },
  { label: "Privacy", title: "You stay in control", text: "Disconnect Instagram any time, and ask us to delete your account and data whenever you want." },
];

export const FAQ = [
  {
    q: "What is CollabSkool?",
    a: "CollabSkool is an app in India where influencers, brands and videographers find each other, agree on the work and get paid — all in one place.",
  },
  {
    q: "Who can sign up?",
    a: "Anyone who is an Influencer, a Brand or a Videographer. Pick your role when you sign up with your mobile number.",
  },
  {
    q: "Why do I connect Instagram?",
    a: "So brands can see your real followers, posts and reach. We use the official Instagram login and only read your profile and insights — we never post or send messages for you.",
  },
  {
    q: "Is it free to join?",
    a: "Yes. Creating an account and setting up your profile is free.",
  },
  {
    q: "How do I delete my account or my data?",
    a: "Follow the steps on our account deletion page or email us from your registered email. You can disconnect Instagram in the app at any time.",
  },
];
