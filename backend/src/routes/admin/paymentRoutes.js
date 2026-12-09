// src/routes/admin/paymentRoutes.js
const express = require("express");
const router = express.Router();
const {
  createPayment,
  getPayments,
  updatePayment,
  deletePayment,
} = require("../../controllers/admin/paymentController");
const { protect } = require("../../middleware/authMiddleware");

router.post("/", protect, createPayment); // Admin only
router.get("/", protect, getPayments); // Admin only
router.patch("/:id", protect, updatePayment); // Admin only
router.delete("/:id", protect, deletePayment); // Admin only

module.exports = router;
