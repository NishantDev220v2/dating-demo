const mongoose = require("mongoose");

const EVENT_CATEGORIES = [
  "Concert",
  "Party",
  "Social Gathering",
  "Show",
  "Networking Event",
  "Sports",
  "Food & Drink",
];

const eventSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      required: [true, "Event category is required"],
    },
    startsAt: {
      type: Date,
      required: [true, "Event date and time is required"],
    },
    location: {
      type: String,
      required: [true, "Event location is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
    },
    coverImage: {
      type: String,
      default: "",
    },
    /** External ticket / listing URL (e.g. Eventbrite) */
    eventLink: {
      type: String,
      default: "",
      trim: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: undefined,
      },
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

eventSchema.index({ application: 1, startsAt: 1 });
eventSchema.index({ coordinates: "2dsphere" });
eventSchema.index({ city: 1, state: 1 });

module.exports = mongoose.model("Event", eventSchema);
module.exports.EVENT_CATEGORIES = EVENT_CATEGORIES;
