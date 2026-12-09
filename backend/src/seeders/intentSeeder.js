const mongoose = require("mongoose");
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const Intent = require("../models/Intent");

dotenv.config();

const intents = [
  { name: "Long-term partner" },
  { name: "Long-term, open to short" },
  { name: "Short-term, open to long" },
  { name: "Short-term fun" },
  { name: "New Friends" },
  { name: "Still figuring it out" },
];

const seedIntents = async () => {
  try {
    await connectToDatabase();
    console.log("📡 Connected to DB");

    await Intent.deleteMany({});
    console.log("🧹 Existing intents cleared");

    await Intent.insertMany(intents);
    console.log("✅ Intents seeded successfully");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding intents:", err);
    process.exit(1);
  } finally {
    mongoose.connection.close();
  }
};

if (require.main === module) {
  seedIntents();
}

module.exports = seedIntents;
