const mongoose = require("mongoose");

const eventParticipationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    status: {
      type: String,
      enum: ["interested", "going", "not_interested"],
      required: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
  },
  { timestamps: true }
);

eventParticipationSchema.index({ user: 1, event: 1 }, { unique: true });
eventParticipationSchema.index({ event: 1, status: 1 });

module.exports = mongoose.model("EventParticipation", eventParticipationSchema);
