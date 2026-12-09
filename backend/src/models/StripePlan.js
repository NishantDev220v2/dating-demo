// src/models/StripePlan.js
const mongoose = require("mongoose");

const swipeSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["unlimited", "limited"],
    required: true,
  },
  swipeCount: {
    type: Number,
    min: [0, "Swipe count cannot be negative"],
    required: function () {
      return this.type === "limited"; // Required only for limited
    },
  },
});

const stripePlanSchema = new mongoose.Schema(
  {
    planName: {
      type: String,
      required: [true, "Plan name is required"],
      trim: true,
      unique: true, // Ensure unique plan names
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      default: null, // Optional
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    /** Optional per-currency amounts (same numeric value if not set — use `price`). */
    pricesByCurrency: {
      usd: { type: Number, min: 0 },
      gbp: { type: Number, min: 0 },
      eur: { type: Number, min: 0 },
    },
    billingCycle: {
      type: String,
      enum: ["monthly", "annual", "none"], // 'none' for free plans
      required: [true, "Billing cycle is required"],
    },
    planType: {
      type: String,
      enum: ["free", "paid"], // Distinguish free vs paid plans
      default: "paid",
    },
    features: [
      {
        swipe: swipeSchema,
        messaging: {
          type: Boolean, // True for enabled, false for disabled
          default: false,
        },
        visibility: {
          type: Boolean, // True for enabled, false for disabled
          default: false,
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true, // Active by default
    },
    /** Primary / legacy Stripe Price ID (typically USD). */
    stripePriceId: {
      type: String,
      unique: true, // Store Stripe Price ID
      sparse: true, // Allow null for free plans
    },
    /** Multi-currency Stripe Price IDs. */
    stripePriceIds: {
      usd: { type: String, default: null },
      gbp: { type: String, default: null },
      eur: { type: String, default: null },
    },
    stripePriceIdsLive: {
      usd: { type: String, default: null },
      gbp: { type: String, default: null },
      eur: { type: String, default: null },
    },
    stripePriceIdsTest: {
      usd: { type: String, default: null },
      gbp: { type: String, default: null },
      eur: { type: String, default: null },
    },
    stripeResponse: {
      type: Object, // Store full Stripe response
      default: {}, // Default to empty object
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("StripePlan", stripePlanSchema);
