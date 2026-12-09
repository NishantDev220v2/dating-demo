// src/models/Application.js
const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Application name is required"],
      trim: true,
      default: "Duple Match",
    },
    logo: {
      url: { type: String },
      publicId: { type: String },
      type: { type: String },
    },
    primaryColor: {
      type: String, // Hex code, e.g., "#FF5733"
      trim: true,
      default: "#FF5733",
    },
    secondaryColor: {
      type: String,
      trim: true,
      default: "#C70039",
    },
    fontStyle: {
      type: String,
      trim: true,
      default: "Roboto",
    },
    tagLine: {
      type: String,
      trim: true,
      default: "Dating App",
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Application", applicationSchema);
