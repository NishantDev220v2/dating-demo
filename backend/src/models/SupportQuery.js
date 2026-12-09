// src/models/SupportQuery.js
const mongoose = require("mongoose");

const TOPIC_OPTIONS = [
  "Account Issues",
  "Matching & Discovery",
  "Events",
  "Messages & Chat",
  "Technical Support",
  "Privacy & Data Requests",
  "Billing & Premium",
  "Feedback & Suggestions",
  "Other",
];

const supportQuerySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    topic: {
      type: String,
      required: true,
      enum: TOPIC_OPTIONS,
    },
    // Only used when topic === "Other"
    subject: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved"],
      default: "Open",
    },
    replies: [
      {
        replyMessage: {
          type: String,
          required: true,
          trim: true,
        },
        subject: {
          type: String,
          trim: true,
        },
        repliedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        repliedByEmail: {
          type: String,
        },
        repliedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("SupportQuery", supportQuerySchema);
