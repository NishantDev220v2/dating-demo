const User = require("../../models/User");
const Role = require("../../models/Role");
const Event = require("../../models/Event");
const EventParticipation = require("../../models/EventParticipation");
const Report = require("../../models/Report");
const Interaction = require("../../models/Interaction");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

function daysAgo(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
}

function calcTrendPercent(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function fillDailySeries(aggRows, days = 14) {
  const map = Object.fromEntries(aggRows.map((row) => [row._id, row.count]));
  const series = [];
  const start = daysAgo(days - 1);

  for (let i = 0; i < days; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    series.push({
      date: key,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: map[key] ?? 0,
    });
  }

  return series;
}

const getDashboardStats = async (req, res) => {
  try {
    const adminRole = await Role.findOne({ name: "Admin" });
    if (!adminRole) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Admin role not found in database"
      );
    }

    const applicationId = req.user?.application || null;
    const now = new Date();
    const sevenDaysAgo = daysAgo(7);
    const fourteenDaysAgo = daysAgo(14);
    const thirtyDaysAgo = daysAgo(30);
    const sixtyDaysAgo = daysAgo(60);
    const prevSevenStart = daysAgo(14);

    const userFilter = { role: { $ne: adminRole._id }, isDeleted: { $ne: true } };
    const eventFilter = applicationId ? { application: applicationId } : {};

    const participationPipeline = [
      {
        $lookup: {
          from: "events",
          localField: "event",
          foreignField: "_id",
          as: "eventDoc",
        },
      },
      { $unwind: "$eventDoc" },
      ...(applicationId
        ? [{ $match: { "eventDoc.application": applicationId } }]
        : []),
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ];

    const [
      totalUsers,
      activeUsers,
      newUsersLast7Days,
      newUsersPrev7Days,
      newUsersLast30Days,
      newUsersPrev30Days,
      totalEvents,
      upcomingEvents,
      participationStats,
      pendingReports,
      resolvedReports,
      matchCount,
      userGrowthAgg,
      eventsByCategory,
      recentUsers,
      recentEvents,
      recentReports,
    ] = await Promise.all([
      User.countDocuments(userFilter),
      User.countDocuments({ ...userFilter, isActive: true }),
      User.countDocuments({ ...userFilter, createdAt: { $gte: sevenDaysAgo } }),
      User.countDocuments({
        ...userFilter,
        createdAt: { $gte: prevSevenStart, $lt: sevenDaysAgo },
      }),
      User.countDocuments({ ...userFilter, createdAt: { $gte: thirtyDaysAgo } }),
      User.countDocuments({
        ...userFilter,
        createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
      }),
      Event.countDocuments(eventFilter),
      Event.countDocuments({
        ...eventFilter,
        isActive: true,
        startsAt: { $gte: now },
      }),
      EventParticipation.aggregate(participationPipeline),
      Report.countDocuments({ status: "Pending" }),
      Report.countDocuments({ status: { $in: ["Reviewed", "Resolved"] } }),
      Interaction.aggregate([
        { $project: { matchCount: { $size: { $ifNull: ["$matches", []] } } } },
        { $group: { _id: null, count: { $sum: "$matchCount" } } },
      ]),
      User.aggregate([
        {
          $match: {
            ...userFilter,
            createdAt: { $gte: fourteenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Event.aggregate([
        { $match: { ...eventFilter, isActive: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      User.find(userFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .select("fullName firstName email createdAt isActive")
        .lean(),
      Event.find({ ...eventFilter, isActive: true, startsAt: { $gte: now } })
        .sort({ startsAt: 1 })
        .limit(5)
        .select("name category startsAt city interestedCount goingCount")
        .lean(),
      Report.find({ status: "Pending" })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("reportedBy", "fullName firstName email")
        .populate("reportedTo", "fullName firstName email")
        .lean(),
    ]);

    const eventInterested =
      participationStats.find((r) => r._id === "interested")?.count ?? 0;
    const eventGoing = participationStats.find((r) => r._id === "going")?.count ?? 0;
    const inactiveUsers = totalUsers - activeUsers;
    const activeRate =
      totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

    const dashboardStats = {
      totals: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        activeRate,
        totalEvents,
        upcomingEvents,
        eventInterested,
        eventGoing,
        eventParticipation: eventInterested + eventGoing,
        platformMatches: matchCount[0]?.count ?? 0,
        pendingReports,
        resolvedReports,
        newUsersLast7Days,
        newUsersLast30Days,
      },
      trends: {
        newUsersWeek: calcTrendPercent(newUsersLast7Days, newUsersPrev7Days),
        newUsersMonth: calcTrendPercent(newUsersLast30Days, newUsersPrev30Days),
      },
      charts: {
        userGrowth: fillDailySeries(userGrowthAgg, 14),
        rsvpBreakdown: [
          { label: "Interested", value: eventInterested },
          { label: "Going", value: eventGoing },
        ],
        eventsByCategory: eventsByCategory.map((row) => ({
          category: row._id || "Other",
          count: row.count,
        })),
      },
      recent: {
        users: recentUsers.map((user) => ({
          id: String(user._id),
          name: user.fullName || user.firstName || "User",
          email: user.email || "",
          createdAt: user.createdAt,
          isActive: user.isActive !== false,
        })),
        events: recentEvents.map((event) => ({
          id: String(event._id),
          name: event.name,
          category: event.category,
          startsAt: event.startsAt,
          city: event.city,
        })),
        reports: recentReports.map((report) => ({
          id: String(report._id),
          reason: report.reason,
          status: report.status,
          createdAt: report.createdAt,
          reportedBy:
            report.reportedBy?.fullName ||
            report.reportedBy?.firstName ||
            "User",
          reportedTo:
            report.reportedTo?.fullName ||
            report.reportedTo?.firstName ||
            "User",
        })),
      },
      updatedAt: now.toISOString(),
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Dashboard stats retrieved successfully",
      dashboardStats
    );
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve dashboard stats",
      { message: error.message }
    );
  }
};

module.exports = { getDashboardStats };
