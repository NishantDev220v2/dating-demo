// src/models/Legal.js
const mongoose = require("mongoose");

const legalSchema = new mongoose.Schema(
  {
    legalName: {
      type: String,
      required: [true, "Legal name is required"],
      enum: ["Privacy Policy", "Terms of Service", "Privacy Preferences", "Cookies Policy"], // Restrict to specific types
      trim: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: [true, "Application reference is required"],
    },
    isActive: {
      type: Boolean,
      default: true, // Active by default
    },
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true, // The actual policy text or JSON for preferences
    },
  },
  {
    timestamps: true,
    // Ensure unique combination of legalName and application
    indexes: [{ key: { legalName: 1, application: 1 }, unique: true }],
  }
);

module.exports = mongoose.model("Legal", legalSchema);
