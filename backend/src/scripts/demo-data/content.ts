/**
 * Realistic (but fictional) demo content for CollabSkool QA.
 * People, brands, numbers and handles are invented; photos come from Unsplash (free licence) by photo id.
 * Brands are fictional — never put a real company name or logo here.
 */

// ---------------------------------------------------------------- photos (Unsplash ids, verified by eye)
export const PHOTOS = {
  woman: [
    "1524504388940-b1c1722653e1", "1494790108377-be9c29b29330", "1544005313-94ddf0286df2", "1534528741775-53994a69daeb",
    "1517841905240-472988babdf9", "1488426862026-3ee34a7d66df", "1531123897727-8f129e1688ce", "1573496359142-b8d87734a5a2",
    "1580489944761-15a19d654956", "1567532939604-b6b5b0db2604", "1607746882042-944635dfe10e", "1607503873903-c5e95f80d7b9",
    "1610276198568-eb6d0ff53e48", "1609505848912-b7c3b8b4beda", "1614204424926-196a80bf0be8", "1529626455594-4ff0802cfb7e",
    "1508214751196-bcfd4ca60f91", "1438761681033-6461ffad8d80", "1611432579699-484f7990b127", "1602233158242-3ba0ac4d2167",
  ],
  man: [
    "1507003211169-0a1dd7228f2d", "1500648767791-00dcc994a43e", "1506794778202-cad84cf45f1d", "1519085360753-af0119f7cbe7",
    "1492562080023-ab3db95bfbce", "1539571696357-5a69c17a67c6", "1463453091185-61582044d556", "1531427186611-ecfd6d936c79",
    "1566492031773-4f4e44671857", "1570295999919-56ceb5ecca61", "1557862921-37829c790f19", "1615109398623-88346a601842",
    "1622253692010-333f2da6031d", "1595152772835-219674b2a8a6", "1596075780750-81249df16d19", "1624561172888-ac93c696e10c",
    "1531891437562-4301cf35b7e4", "1599566150163-29194dcaad36", "1472099645785-5658abf4ff4e",
  ],
  fashion: [
    "1617627143750-d86bc21e42bb", "1583391733956-3750e0ff4e8b", "1483985988355-763728e1935b", "1445205170230-053b83016050",
    "1490481651871-ab68de25d43d", "1515886657613-9f3515b0c78f", "1469334031218-e382a71b716b", "1496747611176-843222e1e57c",
    "1509631179647-0177331693ae", "1594938298603-c8148c4dae35",
  ],
  food: [
    "1585937421612-70a008356fbe", "1631452180519-c014fe946bc7", "1601050690597-df0568f70950", "1589302168068-964664d93dc0",
    "1596797038530-2c107229654b", "1504674900247-0877df9cc836", "1565299624946-b28f40a0ae38", "1546069901-ba9599a7e63c",
    "1567620905732-2d1ec7ab7445", "1540189549336-e6e99c3679fe", "1609501676725-7186f017a4b7", "1590080875515-8a3a8dc5735e",
  ],
  fitness: [
    "1517836357463-d25dfeac3438", "1534438327276-14e5300c3a48", "1571019613454-1cb2f99b2d8b", "1518611012118-696072aa579a",
    "1544367567-0f2fcb009e0b", "1599058917212-d750089bc07e",
  ],
  travel: [
    "1524492412937-b28074a5d7da", "1477587458883-47145ed94245", "1512343879784-a960bf40e7f2", "1564507592333-c60657eea523",
    "1587474260584-136574528ed5", "1506905925346-21bda4d32df4", "1501785888041-af3ef285b470", "1469854523086-cc02fe5d8800",
  ],
  beauty: ["1596462502278-27bfdc403348", "1570172619644-dfd03ed5d881", "1612817288484-6f916006741a", "1611930022073-b7a4ba5fcccd"],
  tech: [
    "1511707171634-5f897ff02aa9", "1498049794561-7780e7231661", "1505740420928-5e560c06d30e", "1523275335684-37898b6baf30",
    "1546868871-7041f2a55e12", "1583394838336-acd977736f90",
  ],
  camera: [
    "1502920917128-1aa500764cbd", "1516035069371-29a1b244cc32", "1492691527719-9d1e07e534b4", "1574717024653-61fd2cf4d44d",
    "1485846234645-a62644f84728", "1500634245200-e5245c7574ef",
  ],
  product: ["1560769629-975ec94e6a86", "1491553895911-0055eca6402d", "1602143407151-7111542de6e8", "1553062407-98eeb64c6a62", "1515562141207-7a88fb7ce338"],
  coffee: ["1495474472287-4d71bcdd2085", "1509042239860-f550ce710b93", "1561336313-0bd5e0b27ec8"],
  home: ["1586023492125-27b2c045efd7", "1505693416388-ac5ce068fe85", "1556909114-f6e7ad7d3136"],
  event: [
    "1519741497674-611481863552", "1511285560929-80b456fea0bc", "1511379938547-c1f69419868d", "1493225457124-a3eb161ffa5f",
    "1530103862676-de8c9debad1d", "1464366400600-7168b8af9bc3",
  ],
  gaming: ["1542751371-adc38448a05e", "1511512578047-dfb367046420"],
  team: ["1522202176988-66273c2fd55f", "1556761175-b413da4baf72", "1552664730-d307ca884978", "1600880292203-757bb62b4baf"],
} as const;
export type PhotoCat = keyof typeof PHOTOS;

/** Small public sample media used for shoutout deliveries and videographer reels */
export const SAMPLE_VIDEO_URL = "https://samplelib.com/lib/preview/mp4/sample-5s.mp4";
export const SAMPLE_AUDIO_URL = "https://download.samplelib.com/mp3/sample-3s.mp3";

// ---------------------------------------------------------------- geography
export const STATES: Array<{ name: string; code: string; cities: string[] }> = [
  { name: "Maharashtra", code: "MH", cities: ["Mumbai", "Pune", "Nagpur", "Nashik"] },
  { name: "Delhi", code: "DL", cities: ["New Delhi"] },
  { name: "Karnataka", code: "KA", cities: ["Bengaluru", "Mysuru", "Mangaluru"] },
  { name: "Telangana", code: "TG", cities: ["Hyderabad", "Warangal"] },
  { name: "Tamil Nadu", code: "TN", cities: ["Chennai", "Coimbatore", "Madurai"] },
  { name: "West Bengal", code: "WB", cities: ["Kolkata", "Siliguri"] },
  { name: "Rajasthan", code: "RJ", cities: ["Jaipur", "Udaipur", "Jodhpur"] },
  { name: "Gujarat", code: "GJ", cities: ["Ahmedabad", "Surat", "Vadodara"] },
  { name: "Uttar Pradesh", code: "UP", cities: ["Lucknow", "Noida", "Varanasi", "Kanpur"] },
  { name: "Kerala", code: "KL", cities: ["Kochi", "Thiruvananthapuram", "Kozhikode"] },
  { name: "Chandigarh", code: "CH", cities: ["Chandigarh"] },
  { name: "Goa", code: "GA", cities: ["Panaji", "Margao"] },
  { name: "Madhya Pradesh", code: "MP", cities: ["Indore", "Bhopal"] },
  { name: "Punjab", code: "PB", cities: ["Ludhiana", "Amritsar"] },
  { name: "Haryana", code: "HR", cities: ["Gurugram", "Faridabad"] },
];

// ---------------------------------------------------------------- lookups
export const INDUSTRIES: Array<{ name: string; description: string; photo: [PhotoCat, number] }> = [
  { name: "Fashion & Apparel", description: "Clothing, ethnic wear, streetwear and accessories", photo: ["fashion", 0] },
  { name: "Beauty & Personal Care", description: "Skincare, cosmetics, haircare and grooming", photo: ["beauty", 0] },
  { name: "Food & Beverages", description: "Packaged foods, restaurants, cafés and cloud kitchens", photo: ["food", 0] },
  { name: "Consumer Electronics", description: "Smartphones, audio, wearables and gadgets", photo: ["tech", 2] },
  { name: "Health & Fitness", description: "Gyms, nutrition, supplements and wellness apps", photo: ["fitness", 1] },
  { name: "Travel & Hospitality", description: "Hotels, homestays, tour operators and airlines", photo: ["travel", 0] },
  { name: "Home & Living", description: "Furniture, décor, kitchenware and home services", photo: ["home", 0] },
  { name: "Finance & Fintech", description: "Banking, investing, insurance and payments", photo: ["team", 2] },
  { name: "Gaming & Esports", description: "Game studios, esports teams and gaming gear", photo: ["gaming", 0] },
  { name: "Education & EdTech", description: "Online courses, coaching and learning apps", photo: ["team", 1] },
  { name: "Events & Weddings", description: "Wedding planners, venues and event agencies", photo: ["event", 0] },
  { name: "Footwear", description: "Sneakers, sports shoes and everyday footwear", photo: ["product", 0] },
];

export const CAMPAIGN_CATEGORIES: Array<{ name: string; description: string; userType?: string }> = [
  { name: "Food", description: "Restaurant visits, recipe reels and product tastings 🍛" },
  { name: "Technology", description: "Unboxings, reviews and gadget tutorials 📱" },
  { name: "Travel", description: "Stays, itineraries and destination showcases ✈️" },
  { name: "Fashion", description: "Lookbooks, try-on hauls and festive edits 👗" },
  { name: "Beauty", description: "Skincare routines, GRWM and product reviews 💄" },
  { name: "Fitness", description: "Workout challenges, nutrition and wellness 💪" },
  { name: "Lifestyle", description: "Day-in-my-life, home and everyday products 🏡" },
  { name: "Education", description: "Explainers, study tips and course promotions 📚" },
  { name: "Finance", description: "Money tips, app walkthroughs and investing basics 💰" },
  { name: "Gaming", description: "Gameplay, streams and esports promotions 🎮" },
  { name: "Health", description: "Health awareness and wellness products 🩺" },
  { name: "Entertainment", description: "Comedy sketches, music and pop culture 🎬" },
];

