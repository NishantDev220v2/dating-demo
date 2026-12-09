// seeders/userSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const User = require("../models/User");
const Role = require("../models/Role");
const bcrypt = require("bcryptjs");

dotenv.config();

const UserSeeder = async () => {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing users
    await User.deleteMany();
    console.log("🧹 Cleared previous user data");

    // Find the Admin role
    const adminRole = await Role.findOne({ name: "Admin" });
    if (!adminRole) {
      console.error(
        "❌ Admin role not found! Please run the role seeder first."
      );
      process.exit(1);
    }
    console.log(`📋 Found Admin role with ID: ${adminRole._id}`);

    // Create admin user
    const adminUser = {
      fullName: "Admin User",
      firstName: "Admin",
      lastName: "User",
      // email: "adminuser@everbond.com",
      email: "webdev@yopmail.com",
      password: "secret123", // This will be hashed by the pre-save hook
      role: adminRole._id,
      isActive: true,
      emailVerified: true,
    };

    const createdUser = await User.create(adminUser);
    console.log(`✅ Successfully created admin user: ${createdUser.email}`);

    console.log("✨ User seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("❌ Error seeding users:", error.message);
    process.exit(1); // Exit with error code
  }
};

// Execute seeder if run directly
if (require.main === module) {
  UserSeeder();
}

module.exports = UserSeeder;
