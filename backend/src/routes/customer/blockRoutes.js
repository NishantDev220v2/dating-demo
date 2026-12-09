const express = require("express");
const router = express.Router();

// Import controller functions for block handling
const {
  blockUser,
} = require("../../controllers/customer/blockController");


// Blodk User route
/**
 * @route POST /
 * @desc Block a user
 * @access Private
 */
router.post("/", blockUser);

module.exports = router;