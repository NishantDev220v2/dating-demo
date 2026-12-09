const mongoose = require("mongoose");

/**
 * Executes a callback within a MongoDB multi-document ACID transaction.
 * 
 * - If connected to a Replica Set (e.g., MongoDB Atlas), it guarantees atomicity:
 *   both operations commit together, or rollback together if an error occurs.
 * - If connected to a standalone MongoDB deployment without replica sets,
 *   it gracefully falls back to safe sequential execution without crashing.
 * 
 * @param {Function} workFn - async (session) => Promise<any>
 * @returns {Promise<any>}
 */
async function withDbTransaction(workFn) {
  let session = null;
  try {
    session = await mongoose.startSession();
  } catch (sessionErr) {
    console.warn(
      "[TRANSACTION] Unable to create session (standalone deployment?):",
      sessionErr.message
    );
    return await workFn(null);
  }

  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } catch (err) {
    const isUnsupported =
      err.message &&
      (err.message.includes("replica set member or mongos") ||
        err.message.includes("Transaction numbers are only allowed") ||
        err.message.includes("Transactions are not supported"));

    if (isUnsupported) {
      console.warn(
        "[TRANSACTION] Multi-document transactions not supported on this MongoDB deployment. Falling back to safe execution."
      );
      return await workFn(null);
    }

    throw err;
  } finally {
    if (session) {
      try {
        await session.endSession();
      } catch (endErr) {
        // Ignored
      }
    }
  }
}

module.exports = {
  withDbTransaction,
};
