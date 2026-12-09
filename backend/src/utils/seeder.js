// utils/seeder.js
const dotenv = require("dotenv");
const RoleSeeder = require("../seeders/roleSeeder");
const UserSeeder = require("../seeders/userSeeder");

dotenv.config();

/**
 * Run all seeders in the correct sequence
 */
const runSeeders = async () => {
  try {
    console.log("🌱 Starting database seeding process...");

    // Step 1: Seed roles first
    console.log("\n📊 STEP 1: Seeding roles");
    await RoleSeeder();

    // Step 2: Seed users (which depend on roles)
    console.log("\n👤 STEP 2: Seeding users");
    await UserSeeder();

    console.log("\n✅ All seeders completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Seeding process failed:", error);
    process.exit(1);
  }
};
module.exports = {
  runSeeders,
};
