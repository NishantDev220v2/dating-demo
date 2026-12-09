const MaritalStatus = require("../../models/MaritalStatus");
const {
  responseOnSuccess,
  responseOnFailure,
} = require("../../helpers/responseHelper"); // Adjust path to your response utilities
const HTTP_STATUS = require("../../helpers/responseHelper"); // Adjust path to your HTTP status constants

const getMaritalStatuses = async (req, res) => {
  try {
    // Fetch all marital statuses
    const statuses = await MaritalStatus.find();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Marital statuses fetched successfully",
      statuses
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch marital statuses",
      { message: error.message }
    );
  }
};

module.exports = getMaritalStatuses;
