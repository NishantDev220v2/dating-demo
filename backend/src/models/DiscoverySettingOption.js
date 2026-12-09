
const mongoose = require("mongoose");

const DiscoverySettingOptionSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: [
      "lookingFor",
      "openTo",
      "languages",
      "familyPlans",
      "loveStyle",
      "pets",
      "drinking",
      "smoking"
    ],
    required: true
  },
  option: { type: String, required: true }
});

module.exports = mongoose.model("DiscoverySettingOption", DiscoverySettingOptionSchema);