const express = require("express");
const router = express.Router();

// Import controller functions for notification handling
const multer = require("multer");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

const {
  getmatchesChat,
  uploadChatMedia,
  uploadChatCiphertext,
} = require("../../controllers/customer/chatController");

/**
 * @route GET /
 * @desc List matched users for chat
 * @access Private
 */
router.get("/", getmatchesChat);

/**
 * @route POST /media
 * @desc Upload an image for a matched chat (Cloudinary)
 * @access Private
 */
router.post("/media", upload.single("image"), uploadChatMedia);

/**
 * @route POST /media-cipher
 * @desc Upload AES-GCM ciphertext for a matched chat (Cloudinary raw)
 * @access Private
 */
router.post("/media-cipher", upload.single("image"), uploadChatCiphertext);

module.exports = router;