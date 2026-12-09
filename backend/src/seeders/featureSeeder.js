// src/seeders/featureSeeder.js
const connectToDatabase = require("../config/db");
const Feature = require("../models/Feature");
const dotenv = require("dotenv");

dotenv.config();

// Seed data
const features = [
  {
    name: "unlimited matches",
    description: "Allows users to match with an unlimited number of profiles.",
    isActive: true,
  },
  {
    name: "ad-free",
    description: "Removes all advertisements from the user experience.",
    isActive: true,
  },
  {
    name: "profile boost",
    description: "Increases profile visibility to attract more matches.",
    isActive: true,
  },
];

const seedFeatures = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");
    // Clear existing features
    await Feature.deleteMany({});
    console.log("🧹 Existing features cleared");

    // Insert new features
    await Feature.insertMany(features);
    console.log("✨ Features seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("Error seeding features:", error);
    process.exit(1); // Exit with error code
  } finally {
    mongoose.connection.close();
    console.log("Database connection closed");
  }
};

// Execute seeder if run directly
if (require.main === module) {
  seedFeatures();
}
// Run the seeder
module.exports = seedFeatures;
