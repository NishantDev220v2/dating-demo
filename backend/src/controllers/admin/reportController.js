// src/controllers/admin/reportController.js
const Report = require("../../models/Report");
const User = require("../../models/User");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const getAllReports = async (req, res) => {
  try {
    // Set up pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Set up query
    const query = {};

    // Search by reportedBy or reportedTo user details (firstName, lastName, email)
    if (req.query.search) {
      const searchRegex = { $regex: new RegExp(req.query.search, "i") };
      const users = await User.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex },
        ],
      }).select("_id");

      console.log("Found users for search:", users); // Debug: Log matched users

      const userIds = users.map((user) => user._id);
      if (userIds.length === 0) {
        return responseOnSuccess(
          res,
          HTTP_STATUS.OK,
          "No reports found matching the search criteria",
          { reports: [], pagination: { total: 0, page, limit, pages: 0 } }
        );
      }
      query.$or = [
        { reportedBy: { $in: userIds } },
        { reportedTo: { $in: userIds } },
      ];
    }

    console.log("Report query:", JSON.stringify(query, null, 2)); // Debug: Log query

    // Fetch reports with populated user details
    const reports = await Report.find(query)
      .populate([
        { path: "reportedBy", select: "firstName lastName email" },
        { path: "reportedTo", select: "firstName lastName email isActive" },
        { path: "createdBy", select: "firstName lastName email" },
      ])
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    console.log("Fetched reports:", JSON.stringify(reports, null, 2)); // Debug: Log raw reports

    const total = await Report.countDocuments(query);

    if (reports.length === 0) {
      return responseOnSuccess(res, HTTP_STATUS.OK, "No reports found", {
        reports: [],
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      });
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Reports retrieved successfully",
      {
        reports,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching reports:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve reports",
      { message: error.message }
    );
  }
};

const getReportById = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findById(id).populate([
      { path: "reportedBy", select: "fullName email" },
      { path: "reportedTo", select: "fullName email isActive" },
      { path: "createdBy", select: "fullName email" },
    ]);

    if (!report) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Report not found");
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Report retrieved successfully",
      report
    );
  } catch (error) {
    console.error("Error fetching report:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve report",
      { message: error.message }
    );
  }
};

const deactivateUserFromReport = async (req, res) => {
  try {
    const { id } = req.params; // Report ID

    const report = await Report.findById(id).populate(
      "reportedTo",
      "_id isActive"
    );
    if (!report) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Report not found");
    }

    if (!report.reportedTo) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "No user associated with this report"
      );
    }

    if (!report.reportedTo.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "User is already deactivated"
      );
    }

    // Deactivate the user
    await User.findByIdAndUpdate(
      report.reportedTo._id,
      { isActive: false, updatedAt: new Date() },
      { new: true }
    );

    // Update report status to Resolved
    report.status = "Resolved";
    await report.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "User deactivated and report resolved successfully",
      null
    );
  } catch (error) {
    console.error("Error deactivating user from report:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to deactivate user",
      { message: error.message }
    );
  }
};

module.exports = {
  getAllReports,
  getReportById,
  deactivateUserFromReport,
};
