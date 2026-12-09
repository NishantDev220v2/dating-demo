// src/controllers/legalController.js
const Legal = require("../../models/Legal");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

/**
 * Create a new legal document (Admin only)
 * @route POST /api/v1/legal
 * @access Private (Admin only)
 */
const createLegal = async (req, res) => {
  try {
    const { legalName, content } = req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can create legal documents"
      );
    }

    // Validate request
    if (!legalName || !content) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Legal name and content are required"
      );
    }

    // Use the application from the logged-in admin
    const applicationId = req.user.application;
    if (!applicationId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "No application linked to this admin"
      );
    }

    // Check for duplicate legal document
    const existingLegal = await Legal.findOne({
      legalName,
      application: applicationId,
    });
    if (existingLegal) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        `A ${legalName} already exists for this application`
      );
    }

    // Create legal document
    const legal = await Legal.create({
      legalName,
      content,
      application: applicationId,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Legal document created successfully",
      { legal }
    );
  } catch (error) {
    console.error("Error creating legal document:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create legal document",
      { message: error.message }
    );
  }
};

/**
 * Get all legal documents (Public or Admin)
 * @route GET /api/v1/legal
 * @access Public (or restrict to Admin if needed)
 */
const getLegals = async (req, res) => {
  try {
    // Use the application from the logged-in user (if authenticated)
    const applicationId = req.user ? req.user.application : null;
    if (!applicationId && req.user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "No application linked to this user"
      );
    }

    // Set up pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Fetch legal documents (filter by application if authenticated)
    const query = applicationId
      ? { application: applicationId, isActive: true }
      : { isActive: true };

    // Add search filter by legalName if provided
    if (req.query.search) {
      query.legalName = { $regex: new RegExp(req.query.search, "i") }; // Case-insensitive partial match
    }

    const legals = await Legal.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Legal.countDocuments(query);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Legal documents retrieved successfully",
      {
        legals,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching legal documents:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve legal documents",
      { message: error.message }
    );
  }
};

/**
 * Update a legal document (Admin only)
 * @route PATCH /api/v1/legal/:id
 * @access Private (Admin only)
 */
const updateLegal = async (req, res) => {
  try {
    const { id } = req.params;
    const { legalName, content, isActive } = req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can update legal documents"
      );
    }

    // Find the legal document
    const legal = await Legal.findById(id);
    if (!legal) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Legal document not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (legal.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only update legal documents for your application"
      );
    }

    // Update fields if provided
    if (legalName) {
      const existingLegal = await Legal.findOne({
        legalName,
        application: legal.application,
        _id: { $ne: id },
      });
      if (existingLegal) {
        return responseOnFailure(
          res,
          HTTP_STATUS.CONFLICT,
          `A ${legalName} already exists for this application`
        );
      }
      legal.legalName = legalName;
    }
    if (content) legal.content = content;
    if (typeof isActive === "boolean") legal.isActive = isActive;

    const updatedLegal = await legal.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Legal document updated successfully",
      { legal: updatedLegal }
    );
  } catch (error) {
    console.error("Error updating legal document:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update legal document",
      { message: error.message }
    );
  }
};

/**
 * Delete a legal document (Admin only)
 * @route DELETE /api/v1/legal/:id
 * @access Private (Admin only)
 */
const deleteLegal = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can delete legal documents"
      );
    }

    // Find and delete the legal document
    const legal = await Legal.findById(id);
    if (!legal) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Legal document not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (legal.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only delete legal documents for your application"
      );
    }

    await legal.deleteOne();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Legal document deleted successfully",
      null
    );
  } catch (error) {
    console.error("Error deleting legal document:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete legal document",
      { message: error.message }
    );
  }
};

module.exports = {
  createLegal,
  getLegals,
  updateLegal,
  deleteLegal,
};
