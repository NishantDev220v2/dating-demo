const NotificationService = require("../../services/notificationService");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const create = async (req, res) => {
  try {
    const { userId, message, eventType, data } = req.body;
    const notification = await NotificationService.createNotification({
      userId,
      message,
      eventType,
      data,
    });
    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Notification created successfully",
      notification
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.BAD_REQUEST,
      "Failed to create notification",
      error.message
    );
  }
};

const getAll = async (req, res) => {
  try {
    const { page, limit, readStatus } = req.query;
    const userId = req.user._id;

    const queryParams = {
      userId,
      readStatus:
        readStatus === "true" ? true : readStatus === "false" ? false : null,
    };

    if (page && limit) {
      // Pagination response
      queryParams.page = parseInt(page) || 1;
      queryParams.limit = parseInt(limit) || 10;

      const result = await NotificationService.getNotifications(queryParams);
      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Notifications retrieved successfully",
        result
      );
    } else {
      // Simple response without pagination
      const notifications = await NotificationService.getNotifications({
        ...queryParams,
        page: 1,
        limit: 0, // 0 to fetch all
      });
      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Notifications retrieved successfully",
        notifications.notifications
      );
    }
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.BAD_REQUEST,
      "Failed to fetch notifications",
      error.message
    );
  }
};

const getOne = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;
    const notification = await NotificationService.getNotificationById({
      userId,
      notificationId,
    });
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Notification retrieved successfully",
      notification
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.NOT_FOUND,
      "Failed to fetch notification",
      error.message
    );
  }
};

const markRead = async (req, res) => {
  try {
    const { notificationIds } = req.body;
    const userId = req.user._id;
    const result = await NotificationService.markAsRead({
      userId,
      notificationIds,
    });
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Notifications marked as read successfully",
      result
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.BAD_REQUEST,
      "Failed to mark notifications as read",
      error.message
    );
  }
};

const markUnread = async (req, res) => {
  try {
    const { notificationIds } = req.body;
    const userId = req.user._id;
    const result = await NotificationService.markAsUnread({
      userId,
      notificationIds,
    });
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Notifications marked as unread successfully",
      result
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.BAD_REQUEST,
      "Failed to mark notifications as unread",
      error.message
    );
  }
};

const destroy = async (req, res) => {
  try {
    const { notificationIds } = req.body;
    const userId = req.user._id;
    const result = await NotificationService.deleteNotifications({
      userId,
      notificationIds,
    });
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Notifications deleted successfully",
      result
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.BAD_REQUEST,
      "Failed to delete notifications",
      error.message
    );
  }
};

module.exports = {
  create,
  getAll,
  getOne,
  markRead,
  markUnread,
  destroy,
};
