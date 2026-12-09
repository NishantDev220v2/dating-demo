// src/models/Role.js
const mongoose = require("mongoose");

const RoleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

// Export the model
const Role = mongoose.model("Role", RoleSchema);

module.exports = Role;
