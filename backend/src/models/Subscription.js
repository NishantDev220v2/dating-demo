const mongoose = require("mongoose");

const SubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    }, // One sub per user
    
    provider: { type: String, required: true }, // "stripe", "ios", "android"
    planName: { type: String, required: true }, // "monthly", "yearly", etc.
    status: { type: String, default: "pending" }, // "active", "pending", "past_due", "canceled"
    lastPaymentStatus: { type: String, default: "pending" }, // "succeeded", "failed", "pending"
    lastPaymentDate: { type: Date },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    
    // ✅ Stripe-specific fields
    stripeSubscriptionId: { 
      type: String, 
      sparse: true,  // Allows null for non-Stripe subscriptions
      index: true    // Index for faster webhook lookups
    },
    
    // ✅ ADDED: Reference to the StripePlan (for populate in profile)
    stripePlanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StripePlan",
      required: false, // Only required for Stripe subscriptions
    },
    
    // ✅ Email deduplication tracker
    lastConfirmationEmailSentAt: { type: Date },
    lastConfirmationEmailSubscriptionId: { type: String },
    lastConfirmationEmailPeriodEnd: { type: Date },

    // iOS subscription metadata
    meta_data_ios: {
      transactionDate: { type: Date },
      transactionId: { type: String },
      productId: { type: String },
      transactionReceipt: { type: String }, // Base64 receipt
    },
    
    // Android subscription metadata
    meta_data_android: {
      purchaseToken: { type: String },
      productId: { type: String },
      orderId: { type: String },
      packageName: { type: String },
    },
  },
  { timestamps: true },
);

// Index for faster lookups
SubscriptionSchema.index({ userId: 1, provider: 1 });

module.exports = mongoose.model("Subscription", SubscriptionSchema);