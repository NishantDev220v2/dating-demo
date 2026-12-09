// src/seeders/applicationSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const Application = require("../models/Application");
const User = require("../models/User");

dotenv.config();

const ApplicationSeeder = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    await Application.deleteMany();
    console.log("🧹 Cleared previous application data");

    const adminUser = await User.findOne({ email: "webdev@yopmail.com" });
    if (!adminUser) {
      console.error(
        "❌ Admin user (webdev@yopmail.com) not found! Please run the user seeder first."
      );
      process.exit(1);
    }
    console.log(`📋 Found admin user with ID: ${adminUser._id}`);

    const appData = {
      name: "Everbind",
      logo: "uploads/logos/default-logo.png", // Placeholder; assumes a default file exists
      primaryColor: "#FF5733",
      secondaryColor: "#C70039",
      fontStyle: "Roboto",
      user_id: adminUser._id,
    };

    const createdApp = await Application.create(appData);
    console.log(`✅ Successfully seeded application: ${createdApp.name}`);

    console.log("✨ Application seeding completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding application:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  ApplicationSeeder();
}

module.exports = ApplicationSeeder;
