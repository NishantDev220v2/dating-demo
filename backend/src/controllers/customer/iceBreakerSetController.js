const IceBreakerSet = require("../../models/IceBreakerSet");
const {
    responseOnSuccess,
    responseOnFailure,
} = require("../../helpers/responseHelper");
const HTTP_STATUS = require("../../helpers/responseHelper");
const mongoose = require("mongoose");
const DiscoverySetting = require("../../models/DiscoverySetting");
const User = require("../../models/User");

const getIceBreakerSets = async (req, res) => {
    try {
        // Fetch all ice breaker sets with populated optionReferralId
        const iceBreakerSets = await IceBreakerSet.find().populate('questions.options.optionReferralId');

        return responseOnSuccess(
            res,
            HTTP_STATUS.OK,
            "Ice breaker sets fetched successfully",
            iceBreakerSets
        );
    } catch (error) {
        return responseOnFailure(
            res,
            HTTP_STATUS.INTERNAL_SERVER_ERROR,
            "Failed to fetch ice breaker sets",
            { message: error.message }
        );
    }
};

const getOptionReferralIdString = (optionReferralId) => {
    if (!optionReferralId) return null;
    if (typeof optionReferralId === "string") return optionReferralId;
    if (optionReferralId._id) return optionReferralId._id.toString();
    if (typeof optionReferralId.toString === "function") {
        const asString = optionReferralId.toString();
        // Avoid "[object Object]" when populate failed oddly
        if (asString && asString !== "[object Object]") return asString;
    }
    return null;
};

const getRandomIceBreakerSet = async (req, res) => {
    try {
        // Do not populate optionReferralId — failed populate returns null and
        // drops the ObjectId the client needs to submit answers.
        const iceBreakerSets = await IceBreakerSet.find().lean();

        if (iceBreakerSets.length === 0) {
            return responseOnFailure(
                res,
                HTTP_STATUS.NOT_FOUND,
                "No ice breaker sets found",
                {}
            );
        }

        // Select a random set
        const randomIndex = Math.floor(Math.random() * iceBreakerSets.length);
        const randomSet = iceBreakerSets[randomIndex];

        return responseOnSuccess(
            res,
            HTTP_STATUS.OK,
            "Random ice breaker set fetched successfully",
            randomSet
        );
    } catch (error) {
        return responseOnFailure(
            res,
            HTTP_STATUS.INTERNAL_SERVER_ERROR,
            "Failed to fetch random ice breaker set",
            { message: error.message }
        );
    }
};

