const mongoose = require('mongoose');

const SubscriptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  stripePlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'StripePlan' },

  stripeSubscriptionId: { type: String, default: null },
  stripeCustomerId: { type: String, default: null },

  startDate: { type: Date, default: Date.now },
  expiresAt: { type: Date },
  cancelledAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Subscription', SubscriptionSchema);
