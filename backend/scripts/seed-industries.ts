import mongoose from "mongoose";
import { config } from "../src/config/config";
import Industry from "../src/modals/industry.model";

const INDUSTRIES = [
  {
    name: "Technology",
    description: "Software, IT services, hardware, and digital solutions",
  },
  {
    name: "E-Commerce",
    description: "Online retail, marketplaces, and digital commerce",
  },
  {
    name: "Finance",
    description: "Banking, fintech, insurance, and financial services",
  },
  {
    name: "Healthcare",
    description: "Medical services, pharmaceuticals, and wellness",
  },
  {
    name: "Education",
    description: "Educational institutions, online learning, and training",
  },
  {
    name: "Real Estate",
    description: "Property development, real estate services, and construction",
  },
  {
    name: "Manufacturing",
    description: "Industrial production, factories, and production facilities",
  },
  {
    name: "Hospitality",
    description: "Hotels, restaurants, tourism, and travel services",
  },
  {
    name: "Retail",
    description: "Physical retail stores and brick-and-mortar businesses",
  },
  {
    name: "Logistics",
    description: "Transportation, shipping, and supply chain management",
  },
  {
    name: "Media & Entertainment",
    description: "Film, music, publishing, and entertainment content",
  },
  {
    name: "Telecommunications",
    description: "Telecom services, mobile, and communication infrastructure",
  },
  {
    name: "Automotive",
    description: "Car manufacturing, automotive services, and parts",
  },
  {
    name: "Agriculture",
    description: "Farming, agricultural products, and agribusiness",
  },
  {
    name: "Energy",
    description: "Oil, gas, renewable energy, and power generation",
  },
];

async function seedIndustries() {
  await mongoose.connect(config.db.url, { dbName: config.db.name });
  console.log("Connected to DB:", config.db.name);

  // Clear existing industries
  await Industry.deleteMany({});
  console.log("Cleared existing industries");

  // Create new industries
  const createdIndustries = await Industry.insertMany(INDUSTRIES);
  console.log(`✓ Created ${createdIndustries.length} industries`);

  // List created industries
  createdIndustries.forEach((industry) => {
    console.log(`  - ${industry.name}`);
  });

  console.log("\nSeeding complete!");
  await mongoose.disconnect();
}

seedIndustries().catch((err) => {
  console.error("Error seeding industries:", err);
  process.exit(1);
});