export const VIDEO_CATEGORIES = [
  { name: "Wedding Films", description: "Cinematic wedding highlights and teasers" },
  { name: "Brand Commercials", description: "TVC-style ads and brand films" },
  { name: "Product Shoots", description: "Table-top and lifestyle product videos" },
  { name: "Music Videos", description: "Independent music and cover videos" },
  { name: "Corporate & Events", description: "Conferences, launches and corporate profiles" },
  { name: "Real Estate & Drone", description: "Property walkthroughs and aerial shots" },
  { name: "Food & Restaurant", description: "Menu shoots and restaurant reels" },
  { name: "Social Media Reels", description: "Short vertical content for Instagram and YouTube Shorts" },
];

// ---------------------------------------------------------------- influencers
export type InfluencerDef = {
  first: string; last: string; gender: "male" | "female"; city: string; state: string;
  handle: string; niches: string[]; languages: string[]; followers: number; er: number;
  headline: string; bio: string; yt?: { handle: string; subs: number; er: number };
  shoutout: { price: number; days: number; voice: number; video: number; text: number };
  photos: PhotoCat[]; captions: string[]; status: "approved" | "pending" | "rejected"; subscription?: "Creator Pro" | "Creator Starter";
};

export const INFLUENCERS: InfluencerDef[] = [
  { first: "Ananya", last: "Sharma", gender: "female", city: "Mumbai", state: "Maharashtra", handle: "ananya.styles",
    niches: ["fashion", "lifestyle"], languages: ["Hindi", "English", "Marathi"], followers: 248000, er: 4.6,
    headline: "Everyday fashion on a budget 👗", bio: "Mumbai girl 🌸 | Saree drapes, thrift hauls & street style under ₹999 | DM for collabs 💌",
    yt: { handle: "@AnanyaStyles", subs: 86000, er: 3.1 }, shoutout: { price: 4999, days: 3, voice: 2499, video: 4999, text: 999 },
    photos: ["fashion", "fashion", "fashion", "travel", "coffee"], subscription: "Creator Pro",
    captions: ["Saree drape #3 – the Mumbai local friendly one 😉", "Thrift haul under ₹2000 🛍️", "Festive look ft. mom's old dupatta ❤️", "Weekend in Udaipur 🏰", "Monday mood ☕"], status: "approved" },
  { first: "Rohan", last: "Mehta", gender: "male", city: "Bengaluru", state: "Karnataka", handle: "techwithrohan",
    niches: ["tech", "education"], languages: ["English", "Hindi", "Kannada"], followers: 512000, er: 3.8,
    headline: "Honest gadget reviews 📱", bio: "Unboxing gadgets so you don't waste money 💸 | Ex-software engineer | New review every Tue & Fri",
    yt: { handle: "@TechWithRohan", subs: 1240000, er: 5.2 }, shoutout: { price: 9999, days: 4, voice: 4999, video: 9999, text: 1999 },
    photos: ["tech", "tech", "tech", "tech", "camera"], subscription: "Creator Pro",
    captions: ["Budget TWS under ₹3K – kaun sa lein? 🎧", "My desk setup 2026 🖥️", "Smartwatch after 30 days ⌚", "Phone camera blind test 📸", "Behind the scenes of a review 🎬"], status: "approved" },
  { first: "Priya", last: "Nair", gender: "female", city: "Kochi", state: "Kerala", handle: "priyaskitchendiaries",
    niches: ["food", "lifestyle"], languages: ["Malayalam", "English", "Hindi"], followers: 134000, er: 6.2,
    headline: "Kerala recipes made easy 🍛", bio: "Amma's recipes + my shortcuts 👩‍🍳 | Sadya to street food | Recipe reels daily at 7 PM",
    shoutout: { price: 2999, days: 3, voice: 1499, video: 2999, text: 699 },
    photos: ["food", "food", "food", "food", "coffee"],
    captions: ["Paneer butter masala, restaurant style 🧈", "Hyderabadi biryani in a pressure cooker? Yes! 🍚", "Monsoon special samosa 🌧️", "Chicken biryani for Sunday lunch 😋", "Filter coffee ritual ☕"], status: "approved" },
  { first: "Kabir", last: "Malhotra", gender: "male", city: "New Delhi", state: "Delhi", handle: "kabirfitlife",
    niches: ["fitness", "health"], languages: ["Hindi", "English", "Punjabi"], followers: 389000, er: 5.1,
    headline: "Desi diet, real gains 💪", bio: "Certified trainer 🏋️ | Ghar ka khana + smart training | Free 12-week plan at link 👇",
    yt: { handle: "@KabirFitLife", subs: 410000, er: 4.4 }, shoutout: { price: 5999, days: 3, voice: 2999, video: 5999, text: 1299 },
    photos: ["fitness", "fitness", "fitness", "food", "fitness"], subscription: "Creator Pro",
    captions: ["Leg day without excuses 🦵", "My gym, my temple 🏋️", "10-minute home core workout 🔥", "High-protein veg thali 🥗", "Battle ropes finisher 💥"], status: "approved" },
  { first: "Ishita", last: "Reddy", gender: "female", city: "Hyderabad", state: "Telangana", handle: "glowwithishita",
    niches: ["beauty", "lifestyle"], languages: ["Telugu", "English", "Hindi"], followers: 92000, er: 7.4,
    headline: "Skincare that actually works ✨", bio: "Dermat-approved routines for Indian skin 🧴 | Oily skin survivor | No paid lies, only honest reviews",
    shoutout: { price: 2499, days: 2, voice: 1299, video: 2499, text: 599 },
    photos: ["beauty", "beauty", "beauty", "beauty", "fashion"], subscription: "Creator Starter",
    captions: ["My 5-step night routine 🌙", "Glass skin in Hyderabad heat? 😅", "Spa day vibes 🧖‍♀️", "Empties of the month 🗑️", "GRWM for a sangeet 💃"], status: "approved" },
  { first: "Arjun", last: "Bhatia", gender: "male", city: "Jaipur", state: "Rajasthan", handle: "wanderwitharjun",
    niches: ["travel", "lifestyle"], languages: ["Hindi", "English"], followers: 276000, er: 4.9,
    headline: "Budget travel across India 🗺️", bio: "37 states & UTs, 1 backpack 🎒 | Hidden stays under ₹1500 | Next stop: Spiti",
    yt: { handle: "@WanderWithArjun", subs: 198000, er: 4.0 }, shoutout: { price: 4499, days: 4, voice: 1999, video: 4499, text: 899 },
    photos: ["travel", "travel", "travel", "travel", "travel"],
    captions: ["Sunrise at the Taj – worth waking up at 4 AM 🌅", "Pink City walks 🩷", "Goa off-season is underrated 🏖️", "Agra on a budget 🕌", "India Gate at dusk 🇮🇳"], status: "approved" },
  { first: "Sneha", last: "Iyer", gender: "female", city: "Chennai", state: "Tamil Nadu", handle: "paisawithsneha",
    niches: ["business", "education"], languages: ["Tamil", "English", "Hindi"], followers: 61000, er: 6.8,
    headline: "Money tips for your first salary 💰", bio: "CA by day, finfluencer by night 📊 | SIPs, taxes & budgeting in simple words | Not SEBI-registered advice",
    shoutout: { price: 1999, days: 3, voice: 999, video: 1999, text: 499 },
    photos: ["team", "tech", "coffee", "team", "tech"],
    captions: ["50-30-20 rule explained 🧮", "Tax-saving checklist before March 📝", "Coffee & a budget review ☕", "Workshop with college students 🎓", "Tracking expenses in 5 min/day 📱"], status: "approved" },
  { first: "Vikram", last: "Rathore", gender: "male", city: "Pune", state: "Maharashtra", handle: "vikram.plays",
    niches: ["gaming", "entertainment"], languages: ["Hindi", "English", "Marathi"], followers: 445000, er: 5.6,
    headline: "Daily streams at 9 PM 🎮", bio: "BGMI • Valorant • Indie gems 🎮 | Full-time streamer | Team captain @ a college esports club",
    yt: { handle: "@VikramPlays", subs: 760000, er: 6.1 }, shoutout: { price: 6999, days: 3, voice: 2999, video: 6999, text: 1499 },
    photos: ["gaming", "gaming", "tech", "tech", "event"],
    captions: ["New setup reveal 🔥", "Clutch of the week 😤", "Best budget headset for gaming? 🎧", "Late-night grind 🌙", "LAN event recap 🏆"], status: "approved" },
  { first: "Meera", last: "Joshi", gender: "female", city: "Ahmedabad", state: "Gujarat", handle: "homebymeera",
    niches: ["lifestyle", "art"], languages: ["Gujarati", "Hindi", "English"], followers: 47000, er: 8.1,
    headline: "Small homes, big style 🏡", bio: "Rental-friendly décor ideas 🪴 | DIY under ₹500 | Ahmedabad 📍",
    shoutout: { price: 1499, days: 3, voice: 799, video: 1499, text: 399 },
    photos: ["home", "home", "home", "coffee", "home"],
    captions: ["1BHK living room makeover 🛋️", "Cosy bedroom on a budget 🛏️", "Sunday cooking with family 🍲", "Corner coffee nook ☕", "Before vs after 😍"], status: "approved" },
  { first: "Aditya", last: "Verma", gender: "male", city: "Lucknow", state: "Uttar Pradesh", handle: "adityakehtahai",
    niches: ["entertainment"], languages: ["Hindi", "English"], followers: 1200000, er: 9.3,
    headline: "Relatable desi comedy 😂", bio: "Lucknowi tehzeeb + Gen-Z problems 😂 | Sketches every Monday | Business: email in bio",
    yt: { handle: "@AdityaKehtaHai", subs: 2100000, er: 7.8 }, shoutout: { price: 14999, days: 5, voice: 6999, video: 14999, text: 2999 },
    photos: ["event", "event", "coffee", "travel", "team"], subscription: "Creator Pro",
    captions: ["When mummy says 'bas 5 minute' 😂", "Live show in Lucknow – housefull! 🎤", "Chai pe charcha ☕", "Shooting day 1 of the new series 🎬", "Team behind the sketches ❤️"], status: "approved" },
  { first: "Zoya", last: "Khan", gender: "female", city: "Kolkata", state: "West Bengal", handle: "zoya.wears",
    niches: ["fashion", "beauty"], languages: ["Bengali", "Hindi", "English", "Urdu"], followers: 178000, er: 5.4,
    headline: "Modest fashion & festive edits 🌙", bio: "Kolkata 💛 | Modest outfits, Eid & Durga Puja looks | Collabs: brand-friendly & honest",
    shoutout: { price: 3499, days: 3, voice: 1799, video: 3499, text: 799 },
    photos: ["fashion", "fashion", "beauty", "fashion", "fashion"],
    captions: ["Eid look 1/3 🌙", "Durga Puja pandal hopping outfit 🪔", "Minimal makeup for long days 💄", "Office wear that's not boring 💼", "Lehenga twirl 💃"], status: "approved" },
  { first: "Siddharth", last: "Rao", gender: "male", city: "Hyderabad", state: "Telangana", handle: "sidfoodtrails",
    niches: ["food", "travel"], languages: ["Telugu", "Hindi", "English"], followers: 221000, er: 6.0,
    headline: "Finding the best plate in every city 🍽️", bio: "Street food > fine dine 🌶️ | 400+ eateries reviewed | Honest ratings, no paid scores",
    shoutout: { price: 3999, days: 3, voice: 1999, video: 3999, text: 899 },
    photos: ["food", "food", "food", "food", "travel"],
    captions: ["Best biryani in Hyderabad? Debate below 👇", "Samosa crawl in Old City 🥟", "Healthy bowl that actually tastes good 🥗", "Sunday pancake stack 🥞", "Food trip to Goa 🏝️"], status: "approved" },
  { first: "Tanvi", last: "Desai", gender: "female", city: "Pune", state: "Maharashtra", handle: "yogawithtanvi",
    niches: ["fitness", "health"], languages: ["Marathi", "Hindi", "English"], followers: 83000, er: 7.0,
    headline: "Yoga for busy people 🧘‍♀️", bio: "RYT-500 🧘‍♀️ | 15-minute flows for desk workers | Weekend batches in Pune",
    shoutout: { price: 1999, days: 2, voice: 999, video: 1999, text: 499 },
    photos: ["fitness", "fitness", "fitness", "food", "travel"],
    captions: ["Sunset flow 🌅", "Desk-break stretches 💻", "Core with a smile 😊", "Post-yoga breakfast 🥣", "Yoga retreat in the hills ⛰️"], status: "approved" },
  { first: "Rahul", last: "Gupta", gender: "male", city: "Gurugram", state: "Haryana", handle: "rahul.money.talks",
    niches: ["business", "education"], languages: ["Hindi", "English"], followers: 310000, er: 4.2,
    headline: "Startup & career talks 🚀", bio: "Product manager 👨‍💻 | Career, salary negotiation & side hustles | Weekly podcast 🎙️",
    yt: { handle: "@RahulMoneyTalks", subs: 340000, er: 3.6 }, shoutout: { price: 5999, days: 4, voice: 2999, video: 5999, text: 1299 },
    photos: ["team", "team", "tech", "coffee", "team"],
    captions: ["How I negotiated a 40% hike 📈", "Office tour of a 20-person startup 🏢", "My productivity toolkit 🧰", "Podcast prep ☕", "Mentoring session with interns 🤝"], status: "pending" },
  { first: "Nisha", last: "Patel", gender: "female", city: "Mumbai", state: "Maharashtra", handle: "nishaoutofoffice",
    niches: ["travel", "lifestyle"], languages: ["Gujarati", "Hindi", "English"], followers: 156000, er: 5.0,
    headline: "Weekend getaways from Mumbai 🚗", bio: "Corporate girl who travels every weekend ✈️ | Itineraries & stays | Saving leaves since 2019 😅",
    shoutout: { price: 2999, days: 3, voice: 1499, video: 2999, text: 699 },
    photos: ["travel", "travel", "travel", "coffee", "fashion"],
    captions: ["Goa in 48 hours 🌴", "Mountain mornings 🏔️", "Lake + boat = therapy 🛶", "Airport coffee essentials ☕", "Packing light: 5 outfits, 3 days 👜"], status: "approved" },
  { first: "Karan", last: "Sethi", gender: "male", city: "Chandigarh", state: "Chandigarh", handle: "karansethimusic",
    niches: ["music", "entertainment"], languages: ["Punjabi", "Hindi", "English"], followers: 69000, er: 6.9,
    headline: "Indie Punjabi music 🎸", bio: "Singer-songwriter 🎤 | Acoustic covers & originals | Booking for weddings & college fests",
    shoutout: { price: 2499, days: 4, voice: 1499, video: 2499, text: 599 },
    photos: ["event", "event", "event", "coffee", "event"],
    captions: ["New single out Friday 🎶", "Live at a college fest 🔥", "Studio session 🎧", "Chai and chords ☕", "Wedding gig last night 💍"], status: "rejected" },
];

