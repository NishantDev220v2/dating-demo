const Legal = require("../../models/Legal");
const {
  responseOnSuccess,
  responseOnFailure,
} = require("../../helpers/responseHelper"); // Adjust path to your response utilities
const HTTP_STATUS = require("../../helpers/responseHelper"); // Adjust path to your HTTP status constants

const getLegals = async (req, res) => {
  try {
    const { id } = req.params;

    if (id) {
      // Fetch single legal document by ID
      const legal = await Legal.findOne({ _id: id, isActive: true });

      if (!legal) {
        return responseOnFailure(
          res,
          HTTP_STATUS.NOT_FOUND,
          `No active legal document found with ID "${id}"`,
          { message: `Legal document with ID "${id}" not found or inactive` }
        );
      }

      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Legal document fetched successfully",
        legal
      );
    } else {
      // Fetch all active legal documents
      const legals = await Legal.find({ isActive: true });

      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Legal documents fetched successfully",
        legals
      );
    }
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch legal document(s)",
      { message: error.message }
    );
  }
};

module.exports = getLegals;
