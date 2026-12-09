const Gender = require("../../models/Gender");
const {
  responseOnSuccess,
  responseOnFailure,
} = require("../../helpers/responseHelper"); // Adjust path to your response utilities
const HTTP_STATUS = require("../../helpers/responseHelper"); // Adjust path to your HTTP status constants

const getGenders = async (req, res) => {
  try {
    const genders = await Gender.find();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Genders fetched successfully",
      genders
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch genders",
      { message: error.message }
    );
  }
};

module.exports = getGenders;