// ---------------------------------------------------------------- videographers
export type VideographerDef = {
  first: string; last: string; gender: "male" | "female"; city: string; state: string; studio: string;
  headline: string; bio: string; categories: string[]; skills: string[]; languages: string[]; style: string;
  collabTypes: string[]; years: number; photos: PhotoCat[];
  packages: Array<{ name: string; type: "hourly" | "daily" | "project"; price: number; description: string; deliverables: string[]; revisions: number; days?: number; hours?: number; addOns: string[] }>;
  gear: Array<{ category: "camera" | "lens" | "drone" | "lighting" | "audio" | "accessory" | "other"; name: string; brand: string; model: string }>;
  status: "approved" | "pending";
};

export const VIDEOGRAPHERS: VideographerDef[] = [
  { first: "Aman", last: "Verma", gender: "male", city: "Mumbai", state: "Maharashtra", studio: "Frame by Aman",
    headline: "Wedding & brand films 🎥", bio: "8 years, 200+ weddings and 60 brand films. I shoot stories, not just videos. Based in Mumbai, available pan-India ✈️",
    categories: ["Wedding Films", "Brand Commercials"], skills: ["cinematography", "color grading", "drone", "editing"],
    languages: ["Hindi", "English", "Marathi"], style: "cinematic", collabTypes: ["brand-collaboration", "product-launch", "testimonial"], years: 8,
    photos: ["event", "camera", "event", "camera"],
    packages: [
      { name: "Wedding Highlight", type: "project", price: 65000, description: "2 shoot days + 5-min cinematic highlight + 60-sec teaser", deliverables: ["5-min highlight film", "60-sec teaser", "Raw footage"], revisions: 2, days: 14, addOns: ["Drone coverage", "Same-day edit"] },
      { name: "Brand Film – Day Rate", type: "daily", price: 28000, description: "Full shoot day with 2-person crew and cinema camera", deliverables: ["Shoot day", "Basic grade"], revisions: 1, days: 1, addOns: ["Gimbal operator", "Teleprompter"] },
    ],
    gear: [{ category: "camera", name: "Cinema camera", brand: "Sony", model: "FX3" }, { category: "drone", name: "4K drone", brand: "DJI", model: "Air 3" }, { category: "lens", name: "24-70mm f/2.8", brand: "Sony", model: "GM II" }],
    status: "approved" },
  { first: "Deepika", last: "Menon", gender: "female", city: "Bengaluru", state: "Karnataka", studio: "Studio Kaapi",
    headline: "Product videos that sell 🛍️", bio: "Table-top & lifestyle product shoots for D2C brands. Fast turnaround, clean visuals, Amazon & Insta ready 📦",
    categories: ["Product Shoots", "Social Media Reels"], skills: ["product videography", "stop motion", "lighting", "editing"],
    languages: ["English", "Kannada", "Malayalam", "Hindi"], style: "minimalist", collabTypes: ["product-review", "product-launch", "sponsored-content"], years: 5,
    photos: ["product", "beauty", "tech", "coffee"],
    packages: [
      { name: "5 Product Reels", type: "project", price: 22000, description: "5 vertical reels (15–30s) with music & captions", deliverables: ["5 reels", "Thumbnails"], revisions: 2, days: 5, addOns: ["Model on set", "Extra reel ₹3,500"] },
      { name: "Studio Hour", type: "hourly", price: 3500, description: "Studio + lights + camera operator", deliverables: ["Raw footage"], revisions: 0, hours: 1, addOns: ["Editing ₹1,500/reel"] },
    ],
    gear: [{ category: "camera", name: "Mirrorless camera", brand: "Canon", model: "R6 Mark II" }, { category: "lighting", name: "LED panel kit", brand: "Godox", model: "SL60W" }, { category: "lens", name: "100mm macro", brand: "Canon", model: "RF 100mm" }],
    status: "approved" },
  { first: "Harshit", last: "Saini", gender: "male", city: "New Delhi", state: "Delhi", studio: "Saini Visuals",
    headline: "Music videos & live events 🎶", bio: "Shot 40+ indie music videos and 100+ concerts. Moody lighting, fast cuts and energy 🔥",
    categories: ["Music Videos", "Corporate & Events"], skills: ["multi-cam", "live switching", "editing", "VFX"],
    languages: ["Hindi", "English", "Punjabi"], style: "edgy", collabTypes: ["brand-collaboration", "sponsored-content"], years: 6,
    photos: ["event", "event", "camera", "event"],
    packages: [
      { name: "Music Video", type: "project", price: 45000, description: "Concept, 1-day shoot, edit & grade", deliverables: ["Full music video", "3 vertical cut-downs"], revisions: 2, days: 10, addOns: ["Haze machine", "Extra location"] },
      { name: "Event Coverage", type: "daily", price: 18000, description: "Up to 8 hours, 2 cameras", deliverables: ["3-min aftermovie", "Raw footage"], revisions: 1, days: 1, addOns: ["Live streaming"] },
    ],
    gear: [{ category: "camera", name: "Cinema camera", brand: "Blackmagic", model: "Pocket 6K" }, { category: "audio", name: "Wireless mic kit", brand: "Rode", model: "Wireless PRO" }],
    status: "approved" },
  { first: "Farhan", last: "Sheikh", gender: "male", city: "Hyderabad", state: "Telangana", studio: "SkyFrame Aerials",
    headline: "Drone & real-estate films 🚁", bio: "DGCA-registered drone pilot. Real estate walkthroughs, resorts and aerial B-roll for ads 🏙️",
    categories: ["Real Estate & Drone", "Brand Commercials"], skills: ["drone piloting", "FPV", "editing", "photography"],
    languages: ["Hindi", "Urdu", "Telugu", "English"], style: "cinematic", collabTypes: ["brand-collaboration", "testimonial"], years: 4,
    photos: ["travel", "camera", "home", "travel"],
    packages: [
      { name: "Property Walkthrough", type: "project", price: 15000, description: "Interior + aerial, 2-min edited film", deliverables: ["2-min film", "20 stills"], revisions: 1, days: 4, addOns: ["FPV fly-through ₹6,000"] },
    ],
    gear: [{ category: "drone", name: "Cinema drone", brand: "DJI", model: "Mavic 3 Pro" }, { category: "drone", name: "FPV drone", brand: "DJI", model: "Avata 2" }],
    status: "approved" },
  { first: "Riya", last: "Chatterjee", gender: "female", city: "Kolkata", state: "West Bengal", studio: "Riya Makes Films",
    headline: "Food & documentary stories 🍜", bio: "Documentary-style storytelling for restaurants, NGOs and food brands. Real people, real moments 🎞️",
    categories: ["Food & Restaurant", "Brand Commercials"], skills: ["documentary", "interviews", "editing", "sound design"],
    languages: ["Bengali", "Hindi", "English"], style: "documentary", collabTypes: ["testimonial", "brand-collaboration"], years: 5,
    photos: ["food", "food", "camera", "coffee"],
    packages: [
      { name: "Restaurant Reel Pack", type: "project", price: 12000, description: "Half-day shoot, 4 reels for Instagram", deliverables: ["4 reels", "15 photos"], revisions: 1, days: 3, addOns: ["Chef interview"] },
    ],
    gear: [{ category: "camera", name: "Mirrorless camera", brand: "Fujifilm", model: "X-H2S" }, { category: "audio", name: "Shotgun mic", brand: "Rode", model: "NTG5" }],
    status: "approved" },
  { first: "Manish", last: "Yadav", gender: "male", city: "Jaipur", state: "Rajasthan", studio: "Rangrez Films",
    headline: "Heritage hotels & travel 🏰", bio: "Shooting Rajasthan's palaces, havelis and homestays for 6 years. Golden-hour specialist 🌅",
    categories: ["Real Estate & Drone", "Social Media Reels"], skills: ["travel filmmaking", "timelapse", "drone", "editing"],
    languages: ["Hindi", "Rajasthani", "English"], style: "cinematic", collabTypes: ["brand-collaboration", "sponsored-content"], years: 6,
    photos: ["travel", "travel", "travel", "camera"],
    packages: [
      { name: "Hotel Showcase", type: "project", price: 35000, description: "2-day shoot, 90-sec film + 6 reels", deliverables: ["90-sec film", "6 reels", "30 photos"], revisions: 2, days: 7, addOns: ["Model couple"] },
    ],
    gear: [{ category: "camera", name: "Cinema camera", brand: "Sony", model: "A7S III" }, { category: "accessory", name: "Gimbal", brand: "DJI", model: "RS 4" }],
    status: "approved" },
  { first: "Pooja", last: "Kulkarni", gender: "female", city: "Pune", state: "Maharashtra", studio: "Reel Rani Media",
    headline: "Scroll-stopping reels 📲", bio: "I help brands and creators post 4x a week without burning out. Shoot + edit + captions, all-in-one ✂️",
    categories: ["Social Media Reels", "Product Shoots"], skills: ["reels editing", "scripting", "motion graphics", "trend research"],
    languages: ["Marathi", "Hindi", "English"], style: "vibrant", collabTypes: ["sponsored-content", "product-review", "tutorial"], years: 3,
    photos: ["fashion", "coffee", "product", "beauty"],
    packages: [
      { name: "Monthly Reels Retainer", type: "project", price: 30000, description: "12 reels/month incl. scripting and editing", deliverables: ["12 reels", "Content calendar"], revisions: 2, days: 30, addOns: ["On-camera talent"] },
      { name: "Edit Only", type: "project", price: 1800, description: "You shoot, I edit – per reel", deliverables: ["1 edited reel"], revisions: 2, days: 2, addOns: ["Subtitles"] },
    ],
    gear: [{ category: "camera", name: "Mirrorless camera", brand: "Sony", model: "ZV-E10 II" }, { category: "lighting", name: "Ring light", brand: "Digitek", model: "18-inch" }],
    status: "approved" },
  { first: "Nikhil", last: "Bansal", gender: "male", city: "Chandigarh", state: "Chandigarh", studio: "NB Productions",
    headline: "Corporate films & conferences 🏢", bio: "Corporate profiles, conference coverage and CEO interviews for companies across North India.",
    categories: ["Corporate & Events"], skills: ["interviews", "multi-cam", "editing"],
    languages: ["Hindi", "Punjabi", "English"], style: "professional", collabTypes: ["testimonial", "other"], years: 7,
    photos: ["team", "event", "camera", "team"],
    packages: [{ name: "Conference Day", type: "daily", price: 22000, description: "2 cameras, 8 hours, highlight film", deliverables: ["3-min highlight", "Session recordings"], revisions: 1, days: 1, addOns: ["Live stream"] }],
    gear: [{ category: "camera", name: "Camcorder", brand: "Sony", model: "FX6" }],
    status: "pending" },
];

