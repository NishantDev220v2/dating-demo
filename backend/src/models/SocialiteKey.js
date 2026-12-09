// src/models/SocialiteKey.js
const mongoose = require("mongoose");

const socialiteKeySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true, // e.g., "google", "facebook", "apple"
    },
    publicKey: {
      type: String,
      required: true,
      trim: true,
    },
    secretKey: {
      type: String,
      required: true,
      trim: true,
    },
    callbackUrl: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // Tracks which admin created it
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SocialiteKey", socialiteKeySchema);
