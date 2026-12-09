const Religion = require("../../models/Religion");
const {
  responseOnSuccess,
  responseOnFailure,
} = require("../../helpers/responseHelper"); // Adjust path to your response utilities
const HTTP_STATUS = require("../../helpers/responseHelper"); // Adjust path to your HTTP status constants

const getReligions = async (req, res) => {
  try {
    // Fetch all religions
    const religions = await Religion.find();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Religions fetched successfully",
      religions
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch religions",
      { message: error.message }
    );
  }
};

module.exports = getReligions;
