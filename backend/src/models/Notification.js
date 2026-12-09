const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: [
        "NEW_MESSAGE",
        "CRUSH",
        "FAVORITE",
        "REJECT",
        "MATCH",
        "EVENT_NEARBY",
        "EVENT_APPROACHING",
        "EVENT_UPDATED",
        "EVENT_MATCH",
        "EVENT_CONNECTION",
      ],
      index: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports  = mongoose.model("Notification", notificationSchema);
