// src/seeders/paymentSeeder.js
const dotenv = require("dotenv");
const connectToDatabase = require("../config/db");
const Payment = require("../models/Payment");
const Application = require("../models/Application");

dotenv.config();

const PaymentSeeder = async () => {
  try {
    // Connect to database
    await connectToDatabase();
    console.log("📊 Connected to database successfully");

    // Find an application to link payments to
    const application = await Application.findOne();
    if (!application) {
      console.error(
        "❌ No application found. Please seed an application first."
      );
      process.exit(1);
    }

    // Clear existing payment configurations
    await Payment.deleteMany({ application: application._id });
    console.log("🧹 Cleared previous payment data");

    // Define payment configurations to seed
    const payments = [
      {
        gatewayName: "stripe",
        application: application._id,
        isSandbox: true,
        sandboxKeys: {
          publicKey: "pk_test_demo_placeholder",
          secretKey: "sk_test_demo_placeholder",
        },
        liveKeys: {
          publicKey: "pk_live_demo_placeholder",
          secretKey: "sk_live_demo_placeholder",
        },
        isActive: true,
      },
      {
        gatewayName: "paypal",
        application: application._id,
        isSandbox: true,
        sandboxKeys: {
          publicKey: "sandbox_paypal_client_id",
          secretKey: "sandbox_paypal_secret",
        },
        liveKeys: {
          publicKey: "live_paypal_client_id",
          secretKey: "live_paypal_secret",
        },
        isActive: true,
      },
    ];

    // Insert payment configurations
    const createdPayments = await Payment.create(payments);
    console.log(
      `✅ Successfully seeded ${createdPayments.length} payment configurations`
    );

    console.log("✨ Payment seeding completed successfully");
    process.exit(0); // Exit with success code
  } catch (error) {
    console.error("❌ Error seeding payments:", error.message);
    process.exit(1); // Exit with error code
  }
};

// Execute seeder if run directly
if (require.main === module) {
  PaymentSeeder();
}

module.exports = PaymentSeeder;
