const connectToDatabase = require("../config/db");
const mongoose = require("mongoose");
const MaritalStatus = require("../models/MaritalStatus");
const dotenv = require("dotenv");

dotenv.config();

// Seed data
const maritalStatuses = [
  "Single",
  "Single with kid(s)",
  "Divorced",
  "Divorced with kid(s)",  
  "Widowed",
  "Widowed with kid(s)",
  "Separated",
  "Separated with kid(s)",
];

const seedMaritalStatuses = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing records
    await MaritalStatus.deleteMany({});
    console.log("🧹 Existing Marital Statuses cleared");

    // Format and insert new records
    const formattedData = maritalStatuses.map((status) => ({
      name: status,
    }));

    await MaritalStatus.insertMany(formattedData);
    console.log("✨ Marital Statuses seeding completed successfully");

    process.exit(0); // Exit successfully
  } catch (error) {
    console.error("❌ Error seeding Marital Statuses:", error);
    process.exit(1); // Exit with error
  } finally {
    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
  }
};

// Run the seeder directly
if (require.main === module) {
  seedMaritalStatuses();
}

module.exports = seedMaritalStatuses;
