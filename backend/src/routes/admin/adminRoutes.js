// src/routes/admin/adminRoutes.js
const express = require("express");
const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const genderRoutes = require("./genderRoutes");
const applicationRoutes = require("./applicationRoutes");
const legalRoutes = require("./legalRoutes");
const subscriptionRoutes = require("./subscriptionRoutes");
const paymentRoutes = require("./paymentRoutes");
const featureRoutes = require("./featureRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const socialiteKeyRoutes = require("./socialiteKeyRoutes");
const reportRoutes = require("./reportRoutes");
const stripePlanRoutes = require("./stripePlanRoutes");
const eventRoutes = require("./eventRoutes");
const supportQueryRoutes = require("./supportQueryRoutes");

// Import other route files here as needed

const router = express.Router();
// Mount routes
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/application", applicationRoutes);
router.use("/genders", genderRoutes);
router.use("/legal", legalRoutes);
router.use("/subscriptions", subscriptionRoutes);
router.use("/payments", paymentRoutes);
router.use("/features", featureRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/socialite-keys", socialiteKeyRoutes);
router.use("/reports", reportRoutes);
router.use("/stripe-plans", stripePlanRoutes);
router.use("/events", eventRoutes);
router.use("/support-queries", supportQueryRoutes);

module.exports = router;
