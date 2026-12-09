const Application = require("../../models/Application");
const { responseOnSuccess, responseOnFailure } = require("../../helpers/responseHelper"); // Adjust path to your response utilities
const HTTP_STATUS = require("../../helpers/responseHelper"); // Adjust path to your HTTP status constants

const getApplicationInfo = async (req, res) => {
  try {
    // Fetch all applications
    const applications = await Application.find();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Application information fetched successfully",
      applications 
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch Application Information",
      { message: error.message }
    );
  }
};

module.exports = getApplicationInfo;