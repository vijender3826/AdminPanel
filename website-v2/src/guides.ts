export interface Guide {
  slug: string;
  cover: "portfolio" | "exchange" | "brief" | "camera" | "disclosure";
  title: string;       // h1
  metaTitle: string;   // browser tab and search result
  description: string;
  intro: string;
  updated: string;     // ISO date of the last real edit
  minutes: number;
  sections: { heading: string; text?: string[]; list?: string[] }[];
  source?: { label: string; url: string };
  next: { to: string; label: string };
}

export const GUIDES: Guide[] = [
  {
    cover: "portfolio",
    slug: "how-to-get-brand-collaborations",
    title: "How to get brand collaborations as a creator in India.",
    metaTitle: "How to Get Brand Collaborations in India (Creator Guide)",
    description: "A step-by-step guide for Indian creators: pick a niche, build a portfolio, find paid and barter campaigns, and write an application a brand will answer.",
    intro: "You don’t need a huge following to work with brands. You need a clear niche, a few strong examples and an application that shows you read the brief.",
    updated: "2026-12-22", minutes: 5,
    sections: [
      { heading: "Choose one clear niche", text: [
        "A brand looks at your profile for a few seconds. It should be obvious what you post about and who watches it. “Budget skincare for college students in Hyderabad” is easier to match with a campaign than “lifestyle”.",
        "Say it in your bio, and keep your last nine posts close to that topic." ] },
      { heading: "Switch to a professional Instagram account", text: [
        "A Creator or Business account gives you insights: reach, age groups and top cities. Brands ask for these numbers because a local café cares more about viewers in its own city than about total followers." ] },
      { heading: "Build a small portfolio first", text: [
        "No brand deals yet? Make three sample videos with products you already own. Treat each one as a real brief." ],
        list: ["One product review with your honest opinion", "One tutorial or styling video", "One short reel with a strong first two seconds"] },
      { heading: "Look for campaigns that fit", text: [
        "You can message brands directly, answer their posts or use a creator marketplace where brands publish briefs. On CollabSkool you can compare paid and barter campaigns, check what each brand needs and apply from the app.",
        "Apply to a few that suit you. Ten careful applications beat a hundred copied ones." ] },
      { heading: "Write an application that gets a reply", list: [
        "Name one detail from the brief, so the brand knows you read it",
        "Describe your idea in one or two sentences",
        "Link one example with a similar tone, not your whole profile",
        "Confirm the date you can deliver" ] },
      { heading: "Agree on the details before you shoot", text: [
        "Write down the number of posts, the deadline, the number of edits, the fee or product, the payment date and how long the brand may reuse your content. Keep it in the campaign chat so both sides can check it later." ] },
      { heading: "Watch out for warning signs", list: [
        "Anyone who asks you to pay a joining or security fee to get a deal",
        "Requests for your Instagram password or OTP",
        "A brand that won’t put the fee or the deliverables in writing" ] },
    ],
    next: { to: "/influencers", label: "See how CollabSkool works for creators" },
  },
  {
    cover: "exchange",
    slug: "paid-vs-barter-collaboration",
    title: "Paid or barter collaboration: which should you choose?",
    metaTitle: "Paid vs Barter Collaboration: Meaning and How to Choose",
    description: "What barter and paid collaborations mean, when each one makes sense for creators and brands, what to agree on first, and how to label the post in India.",
    intro: "A paid collaboration offers money for agreed work. A barter collaboration offers a product, meal, stay or service instead. Both are real work, so both need clear terms.",
    updated: "2026-12-22", minutes: 4,
    sections: [
      { heading: "What is a barter collaboration?", text: [
        "The brand gives you something of value and you create content in return. A restaurant might offer a dinner for two in exchange for one reel. No fee is paid, but you still agree on what you’ll post and when." ] },
      { heading: "When barter makes sense for a creator", list: [
        "You would have bought the product anyway",
        "You need examples for your portfolio",
        "The work is small compared with the value of the product",
        "You want to test a new brand before a longer paid deal" ] },
      { heading: "When to ask for a fee", list: [
        "The brand wants several videos, a script or many edits",
        "The brand wants to run your content as an advertisement",
        "You are asked not to work with competing brands",
        "The product isn’t useful to you or your audience" ] },
      { heading: "What brands should think about", text: [
        "Barter suits a local launch, a tasting or a product that is worth showing on its own. For a fixed message, a firm deadline or content you want to reuse in ads, offer a fee. You will get more applications and it is easier to hold both sides to the plan." ] },
      { heading: "Agree on these points either way", list: [
        "Number and format of posts", "Posting date", "Who pays for delivery and returns", "Number of edits",
        "Where the brand may reuse the content, and for how long" ] },
      { heading: "Barter posts need a label too", text: [
        "India’s advertising self-regulator, ASCI, counts free products, discounts, trips and gifts as a material connection. That means a barter post needs a disclosure label, just like a paid one." ] },
    ],
    source: { label: "ASCI: questions and answers on the influencer guidelines", url: "https://www.ascionline.in/social/faqs/" },
    next: { to: "/influencers", label: "Explore paid and barter campaigns" },
  },
  {
    cover: "brief",
    slug: "influencer-campaign-brief-template",
    title: "How to write an influencer campaign brief.",
    metaTitle: "Influencer Campaign Brief Template for Brands (Free)",
    description: "A free influencer campaign brief template for Indian brands. Copy the checklist, see a filled example and avoid the mistakes that lead to extra edits.",
    intro: "A good brief saves you from re-shoots. It tells creators who the campaign is for, what to make and what success looks like, and leaves them room to be creative.",
    updated: "2026-12-22", minutes: 5,
    sections: [
      { heading: "The template", text: ["Copy these ten lines and fill them in."], list: [
        "Brand and product: what it is, in one sentence",
        "Goal: awareness, store visits, app installs or sales",
        "Audience: age, city, language and interests",
        "Key message: the one thing viewers should remember",
        "Deliverables: number of reels, stories or photos",
        "Must include: product shot, link, offer code or location tag",
        "Please avoid: claims, music or topics you can’t approve",
        "Dates: draft, feedback and publishing",
        "Budget: fee or barter value, and the payment date",
        "Usage rights: where you’ll reuse the content, and for how long" ] },
      { heading: "A filled example", text: [
        "“We’re a new café in Indiranagar, Bengaluru. We want people aged 20 to 30 who live nearby to visit on weekends. Make one 30-second reel in English or Kannada that shows the cold brew being poured and the rooftop seating. Tag our location. Send a draft by Wednesday, we’ll reply within a day, and publish on Friday evening. We pay a fixed fee within seven days of posting and may repost the reel on our own page for three months.”",
        "This is an invented example, but notice how little a creator would need to ask." ] },
      { heading: "Choose creators by fit, not only by followers", list: [
        "Do most of their viewers live where you sell?",
        "Do people ask real questions in the comments?",
        "Have they made something with the tone you want?",
        "Do they reply on time?" ] },
      { heading: "Common mistakes", list: [
        "Writing the full script, so every video sounds like an advert",
        "Adding new requests after the shoot",
        "Asking for “viral” instead of naming a goal",
        "Forgetting to agree on usage rights before running the video as an ad" ] },
      { heading: "Add the disclosure label to the brief", text: [
        "Tell the creator which label to use and where. ASCI sends notices to both the brand and the creator when a promotion isn’t disclosed, so this protects you as well." ] },
    ],
    source: { label: "ASCI: questions and answers on the influencer guidelines", url: "https://www.ascionline.in/social/faqs/" },
    next: { to: "/brands", label: "Post a brief on CollabSkool" },
  },
  {
    cover: "camera",
    slug: "hire-videographer-for-reels",
    title: "How to hire a videographer for reels and product shoots.",
    metaTitle: "How to Hire a Videographer for Reels and Product Shoots",
    description: "What to check in a videographer’s portfolio, what to put in the shoot brief, what affects the cost and how to plan a smooth reel or product shoot in India.",
    intro: "The right videographer already shoots the kind of video you need. Here is how to find one, brief them well and get usable files on time.",
    updated: "2026-12-22", minutes: 4,
    sections: [
      { heading: "Decide what you need first", text: [
        "“A video” can mean a 15-second reel or a two-day brand film. Note the format, length, number of videos and where you’ll publish them. Vertical 9:16 suits reels and shorts. Horizontal 16:9 suits a website or YouTube." ] },
      { heading: "How to read a portfolio", list: [
        "Look for work in your category: food, fashion, events or products",
        "Watch with sound on. Is the voice clear?",
        "Check the light in indoor shots, not only sunny outdoor ones",
        "Ask what they did themselves: filming, editing or both" ] },
      { heading: "What changes the cost", list: [
        "Shoot length and travel", "Crew, lights and extra cameras", "Number of final edits", "Subtitles, graphics and licensed music", "Fast delivery" ] },
      { heading: "Send a short shoot brief", list: [
        "Location, date, start time and who opens the door",
        "Shot list, with your three must-have shots at the top",
        "Reference video for the mood",
        "Final formats, length and delivery date",
        "Whether you need the raw footage" ] },
      { heading: "On the day", text: [
        "Clean the product, charge the phone you’re demonstrating and keep one person free to approve shots. Film the must-have shots first, in case time or light runs out." ] },
      { heading: "Review once, clearly", text: [
        "Collect feedback from everyone, then send it as one list with timestamps. “0:07, hold the logo one second longer” is faster to fix than “make it pop”." ] },
    ],
    next: { to: "/brands", label: "Find a videographer on CollabSkool" },
  },
  {
    cover: "disclosure",
    slug: "influencer-ad-disclosure-rules-india",
    title: "Ad labels for influencers in India, explained simply.",
    metaTitle: "Influencer Ad Disclosure Rules in India (ASCI) Explained",
    description: "When Indian influencers must label a post as an ad, which ASCI labels to use, how long they stay on a video, and why free products count too.",
    intro: "If a brand gave you anything of value for a post, your audience should be told. Here is a plain summary of what India’s advertising self-regulator, ASCI, asks for.",
    updated: "2026-12-22", minutes: 3,
    sections: [
      { heading: "When do you need a label?", text: [
        "Whenever there is a material connection between you and the advertiser. ASCI’s examples include money, free products (even ones you didn’t ask for), discounts, gifts, contest entries, trips, hotel stays and barter." ] },
      { heading: "Which labels can you use?", text: ["ASCI’s FAQ lists these hashtags and says no others should be used. The list can change, so check it before a big campaign."], list: [
        "#Advertisement or #Ad", "#Sponsored", "#Collaboration", "#Partnership", "#Employee", "#Free gift" ] },
      { heading: "Where does the label go?", text: [
        "Upfront, where people see it without scrolling. Use English or the language of the advertisement. On a story or picture without a caption, place the label on the picture itself." ] },
      { heading: "How long should it stay on a video?", text: ["For a video with a caption, put the disclosure in the caption where it’s hard to miss. ASCI also gives these minimum times for a label on the video:"], list: [
        "15 seconds or less: at least 3 seconds",
        "Over 15 seconds and under 2 minutes: at least one third of the video",
        "2 minutes or longer: the whole part that mentions the brand or its features",
        "Live streams and audio: at the beginning and the end" ] },
      { heading: "What happens if you skip it?", text: [
        "ASCI sends a notice to both the brand and the influencer, and lists people who keep breaking the guidelines. Followers can also report a post.",
        "This page is a summary, not legal advice. Consumer protection law and platform rules can apply as well." ] },
    ],
    source: { label: "ASCI: questions and answers on the influencer guidelines", url: "https://www.ascionline.in/social/faqs/" },
    next: { to: "/blog/influencer-campaign-brief-template", label: "Add the label to your campaign brief" },
  },
];
