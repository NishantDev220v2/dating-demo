const connectToDatabase = require("../config/db");
const mongoose = require("mongoose");
const Religion = require("../models/Religion");
const dotenv = require("dotenv");

dotenv.config();

// Seed data
const religions = [
    "Hinduism",
    "Spiritualism",
    "Islam",
    "Christianity",
    "Atheism",
    "Agnosticism",
    "Buddhism",
    "Judaism",
    "Zoroastrianism",
    "Sikhism",
    "Jainism",
    "Other",
  ];

const seedReligions = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing records
    await Religion.deleteMany({});
    console.log("🧹 Existing Religions cleared");

    // Insert new records
    const formattedData = religions.map((name) => ({ name }));
    await Religion.insertMany(formattedData);
    console.log("✨ Religions seeding completed successfully");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding Religions:", error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
  }
};

// Execute only if run directly
if (require.main === module) {
  seedReligions();
}

module.exports = seedReligions;