const submitIceBreakerResponse = async (req, res) => {
    try {
        const userId = req.user._id;
        const { setId, questions } = req.body;

        // Validate payload
        if (!setId || !questions || !Array.isArray(questions) || questions.length === 0) {
            return responseOnFailure(
                res,
                HTTP_STATUS.BAD_REQUEST,
                'Invalid payload: setId and questions array are required',
                {}
            );
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(setId)) {
            return responseOnFailure(
                res,
                HTTP_STATUS.BAD_REQUEST,
                'Invalid setId format',
                {}
            );
        }
        for (const { questionId, optionReferralId } of questions) {
            if (!mongoose.Types.ObjectId.isValid(questionId) || !mongoose.Types.ObjectId.isValid(optionReferralId)) {
                return responseOnFailure(
                    res,
                    HTTP_STATUS.BAD_REQUEST,
                    'Invalid questionId or optionReferralId format',
                    {}
                );
            }
        }

        // Validate setId exists (no populate — keep raw ObjectIds for matching)
        const iceBreakerSet = await IceBreakerSet.findById(setId);
        if (!iceBreakerSet) {
            return responseOnFailure(
                res,
                HTTP_STATUS.NOT_FOUND,
                'Ice breaker set not found',
                {}
            );
        }

        // Define allowed categories (matching DiscoverySetting schema)
        const allowedCategories = [
            'lookingFor',
            'openTo',
            'languages',
            'familyPlans',
            'loveStyle',
            'pets',
            'drinking',
            'smoking',
        ];

        // Validate questions and options, and collect discovery settings
        const discoverySettingsUpdate = {};

        for (const { questionId, optionReferralId } of questions) {
            // Check if questionId exists in the set
            const question = iceBreakerSet.questions.find(
                (q) => q._id.toString() === questionId
            );
            if (!question) {
                return responseOnFailure(
                    res,
                    HTTP_STATUS.BAD_REQUEST,
                    `Question ID ${questionId} not found in the set`,
                    {}
                );
            }

            // Validate category
            const category = question.category;
            if (!category || !allowedCategories.includes(category)) {
                return responseOnFailure(
                    res,
                    HTTP_STATUS.BAD_REQUEST,
                    `Invalid or missing category ${category} for question ${questionId}`,
                    {}
                );
            }

            // Match by discovery option id OR ice-breaker option subdocument id
            const option = question.options.find((opt) => {
                const referralId = getOptionReferralIdString(opt.optionReferralId);
                const optionId = opt._id?.toString?.() ?? String(opt._id ?? "");
                return referralId === optionReferralId || optionId === optionReferralId;
            });
            if (!option) {
                return responseOnFailure(
                    res,
                    HTTP_STATUS.BAD_REQUEST,
                    `Option ID ${optionReferralId} not found for question ${questionId}`,
                    {}
                );
            }

            const resolvedReferralId = getOptionReferralIdString(option.optionReferralId);
            if (!resolvedReferralId) {
                return responseOnFailure(
                    res,
                    HTTP_STATUS.BAD_REQUEST,
                    `Option referral missing for question ${questionId}. Re-seed ice breaker options.`,
                    {}
                );
            }

            // Group optionReferralId by category
            if (!discoverySettingsUpdate[category]) {
                discoverySettingsUpdate[category] = [];
            }
            discoverySettingsUpdate[category].push(resolvedReferralId);
        }

        // Save discovery settings
        const updateData = {};
        for (const [category, optionIds] of Object.entries(discoverySettingsUpdate)) {
            updateData[category] = optionIds;
        }

        const discoverySetting = await DiscoverySetting.findOneAndUpdate(
            { userId },
            { $set: updateData },
            { new: true, upsert: true, runValidators: true }
        );

        await User.findByIdAndUpdate(
            userId,
            { $set: { hasVisitedIceBreaker: true , hasPlayedIceBreaker:true} },
            { runValidators: true }
        );

        return responseOnSuccess(
            res,
            HTTP_STATUS.CREATED,
            'Ice breaker response and discovery settings saved successfully',
            {
                discoverySettings: discoverySetting,
            }
        );
    } catch (error) {
        console.error('Error submitting ice breaker response:', error);
        return responseOnFailure(
            res,
            HTTP_STATUS.INTERNAL_SERVER_ERROR,
            'Failed to submit ice breaker response or save discovery settings',
            { message: error.message }
        );
    }
};

const dismissIceBreaker = async (req, res) => {
    try {
        const userId = req.user._id;

        // Update user's iceBreakerStatus to false
        const user = await User.findByIdAndUpdate(
            userId,
            {  $set: { hasVisitedIceBreaker: true } },
            { new: true, runValidators: true }
        );

        if (!user) {
            return responseOnFailure(
                res,
                HTTP_STATUS.NOT_FOUND,
                'User not found',
                {}
            );
        }

        return responseOnSuccess(
            res,
            HTTP_STATUS.OK,
            'Ice breaker dismissed successfully',
        );
    } catch (error) {
        console.error('Error dismissing ice breaker prompt:', error);
        return responseOnFailure(
            res,
            HTTP_STATUS.INTERNAL_SERVER_ERROR,
            'Failed to dismiss ice breaker prompt',
            { message: error.message }
        );
    }
};

module.exports = {
    getIceBreakerSets,
    getRandomIceBreakerSet,
    submitIceBreakerResponse,
    dismissIceBreaker
};