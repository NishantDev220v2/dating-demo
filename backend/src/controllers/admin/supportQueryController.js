// src/controllers/admin/supportQueryController.js
const SupportQuery = require("../../models/SupportQuery");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const { sendSupportReplyEmail } = require("../../utils/emailService");

// Helper to broadcast open support queries count to admin sockets
const broadcastSupportQueryCount = async () => {
  try {
    const { getIO } = require("../../utils/socket");
    const io = getIO();
    if (io) {
      const openCount = await SupportQuery.countDocuments({
        status: { $in: ["Open", "In Progress"] },
      });
      io.emit("supportQueryCountUpdated", { openCount });
    }
  } catch (err) {
    console.error("Error broadcasting support query count:", err);
  }
};

/**
 * @route   GET /api/v1/admin/support-queries
 * @desc    Get all support queries with pagination, search, and status filter
 * @access  Admin
 */
const getAllSupportQueries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Search by name or email
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, "i");
      query.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    // Filter by status
    const validStatuses = ["Open", "In Progress", "Resolved"];
    if (req.query.status && validStatuses.includes(req.query.status)) {
      query.status = req.query.status;
    }

    // Filter by topic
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
    if (req.query.topic && validTopics.includes(req.query.topic)) {
      query.topic = req.query.topic;
    }

    const [queries, total] = await Promise.all([
      SupportQuery.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      SupportQuery.countDocuments(query),
    ]);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Support queries retrieved successfully",
      {
        queries,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching support queries:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve support queries",
      { message: error.message }
    );
  }
};

/**
 * @route   GET /api/v1/admin/support-queries/:id
 * @desc    Get a single support query by ID
 * @access  Admin
 */
const getSupportQueryById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = await SupportQuery.findById(id).populate(
      "replies.repliedBy",
      "firstName lastName email"
    );

    if (!query) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Support query not found"
      );
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Support query retrieved successfully",
      query
    );
  } catch (error) {
    console.error("Error fetching support query:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve support query",
      { message: error.message }
    );
  }
};

/**
 * @route   PATCH /api/v1/admin/support-queries/:id/status
 * @desc    Update the status of a support query
 * @access  Admin
 */
const updateSupportQueryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["Open", "In Progress", "Resolved"];
    if (!status || !validStatuses.includes(status)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `Status must be one of: ${validStatuses.join(", ")}`
      );
    }

    const query = await SupportQuery.findById(id);
    if (!query) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Support query not found"
      );
    }

    query.status = status;
    await query.save();

    // Broadcast updated count to admin sidebar
    broadcastSupportQueryCount();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Support query status updated successfully",
      query
    );
  } catch (error) {
    console.error("Error updating support query status:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update support query status",
      { message: error.message }
    );
  }
};

/**
 * @route   DELETE /api/v1/admin/support-queries/:id
 * @desc    Delete a support query
 * @access  Admin
 */
const deleteSupportQuery = async (req, res) => {
  try {
    const { id } = req.params;

    const query = await SupportQuery.findByIdAndDelete(id);
    if (!query) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Support query not found"
      );
    }

    // Broadcast updated count to admin sidebar
    broadcastSupportQueryCount();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Support query deleted successfully",
      null
    );
  } catch (error) {
    console.error("Error deleting support query:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete support query",
      { message: error.message }
    );
  }
};

/**
 * @route   POST /api/v1/admin/support-queries/:id/reply
 * @desc    Reply to a support query via SendGrid/email and store the reply
 * @access  Admin
 */
const replySupportQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const { replyMessage, subject, status } = req.body;

    if (!replyMessage || replyMessage.trim().length < 2) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Reply message is required and must be at least 2 characters."
      );
    }

    const query = await SupportQuery.findById(id);
    if (!query) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Support query not found"
      );
    }

    const emailSubject =
      subject?.trim() ||
      `Re: [Duple Match Support] ${query.topic}${
        query.subject ? ` - ${query.subject}` : ""
      }`;

    // Send the reply email via SendGrid (same as OTP email service)
    await sendSupportReplyEmail({
      to: query.email,
      toName: query.name,
      subject: emailSubject,
      replyMessage: replyMessage.trim(),
      originalTopic: query.topic,
      originalSubject: query.subject,
      originalMessage: query.message,
    });

    // Record the reply in DB
    query.replies = query.replies || [];
    query.replies.push({
      replyMessage: replyMessage.trim(),
      subject: emailSubject,
      repliedBy: req.user?._id,
      repliedByEmail: req.user?.email || "Admin",
      repliedAt: new Date(),
    });

    const validStatuses = ["Open", "In Progress", "Resolved"];
    if (status && validStatuses.includes(status)) {
      query.status = status;
    } else if (query.status === "Open") {
      query.status = "In Progress";
    }

    await query.save();

    // Broadcast updated count to admin sidebar
    broadcastSupportQueryCount();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Reply email sent successfully",
      query
    );
  } catch (error) {
    console.error("Error replying to support query:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      `Failed to send reply: ${error.message}`,
      { message: error.message }
    );
  }
};

/**
 * @route   GET /api/v1/admin/support-queries/stats/count
 * @desc    Get count of open and total support queries
 * @access  Admin
 */
const getSupportQueryCount = async (req, res) => {
  try {
    const [openCount, totalCount] = await Promise.all([
      SupportQuery.countDocuments({
        status: { $in: ["Open", "In Progress"] },
      }),
      SupportQuery.countDocuments(),
    ]);

    return responseOnSuccess(res, HTTP_STATUS.OK, "Support query count retrieved", {
      openCount,
      totalCount,
    });
  } catch (error) {
    console.error("Error getting support query count:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to get support query count",
      { message: error.message }
    );
  }
};

module.exports = {
  getAllSupportQueries,
  getSupportQueryById,
  updateSupportQueryStatus,
  deleteSupportQuery,
  replySupportQuery,
  getSupportQueryCount,
};

