const User = require("../../models/User");
const Interaction = require("../../models/Interaction");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");


const blockUser = async (req, res) => {
  try {
    const blockedBy = req.user._id;
    const { blockedTo } = req.body;

    if (!blockedBy || !blockedTo) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "BlockedBy and BlockedTo are required fields"
      );
    }

    const userBlocking = await User.findById(blockedBy);
    const userBeingblocked = await User.findById(blockedTo);

    if (!userBlocking || !userBeingblocked) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User(s) not found");
    }


    // Handle Interactions
    const blockingInteraction = await Interaction.findOne({
      user: blockedBy,
    });
    const blockedInteraction = await Interaction.findOne({ user: blockedTo });

    if (blockingInteraction) {
      blockingInteraction.crushes.pull(blockedTo);
      blockingInteraction.rejections.pull(blockedTo);
      blockingInteraction.favorites.pull(blockedTo);
      blockingInteraction.matches = blockingInteraction.matches.filter(
        (m) => !m.user.equals(blockedTo)
      );

      const alreadyBlocked = blockingInteraction.blocked.some(
        (entry) =>
          entry.user.equals(blockedTo) && entry.blockedBy.equals(blockedBy)
      );

      if (!alreadyBlocked) {
        blockingInteraction.blocked.push({
          user: blockedTo,
          blockedBy: blockedBy,
        });
      }

      await blockingInteraction.save();
    }

    if (blockedInteraction) {
      blockedInteraction.crushes.pull(blockedBy);
      blockedInteraction.rejections.pull(blockedBy);
      blockedInteraction.favorites.pull(blockedBy);
      blockedInteraction.matches = blockedInteraction.matches.filter(
        (m) => !m.user.equals(blockedBy)
      );

      const alreadyBlocked = blockedInteraction.blocked.some(
        (entry) =>
          entry.user.equals(blockedBy) && entry.blockedBy.equals(blockedTo)
      );

      if (!alreadyBlocked) {
        blockedInteraction.blocked.push({
          user: blockedBy,
          blockedBy: blockedTo,
        });
      }

      await blockedInteraction.save();
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "user blocked successfully",
      {}
    );
  } catch (err) {
    console.error(err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to block user",
      { message: err.message }
    );
  }
};

module.exports = { blockUser };
