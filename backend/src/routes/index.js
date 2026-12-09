// src/routes/index.js
const express = require("express");
const adminRoutes = require("./admin/adminRoutes");
const customerRoutes = require("./customer/customerRoutes")

// Import other route files here as needed
const router = express.Router();
router.use("/admin", adminRoutes);
router.use("/",customerRoutes)

module.exports = router;
