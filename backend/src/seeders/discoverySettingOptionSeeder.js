const connectToDatabase = require("../config/db");
const mongoose = require("mongoose");
const DiscoverySettingOption = require("../models/DiscoverySettingOption");
const dotenv = require("dotenv");

dotenv.config();

// Seed data
const options = {
  lookingFor: ["Long-term relationship", "Short-term fun", "Marriage", "Friendship", "Open relationship", "Casual dating"],
  openTo: ["Monogamy", "Polyamory", "Ethical non-monogamy", "Open to anything", "Exploring"],
  languages: ["English", "Spanish", "Hindi", "French", "Mandarin", "Arabic", "German", "Portuguese"],
  familyPlans: ["Wants kids", "Doesn't want kids", "Open to kids", "Already has kids", "Not sure yet"],
  loveStyle: ["Physical touch", "Words of affirmation", "Acts of service", "Receiving gifts", "Quality time"],
  pets: ["Loves pets", "Has dogs", "Has cats", "Has other pets", "Not a pet person", "Allergic to pets"],
  drinking: ["Never", "Socially", "Occasionally", "Regularly", "Prefer not to say"],
  smoking: ["Never", "Occasionally", "Social smoker", "Regularly", "Trying to quit"]
};

const seedDiscoverySettingOptions = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing records
    await DiscoverySettingOption.deleteMany({});
    console.log("🧹 Existing Discovery Setting Options cleared");

    const entries = Object.entries(options).flatMap(([category, values]) =>
      values.map(option => ({ category, option }))
    );
  
    await DiscoverySettingOption.insertMany(entries);
    console.log("✨ Discovery Setting Options seeding completed successfully");

    process.exit(0); // Exit successfully
  } catch (error) {
    console.error("❌ Error seeding Discovery Setting Options:", error);
    process.exit(1); // Exit with error
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
  }
};

// Run the seeder directly
if (require.main === module) {
  seedDiscoverySettingOptions();
}

module.exports = seedDiscoverySettingOptions;
