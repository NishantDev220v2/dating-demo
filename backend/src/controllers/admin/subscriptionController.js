// src/controllers/admin/subscriptionController.js
const Subscription = require("../../models/Subscription");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

/**
 * Create a new subscription plan (Admin only)
 * @route POST /api/v1/admin/subscriptions
 */
const createSubscription = async (req, res) => {
  try {
    const { planName, price, billingCycle, features, paymentGateway } =
      req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can create subscription plans"
      );
    }

    // Validate request
    if (!planName || !price || !billingCycle) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Plan name, price, and billing cycle are required"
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

    // Check for duplicate plan
    const existingPlan = await Subscription.findOne({
      planName,
      application: applicationId,
    });
    if (existingPlan) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "Subscription plan already exists"
      );
    }

    // Create subscription plan
    const subscription = await Subscription.create({
      planName,
      price,
      billingCycle,
      features: features || [],
      paymentGateway: paymentGateway || "stripe",
      application: applicationId,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Subscription plan created successfully",
      { subscription }
    );
  } catch (error) {
    console.error("Error creating subscription:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create subscription plan",
      { message: error.message }
    );
  }
};

/**
 * Get all subscription plans (Admin or Public)
 * @route GET /api/v1/admin/subscriptions
 */
const getSubscriptions = async (req, res) => {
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

    // Fetch subscriptions (filter by application if authenticated)
    const query = applicationId
      ? { application: applicationId, isActive: true }
      : { isActive: true };
    const subscriptions = await Subscription.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Subscription.countDocuments(query);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Subscription plans retrieved successfully",
      {
        subscriptions,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve subscription plans",
      { message: error.message }
    );
  }
};

/**
 * Update a subscription plan (Admin only)
 * @route PATCH /api/v1/admin/subscriptions/:id
 */
const updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      planName,
      price,
      billingCycle,
      features,
      isActive,
      paymentGateway,
    } = req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can update subscription plans"
      );
    }

    // Find the subscription
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Subscription plan not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (
      subscription.application.toString() !== req.user.application.toString()
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only update subscription plans for your application"
      );
    }

    // Update fields if provided
    if (planName) {
      const existingPlan = await Subscription.findOne({
        planName,
        application: subscription.application,
        _id: { $ne: id },
      });
      if (existingPlan) {
        return responseOnFailure(
          res,
          HTTP_STATUS.CONFLICT,
          "Subscription plan name already exists"
        );
      }
      subscription.planName = planName;
    }
    if (price !== undefined) subscription.price = price;
    if (billingCycle) subscription.billingCycle = billingCycle;
    if (features) subscription.features = features;
    if (typeof isActive === "boolean") subscription.isActive = isActive;
    if (paymentGateway) subscription.paymentGateway = paymentGateway;

    const updatedSubscription = await subscription.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Subscription plan updated successfully",
      { subscription: updatedSubscription }
    );
  } catch (error) {
    console.error("Error updating subscription:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update subscription plan",
      { message: error.message }
    );
  }
};

/**
 * Delete a subscription plan (Admin only)
 * @route DELETE /api/v1/admin/subscriptions/:id
 */
const deleteSubscription = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can delete subscription plans"
      );
    }

    // Find and delete the subscription
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Subscription plan not found"
      );
    }

    // Ensure it belongs to the admin's application
    if (
      subscription.application.toString() !== req.user.application.toString()
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only delete subscription plans for your application"
      );
    }

    await subscription.deleteOne();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Subscription plan deleted successfully",
      null
    );
  } catch (error) {
    console.error("Error deleting subscription:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete subscription plan",
      { message: error.message }
    );
  }
};

module.exports = {
  createSubscription,
  getSubscriptions,
  updateSubscription,
  deleteSubscription,
};
