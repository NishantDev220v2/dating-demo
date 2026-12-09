const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  option: {
    type: String,
    required: true,
  },
  optionReferralId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DiscoverySettingOption',
    required: true,
  },
});

const questionSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['lookingFor', 'openTo', 'languages', 'familyPlans', 'loveStyle', 'pets', 'drinking', 'smoking'],
  },
  question: {
    type: String,
    required: true,
  },
  options: [optionSchema],
});

const iceBreakerSetSchema = new mongoose.Schema({
  set: {
    type: String,
    required: true,
  },
  questions: [questionSchema],
});

module.exports = mongoose.model('IceBreakerSet', iceBreakerSetSchema);
