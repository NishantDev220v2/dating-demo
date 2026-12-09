// src/seeders/subscriptionSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const Subscription = require("../models/Subscription");
const Application = require("../models/Application");

dotenv.config();

const SubscriptionSeeder = async () => {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Find an application to link subscriptions to
    const application = await Application.findOne();
    if (!application) {
      console.error(
        "❌ No application found. Please seed an application first."
      );
      process.exit(1);
    }

    // Clear existing subscriptions
    await Subscription.deleteMany({});
    console.log("🧹 Cleared previous subscription data");

    // Define subscriptions to seed
    const subscriptions = [
      {
        planName: "Basic",
        price: 4.99,
        billingCycle: "monthly",
        features: ["basic matches", "limited profile views"],
        paymentGateway: "stripe",
        application: application._id,
        isActive: true,
      },
      {
        planName: "Premium",
        price: 9.99,
        billingCycle: "monthly",
        features: ["unlimited matches", "ad-free", "profile boost"],
        paymentGateway: "stripe",
        application: application._id,
        isActive: true,
      },
      {
        planName: "Elite",
        price: 99.99,
        billingCycle: "annual",
        features: ["unlimited matches", "ad-free", "priority support"],
        paymentGateway: "stripe",
        application: application._id,
        isActive: true,
      },
    ];

    // Insert subscriptions
    const createdSubscriptions = await Subscription.create(subscriptions);
    console.log(
      `✅ Successfully seeded ${createdSubscriptions.length} subscription plans`
    );

    console.log("✨ Subscription seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("❌ Error seeding subscriptions:", error.message);
    process.exit(1); // Exit with error code
  }
};

// Execute seeder if run directly
if (require.main === module) {
  SubscriptionSeeder();
}

module.exports = SubscriptionSeeder;
