// src/models/Payment.js
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    gatewayName: {
      type: String,
      required: [true, "Gateway name is required"],
      enum: ["stripe", "paypal", "razorpay"], // Supported gateways
      trim: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: [true, "Application reference is required"],
    },
    isSandbox: {
      type: Boolean,
      default: true, // Default to sandbox mode
    },
    sandboxKeys: {
      publicKey: {
        type: String,
        required: [true, "Sandbox public key is required"],
      },
      secretKey: {
        type: String,
        required: [true, "Sandbox secret key is required"],
      },
    },
    liveKeys: {
      publicKey: {
        type: String,
        required: [true, "Live public key is required"],
      },
      secretKey: {
        type: String,
        required: [true, "Live secret key is required"],
      },
    },
    isActive: {
      type: Boolean,
      default: true, // Active by default
    },
  },
  {
    timestamps: true,
    // Ensure unique combination of gatewayName and application
    indexes: [{ key: { gatewayName: 1, application: 1 }, unique: true }],
  }
);

module.exports = mongoose.model("Payment", paymentSchema);
