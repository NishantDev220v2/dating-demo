// src/controllers/customer/supportQueryController.js
const SupportQuery = require("../../models/SupportQuery");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

/**
 * @route   POST /api/v1/support-queries
 * @desc    Submit a support query from the public support form
 * @access  Public (no auth required)
 */
const submitSupportQuery = async (req, res) => {
  try {
    const { name, email, topic, subject, message } = req.body;

    // --- Basic validation ---
    const errors = {};

    if (!name || name.trim().length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(email.trim())) {
      errors.email = "A valid email address is required.";
    }

    const validTopics = [
      "Account Issues",
      "Matching & Discovery",
      "Events",
      "Messages & Chat",
      "Technical Support",
      "Privacy & Data Requests",
      "Billing & Premium",
      "Feedback & Suggestions",
      "Other",
    ];
    if (!topic || !validTopics.includes(topic)) {
      errors.topic = "Please select a valid topic.";
    }

    if (topic === "Other" && (!subject || subject.trim().length < 2)) {
      errors.subject =
        "Please provide a subject when selecting Other as the topic.";
    }

    if (!message || message.trim().length < 10) {
      errors.message = "Message must be at least 10 characters.";
    }

    if (Object.keys(errors).length > 0) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Validation failed",
        errors
      );
    }

    const query = await SupportQuery.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      topic,
      subject: topic === "Other" ? subject.trim() : null,
      message: message.trim(),
    });

    // Real-time socket notification to admin
    try {
      const { getIO } = require("../../utils/socket");
      const io = getIO();
      if (io) {
        const openCount = await SupportQuery.countDocuments({
          status: { $in: ["Open", "In Progress"] },
        });
        io.emit("newSupportQuery", {
          query,
          openCount,
        });
        io.emit("supportQueryCountUpdated", {
          openCount,
        });
        console.log(`[SOCKET] Emitted newSupportQuery. Open count: ${openCount}`);
      }
    } catch (socketErr) {
      console.error("Socket emit failed on newSupportQuery:", socketErr);
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Your message has been sent. We will get back to you within 24 hours.",
      { id: query._id }
    );
  } catch (error) {
    console.error("Error submitting support query:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to submit support query",
      { message: error.message }
    );
  }
};

module.exports = { submitSupportQuery };