// ---------------------------------------------------------------- brands (fictional)
export type BrandDef = {
  slug: string; company: string; contactFirst: string; contactLast: string; gender: "male" | "female"; city: string; state: string;
  industry: string; bio: string; headline: string; gstin: string; status: "approved" | "pending";
};

export const BRANDS: BrandDef[] = [
  { slug: "saanjh-ethnics", company: "Saanjh Ethnics", contactFirst: "Kavya", contactLast: "Agarwal", gender: "female", city: "Jaipur", state: "Rajasthan", industry: "Fashion & Apparel",
    headline: "Handblock-printed ethnic wear", bio: "Jaipur-born label making handblock-printed kurtas, sarees and dupattas with local artisans since 2019. 🌿", gstin: "08AAJCS1234D1Z5", status: "approved" },
  { slug: "bytenest", company: "ByteNest Electronics", contactFirst: "Varun", contactLast: "Shetty", gender: "male", city: "Bengaluru", state: "Karnataka", industry: "Consumer Electronics",
    headline: "Affordable audio & wearables", bio: "Earbuds, neckbands and smartwatches designed in Bengaluru for everyday Indians. 1-year warranty, 300+ service centres. 🎧", gstin: "29AAKCB5678F1Z2", status: "approved" },
  { slug: "masala-mantra", company: "Masala Mantra Foods", contactFirst: "Hetal", contactLast: "Shah", gender: "female", city: "Ahmedabad", state: "Gujarat", industry: "Food & Beverages",
    headline: "Homestyle masalas & snacks", bio: "Stone-ground masalas and ready-to-cook mixes from a family kitchen in Ahmedabad. No preservatives, just taste. 🌶️", gstin: "24AAMCM9012K1Z8", status: "approved" },
  { slug: "glowberry", company: "Glowberry Skincare", contactFirst: "Riddhi", contactLast: "Kapoor", gender: "female", city: "Mumbai", state: "Maharashtra", industry: "Beauty & Personal Care",
    headline: "Clean skincare for Indian weather", bio: "Lightweight serums and sunscreens made for humid Indian summers. Dermatologist-tested, cruelty-free. 🍓", gstin: "27AAGCG3456P1Z1", status: "approved" },
  { slug: "kinetiq", company: "Kinetiq Nutrition", contactFirst: "Gaurav", contactLast: "Arora", gender: "male", city: "New Delhi", state: "Delhi", industry: "Health & Fitness",
    headline: "Clean protein, Indian flavours", bio: "Lab-tested whey and plant protein in flavours like kesar pista and filter coffee. FSSAI-approved. ⚡", gstin: "07AAKCK7890Q1Z4", status: "approved" },
  { slug: "wanderlane", company: "Wanderlane Travels", contactFirst: "Neil", contactLast: "D'Souza", gender: "male", city: "Panaji", state: "Goa", industry: "Travel & Hospitality",
    headline: "Curated small-group trips", bio: "Small-group trips to the Himalayas, Rajasthan and the North-East with local guides and boutique stays. 🏔️", gstin: "30AAWCW2345R1Z6", status: "approved" },
  { slug: "urbankadam", company: "UrbanKadam Footwear", contactFirst: "Ankit", contactLast: "Jain", gender: "male", city: "New Delhi", state: "Delhi", industry: "Footwear",
    headline: "Everyday sneakers, made in India", bio: "Comfortable, durable sneakers designed for Indian streets – from college to office. 👟", gstin: "07AAUCU6789S1Z3", status: "approved" },
  { slug: "chai-kahani", company: "Chai Kahani Café", contactFirst: "Pranav", contactLast: "Kulkarni", gender: "male", city: "Pune", state: "Maharashtra", industry: "Food & Beverages",
    headline: "Chai, snacks & stories", bio: "12 cosy cafés across Pune and Mumbai serving 20+ chai blends and Maharashtrian snacks. ☕", gstin: "27AACCC4321T1Z9", status: "approved" },
  { slug: "nivaas", company: "Nivaas Home Décor", contactFirst: "Lakshmi", contactLast: "Rao", gender: "female", city: "Hyderabad", state: "Telangana", industry: "Home & Living",
    headline: "Handcrafted décor for modern homes", bio: "Cushions, planters and brass décor handcrafted by Indian artisans – rental-friendly and gift-ready. 🪴", gstin: "36AANCN8765U1Z7", status: "approved" },
  { slug: "pocketwise", company: "Pocketwise", contactFirst: "Ira", contactLast: "Banerjee", gender: "female", city: "Bengaluru", state: "Karnataka", industry: "Finance & Fintech",
    headline: "Budgeting app for Gen-Z", bio: "Pocketwise helps students and first-jobbers track spends, save automatically and learn money basics. 📈", gstin: "29AAPCP1098V1Z0", status: "pending" },
];

