// src/routes/customer/supportQueryRoutes.js
const express = require("express");
const router = express.Router();
const { submitSupportQuery } = require("../../controllers/customer/supportQueryController");

// Public route — no authentication required
router.post("/", submitSupportQuery);

module.exports = router;
