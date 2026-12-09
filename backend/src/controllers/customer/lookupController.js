const Gender = require("../../models/Gender");
const MaritalStatus = require("../../models/MaritalStatus");
const Religion = require("../../models/Religion");
const Intent = require("../../models/Intent");

const getGenders = async (req, res) => {
  try {
    const genders = await Gender.find();
    res.status(200).json({ success: true, data: genders });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch genders", error: error.message });
  }
};

const getMaritalStatuses = async (req, res) => {
  try {
    const statuses = await MaritalStatus.find();
    res.status(200).json({ success: true, data: statuses });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch marital statuses", error: error.message });
  }
};

const getReligions = async (req, res) => {
  try {
    const religions = await Religion.find();
    res.status(200).json({ success: true, data: religions });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch religions", error: error.message });
  }
};

const getIntents = async (req, res) => {
  try {
    const intents = await Intent.find();
    res.status(200).json({ success: true, data: intents });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch intents", error: error.message });
  }
};

module.exports = {
  getGenders,
  getMaritalStatuses,
  getReligions,
  getIntents,
};