// ---------------------------------------------------------------- general users
export const USERS: Array<{ first: string; last: string; gender: "male" | "female"; city: string; state: string; interests: string[]; bio: string }> = [
  { first: "Aarav", last: "Singh", gender: "male", city: "Noida", state: "Uttar Pradesh", interests: ["gaming", "tech", "entertainment"], bio: "College student 🎓 | BGMI addict" },
  { first: "Diya", last: "Kapoor", gender: "female", city: "Mumbai", state: "Maharashtra", interests: ["fashion", "beauty"], bio: "Finding outfit inspo since forever ✨" },
  { first: "Ritika", last: "Bose", gender: "female", city: "Kolkata", state: "West Bengal", interests: ["food", "travel"], bio: "Foodie | Weekend traveller 🍜" },
  { first: "Yash", last: "Thakur", gender: "male", city: "Indore", state: "Madhya Pradesh", interests: ["fitness", "health"], bio: "Gym + poha = life 💪" },
  { first: "Shreya", last: "Pillai", gender: "female", city: "Bengaluru", state: "Karnataka", interests: ["tech", "business"], bio: "SDE-1 | Learning about investing 📈" },
  { first: "Mohit", last: "Chauhan", gender: "male", city: "Jaipur", state: "Rajasthan", interests: ["music", "entertainment"], bio: "Guitarist in the making 🎸" },
  { first: "Aisha", last: "Siddiqui", gender: "female", city: "Lucknow", state: "Uttar Pradesh", interests: ["fashion", "food"], bio: "Chikankari lover 🤍" },
  { first: "Kunal", last: "Deshmukh", gender: "male", city: "Pune", state: "Maharashtra", interests: ["travel", "fitness"], bio: "Trekker | Sahyadri every monsoon ⛰️" },
  { first: "Pallavi", last: "Mishra", gender: "female", city: "New Delhi", state: "Delhi", interests: ["lifestyle", "home"], bio: "New mom 👶 | Plant parent 🪴" },
  { first: "Tushar", last: "Goyal", gender: "male", city: "Chandigarh", state: "Chandigarh", interests: ["business", "tech"], bio: "Small business owner | Always learning 🚀" },
];

// ---------------------------------------------------------------- campaigns
export type CampaignDef = {
  brand: string; name: string; category: string; target: "influencer" | "videographer"; type: "paid" | "barter" | "hybrid";
  description: string; product: { name: string; price: number; description: string; photos: [PhotoCat, number][] };
  cover: [PhotoCat, number]; interests: string[]; followerRange?: string; platforms?: string[];
  deliverables?: { reels?: number; stories?: number; posts?: number; videos?: number }; deliverableType?: string;
  perAcceptor: number; maxAcceptors: number; budgetType: "fixed" | "per_post" | "per_video" | "negotiable" | "range";
  startOffset: number; durationDays: number; scope: "pan_india" | "state" | "city"; locations?: string[];
  status: "active" | "completed" | "pending" | "draft" | "cancelled"; gender?: "male" | "female" | "any";
  video?: { experience: "fresher" | "mid_level" | "senior"; shootLocation: "onsite" | "remote" | "studio"; days: number; delivered: "raw" | "edited" | "ai_generated"; duration: string; projectType: string; brief: string; categories: string[] };
};

