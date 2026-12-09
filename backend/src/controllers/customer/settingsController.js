const User = require("../../models/User");


const togglePushNotifications = async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: "User not found" });

      const body = req.body ?? {};
      if (typeof body.pushNotification === "boolean") {
        user.pushNotificationsEnabled = body.pushNotification;
      } else if (typeof body.pushNotificationsEnabled === "boolean") {
        user.pushNotificationsEnabled = body.pushNotificationsEnabled;
      } else {
        user.pushNotificationsEnabled = !user.pushNotificationsEnabled;
      }

      await user.save();

      return res.status(200).json({
        message: `Push notifications ${user.pushNotificationsEnabled ? "enabled" : "disabled"}`,
        status: user.pushNotificationsEnabled,
        pushNotification: user.pushNotificationsEnabled,
        pushNotificationsEnabled: user.pushNotificationsEnabled,
      });
    } catch (error) {
      return res.status(500).json({ message: "Error toggling push notifications", error: error.message });
    }
  };
  
  module.exports = {
    togglePushNotifications
  };