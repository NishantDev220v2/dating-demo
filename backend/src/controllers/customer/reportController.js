const User = require("../../models/User");
const Report = require("../../models/Report");
const Interaction = require("../../models/Interaction");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const reportReasons = [
  "Inappropriate Comments",
  "Harassment",
  "Spam",
  "Fake Profile",
  "Offensive Content",
  "Other",
];

const getReportReason = async (req, res) => {
  try {
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Report reasons fetched successfully",
      reportReasons
    );
  } catch (err) {
    console.error(err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Server error",
      { message: err.message }
    );
  }
};

// const addReport = async (req, res) => {
//   try {
//     const reportedBy = req.user._id;
//     const { reportedTo, reason, comments } = req.body;

//     // Validate input fields
//     if (!reportedBy || !reportedTo || !reason) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "ReportedBy, ReportedTo, and Reason are required fields"
//       );
//     }

//     // Ensure both users exist in the database
//     const userReporting = await User.findById(reportedBy);
//     const userBeingReported = await User.findById(reportedTo);

//     if (!userReporting || !userBeingReported) {
//       return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User(s) not found");
//     }

//     // Create a new report
//     const newReport = new Report({
//       reportedBy,
//       reportedTo,
//       reason,
//       comments,
//       createdBy: reportedBy, // Can be different based on your needs
//     });

//     // Save the report to the database
//     await newReport.save();

//     // Send success response
//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.CREATED,
//       "Report submitted successfully",
//       newReport
//     );
//   } catch (err) {
//     console.error(err);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to submit report",
//       { message: err.message }
//     );
//   }
// };

const addReport = async (req, res) => {
  try {
    const reportedBy = req.user._id;
    const { reportedTo, reason, comments } = req.body;

    if (!reportedBy || !reportedTo || !reason) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "ReportedBy, ReportedTo, and Reason are required fields"
      );
    }

    const userReporting = await User.findById(reportedBy);
    const userBeingReported = await User.findById(reportedTo);

    if (!userReporting || !userBeingReported) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User(s) not found");
    }

    // Create report
    const newReport = new Report({
      reportedBy,
      reportedTo,
      reason,
      comments,
      createdBy: reportedBy,
    });
    await newReport.save();

    // Handle Interactions
    const reportingInteraction = await Interaction.findOne({
      user: reportedBy,
    });
    const reportedInteraction = await Interaction.findOne({ user: reportedTo });

    if (reportingInteraction) {
      reportingInteraction.crushes.pull(reportedTo);
      reportingInteraction.rejections.pull(reportedTo);
      reportingInteraction.favorites.pull(reportedTo);
      reportingInteraction.matches = reportingInteraction.matches.filter(
        (m) => !m.user.equals(reportedTo)
      );

      const alreadyBlocked = reportingInteraction.blocked.some(
        (entry) =>
          entry.user.equals(reportedTo) && entry.blockedBy.equals(reportedBy)
      );

      if (!alreadyBlocked) {
        reportingInteraction.blocked.push({
          user: reportedTo,
          blockedBy: reportedBy,
        });
      }

      await reportingInteraction.save();
    }

    if (reportedInteraction) {
      reportedInteraction.crushes.pull(reportedBy);
      reportedInteraction.rejections.pull(reportedBy);
      reportedInteraction.favorites.pull(reportedBy);
      reportedInteraction.matches = reportedInteraction.matches.filter(
        (m) => !m.user.equals(reportedBy)
      );

      const alreadyBlocked = reportedInteraction.blocked.some(
        (entry) =>
          entry.user.equals(reportedBy) && entry.blockedBy.equals(reportedTo)
      );

      if (!alreadyBlocked) {
        reportedInteraction.blocked.push({
          user: reportedBy,
          blockedBy: reportedTo,
        });
      }

      await reportedInteraction.save();
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Report submitted and user blocked successfully",
      newReport
    );
  } catch (err) {
    console.error(err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to submit report",
      { message: err.message }
    );
  }
};

module.exports = { getReportReason, addReport };