export const CAMPAIGNS: CampaignDef[] = [
  { brand: "saanjh-ethnics", name: "Diwali Festive Edit 🪔", category: "Fashion", target: "influencer", type: "paid",
    description: "Style our new handblock-printed Diwali collection in 1 reel + 3 stories. Show a 'day-to-night' festive transition. Tag @saanjh.ethnics and use #SaanjhKiDiwali ✨",
    product: { name: "Gulabi Bagh Kurta Set", price: 3499, description: "Pure cotton handblock-printed kurta with palazzo and mulmul dupatta", photos: [["fashion", 0], ["fashion", 1]] },
    cover: ["fashion", 1], interests: ["fashion", "lifestyle"], followerRange: "10k-50k", platforms: ["instagram"],
    deliverables: { reels: 1, stories: 3 }, deliverableType: "Reels", perAcceptor: 8000, maxAcceptors: 5, budgetType: "fixed",
    startOffset: -10, durationDays: 30, scope: "pan_india", status: "active", gender: "female" },
  { brand: "saanjh-ethnics", name: "Wedding Season Lookbook", category: "Fashion", target: "influencer", type: "barter",
    description: "Receive 2 outfits from our wedding-guest range and create a try-on reel. Keep the outfits! 💃 Barter collab, best for 5K–50K creators.",
    product: { name: "Leheriya Saree", price: 5999, description: "Hand-dyed georgette leheriya saree with gota border", photos: [["fashion", 0]] },
    cover: ["fashion", 0], interests: ["fashion"], followerRange: "5k-10k", platforms: ["instagram"],
    deliverables: { reels: 1, posts: 1 }, deliverableType: "Reels", perAcceptor: 0, maxAcceptors: 8, budgetType: "negotiable",
    startOffset: -3, durationDays: 25, scope: "state", locations: ["Rajasthan", "Gujarat", "Maharashtra"], status: "active", gender: "female" },
  { brand: "bytenest", name: "BeatPods X2 Launch 🎧", category: "Technology", target: "influencer", type: "paid",
    description: "Unbox and review our new BeatPods X2 earbuds (ANC, 40h battery). We want honest opinions – pros AND cons. 1 YouTube video or 1 reel + 2 stories.",
    product: { name: "BeatPods X2", price: 2999, description: "Hybrid ANC earbuds with 40-hour battery and low-latency gaming mode", photos: [["tech", 2], ["tech", 5]] },
    cover: ["tech", 2], interests: ["tech", "gaming"], followerRange: "100k-500k", platforms: ["instagram", "youtube"],
    deliverables: { videos: 1, stories: 2 }, deliverableType: "Videos", perAcceptor: 25000, maxAcceptors: 4, budgetType: "per_video",
    startOffset: -5, durationDays: 20, scope: "pan_india", status: "active" },
  { brand: "bytenest", name: "FitWatch Pro – 30 Day Challenge", category: "Technology", target: "influencer", type: "hybrid",
    description: "Wear the FitWatch Pro for 30 days and share your step/sleep journey. Watch is yours + paid fee. ⌚",
    product: { name: "FitWatch Pro", price: 4499, description: "AMOLED smartwatch with SpO2, sleep tracking and Bluetooth calling", photos: [["tech", 4], ["tech", 3]] },
    cover: ["tech", 4], interests: ["fitness", "tech"], followerRange: "10k-50k", platforms: ["instagram"],
    deliverables: { reels: 2, stories: 6 }, deliverableType: "Reels", perAcceptor: 12000, maxAcceptors: 6, budgetType: "fixed",
    startOffset: -20, durationDays: 45, scope: "pan_india", status: "active" },
  { brand: "bytenest", name: "Product Video for Website", category: "Technology", target: "videographer", type: "paid",
    description: "Need a crisp 60-second product video + 3 vertical cut-downs of BeatPods X2 for our website and Amazon listing.",
    product: { name: "BeatPods X2", price: 2999, description: "Hybrid ANC earbuds", photos: [["tech", 2]] },
    cover: ["camera", 0], interests: ["tech"], perAcceptor: 30000, maxAcceptors: 1, budgetType: "fixed",
    startOffset: -4, durationDays: 21, scope: "city", locations: ["Bengaluru"], status: "active",
    video: { experience: "mid_level", shootLocation: "studio", days: 1, delivered: "edited", duration: "60 seconds", projectType: "Product video", brief: "Clean white background, macro shots of the case and buds, one lifestyle shot in a café. Upbeat music, no voice-over.", categories: ["Product Shoots"] } },
  { brand: "masala-mantra", name: "Ghar Ka Swaad Recipe Reels 🍛", category: "Food", target: "influencer", type: "paid",
    description: "Cook any dish using our Pav Bhaji or Biryani masala and show the 'before–after' aroma moment. Mention the 'no preservatives' line in your VO.",
    product: { name: "Biryani Masala (100g)", price: 89, description: "Stone-ground biryani masala with 18 whole spices", photos: [["food", 1], ["food", 0]] },
    cover: ["food", 1], interests: ["food", "lifestyle"], followerRange: "10k-50k", platforms: ["instagram", "youtube"],
    deliverables: { reels: 2 }, deliverableType: "Reels", perAcceptor: 6000, maxAcceptors: 10, budgetType: "per_post",
    startOffset: -8, durationDays: 30, scope: "pan_india", status: "active" },
  { brand: "masala-mantra", name: "Monsoon Snacks Barter", category: "Food", target: "influencer", type: "barter",
    description: "Get our monsoon hamper (samosa mix, chutneys, masala chai) and share a cosy rainy-day reel 🌧️☕",
    product: { name: "Monsoon Snack Hamper", price: 799, description: "Samosa mix, 2 chutneys and masala chai premix", photos: [["food", 2], ["coffee", 2]] },
    cover: ["food", 2], interests: ["food"], followerRange: "1k-5k", platforms: ["instagram"],
    deliverables: { reels: 1, stories: 2 }, deliverableType: "Reels", perAcceptor: 0, maxAcceptors: 15, budgetType: "negotiable",
    startOffset: -60, durationDays: 30, scope: "pan_india", status: "completed" },
  { brand: "glowberry", name: "SPF 50 Summer Challenge ☀️", category: "Beauty", target: "influencer", type: "paid",
    description: "Use our Gel Sunscreen SPF 50 for 14 days and post a reel on 'no white cast' + an honest story review.",
    product: { name: "Hydra Gel Sunscreen SPF 50", price: 549, description: "Lightweight gel sunscreen, no white cast, PA++++", photos: [["beauty", 3], ["beauty", 2]] },
    cover: ["beauty", 2], interests: ["beauty", "lifestyle"], followerRange: "10k-50k", platforms: ["instagram"],
    deliverables: { reels: 1, stories: 2 }, deliverableType: "Reels", perAcceptor: 7500, maxAcceptors: 6, budgetType: "fixed",
    startOffset: -12, durationDays: 28, scope: "pan_india", status: "active", gender: "any" },
  { brand: "glowberry", name: "Glow Serum GRWM Series", category: "Beauty", target: "influencer", type: "hybrid",
    description: "3-part GRWM series featuring our Vitamin C serum. Product + fee. Looking for creators with strong engagement over follower count.",
    product: { name: "Berry-C Glow Serum", price: 699, description: "10% Vitamin C + ferulic acid serum", photos: [["beauty", 2]] },
    cover: ["beauty", 0], interests: ["beauty"], followerRange: "5k-10k", platforms: ["instagram"],
    deliverables: { reels: 3 }, deliverableType: "Reels", perAcceptor: 9000, maxAcceptors: 4, budgetType: "fixed",
    startOffset: 7, durationDays: 30, scope: "pan_india", status: "pending" },
  { brand: "kinetiq", name: "Kesar Pista Whey – Taste Test 💪", category: "Fitness", target: "influencer", type: "paid",
    description: "Blind taste-test our Kesar Pista whey vs your current protein. 1 reel + 1 post. Must be a fitness/health creator.",
    product: { name: "Whey Protein – Kesar Pista (1kg)", price: 2799, description: "24g protein per scoop, lab-tested, no added sugar", photos: [["fitness", 0], ["product", 2]] },
    cover: ["fitness", 1], interests: ["fitness", "health"], followerRange: "100k-500k", platforms: ["instagram", "youtube"],
    deliverables: { reels: 1, posts: 1 }, deliverableType: "Reels", perAcceptor: 18000, maxAcceptors: 3, budgetType: "fixed",
    startOffset: -15, durationDays: 30, scope: "pan_india", status: "active" },
  { brand: "kinetiq", name: "Gym Ad Film Shoot", category: "Fitness", target: "videographer", type: "paid",
    description: "30-second ad film in a Delhi gym with 2 athletes. High energy, slow-mo reps, sweat details.",
    product: { name: "Kinetiq Whey", price: 2799, description: "Protein range", photos: [["fitness", 1]] },
    cover: ["fitness", 0], interests: ["fitness"], perAcceptor: 55000, maxAcceptors: 1, budgetType: "fixed",
    startOffset: -2, durationDays: 20, scope: "city", locations: ["New Delhi", "Gurugram"], status: "active",
    video: { experience: "senior", shootLocation: "onsite", days: 1, delivered: "edited", duration: "30 seconds", projectType: "Ad film", brief: "Gym location sorted. Need DOP + gaffer, cinema camera, high-frame-rate capable. Deliver 30s + 15s + 6s cuts.", categories: ["Brand Commercials"] } },
  { brand: "wanderlane", name: "Spiti Road Trip Creators 🏔️", category: "Travel", target: "influencer", type: "hybrid",
    description: "Join our 7-day Spiti group trip (all expenses covered) and create a travel vlog + 3 reels. Fee + full trip sponsored!",
    product: { name: "Spiti 7D/6N Trip", price: 24999, description: "Shimla–Kaza–Chandratal with homestays and local guide", photos: [["travel", 5], ["travel", 6]] },
    cover: ["travel", 5], interests: ["travel", "lifestyle"], followerRange: "10k-50k", platforms: ["instagram", "youtube"],
    deliverables: { reels: 3, videos: 1 }, deliverableType: "Videos", perAcceptor: 15000, maxAcceptors: 3, budgetType: "fixed",
    startOffset: -7, durationDays: 40, scope: "pan_india", status: "active" },
  { brand: "wanderlane", name: "Goa Monsoon Stays", category: "Travel", target: "influencer", type: "barter",
    description: "2-night stay at a partner boutique villa in Goa. Share 1 reel and 4 stories about monsoon Goa 🌴🌧️",
    product: { name: "2N Villa Stay – North Goa", price: 14000, description: "Private pool villa, breakfast included", photos: [["travel", 2]] },
    cover: ["travel", 2], interests: ["travel"], followerRange: "5k-10k", platforms: ["instagram"],
    deliverables: { reels: 1, stories: 4 }, deliverableType: "Reels", perAcceptor: 0, maxAcceptors: 6, budgetType: "negotiable",
    startOffset: -90, durationDays: 45, scope: "pan_india", status: "completed" },
  { brand: "wanderlane", name: "Resort Promo Film – Jaipur", category: "Travel", target: "videographer", type: "paid",
    description: "Showcase a heritage resort in Jaipur: rooms, pool, rooftop dinner, golden hour drone shots. 90s film + 5 reels.",
    product: { name: "Heritage Resort Package", price: 18000, description: "Partner property", photos: [["travel", 1]] },
    cover: ["travel", 1], interests: ["travel"], perAcceptor: 40000, maxAcceptors: 1, budgetType: "fixed",
    startOffset: -6, durationDays: 25, scope: "state", locations: ["Rajasthan"], status: "active",
    video: { experience: "mid_level", shootLocation: "onsite", days: 2, delivered: "edited", duration: "90 seconds", projectType: "Hospitality film", brief: "Stay arranged for crew of 2. Must include drone (permissions handled by property). Warm, luxurious grade.", categories: ["Real Estate & Drone", "Social Media Reels"] } },
  { brand: "urbankadam", name: "Street Style Sneaker Drop 👟", category: "Fashion", target: "influencer", type: "paid",
    description: "Style our new 'Chowk' sneakers in 3 outfits – college, office, weekend. Transition reel preferred.",
    product: { name: "Chowk Low – Off White", price: 2499, description: "Breathable canvas sneakers with cushioned insole", photos: [["product", 0], ["product", 1]] },
    cover: ["product", 0], interests: ["fashion", "lifestyle"], followerRange: "10k-50k", platforms: ["instagram"],
    deliverables: { reels: 1, stories: 2 }, deliverableType: "Reels", perAcceptor: 6500, maxAcceptors: 8, budgetType: "per_post",
    startOffset: -9, durationDays: 30, scope: "pan_india", status: "active", gender: "any" },
  { brand: "urbankadam", name: "Campus Ambassador Program", category: "Lifestyle", target: "influencer", type: "barter",
    description: "College creators wanted! Get a free pair every quarter + exclusive discount code for your followers 🎓",
    product: { name: "UrbanKadam Sneakers", price: 2499, description: "Any pair from the core range", photos: [["product", 1]] },
    cover: ["product", 1], interests: ["fashion", "entertainment"], followerRange: "1k-5k", platforms: ["instagram"],
    deliverables: { posts: 1, stories: 4 }, deliverableType: "Posts", perAcceptor: 0, maxAcceptors: 20, budgetType: "negotiable",
    startOffset: -1, durationDays: 60, scope: "pan_india", status: "active" },
  { brand: "chai-kahani", name: "Chai Pe Charcha Café Visit ☕", category: "Food", target: "influencer", type: "barter",
    description: "Visit any Chai Kahani outlet in Pune/Mumbai, try 3 chai blends + vada pav and share an honest reel. Meal for you + a friend on us!",
    product: { name: "Tasting Platter for 2", price: 650, description: "3 chai blends, vada pav, bun maska and kanda bhaji", photos: [["coffee", 2], ["coffee", 0]] },
    cover: ["coffee", 2], interests: ["food", "lifestyle"], followerRange: "1k-5k", platforms: ["instagram"],
    deliverables: { reels: 1 }, deliverableType: "Reels", perAcceptor: 0, maxAcceptors: 12, budgetType: "negotiable",
    startOffset: -14, durationDays: 30, scope: "city", locations: ["Pune", "Mumbai"], status: "active" },
  { brand: "chai-kahani", name: "Café Reels – Monthly Retainer", category: "Food", target: "videographer", type: "paid",
    description: "Looking for a Pune-based reels creator to shoot 8 reels/month across our outlets. Long-term collaboration 🤝",
    product: { name: "Chai Kahani menu", price: 0, description: "Menu items", photos: [["coffee", 1]] },
    cover: ["coffee", 1], interests: ["food"], perAcceptor: 24000, maxAcceptors: 1, budgetType: "fixed",
    startOffset: -3, durationDays: 30, scope: "city", locations: ["Pune"], status: "active",
    video: { experience: "fresher", shootLocation: "onsite", days: 4, delivered: "edited", duration: "15-30 seconds", projectType: "Social media retainer", brief: "Fun, fast-paced reels with staff and customers. Trending audio. Must shoot on weekdays before 11 AM.", categories: ["Social Media Reels", "Food & Restaurant"] } },
  { brand: "nivaas", name: "Festive Home Makeover 🪔", category: "Lifestyle", target: "influencer", type: "hybrid",
    description: "Style one corner of your home with our festive décor box and share a before/after reel. Box + fee.",
    product: { name: "Festive Décor Box", price: 3999, description: "Brass diyas, block-print cushion covers, torans and a planter", photos: [["home", 0], ["home", 1]] },
    cover: ["home", 0], interests: ["lifestyle", "art"], followerRange: "5k-10k", platforms: ["instagram"],
    deliverables: { reels: 1, posts: 1 }, deliverableType: "Reels", perAcceptor: 5000, maxAcceptors: 6, budgetType: "fixed",
    startOffset: -11, durationDays: 30, scope: "pan_india", status: "active" },
  { brand: "nivaas", name: "Summer Sale Teaser", category: "Lifestyle", target: "influencer", type: "paid",
    description: "Old campaign – cancelled due to inventory issues.",
    product: { name: "Summer Collection", price: 1999, description: "Cotton cushion covers", photos: [["home", 1]] },
    cover: ["home", 1], interests: ["lifestyle"], followerRange: "1k-5k", platforms: ["instagram"],
    deliverables: { stories: 3 }, deliverableType: "Stories", perAcceptor: 2000, maxAcceptors: 5, budgetType: "fixed",
    startOffset: -120, durationDays: 20, scope: "pan_india", status: "cancelled" },
  { brand: "pocketwise", name: "First Salary Budget Challenge", category: "Finance", target: "influencer", type: "paid",
    description: "Show how you'd budget a ₹35,000 first salary using the Pocketwise app. Educational tone, no investment advice.",
    product: { name: "Pocketwise App", price: 0, description: "Free budgeting app", photos: [["tech", 0]] },
    cover: ["team", 2], interests: ["business", "education"], followerRange: "10k-50k", platforms: ["instagram", "youtube"],
    deliverables: { reels: 1, videos: 1 }, deliverableType: "Videos", perAcceptor: 12000, maxAcceptors: 5, budgetType: "fixed",
    startOffset: 10, durationDays: 30, scope: "pan_india", status: "draft" },
  { brand: "kinetiq", name: "Yoga Day Collab 🧘", category: "Health", target: "influencer", type: "paid",
    description: "International Yoga Day special – 1 guided flow reel featuring our plant protein as a post-workout drink.",
    product: { name: "Plant Protein – Chocolate", price: 2299, description: "Pea + brown rice protein, 22g per scoop", photos: [["fitness", 3]] },
    cover: ["fitness", 4], interests: ["fitness", "health"], followerRange: "10k-50k", platforms: ["instagram"],
    deliverables: { reels: 1 }, deliverableType: "Reels", perAcceptor: 8000, maxAcceptors: 4, budgetType: "fixed",
    startOffset: -170, durationDays: 20, scope: "pan_india", status: "completed" },
];

