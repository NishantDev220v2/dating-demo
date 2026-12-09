const { notifyApproachingEvents, notifyUsersEnteringEventRadius } = require("../services/eventNotificationService");

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

function startEventNotificationJob() {
  const run = async () => {
    try {
      await notifyUsersEnteringEventRadius();
      await notifyApproachingEvents();
    } catch (err) {
      console.error("Event notification job failed:", err.message);
    }
  };

  void run();
  setInterval(run, SIX_HOURS_MS);
  console.log("📅 Event notification job scheduled (every 6 hours)");
}

module.exports = { startEventNotificationJob };
