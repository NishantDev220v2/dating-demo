// src/seeders/reportSeeder.js
const Report = require("../models/Report");
const User = require("../models/User");
const Role = require("../models/Role");
const connectToDatabase = require("../config/db");

const dotenv = require("dotenv");

dotenv.config();

const seedReports = async () => {
  try {
    await connectToDatabase();
    console.log("📊 Connected to database successfully");
    // Find Customer and Admin roles
    const customerRole = await Role.findOne({ name: "Customer" });
    const adminRole = await Role.findOne({ name: "Admin" });

    if (!customerRole || !adminRole) {
      throw new Error("Customer or Admin role not found");
    }

    // Find sample users
    const customers = await User.find({ role: customerRole._id }).limit(5);
    const admin = await User.findOne({ role: adminRole._id });

    if (customers.length < 2 || !admin) {
      throw new Error("Not enough customers or admin found for seeding");
    }

    // Clear existing reports
    await Report.deleteMany({});
    console.log("🧹 Cleared previous reports data");

    // Sample report data
    const reports = [
      {
        reportedBy: customers[0]._id, // John Doe
        reportedTo: customers[1]._id, // Jane Smith
        reason: "Inappropriate Comments",
        comments: "Posted offensive remarks in chat",
        status: "Pending",
        createdBy: admin._id,
      },
      {
        reportedBy: customers[2]._id, // Alice Brown
        reportedTo: customers[3]._id, // Bob Wilson
        reason: "Harassment",
        comments: "Sent threatening messages",
        status: "Reviewed",
        createdBy: admin._id,
      },
      {
        reportedBy: customers[1]._id, // Jane Smith
        reportedTo: customers[4]._id, // Emma Davis
        reason: "Fake Profile",
        comments: "Suspected fake account with stolen images",
        status: "Pending",
        createdBy: admin._id,
      },
      {
        reportedBy: customers[3]._id, // Bob Wilson
        reportedTo: customers[0]._id, // John Doe
        reason: "Spam",
        comments: "Repeatedly posting promotional content",
        status: "Resolved",
        createdBy: admin._id,
      },
      {
        reportedBy: customers[4]._id, // Emma Davis
        reportedTo: customers[2]._id, // Alice Brown
        reason: "Offensive Content",
        comments: "Shared inappropriate images",
        status: "Pending",
        createdBy: admin._id,
      },
    ];

    // Insert reports
    await Report.insertMany(reports);
    console.log("✨ Reports seeding completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding reports:", error);
    process.exit(1);
  }
};

seedReports();