// ---------------------------------------------------------------- shoutouts
export const CELEBRITY_SHOUTOUTS: Array<{
  user: number; influencer: number; name: string; mode: "wishes" | "event"; occasion: string; tone: string; message: string;
  budget: number; deliveryOffset: number; status: string; paid: boolean; delivered?: "video" | "voice";
}> = [
  { user: 1, influencer: 0, name: "Birthday wish for my sister Riya 🎂", mode: "wishes", occasion: "Birthday", tone: "playful", message: "Hi Ananya! My sister Riya is your biggest fan 😍 Please wish her a happy 21st birthday and tell her to stop stealing my clothes 😂", budget: 4999, deliveryOffset: 3, status: "pending", paid: true },
  { user: 0, influencer: 7, name: "Shoutout for our gaming squad 🎮", mode: "wishes", occasion: "Team motivation", tone: "funny", message: "Bhai please motivate our squad 'Noida Ninjas' for the college tournament this Sunday! Mention Aarav, Dev and Kartik 🔥", budget: 6999, deliveryOffset: 5, status: "accepted", paid: true },
  { user: 2, influencer: 2, name: "Anniversary surprise for parents ❤️", mode: "wishes", occasion: "Anniversary", tone: "heartfelt", message: "My parents (Subrata & Mitali) are celebrating 30 years. They try your recipes every Sunday! A small wish would make their day 🥹", budget: 2999, deliveryOffset: -2, status: "completed", paid: true, delivered: "video" },
  { user: 3, influencer: 3, name: "Motivation before my first marathon 🏃", mode: "wishes", occasion: "Motivation", tone: "inspirational", message: "Running my first half-marathon in Indore next week. Need some Kabir bhai energy! 💪", budget: 5999, deliveryOffset: -10, status: "completed", paid: true, delivered: "voice" },
  { user: 6, influencer: 10, name: "Eid wishes for my family 🌙", mode: "wishes", occasion: "Eid", tone: "friendly", message: "Assalamualaikum Zoya! Please send Eid wishes to my Ammi and Phuppo, they love your festive looks 🤍", budget: 3499, deliveryOffset: 6, status: "payment_pending", paid: false },
  { user: 4, influencer: 1, name: "Graduation congrats for my brother", mode: "wishes", occasion: "Graduation", tone: "professional", message: "My brother Arnav just graduated in CSE and wants to be a tech YouTuber like you. A few words from you would mean a lot! 🎓", budget: 9999, deliveryOffset: 4, status: "recording", paid: true },
  { user: 5, influencer: 9, name: "Roast my best friend 😂", mode: "wishes", occasion: "Birthday", tone: "funny", message: "Please roast my friend Sahil for his birthday – he still uses Internet Explorer 😂🎂", budget: 14999, deliveryOffset: -20, status: "cancelled", paid: false },
  { user: 7, influencer: 5, name: "Travel tips for honeymoon couple", mode: "wishes", occasion: "Wedding", tone: "casual", message: "Arjun bhai, my friend Rohit is going to Udaipur for his honeymoon. Wish them and drop 2 hidden gems! 💍", budget: 4499, deliveryOffset: 7, status: "pending", paid: true },
];

export const GENERAL_SHOUTOUTS: Array<{
  creator: string; target: "videographer" | "influencer"; name: string; mode: "wishes" | "event"; eventType?: string; location?: string;
  message: string; budget: number; deliveryOffset: number; status: string; photo: [PhotoCat, number]; tone: string;
}> = [
  { creator: "chai-kahani", target: "videographer", name: "New outlet launch coverage – Baner", mode: "event", eventType: "Store launch", location: "Baner, Pune", message: "Need a videographer for 3 hours on Saturday evening to cover our new outlet launch. 1 aftermovie + 3 reels ☕🎉", budget: 12000, deliveryOffset: 6, status: "pending", photo: ["coffee", 0], tone: "friendly" },
  { creator: "saanjh-ethnics", target: "influencer", name: "Pop-up store visit – Jaipur", mode: "event", eventType: "Pop-up", location: "C-Scheme, Jaipur", message: "Visit our 2-day festive pop-up and shoot a walk-through reel. Shopping voucher ₹3,000 + fee 🛍️", budget: 6000, deliveryOffset: 9, status: "pending", photo: ["fashion", 3], tone: "casual" },
  { creator: "bytenest", target: "videographer", name: "Tech meetup highlights", mode: "event", eventType: "Community meetup", location: "Indiranagar, Bengaluru", message: "Cover our 150-person community meetup: speakers, product demos, crowd moments. Same-week delivery ⚡", budget: 18000, deliveryOffset: -5, status: "completed", photo: ["team", 0], tone: "professional" },
  { creator: "wanderlane", target: "influencer", name: "Travel fair stall reel", mode: "event", eventType: "Travel fair", location: "BKC, Mumbai", message: "Create a fun reel at our stall at the travel fair. Free trip voucher giveaway for your followers 🎁", budget: 7000, deliveryOffset: 12, status: "pending", photo: ["travel", 7], tone: "playful" },
];

// ---------------------------------------------------------------- chats
export const CHATS: Array<{ a: string; b: string; messages: Array<[0 | 1, string]> }> = [
  { a: "brand:saanjh-ethnics", b: "inf:0", messages: [
    [0, "Hi Ananya! 👋 Kavya here from Saanjh Ethnics. Loved your saree drape series!"],
    [1, "Hi Kavya! Thank you so much 😊 I've seen your block prints, they're gorgeous 😍"],
    [0, "We're launching our Diwali edit next week. Would you be open to a reel + 3 stories?"],
    [1, "Definitely! What's the timeline and deliverables? Also do you have a mood board?"],
    [0, "Shoot by 25th, post by 28th. Sharing the mood board on email 📩 Fee is ₹8,000 as per the campaign."],
    [1, "Works for me 🙌 Please send the outfit in size M. Address: Andheri West, will share full one on the app."],
    [0, "Done! Dispatching tomorrow via Shiprocket. Tracking will show in your campaign tab 📦"],
    [1, "Received the parcel – the dupatta is so soft 🥹 Shooting this weekend!"],
  ] },
  { a: "brand:bytenest", b: "inf:1", messages: [
    [0, "Hey Rohan, Varun from ByteNest. Big fan of your no-nonsense reviews 🎧"],
    [1, "Thanks Varun! Happy to review, but I'll mention the cons too – that okay?"],
    [0, "100%. That's exactly why we reached out. Honest > hype."],
    [1, "Great. I'll need the unit 10 days before the video for proper battery testing 🔋"],
    [0, "Sending 2 units today. Embargo lifts on the 15th, 10 AM."],
    [1, "Got them. ANC is surprisingly good for ₹2,999 👀 Video will be live on the 15th."],
  ] },
  { a: "brand:masala-mantra", b: "inf:2", messages: [
    [0, "Namaste Priya ji 🙏 Hetal from Masala Mantra. Would you try our biryani masala in a Kerala-style recipe?"],
    [1, "Hello Hetal! Malabar biryani with your masala could be fun 😄"],
    [0, "That would be amazing! ₹6,000 per reel, 2 reels. Sending 4 packs."],
    [1, "Deal ✅ First reel draft by Thursday."],
    [1, "Draft uploaded in the campaign section, please check 🎬"],
    [0, "Loved it!! Just one change – please show the pack for 2 more seconds at the end 🙏"],
  ] },
  { a: "brand:kinetiq", b: "vid:0", messages: [
    [0, "Hi Aman, Gaurav from Kinetiq. Saw your brand films – we need a 30s gym ad in Delhi."],
    [1, "Hi Gaurav! Sounds exciting 💪 Do you have athletes and location locked?"],
    [0, "Yes, gym in Saket and 2 athletes. Shoot on the 18th."],
    [1, "Perfect. I'll bring FX3, gimbal and a gaffer. Can share a shot list by tomorrow 📝"],
    [0, "Great, sending the brief on the campaign now."],
  ] },
  { a: "user:1", b: "inf:0", messages: [
    [0, "Hiii Ananya 😍 I booked a birthday shoutout for my sister!"],
    [1, "Aww thank you Diya! I'll record it by Thursday 🎂"],
    [0, "She'll scream when she sees it 😂❤️"],
  ] },
  { a: "user:0", b: "inf:7", messages: [
    [0, "Bhai shoutout for Noida Ninjas please 🙏🔥"],
    [1, "Done bro, recording tonight after stream 🎮"],
    [0, "Legend 😎"],
  ] },
  { a: "brand:wanderlane", b: "vid:5", messages: [
    [0, "Hi Manish, Neil from Wanderlane. Need a resort film in Jaipur – are you free next week?"],
    [1, "Hello Neil ji! Free from Tuesday. Golden hour drone shots possible? 🌅"],
    [0, "Yes, property has permission. Stay for 2 nights is arranged for you and your assistant."],
    [1, "Perfect 👍 I'll apply on the campaign."],
  ] },
  { a: "brand:chai-kahani", b: "vid:6", messages: [
    [0, "Hey Pooja! Pranav from Chai Kahani ☕ Your reels are 🔥. Interested in a monthly retainer?"],
    [1, "Hi Pranav! Yes, would love to. How many outlets and reels per month?"],
    [0, "8 reels across 4 Pune outlets. ₹24,000/month to start."],
    [1, "Sounds good. Can we do a trial reel first? I'll share a few ideas tonight 💡"],
  ] },
];

// ---------------------------------------------------------------- CMS
export const BANNERS = [
  { title: "Collab with 10,000+ creators 🤝", description: "Brands, launch your first campaign in under 5 minutes", photo: ["team", 0] as [PhotoCat, number], buttonText: "Create campaign", priority: 1 },
  { title: "Festive Season is here 🪔", description: "Fashion & lifestyle campaigns with ₹5L+ budgets are live", photo: ["fashion", 1] as [PhotoCat, number], buttonText: "Explore campaigns", priority: 2 },
  { title: "Get a shoutout from your favourite creator 🎉", description: "Birthday wishes, anniversaries and more – delivered in 3 days", photo: ["event", 4] as [PhotoCat, number], buttonText: "Book now", priority: 3 },
  { title: "Videographers wanted 🎥", description: "Product shoots, weddings and reels – find paid projects near you", photo: ["camera", 3] as [PhotoCat, number], buttonText: "Find projects", priority: 4 },
  { title: "Spin & win daily 🎡", description: "Earn coins every day and use them on shoutouts and campaigns", photo: ["gaming", 1] as [PhotoCat, number], buttonText: "Spin now", priority: 5 },
];

