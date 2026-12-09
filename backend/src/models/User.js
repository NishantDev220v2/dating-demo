// src/models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Make sure Role model is registered before User model
require("./Role");

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: false, trim: true },
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: false, // Remove default: null
    },
    password: {
      type: String,
      minlength: 6,
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    authProvider: {
      type: String,
      default: "everbond",
    },
    refreshToken: {
      type: String,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
    },
    emailVerificationExpires: {
      type: Date,
    },
    passwordResetToken: {
      type: String,
    },
    passwordResetExpires: {
      type: Date,
    },
    gender: { type: mongoose.Schema.Types.ObjectId, ref: "Gender" },
    maritalStatus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MaritalStatus",
    },
    religion: { type: mongoose.Schema.Types.ObjectId, ref: "Religion" },
    dob: { type: Date },
    pictures: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        type: { type: String, required: true },
      },
    ],
    profilePicture: {
      url: { type: String },
      publicId: { type: String },
      type: { type: String },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      default: null,
    },
    /** Stripe Customer ID for web/mobile card billing */
    stripeCustomerId: {
      type: String,
      default: null,
      sparse: true,
    },
    /**
     * ISO-3166 alpha-2 country used for billing currency (US/GB/IE…).
     * Prefer this over geo detection when present.
     */
    billingCountry: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 2,
      default: null,
    },
    pushNotificationsEnabled: {
      type: Boolean,
      default: true,
    },
    eventPublicParticipation: {
      type: Boolean,
      default: true,
    },
    eventShowInMatch: {
      type: Boolean,
      default: true,
    },
    eventCity: {
      type: String,
      trim: true,
    },
    eventState: {
      type: String,
      trim: true,
    },
    hasVisitedIceBreaker: {
      type: Boolean,
      default: false,
    },
    hasPlayedIceBreaker: {
      type: Boolean,
      default: false,
    },
    /** Web guided product tour completed (Driver.js) */
    guidedTourCompleted: {
      type: Boolean,
      default: false,
    },
    /** Tracks whether user has ever completed initial registration onboarding */
    hasCompletedOnboarding: {
      type: Boolean,
      default: false,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    deviceToken: {
      type: String,
    },
    deviceTokens: {
      type: [
        {
          token: { type: String, required: true },
          platform: {
            type: String,
            enum: ["ios", "android", "web", "unknown"],
            default: "unknown",
          },
          lastActiveAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    passwordChangedAt: {
      type: Date,
    },
    /** Set to true when user was created via Admin onboarding wizard — bypasses step checks */
    adminOnboarded: {
      type: Boolean,
      default: false,
    },
    /** Web Crypto ECDH P-256 public JWK (JSON string). Private key never stored in plaintext. */
    e2eePublicKey: {
      type: String,
      default: null,
    },
    e2eeKeyId: {
      type: String,
      default: null,
    },
    e2eePublicKeyUpdatedAt: {
      type: Date,
      default: null,
    },
    /** Previous public keys so peers can decrypt older envelopes after rotation. */
    e2eePublicKeyHistory: {
      type: [
        {
          keyId: { type: String, required: true },
          publicKey: { type: String, required: true },
          retiredAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    /**
     * Per-user secret used client-side (HKDF → AES-GCM) to wrap the identity backup.
     * Returned only to the authenticated owner via GET /profile/e2ee-identity.
     */
    e2eeBackupSecret: {
      type: String,
      default: null,
      select: false,
    },
    /** Client-wrapped identity bundle (private JWK ciphertext). */
    e2eeIdentityBackup: {
      v: { type: Number, default: null },
      keyId: { type: String, default: null },
      publicKey: { type: String, default: null },
      iv: { type: String, default: null },
      ct: { type: String, default: null },
      updatedAt: { type: Date, default: null },
    },
    /** Admin tab permissions. null = full access (super admin). Array of tab keys = restricted admin. */
    permissions: {
      type: [String],
      default: null,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Hash password before saving
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Automatically generate fullName before saving
UserSchema.pre("save", function (next) {
  // Only generate fullName if firstName or lastName is provided/modified
  if (
    this.isModified("firstName") ||
    this.isModified("lastName") ||
    !this.fullName
  ) {
    const first = this.firstName || "";
    const last = this.lastName || "";
    this.fullName = `${first} ${last}`.trim(); // Combine and trim extra spaces
  }
  next();
});

// Virtual field: Calculate age from DOB
UserSchema.virtual("age").get(function () {
  if (!this.dob) return null;
  const today = new Date();
  const birthDate = new Date(this.dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});
UserSchema.index({ phoneNumber: 1 }, { unique: true, sparse: true });
UserSchema.index({ location: "2dsphere" });

const User = mongoose.model("User", UserSchema);

module.exports = User;
