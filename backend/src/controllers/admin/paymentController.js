// src/controllers/admin/paymentController.js
const Payment = require("../../models/Payment");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

/**
 * Create a new payment configuration (Admin only)
 * @route POST /api/v1/admin/payments
 */
const createPayment = async (req, res) => {
  try {
    const { gatewayName, isSandbox, sandboxKeys, liveKeys } = req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can create payment configurations"
      );
    }

    // Validate request
    if (
      !gatewayName ||
      !sandboxKeys ||
      !liveKeys ||
      !sandboxKeys.publicKey ||
      !sandboxKeys.secretKey ||
      !liveKeys.publicKey ||
      !liveKeys.secretKey
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Gateway name, sandbox keys, and live keys are required"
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

    // Check for duplicate payment configuration
    const existingPayment = await Payment.findOne({
      gatewayName,
      application: applicationId,
    });
    if (existingPayment) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        `A ${gatewayName} configuration already exists for this application`
      );
    }

    // Create payment configuration
    const payment = await Payment.create({
      gatewayName,
      isSandbox: isSandbox !== undefined ? isSandbox : true, // Default to sandbox
      sandboxKeys,
      liveKeys,
      application: applicationId,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Payment configuration created successfully",
      { payment }
    );
  } catch (error) {
    console.error("Error creating payment configuration:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create payment configuration",
      { message: error.message }
    );
  }
};

/**
 * Get all payment configurations (Admin only)
 * @route GET /api/v1/admin/payments
 */
const getPayments = async (req, res) => {
  try {
    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can view payment configurations"
      );
    }

    const applicationId = req.user.application;
    if (!applicationId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "No application linked to this admin"
      );
    }

    // Set up pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Fetch payment configurations
    const payments = await Payment.find({
      application: applicationId,
      isActive: true,
    })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Payment.countDocuments({
      application: applicationId,
      isActive: true,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Payment configurations retrieved successfully",
      {
        payments,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching payment configurations:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve payment configurations",
      { message: error.message }
    );
  }
};

/**
 * Update a payment configuration (Admin only)
 * @route PATCH /api/v1/admin/payments/:id
 */
const updatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { gatewayName, isSandbox, sandboxKeys, liveKeys, isActive } =
      req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can update payment configurations"
      );
    }

    // Find the payment configuration
    const payment = await Payment.findById(id);
    if (!payment) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Payment configuration not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (payment.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only update payment configurations for your application"
      );
    }

    // Update fields if provided
    if (gatewayName) {
      const existingPayment = await Payment.findOne({
        gatewayName,
        application: payment.application,
        _id: { $ne: id },
      });
      if (existingPayment) {
        return responseOnFailure(
          res,
          HTTP_STATUS.CONFLICT,
          `A ${gatewayName} configuration already exists`
        );
      }
      payment.gatewayName = gatewayName;
    }
    if (typeof isSandbox === "boolean") payment.isSandbox = isSandbox;
    if (sandboxKeys) {
      if (sandboxKeys.publicKey)
        payment.sandboxKeys.publicKey = sandboxKeys.publicKey;
      if (sandboxKeys.secretKey)
        payment.sandboxKeys.secretKey = sandboxKeys.secretKey;
    }
    if (liveKeys) {
      if (liveKeys.publicKey) payment.liveKeys.publicKey = liveKeys.publicKey;
      if (liveKeys.secretKey) payment.liveKeys.secretKey = liveKeys.secretKey;
    }
    if (typeof isActive === "boolean") payment.isActive = isActive;

    const updatedPayment = await payment.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Payment configuration updated successfully",
      { payment: updatedPayment }
    );
  } catch (error) {
    console.error("Error updating payment configuration:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update payment configuration",
      { message: error.message }
    );
  }
};

/**
 * Delete a payment configuration (Admin only)
 * @route DELETE /api/v1/admin/payments/:id
 */
const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can delete payment configurations"
      );
    }

    // Find and delete the payment configuration
    const payment = await Payment.findById(id);
    if (!payment) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Payment configuration not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (payment.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only delete payment configurations for your application"
      );
    }

    await payment.deleteOne();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Payment configuration deleted successfully",
      null
    );
  } catch (error) {
    console.error("Error deleting payment configuration:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete payment configuration",
      { message: error.message }
    );
  }
};

module.exports = {
  createPayment,
  getPayments,
  updatePayment,
  deletePayment,
};
