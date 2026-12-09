const express = require("express");
const router = express.Router();
const {
  generateAIDateSuggestions,
  getAISuggestionsForMatch,
} = require("../../controllers/customer/aiDateSuggestionsController");
const { protect } = require("../../middleware/authMiddleware");

// Generate AI suggestions for two matched users (admin or system use)
router.post("/generate", generateAIDateSuggestions);

// Get AI suggestions for current user's match (authenticated user)
router.get("/match/:matchedUserId", protect, getAISuggestionsForMatch);

module.exports = router;
