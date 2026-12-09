
const mongoose = require("mongoose");

const OTPRecordSchema = new mongoose.Schema({
  identifier: {
    type: String,
    required: true,
    unique: true, // Ensures only one OTP per identifier at a time
  },
  otp: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }
  },
}, { timestamps: true });

module.exports = mongoose.model("OTPRecord", OTPRecordSchema);