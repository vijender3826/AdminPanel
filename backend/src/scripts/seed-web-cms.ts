import mongoose from "mongoose";
import { config } from "../config/config";
import { WebReview } from "../modals/webReview.model";
import { WebFaq } from "../modals/webFaq.model";
import { WebBlog } from "../modals/webBlog.model";
import { WebAboutus } from "../modals/webAboutus.model";
import { WebFounder } from "../modals/webFounder.model";
import { WebFeature } from "../modals/webFeature.model";

const seedWebCMSData = async () => {
  try {
    console.log("🌱 Starting Web CMS data seed...");

    if (mongoose.connection.readyState !== 1) {
      throw new Error("MongoDB connection not established");
    }

    // Clear existing data
    await Promise.all([
      WebReview.deleteMany({}),
      WebFaq.deleteMany({}),
      WebBlog.deleteMany({}),
      WebAboutus.deleteMany({}),
      WebFounder.deleteMany({}),
      WebFeature.deleteMany({}),
    ]);

    console.log("🗑️  Cleared existing data");

    // ==================== REVIEWS ====================
    const reviewsData = [
      {
        name: "Aarav Mehta",
        role: "Brand Manager",
        message: "CollabSkool made influencer collaboration incredibly simple. Smooth onboarding and great results.",
        imageUrl: "public/images/image2.jpg",
        displayOrder: 1,
      },
      {
        name: "Riya Sharma",
        role: "Content Creator",
        message: "I earned through shoutouts and brand campaigns while growing my audience. Love the experience!",
        imageUrl: "public/images/image4.jpg",
        displayOrder: 2,
      },
      {
        name: "Kunal Verma",
        role: "Videographer/Editor",
        message: "A powerful platform for videographers to connect with brands. Professional and easy.",
        imageUrl: "public/images/image.png",
        displayOrder: 3,
      },
      {
        name: "Neha Kapoor",
        role: "Marketing Lead",
        message: "The UI is clean, premium, and the collaborations are genuine. Highly recommended.",
        imageUrl: "public/images/image2.jpg",
        displayOrder: 4,
      },
      {
        name: "Aditya Singh",
        role: "Influencer",
        message: "Best platform for creators who want real brand work, not spam.",
        imageUrl: "public/images/image4.jpg",
        displayOrder: 5,
      },
    ];

    const reviews = await WebReview.insertMany(reviewsData.map(r => ({ ...r, isActive: true })));
    console.log(`✅ Created ${reviews.length} reviews`);

    // ==================== FAQs ====================
    const faqsData = [
      {
        question: "What is CollabSkool?",
        answer: "CollabSkool is a collaboration platform that brings creators, brands, influencers, videographers, and fans together in one place.",
        category: "General",
        displayOrder: 1,
      },
      {
        question: "How do shoutouts work on CollabSkool?",
        answer: "Request personalized video or message shoutouts from creators and influencers for birthdays, celebrations, and special moments.",
        category: "Shoutouts",
        displayOrder: 2,
      },
      {
        question: "How do creators and videographers earn on CollabSkool?",
        answer: "Creators earn through brand campaigns, collaborations, and shoutout requests directly on the platform.",
        category: "Earning",
        displayOrder: 3,
      },
      {
        question: "How can brands collaborate with creators?",
        answer: "Brands can launch campaigns, discover creators, and manage collaborations with performance tracking tools.",
        category: "Brands",
        displayOrder: 4,
      },
      {
        question: "Is CollabSkool easy to use for everyone?",
        answer: "Yes. The platform is designed with a clean interface and intuitive navigation for users, creators, and brands.",
        category: "General",
        displayOrder: 5,
      },
    ];

    const faqs = await WebFaq.insertMany(faqsData.map(f => ({ ...f, isActive: true })));
    console.log(`✅ Created ${faqs.length} FAQs`);

    // ==================== FEATURES ====================
    const featuresData = [
      {
        title: "Creator & Videographer Portfolios",
        description: "Creators can showcase their work, skills, and experience to attract brands and users.",
        phoneImageUrl: "public/images/about/phone-about.png",
        displayOrder: 1,
      },
      {
        title: "Personalized Shoutouts",
        description: "Request paid video or message shoutouts from influencers.",
        phoneImageUrl: "public/images/phone4.png",
        displayOrder: 2,
      },
      {
        title: "Brand Campaigns",
        description: "Brands can launch campaigns and track performance easily.",
        phoneImageUrl: "public/images/about/phone-about.png",
        displayOrder: 3,
      },
      {
        title: "Creator Marketplace",
        description: "Discover verified creators for collaboration instantly.",
        phoneImageUrl: "public/images/verified.png",
        displayOrder: 4,
      },
      {
        title: "Secure Payments",
        description: "Safe and transparent payments for every collaboration.",
        phoneImageUrl: "public/images/payments.png",
        displayOrder: 5,
      },
      {
        title: "Analytics Dashboard",
        description: "Track performance and campaign insights in real-time.",
        phoneImageUrl: "public/images/Analytics.png",
        displayOrder: 6,
      },
    ];

    const features = await WebFeature.insertMany(featuresData.map(f => ({ ...f, isActive: true })));
    console.log(`✅ Created ${features.length} features`);

    // ==================== BLOGS ====================
    const blogsData = [
      {
        title: "Inside the Creator Collaboration Stack",
        slug: "inside-creator-collaboration-stack",
        description: "Map the workflow from discovery to delivery with systems that keep creators, brands, and videographers in sync.",
        content: "A deep dive into how Collab Skool connects creators, brands, and videographers across discovery, deals, and delivery. Learn the complete workflow...",
        category: "Creator Ops",
        imageUrl: "public/images/phone2.png",
        readTime: 12,
        date: new Date("2025-11-08"),
        isFeature: true,
        displayOrder: 1,
      },
      {
        title: "The Shoutout Campaign Playbook",
        slug: "shoutout-campaign-playbook",
        description: "Learn how to structure, price, and scale personalized shoutouts without losing authenticity.",
        content: "Detailed guide on structuring shoutout campaigns, pricing strategies, and maintaining authenticity...",
        category: "Campaigns",
        imageUrl: "public/images/image2.jpg",
        readTime: 7,
        date: new Date("2025-10-28"),
        isFeature: false,
        displayOrder: 2,
      },
      {
        title: "Building a Creator Kit That Converts",
        slug: "building-creator-kit",
        description: "Template the assets, pricing, and timelines that help brands say yes faster.",
        content: "Master guide to creating effective creator kits with proven templates and strategies...",
        category: "Creator ops",
        imageUrl: "public/images/phone.png",
        readTime: 9,
        date: new Date("2025-10-12"),
        isFeature: false,
        displayOrder: 3,
      },
      {
        title: "Designing Shoutouts That Feel Personal",
        slug: "designing-personal-shoutouts",
        description: "Story prompts and delivery tips to make every shoutout feel like a one-of-one moment.",
        content: "Expert techniques for creating personalized shoutouts that resonate with audiences...",
        category: "Shoutouts",
        imageUrl: "public/images/gift.png",
        readTime: 5,
        date: new Date("2025-09-24"),
        isFeature: false,
        displayOrder: 4,
      },
      {
        title: "Pricing Creator Collaborations Right",
        slug: "pricing-creator-collaborations",
        description: "Align value, deliverables, and timelines so every collaboration feels fair and sustainable.",
        content: "Comprehensive guide to pricing strategies for creator collaborations at every scale...",
        category: "Monetization",
        imageUrl: "public/images/wallet.png",
        readTime: 10,
        date: new Date("2025-09-05"),
        isFeature: false,
        displayOrder: 5,
      },
      {
        title: "The Videographer Workflow Map",
        slug: "videographer-workflow-map",
        description: "Streamline pre-production, shooting, and delivery with a single shared collaboration hub.",
        content: "Complete workflow map for videographers managing multiple projects and clients...",
        category: "Production",
        imageUrl: "public/images/about/phone-about.png",
        readTime: 8,
        date: new Date("2025-08-21"),
        isFeature: false,
        displayOrder: 6,
      },
      {
        title: "Creator Growth Loops That Work",
        slug: "creator-growth-loops",
        description: "Build feedback loops that turn every collaboration into new followers and recurring partnerships.",
        content: "Proven strategies for building sustainable growth loops for creators...",
        category: "Growth",
        imageUrl: "public/images/phone2.png",
        readTime: 6,
        date: new Date("2025-08-03"),
        isFeature: false,
        displayOrder: 7,
      },
    ];

    const blogs = await WebBlog.insertMany(blogsData.map(b => ({ ...b, isActive: true })));
    console.log(`✅ Created ${blogs.length} blogs`);

    // ==================== ABOUT US ====================
    const aboutUsData = [
      {
        title: "CollabSkool",
        description: "CollabSkool is a next-generation collaboration platform built to connect users, creators, videographers, influencers, and brands — all in one place.\n\nWe make it easy to discover trending creators, watch engaging reels, request personalized shoutouts for special moments, and build meaningful collaborations. Creators and videographers can showcase their work through professional profiles, earn through campaigns, and grow with a community that supports them.",
        mainImageUrl: "public/images/about/phone-about.png",
        sectionType: "main",
      },
    ];

    const aboutUs = await WebAboutus.insertMany(aboutUsData.map(a => ({ ...a, isActive: true })));
    console.log(`✅ Created ${aboutUs.length} About Us content`);

    // ==================== FOUNDER ====================
    const founderData = {
      name: "Mr. Vijender Reddy Sirrappu",
      title: "Founder & Visionary",
      description:
        "Driven by a passion for creativity and connection, Mr. Vijender believes in creating a platform that brings people together — where every voice can be heard, every creator can grow, and every brand can shine.",
      imageUrl: "public/images/about/founder.png",
      socialLinks: {
        instagram: "https://www.instagram.com/collabskool/",
        linkedin: "#",
      },
      isActive: true,
    };

    const founder = await WebFounder.create(founderData);
    console.log(`✅ Created founder: ${founder.name}`);

    console.log("\n✨ Web CMS data seeding completed successfully!");
    console.log(
      `\n📊 Summary:\n- Reviews: ${reviews.length}\n- FAQs: ${faqs.length}\n- Blogs: ${blogs.length}\n- Features: ${features.length}\n- About Us: ${aboutUs.length}\n- Founder: 1`
    );
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    throw error;
  }
};

export default seedWebCMSData;

async function main() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log(`Connected to DB: ${config.db.name}`);

  try {
    await seedWebCMSData();
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("❌ Web CMS seed failed:", error);
    process.exit(1);
  });
}
