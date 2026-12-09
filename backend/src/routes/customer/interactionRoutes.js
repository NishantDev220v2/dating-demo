const express = require("express");
const router = express.Router();

// Import controller functions for interaction handling
const {
  addInteraction,
  getInteractions,
  getCrushesOnMe
} = require("../../controllers/customer/interactionController");

// Crush information route
/**
 * @route GET /crush-on-me
 * @desc Retrieve list of users who have a crush on the authenticated user
 * @access Private
 */
router.get("/crush-on-me", getCrushesOnMe);

// Interaction creation route
/**
 * @route POST /
 * @desc Create a new interaction (e.g., like, pass, or crush)
 * @access Private
 */
router.post("/", addInteraction);

// Interaction list route
/**
 * @route GET /
 * @desc Retrieve list of interactions for the authenticated user
 * @access Private
 */
router.get("/", getInteractions);

module.exports = router;