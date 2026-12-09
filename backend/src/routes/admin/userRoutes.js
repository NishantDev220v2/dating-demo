// src/routes/userRoutes.js
const express = require("express");

const {
  getCurrentUser,
  getUsers,
  getUserById,
  changePassword,
  addUser,
  getUsersByRole,
  updateUserStatus,
  deleteUser,
  sendAdminUserOtp,
  verifyAdminUserOtp,
  uploadPhoto,
  createAdminUser,
  getAdminUsers,
  updateAdminUser,
  updateAdminUserStatus,
  deleteAdminUser,
} = require("../../controllers/admin/userController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");
const multer = require("multer");
const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

const router = express.Router();

router.use(protect);

/**
 * Admin User Management routes (Admin only)
 * @route POST /api/v1/admin/users/admins
 * @route GET /api/v1/admin/users/admins
 * @route PUT /api/v1/admin/users/admins/:id
 * @route PATCH /api/v1/admin/users/admins/:id/status
 * @route DELETE /api/v1/admin/users/admins/:id
 */
router.post("/admins", authorizedTo("Admin"), createAdminUser);
router.get("/admins", authorizedTo("Admin"), getAdminUsers);
router.put("/admins/:id", authorizedTo("Admin"), updateAdminUser);
router.patch("/admins/:id/status", authorizedTo("Admin"), updateAdminUserStatus);
router.delete("/admins/:id", authorizedTo("Admin"), deleteAdminUser);

/**
 * @route POST /api/v1/admin/users/send-otp
 * @route POST /api/v1/admin/users/verify-otp
 * @route POST /api/v1/admin/users/upload-photo
 */
router.post("/send-otp", authorizedTo("Admin"), sendAdminUserOtp);
router.post("/verify-otp", authorizedTo("Admin"), verifyAdminUserOtp);
router.post("/upload-photo", authorizedTo("Admin"), uploadMemory.single("photo"), uploadPhoto);

/**
 * @route GET /api/v1/admin/users/me
 * @desc Get the logged-in admin profile
 */
router.get("/me", authorizedTo("Admin"), getCurrentUser);

/**
 * @route GET /api/v1/admin/users/role/user
 * @desc Fetch customer users with pagination
 */
router.get("/role/user", authorizedTo("Admin"), getUsersByRole);

/**
 * @route POST /api/v1/admin/users/change-password
 */
router.post("/change-password", authorizedTo("Admin"), changePassword);

/**
 * @route POST /api/v1/admin/users/add
 * @route POST /api/v1/admin/users
 */
router.post("/add", authorizedTo("Admin"), addUser);
router.post("/", authorizedTo("Admin"), addUser);

/**
 * @route GET /api/v1/admin/users
 * @desc List users with filters, or current admin when unfiltered (legacy)
 */
router.get("/", getUsers);

/**
 * @route GET /api/v1/admin/users/:id
 */
router.get("/:id", authorizedTo("Admin"), getUserById);

/**
 * @route PATCH /api/v1/admin/users/:id/status
 */
router.patch("/:id/status", authorizedTo("Admin"), updateUserStatus);

/**
 * @route DELETE /api/v1/admin/users/:id
 */
router.delete("/:id", authorizedTo("Admin"), deleteUser);

module.exports = router;
