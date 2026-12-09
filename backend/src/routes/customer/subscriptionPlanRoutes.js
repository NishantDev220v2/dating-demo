const express = require("express");
const router = express.Router();

// Import controller functions for subscription plan handling
const {
  getSubscriptionPlans,
  getStripeConfig,
  getMySubscriptionPlan,
  syncSubscriptionPlan,
  upgradeSubscriptionPlan,
  cancelSubscriptionPlan,
  handleWebhook
} = require("../../controllers/customer/subscriptionPlanController");

// Subscription plans retrieval route
/**
 * @route GET /
 * @desc Retrieve list of available subscription plans
 * @access Private
 */
router.get("/", getSubscriptionPlans);

/**
 * @route GET /stripe-config
 * @desc Stripe publishable key for client-side Elements (web)
 * @access Private
 */
router.get("/stripe-config", getStripeConfig);

// Current subscription plan retrieval route
/**
 * @route GET /current
 * @desc Retrieve the authenticated user's current subscription plan
 * @access Private
 */
router.get("/current", getMySubscriptionPlan);

/**
 * @route POST /sync
 * @desc Sync and reconcile the authenticated user's subscription with Stripe
 * @access Private
 */
router.post("/sync", syncSubscriptionPlan);

// Subscription plan upgrade route
/**
 * @route POST /upgrade
 * @desc Upgrade the authenticated user's subscription plan
 * @access Private
 */
router.post("/upgrade", upgradeSubscriptionPlan);

// Subscription plan cancellation route
/**
 * @route POST /cancel
 * @desc Cancel the authenticated user's subscription plan
 * @access Private
 */
router.post("/cancel", cancelSubscriptionPlan);

module.exports = router;