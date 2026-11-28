import mongoose from "mongoose";
import { WebReview } from "../modals/webReview.model";
import { WebFaq } from "../modals/webFaq.model";
import { WebBlog } from "../modals/webBlog.model";
import { WebAboutus } from "../modals/webAboutus.model";
import { WebFounder } from "../modals/webFounder.model";
import { WebFeature } from "../modals/webFeature.model";

const seedWebCMS = async () => {
  try {
    console.log("🌱 Seeding Web CMS data...");

    // ============ REVIEWS DATA ============
    const reviewsData = [
      {
        name: "Aarav Mehta",
        role: "Brand Manager",
        message: "CollabSkool made influencer collaboration incredibly simple. Smooth onboarding and great results.",
        imageUrl: "/public/images/image2.jpg",
        displayOrder: 1,
      },
      {
        name: "Riya Sharma",
        role: "Content Creator",
        message: "I earned through shoutouts and brand campaigns while growing my audience. Love the experience!",
        imageUrl: "/public/images/image4.jpg",
        displayOrder: 2,
      },
      {
        name: "Kunal Verma",
        role: "Videographer/Editor",
        message: "A powerful platform for videographers to connect with brands. Professional and easy.",
        imageUrl: "/public/images/image.png",
        displayOrder: 3,
      },
      {
        name: "Neha Kapoor",
        role: "Marketing Lead",
        message: "The UI is clean, premium, and the collaborations are genuine. Highly recommended.",
        imageUrl: "/public/images/image2.jpg",
        displayOrder: 4,
      },
      {
        name: "Aditya Singh",
        role: "Influencer",
        message: "Best platform for creators who want real brand work, not spam.",
        imageUrl: "/public/images/image4.jpg",
        displayOrder: 5,
      },
    ];

    // ============ FAQ DATA ============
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
        category: "Monetization",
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

    // ============ FEATURES DATA ============
    const featuresData = [
      {
        title: "Creator & Videographer Portfolios",
        description: "Creators can showcase their work, skills, and experience to attract brands and users.",
        phoneImageUrl: "/public/images/about/phone-about.png",
        displayOrder: 1,
      },
      {
        title: "Personalized Shoutouts",
        description: "Request paid video or message shoutouts from influencers.",
        phoneImageUrl: "/public/images/phone4.png",
        displayOrder: 2,
      },
      {
        title: "Brand Campaigns",
        description: "Brands can launch campaigns and track performance easily.",
        phoneImageUrl: "/public/images/about/phone-about.png",
        displayOrder: 3,
      },
      {
        title: "Creator Marketplace",
        description: "Discover verified creators for collaboration instantly.",
        phoneImageUrl: "/public/images/verified.png",
        displayOrder: 4,
      },
      {
        title: "Secure Payments",
        description: "Safe and transparent payments for every collaboration.",
        phoneImageUrl: "/public/images/payments.png",
        displayOrder: 5,
      },
      {
        title: "Analytics Dashboard",
        description: "Track performance and campaign insights in real-time.",
        phoneImageUrl: "/public/images/Analytics.png",
        displayOrder: 6,
      },
    ];

    // ============ ABOUT US DATA ============
    const aboutUsData = {
      title: "About Us",
      description: "CollabSkool is a next-generation collaboration platform built to connect users, creators, videographers, influencers, and brands — all in one place.\n\nWe make it easy to discover trending creators, watch engaging reels, request personalized shoutouts for special moments, and build meaningful collaborations. Creators and videographers can showcase their work through professional profiles, earn through campaigns, and grow with a community that supports them.",
      mainImageUrl: "/public/images/about/phone-about.png",
      sectionType: "main",
    };

    // ============ FOUNDER DATA ============
    const founderData = {
      name: "Mr. Vijender Reddy Sirrappu",
      title: "Founder & Visionary of CollabSkool",
      description: "Visionary entrepreneur and founder of CollabSkool with a passion for connecting creators with opportunities.",
      imageUrl: "/public/images/about/founder.png",
      socialLinks: {
        linkedin: "https://www.linkedin.com/in/vijender-reddy",
        twitter: "https://twitter.com/vijender",
        instagram: "https://www.instagram.com/vijender",
      },
    };

    // ============ BLOGS DATA ============
    const blogsData = [
      {
        title: "Inside the Creator Collaboration Stack",
        slug: "inside-creator-collaboration-stack",
        description: "Map the workflow from discovery to delivery with systems that keep creators, brands, and videographers in sync.",
        content: "A deep dive into how Collab Skool connects creators, brands, and videographers across discovery, deals, and delivery.",
        category: "Creator Ops",
        imageUrl: "/public/images/phone2.png",
        readTime: 12,
        date: new Date("2025-11-08"),
        isFeature: true,
        displayOrder: 1,
      },
      {
        title: "The Shoutout Campaign Playbook",
        slug: "shoutout-campaign-playbook",
        description: "Learn how to structure, price, and scale personalized shoutouts without losing authenticity.",
        content: "A comprehensive guide to creating effective shoutout campaigns.",
        category: "Campaigns",
        imageUrl: "/public/images/image2.jpg",
        readTime: 7,
        date: new Date("2025-10-28"),
        isFeature: false,
        displayOrder: 2,
      },
      {
        title: "Building a Creator Kit That Converts",
        slug: "building-creator-kit",
        description: "Template the assets, pricing, and timelines that help brands say yes faster.",
        content: "Learn how to build a professional creator kit.",
        category: "Creator ops",
        imageUrl: "/public/images/phone.png",
        readTime: 9,
        date: new Date("2025-10-12"),
        isFeature: false,
        displayOrder: 3,
      },
      {
        title: "Designing Shoutouts That Feel Personal",
        slug: "designing-personal-shoutouts",
        description: "Story prompts and delivery tips to make every shoutout feel like a one-of-one moment.",
        content: "Create personalized shoutouts that resonate with your audience.",
        category: "Shoutouts",
        imageUrl: "/public/images/gift.png",
        readTime: 5,
        date: new Date("2025-09-24"),
        isFeature: false,
        displayOrder: 4,
      },
      {
        title: "Pricing Creator Collaborations Right",
        slug: "pricing-collaborations",
        description: "Align value, deliverables, and timelines so every collaboration feels fair and sustainable.",
        content: "A guide to pricing your creator collaborations correctly.",
        category: "Monetization",
        imageUrl: "/public/images/wallet.png",
        readTime: 10,
        date: new Date("2025-09-05"),
        isFeature: false,
        displayOrder: 5,
      },
      {
        title: "The Videographer Workflow Map",
        slug: "videographer-workflow-map",
        description: "Streamline pre-production, shooting, and delivery with a single shared collaboration hub.",
        content: "Optimize your videography workflow with our platform.",
        category: "Production",
        imageUrl: "/public/images/about/phone-about.png",
        readTime: 8,
        date: new Date("2025-08-21"),
        isFeature: false,
        displayOrder: 6,
      },
      {
        title: "Creator Growth Loops That Work",
        slug: "creator-growth-loops",
        description: "Build feedback loops that turn every collaboration into new followers and recurring partnerships.",
        content: "Learn growth strategies for creators.",
        category: "Growth",
        imageUrl: "/public/images/phone2.png",
        readTime: 6,
        date: new Date("2025-08-03"),
        isFeature: false,
        displayOrder: 7,
      },
    ];

    // Clear existing data
    await Promise.all([
      WebReview.deleteMany({}),
      WebFaq.deleteMany({}),
      WebFeature.deleteMany({}),
      WebAboutus.deleteMany({}),
      WebFounder.deleteMany({}),
      WebBlog.deleteMany({}),
    ]);

    // Insert new data
    await Promise.all([
      WebReview.insertMany(reviewsData),
      WebFaq.insertMany(faqsData),
      WebFeature.insertMany(featuresData),
      WebAboutus.create(aboutUsData),
      WebFounder.create(founderData),
      WebBlog.insertMany(blogsData),
    ]);

    console.log("✅ Web CMS data seeded successfully!");
  } catch (error) {
    console.error("❌ Error seeding Web CMS data:", error);
    throw error;
  }
};

export default seedWebCMS;
