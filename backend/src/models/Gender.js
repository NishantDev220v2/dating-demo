// src/models/Gender.js
const mongoose = require("mongoose");

const genderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Gender name is required"],
      trim: true,
      unique: true, // Ensure no duplicate gender names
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
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Gender", genderSchema);
