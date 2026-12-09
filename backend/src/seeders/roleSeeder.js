// seeders/roleSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const Role = require("../models/Role");

dotenv.config();

const RoleSeeder = async () => {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Clear existing roles
    await Role.deleteMany();
    console.log("🧹 Cleared previous role data");

    // Define roles to seed
    const roles = [{ name: "Admin" }, { name: "Customer" }];

    // Insert roles
    const createdRoles = await Role.create(roles);
    console.log(`✅ Successfully seeded ${createdRoles.length} roles`);

    console.log("✨ Role seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("❌ Error seeding roles:", error.message);
    process.exit(1); // Exit with error code
  }
};

// Execute seeder if run directly
if (require.main === module) {
  RoleSeeder();
}

module.exports = RoleSeeder;
