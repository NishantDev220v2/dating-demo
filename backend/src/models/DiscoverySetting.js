const mongoose = require("mongoose");

const DiscoverySettingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  ageRange: { type: Number },
  interestedGender: { type: mongoose.Schema.Types.ObjectId, ref: "Gender" },  
  lookingFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  openTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  languages: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  familyPlans: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  loveStyle: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  pets: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  drinking: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  smoking: [{ type: mongoose.Schema.Types.ObjectId, ref: "DiscoverySettingOption" }],
  discoveryRadius: {
    type: Number, // Radius in meters (e.g., 20000 for 20km)
    default: 20000, // Default 20km
    required: true,
  },
});

module.exports = mongoose.model("DiscoverySetting", DiscoverySettingSchema);