export const OFFERS = [
  { title: "Flat 50% off platform fee 🎉", description: "Brands: launch your first campaign with 50% off on the platform fee. Valid till month end.", photo: ["team", 1] as [PhotoCat, number], type: "offer" },
  { title: "Refer & earn 100 coins 🪙", description: "Invite friends to CollabSkool – you both get 100 coins when they sign up.", photo: ["event", 5] as [PhotoCat, number], type: "offer" },
  { title: "New: Videographer profiles 🎬", description: "Brands can now hire verified videographers directly from the app.", photo: ["camera", 4] as [PhotoCat, number], type: "announcement" },
  { title: "Creator Pro at ₹199 for 3 months", description: "Apply to unlimited campaigns and get priority support.", photo: ["fashion", 2] as [PhotoCat, number], type: "offer" },
];

export const BLOG_CATEGORIES = [
  { name: "Creator Tips", description: "Grow your audience and land better collabs" },
  { name: "Brand Playbook", description: "Run influencer campaigns that actually convert" },
  { name: "Success Stories", description: "Real collaborations from the CollabSkool community" },
];

export const BLOGS = [
  { title: "How to price your first brand collab in 2026 💰", category: 0, photo: ["team", 3] as [PhotoCat, number], tags: ["pricing", "creators", "collabs"],
    summary: "A simple formula to quote brands confidently – even with 5K followers.",
    content: "Pricing is the most common question we get from new creators.\n\nStart with your average reel views, not followers. A good starting point for nano creators is ₹0.25–₹0.50 per average view for a reel.\n\nThen adjust for usage rights, exclusivity and the number of revisions. Always put deliverables, timelines and payment terms in writing – CollabSkool campaigns do this for you automatically.\n\nFinally, don't undersell. Brands pay for trust, and trust takes time to build. 🙌" },
  { title: "5 reel hooks that work for Indian audiences 🎬", category: 0, photo: ["camera", 1] as [PhotoCat, number], tags: ["reels", "hooks", "growth"],
    summary: "Start strong in the first 2 seconds with these proven openers.",
    content: "1. The relatable problem: 'Mummy ko kaise samjhaun ki…'\n2. The price shock: 'Ye kurta sirf ₹499 ka hai?'\n3. The before/after.\n4. The myth-buster: 'Sunscreen sirf summer mein? Galat!'\n5. The POV.\n\nTest one hook per week and keep what works. Your audience will tell you through saves and shares. 📈" },
  { title: "Barter vs paid collabs: what brands should offer", category: 1, photo: ["product", 3] as [PhotoCat, number], tags: ["brands", "barter", "budget"],
    summary: "When barter makes sense, and when it hurts your brand.",
    content: "Barter works well for nano creators, food & café visits and product seeding. For anything that needs scripting, multiple deliverables or usage rights, pay a fee.\n\nA hybrid model – product + a small fee – gets the best of both: genuine product experience and committed timelines." },
  { title: "Case study: 2.1M views for a ₹50K skincare campaign ✨", category: 2, photo: ["beauty", 1] as [PhotoCat, number], tags: ["case study", "beauty"],
    summary: "How a D2C skincare brand worked with 6 micro creators instead of 1 celebrity.",
    content: "Instead of one big creator, the brand split ₹50,000 across six micro-creators with high engagement.\n\nResult: 2.1M total views, 18K saves and a 3.4x return on ad spend when the best reel was boosted.\n\nKey learning: authenticity beats reach for considered purchases like skincare." },
  { title: "Checklist before you hire a videographer 🎥", category: 1, photo: ["camera", 5] as [PhotoCat, number], tags: ["videographers", "production"],
    summary: "Brief, budget, rights and timelines – everything to agree on before the shoot.",
    content: "✅ Share a clear brief with reference videos\n✅ Agree on number of revisions\n✅ Decide who owns raw footage\n✅ Confirm location permissions (especially drones)\n✅ Lock delivery formats: 16:9, 9:16, 1:1\n\nUse CollabSkool's videographer campaigns to keep all of this in one place." },
];

export const FAQ_CATEGORIES = [
  { name: "Getting Started", description: "Accounts, login and profiles" },
  { name: "Campaigns", description: "Creating, applying and delivering campaigns" },
  { name: "Payments & Wallet", description: "Payouts, refunds and coins" },
  { name: "Shoutouts", description: "Booking and delivering shoutouts" },
  { name: "Safety & Support", description: "Reporting, privacy and help" },
];

export const FAQS: Array<{ cat: number; q: string; a: string; for: "all" | "brand" | "influencer" | "videographer" | "user" }> = [
  { cat: 0, for: "all", q: "How do I log in to CollabSkool?", a: "Enter your mobile number, choose your role and verify with the OTP we send by SMS. One mobile number can have only one role." },
  { cat: 0, for: "all", q: "Can I change my role later?", a: "Roles are linked to your mobile number. To use a different role, sign up with another number or contact support." },
  { cat: 0, for: "influencer", q: "Why is my influencer profile pending?", a: "Our team reviews every creator profile within 24–48 hours. Make sure your Instagram is linked and your portfolio has at least 3 posts." },
  { cat: 0, for: "brand", q: "What documents do brands need?", a: "A GSTIN or business PAN is required for verification. Upload them in Profile → KYC." },
  { cat: 1, for: "brand", q: "How do I create a campaign?", a: "Go to Campaigns → Create, add details, deliverables and budget, then pay the platform fee to publish it." },
  { cat: 1, for: "influencer", q: "How do I apply to a campaign?", a: "Open any active campaign and tap Apply. The brand will review your profile and accept or decline your application." },
  { cat: 1, for: "all", q: "What is a barter campaign?", a: "In barter campaigns you receive products or services instead of money. The product value is shown on the campaign card." },
  { cat: 1, for: "videographer", q: "How do videographer projects work?", a: "Brands post projects with a brief and budget. Apply with your best work; once accepted, submit your files in the project tab." },
  { cat: 1, for: "influencer", q: "How do I submit my content?", a: "Open the campaign from My Campaigns, tap Submit and upload your files or post links. The brand can approve or request a revision." },
  { cat: 2, for: "all", q: "When will I get paid?", a: "Payment is released to your wallet after the brand approves your content. You can withdraw to your bank account from the Wallet screen." },
  { cat: 2, for: "all", q: "What are coins?", a: "Coins are rewards you earn from daily spins and referrals. Use them for discounts on shoutouts and campaign fees." },
  { cat: 2, for: "brand", q: "Is my campaign budget refundable?", a: "If no creator is accepted, the unused budget is refunded as per our Refund & Cancellation Policy." },
  { cat: 2, for: "all", q: "How long do withdrawals take?", a: "Withdrawals are processed within 3–5 working days after approval." },
  { cat: 3, for: "user", q: "How do I book a shoutout?", a: "Open a creator's profile, tap Shoutout, choose the occasion and tone, write your message and pay. You'll get the video in your Shoutouts tab." },
  { cat: 3, for: "influencer", q: "Can I decline a shoutout request?", a: "Yes. Declined shoutouts are fully refunded to the user automatically." },
  { cat: 3, for: "user", q: "What if the creator doesn't deliver?", a: "If a shoutout isn't delivered by the due date, you receive a full refund." },
  { cat: 4, for: "all", q: "How do I report a user?", a: "Tap the ⋮ menu on any profile or chat and choose Report. Our safety team reviews every report." },
  { cat: 4, for: "all", q: "How do I contact support?", a: "Go to Profile → Help & Support and raise a ticket. We usually reply within 24 hours." },
];

export const SUBSCRIPTION_PLANS = [
  { name: "Free", tier: "basic", price: 0, cycle: "monthly", days: 30, features: ["Apply to 5 campaigns/month", "Basic profile", "Chat with brands"], limitType: "manual", limit: 5, analytics: false, support: false, customRates: false, isDefault: true },
  { name: "Creator Starter", tier: "standard", price: 99, cycle: "monthly", days: 30, features: ["Apply to 20 campaigns/month", "Profile badge", "Shoutout bookings"], limitType: "manual", limit: 20, analytics: false, support: false, customRates: true },
  { name: "Creator Pro", tier: "premium", price: 249, cycle: "monthly", days: 30, features: ["Unlimited applications", "Profile analytics", "Priority support", "Featured in search"], limitType: "unlimited", analytics: true, support: true, customRates: true },
  { name: "Creator Pro – Yearly", tier: "enterprise", price: 2499, cycle: "yearly", days: 365, features: ["Everything in Pro", "2 months free", "Early access to premium campaigns"], limitType: "unlimited", analytics: true, support: true, customRates: true },
];

export const TICKETS = [
  { by: "inf:0", title: "Payment not reflecting in wallet", description: "My Diwali campaign content was approved 3 days ago but ₹8,000 is still not in my wallet. Campaign: Diwali Festive Edit.", priority: "high", status: "in_progress", tags: ["payment_not_received"] },
  { by: "user:1", title: "Shoutout delivery date", description: "I booked a birthday shoutout, the birthday is on Friday. Will it reach before that?", priority: "medium", status: "open", tags: ["faq_request_received"] },
  { by: "brand:urbankadam", title: "Want to change campaign budget", description: "Can we increase the per-creator amount for our sneaker campaign from ₹6,500 to ₹8,000?", priority: "low", status: "resolved", tags: ["promotion_request"] },
  { by: "vid:2", title: "Unable to upload 1GB video file", description: "Upload fails at 80% for my final music video submission. Tried Wi-Fi and mobile data.", priority: "high", status: "open", tags: ["urgent_support_required"] },
  { by: "inf:4", title: "Report spam DMs", description: "Getting repeated messages from an account offering fake followers. Please check.", priority: "medium", status: "closed", tags: ["spam_messages_reported"] },
];

export const AGENTS = [
  { name: "Neha Sinha", department: "Creator Support", skills: ["payments", "campaigns"], gender: "female" as const },
  { name: "Imran Qureshi", department: "Brand Success", skills: ["onboarding", "billing"], gender: "male" as const },
  { name: "Sandeep Kaur", department: "Trust & Safety", skills: ["reports", "kyc"], gender: "female" as const },
];
