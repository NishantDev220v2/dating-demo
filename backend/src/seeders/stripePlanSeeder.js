// src/seeders/stripePlanSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const StripePlan = require("../models/StripePlan");
const Application = require("../models/Application");

dotenv.config();

const seedStripePlans = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");
    // Find or create the "Duple Match" application
    let everBondApp = await Application.findOne({ name: "Duple Match" });

    // Clear existing StripePlan documents
    await StripePlan.deleteMany({});
    console.log("🧹 Existing StripePlan documents cleared");

    // Sample plan data
    const plans = [
      {
        planName: "Free Plan",
        price: 0,
        billingCycle: "none",
        planType: "free",
        features: [
          {
            swipe: { type: "limited", swipeCount: 15 },
            messaging: false,
            visibility: false,
          },
        ],
        application: everBondApp._id,
        isActive: true,
      },
    ];

    // Insert plans
    await StripePlan.insertMany(plans);
    console.log("✨ Stripe Plan seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("Error seeding Stripe plans:", error);
    process.exit(1);
  }
};

seedStripePlans();
