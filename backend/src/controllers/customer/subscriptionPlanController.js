const User = require("../../models/User");
const Subscription = require("../../models/Subscription");
const StripePlan = require("../../models/StripePlan");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});
const { buffer } = require("micro");
const mongoose = require("mongoose");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const { getCurrency, getPlanAmount } = require("../../utils/currencyUtils");
const {
  sendSubscriptionConfirmationEmail,
} = require("../../utils/emailService");
const { withDbTransaction } = require("../../utils/transactionHelper");

/**
 * Get all subscription plans (Admin or Public)
 * @route GET /api/v1/admin/subscriptions
 */
const getSubscriptionPlans = async (req, res) => {
  try {
    // Optional: sort by latest
    const query = { isActive: true };
    const plans = await StripePlan.find(query).select("-stripeResponse");
    return responseOnSuccess(
      res,
      HTTP_STATUS.SUCCESS,
      "Plans fetched successfully",
      plans,
    );
  } catch (error) {
    console.error("Error fetching plans:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to fetch plans",
      error,
    );
  }
};

// const getMySubscriptionPlan = async (req, res) => {
//   const LOG_PREFIX = "[GET_MY_SUBSCRIPTION]";

//   try {
//     const userId = req.user._id;

//     console.log(`${LOG_PREFIX} Fetching subscription for user:`, userId);

//     // ✅ FIXED: Populate stripePlanId to get plan details
//     const subscription = await Subscription.findOne({ userId }).populate(
//       "stripePlanId",
//     ); // This will populate the StripePlan details

//     if (!subscription) {
//       console.log(`${LOG_PREFIX} No subscription found for user`);
//       return responseOnSuccess(
//         res,
//         HTTP_STATUS.SUCCESS,
//         "No active subscription found",
//         null,
//       );
//     }

//     console.log(`${LOG_PREFIX} Subscription found:`, {
//       subscriptionId: subscription._id,
//       status: subscription.status,
//       planName: subscription.planName,
//       hasPlanDetails: !!subscription.stripePlanId,
//     });

//     // Build response with plan details if available
//     const response = {
//       planName: subscription.planName,
//       provider: subscription.provider, // ✅ Fixed typo: was "providerapple"
//       status: subscription.status,
//       currentPeriodStart: subscription.currentPeriodStart,
//       currentPeriodEnd: subscription.currentPeriodEnd,
//       lastPaymentDate: subscription.lastPaymentDate,
//       lastPaymentStatus: subscription.lastPaymentStatus,
//     };

//     // Add plan details if populated
//     if (subscription.stripePlanId) {
//       response.planDetails = {
//         id: subscription.stripePlanId._id,
//         name:
//           subscription.stripePlanId.name ||
//           subscription.stripePlanId.billingCycle,
//         price: subscription.stripePlanId.price,
//         currency: subscription.stripePlanId.currency || "usd",
//         billingCycle: subscription.stripePlanId.billingCycle,
//         stripePriceId: subscription.stripePlanId.stripePriceId,
//         isActive: subscription.stripePlanId.isActive,
//       };
//     }

//     // Check if subscription is actually active
//     const now = new Date();
//     const isExpired =
//       subscription.currentPeriodEnd && subscription.currentPeriodEnd < now;
//     response.isActive = subscription.status === "active" && !isExpired;
//     response.isExpired = isExpired;

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.SUCCESS,
//       "Active subscription fetched successfully",
//       response,
//     );
//   } catch (error) {
//     console.error(`${LOG_PREFIX} Error:`, error);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.SERVER_ERROR,
//       "Failed to fetch current subscription plan",
//       error.message,
//     );
//   }
// };

// const getMySubscriptionPlan = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const subscription = await Subscription.findOne({ userId });

//     if (!subscription) {
//       return responseOnSuccess(
//         res,
//         HTTP_STATUS.SUCCESS,
//         "No active subscription found",
//         null,
//       );
//     }

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.SUCCESS,
//       "Active subscription fetched successfully",
//       {
//         planName: subscription.planName,
//         providerapple: subscription.providerapple,
//         status: subscription.status,
//         currentPeriodStart: subscription.currentPeriodStart,
//         currentPeriodEnd: subscription.currentPeriodEnd,
//         lastPaymentDate: subscription.lastPaymentDate,
//         lastPaymentStatus: subscription.lastPaymentStatus,
//       },
//     );
//   } catch (error) {
//     console.error("Error fetching current plan:", error);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.SERVER_ERROR,
//       "Failed to fetch current subscription plan",
//       error,
//     );
//   }
// };

const getStripeConfig = async (req, res) => {
  try {
    const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
    if (!publishableKey) {
      return responseOnFailure(
        res,
        HTTP_STATUS.SERVER_ERROR,
        "Stripe publishable key is not configured on the server",
        null,
      );
    }
    return responseOnSuccess(res, HTTP_STATUS.SUCCESS, "Stripe config", {
      publishableKey,
    });
  } catch (error) {
    console.error("Error fetching Stripe config:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to fetch Stripe config",
      error.message,
    );
  }
};

const reconcileStripeSubscription = async (subscription, userId) => {
  if (
    !subscription ||
    subscription.provider !== "stripe" ||
    !subscription.stripeSubscriptionId
  ) {
    return subscription;
  }
  try {
    const stripeSub = await stripe.subscriptions.retrieve(
      subscription.stripeSubscriptionId
    );

    if (stripeSub.status === "active" || stripeSub.status === "trialing") {
      subscription.status = "active";
      subscription.lastPaymentStatus = "succeeded";
      if (!subscription.lastPaymentDate) {
        subscription.lastPaymentDate = new Date();
      }

      const pStart = stripeSub.current_period_start
        ? new Date(stripeSub.current_period_start * 1000)
        : stripeSub.items?.data?.[0]?.current_period_start
          ? new Date(stripeSub.items.data[0].current_period_start * 1000)
          : subscription.currentPeriodStart || new Date();

      const pEnd = stripeSub.current_period_end
        ? new Date(stripeSub.current_period_end * 1000)
        : stripeSub.items?.data?.[0]?.current_period_end
          ? new Date(stripeSub.items.data[0].current_period_end * 1000)
          : subscription.currentPeriodEnd ||
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      // Check if confirmation email needs to be sent (new subscription, upgrade, or billing renewal)
      const isNewSubOrUpgrade =
        !subscription.lastConfirmationEmailSubscriptionId ||
        subscription.lastConfirmationEmailSubscriptionId !== subscription.stripeSubscriptionId;

      const isRenewal =
        pEnd &&
        subscription.lastConfirmationEmailPeriodEnd &&
        new Date(pEnd).getTime() !== new Date(subscription.lastConfirmationEmailPeriodEnd).getTime();

      const shouldSendEmail = isNewSubOrUpgrade || isRenewal;

      if (shouldSendEmail) {
        subscription.lastConfirmationEmailSentAt = new Date();
        subscription.lastConfirmationEmailSubscriptionId = subscription.stripeSubscriptionId;
        subscription.lastConfirmationEmailPeriodEnd = pEnd;
      }

      let userToNotify = null;
      await withDbTransaction(async (session) => {
        subscription.currentPeriodStart = pStart;
        subscription.currentPeriodEnd = pEnd;
        await subscription.save({ session });

        const user = await User.findById(userId).session(session);
        if (user) {
          user.isPremium = true;
          user.subscriptionId = subscription._id;
          await user.save({ session });
          userToNotify = user;
        }
      });

      if (shouldSendEmail && userToNotify && userToNotify.email) {
        const item = stripeSub.items?.data?.[0];
        const unitAmount = item?.price?.unit_amount;
        const subCurrency = (stripeSub.currency || "eur").toUpperCase();
        const formattedAmt = unitAmount ? (unitAmount / 100).toFixed(2) : null;
        const planDisplayName = (subscription.planName || "").toLowerCase().includes("annual")
          ? "Annual Premium"
          : "Monthly Premium";

        console.log(`[SUBSCRIPTION EMAIL] Triggering confirmation email to ${userToNotify.email} via reconcile`);
        void sendSubscriptionConfirmationEmail({
          to: userToNotify.email,
          fullName: userToNotify.fullName || userToNotify.firstName,
          planName: planDisplayName,
          amount: formattedAmt,
          currency: subCurrency,
          currentPeriodEnd: pEnd,
        });
      }
    } else if (
      stripeSub.status === "canceled" ||
      stripeSub.status === "unpaid"
    ) {
      await withDbTransaction(async (session) => {
        subscription.status = stripeSub.status;
        await subscription.save({ session });
        await User.findByIdAndUpdate(userId, { isPremium: false }, { session });
      });
    }
  } catch (stripeErr) {
    console.warn("Error reconciling subscription with Stripe:", stripeErr.message);
  }
  return subscription;
};

const getMySubscriptionPlan = async (req, res) => {
  try {
    const userId = req.user._id;
    let subscription = await Subscription.findOne({ userId }).populate("stripePlanId");

    if (!subscription) {
      return responseOnSuccess(
        res,
        HTTP_STATUS.SUCCESS,
        "No active subscription found",
        {
          isPremium: false,
          isActive: false,
          isExpired: false,
          status: "inactive",
          planName: "free",
          planType: "free",
          provider: null,
          providerapple: null,
          plan: {
            planType: "free",
            planName: "free",
          },
          planDetails: null,
          features: [],
        },
      );
    }

    // Auto-reconcile with Stripe if stripeSubscriptionId exists and not active or status is pending
    if (
      subscription.provider === "stripe" &&
      subscription.stripeSubscriptionId &&
      subscription.status !== "active"
    ) {
      await reconcileStripeSubscription(subscription, userId);
      // Reload subscription after reconcile
      subscription = await Subscription.findById(subscription._id).populate("stripePlanId");
    }

    const now = new Date();
    const isExpired = Boolean(
      subscription.currentPeriodEnd && subscription.currentPeriodEnd < now
    );
    const isNowActive =
      Boolean(subscription) &&
      subscription.status === "active" &&
      !isExpired;

    await User.findByIdAndUpdate(userId, {
      isPremium: isNowActive,
      subscriptionId: subscription ? subscription._id : undefined,
    });

    // Determine plan type
    const planType =
      (subscription.provider === "stripe" || subscription.providerstripe) && isNowActive
        ? "paid"
        : "free";

    // Build comprehensive planDetails object if populated
    let planDetails = null;
    let features = [];
    if (subscription.stripePlanId && typeof subscription.stripePlanId === "object") {
      const sp = subscription.stripePlanId;
      features = sp.features || [];
      planDetails = {
        id: sp._id,
        _id: sp._id,
        name: sp.planName || sp.billingCycle,
        planName: sp.planName || sp.billingCycle,
        price: sp.price,
        currency: sp.currency || "eur",
        billingCycle: sp.billingCycle,
        stripePriceId: sp.stripePriceId,
        features,
        isActive: sp.isActive,
      };
    }

    const responseData = {
      subscriptionId: subscription._id,
      _id: subscription._id,
      planName: subscription.planName,
      provider: subscription.provider || "stripe",
      providerapple: subscription.providerapple || subscription.provider, // backward-compat
      status: subscription.status,
      isPremium: isNowActive,
      isActive: isNowActive,
      isExpired,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      lastPaymentDate: subscription.lastPaymentDate,
      lastPaymentStatus: subscription.lastPaymentStatus,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      stripePlanId: subscription.stripePlanId?._id || subscription.stripePlanId,
      plan: {
        planType,
        planName: subscription.planName,
      },
      planType,
      planDetails,
      features,
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.SUCCESS,
      "Active subscription fetched successfully",
      responseData,
    );
  } catch (error) {
    console.error("Error fetching current plan:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to fetch current subscription plan",
      error.message || error,
    );
  }
};

const syncSubscriptionPlan = async (req, res) => {
  try {
    const userId = req.user._id;
    let subscription = await Subscription.findOne({ userId });

    if (subscription) {
      await reconcileStripeSubscription(subscription, userId);
      subscription = await Subscription.findById(subscription._id).populate("stripePlanId");
    }

    const now = new Date();
    const isExpired = Boolean(
      subscription?.currentPeriodEnd && subscription.currentPeriodEnd < now
    );
    const isNowActive =
      Boolean(subscription) &&
      subscription.status === "active" &&
      !isExpired;

    await User.findByIdAndUpdate(userId, {
      isPremium: Boolean(isNowActive),
      subscriptionId: subscription ? subscription._id : undefined,
    });

    let planDetails = null;
    let features = [];
    if (subscription?.stripePlanId && typeof subscription.stripePlanId === "object") {
      const sp = subscription.stripePlanId;
      features = sp.features || [];
      planDetails = {
        id: sp._id,
        _id: sp._id,
        name: sp.planName || sp.billingCycle,
        planName: sp.planName || sp.billingCycle,
        price: sp.price,
        currency: sp.currency || "eur",
        billingCycle: sp.billingCycle,
        stripePriceId: sp.stripePriceId,
        features,
        isActive: sp.isActive,
      };
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.SUCCESS,
      "Subscription synced successfully",
      {
        isPremium: Boolean(isNowActive),
        isActive: Boolean(isNowActive),
        isExpired,
        status: subscription?.status || "inactive",
        planName: subscription?.planName || "free",
        planType: isNowActive ? "paid" : "free",
        provider: subscription?.provider || "stripe",
        currentPeriodStart: subscription?.currentPeriodStart,
        currentPeriodEnd: subscription?.currentPeriodEnd,
        lastPaymentDate: subscription?.lastPaymentDate,
        lastPaymentStatus: subscription?.lastPaymentStatus,
        stripeSubscriptionId: subscription?.stripeSubscriptionId,
        stripePlanId: subscription?.stripePlanId?._id || subscription?.stripePlanId,
        plan: {
          planType: isNowActive ? "paid" : "free",
          planName: subscription?.planName || "free",
        },
        planDetails,
        features,
        subscription,
      },
    );
  } catch (error) {
    console.error("Error syncing subscription plan:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to sync subscription plan",
      error.message,
    );
  }
};

const upgradeSubscriptionPlan = async (req, res) => {
  const LOG_PREFIX = "[UPGRADE_SUBSCRIPTION]";

  try {
    const userId = req.user?._id;
    const { newPlanId, paymentMethodId, countryCode } = req.body; // paymentMethodId from mobile

    console.log(`${LOG_PREFIX} Request received`, {
      userId,
      newPlanId,
      paymentMethodId,
      countryCode,
    });

    // ---------------- Validation ----------------
    if (!userId || !newPlanId || !paymentMethodId) {
      return responseOnFailure(
        res,
        400,
        "Missing required fields: userId, newPlanId, paymentMethodId",
      );
    }

    const user = await User.findById(userId);
    if (!user) return responseOnFailure(res, 404, "User not found");

    const newPlan = await StripePlan.findById(newPlanId);
    if (!newPlan || !newPlan.isActive)
      return responseOnFailure(res, 404, "Plan not found");
    if (!newPlan.stripePriceId && !newPlan.stripePriceIds?.eur && !newPlan.stripePriceIds?.usd) {
      return responseOnFailure(
        res,
        400,
        "This plan is not linked to Stripe. Please contact support.",
      );
    }

    // ---------------- Resolve Currency & Price ID ----------------
    const billingCurrency = getCurrency(countryCode).currency;
    const isLive = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_live");
    const priceMap = isLive
      ? (newPlan.stripePriceIdsLive || newPlan.stripePriceIds)
      : (newPlan.stripePriceIdsTest || newPlan.stripePriceIds);
    // Pick the per-currency Stripe Price ID; fall back to base stripePriceId (EUR)
    const stripePriceIdToUse =
      priceMap?.[billingCurrency] || newPlan.stripePriceId;

    if (!stripePriceIdToUse) {
      return responseOnFailure(
        res,
        400,
        `No Stripe Price ID configured for currency: ${billingCurrency.toUpperCase()}. Please contact support.`,
      );
    }

    console.log(`${LOG_PREFIX} Currency resolved`, {
      countryCode,
      billingCurrency,
      stripePriceIdToUse,
    });

    // ---------------- Stripe Customer ----------------
    let stripeCustomerId = user.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user._id.toString() },
      });
      stripeCustomerId = customer.id;
      user.stripeCustomerId = stripeCustomerId;
      await user.save();
      console.log(`${LOG_PREFIX} Stripe customer created`, {
        stripeCustomerId,
      });
    }

    // ---------------- Attach Payment Method ----------------
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: stripeCustomerId,
    });
    await stripe.customers.update(stripeCustomerId, {
      invoice_settings: { default_payment_method: paymentMethodId },
    });
    console.log(`${LOG_PREFIX} Payment method attached`, { paymentMethodId });

    // ---------------- Check for Existing Subscription ----------------
    let subscription = await Subscription.findOne({ userId });

    // Disallow downgrade from active Annual plan to Monthly
    if (
      subscription &&
      subscription.status === "active" &&
      subscription.currentPeriodEnd > new Date()
    ) {
      const activeName = (subscription.planName || "").toLowerCase();
      const isCurrentAnnual =
        activeName.includes("annual") || activeName.includes("year");
      const isTargetMonthly =
        (newPlan.billingCycle || "").toLowerCase() === "monthly";
      if (isCurrentAnnual && isTargetMonthly) {
        return responseOnFailure(
          res,
          400,
          "Cannot downgrade from an active Annual subscription to Monthly.",
        );
      }
    }

    // If user has an active Stripe subscription, cancel it first (for valid upgrade)
    if (
      subscription &&
      subscription.provider === "stripe" &&
      subscription.stripeSubscriptionId
    ) {
      try {
        console.log(`${LOG_PREFIX} Canceling existing Stripe subscription`, {
          stripeSubscriptionId: subscription.stripeSubscriptionId,
        });

        // Cancel immediately (not at period end) since we're upgrading
        await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
        console.log(`${LOG_PREFIX} Existing subscription canceled`);
      } catch (cancelError) {
        console.warn(
          `${LOG_PREFIX} Failed to cancel existing subscription:`,
          cancelError.message,
        );
        // Continue anyway - the subscription might already be canceled
      }
    }

    // ---------------- Create Stripe Subscription ----------------
    const stripeSubscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: stripePriceIdToUse }],
      default_payment_method: paymentMethodId,
      expand: ["latest_invoice.payment_intent"],
      payment_behavior: "default_incomplete",
    });

    console.log(`${LOG_PREFIX} Stripe subscription created`, {
      stripeSubscriptionId: stripeSubscription.id,
      status: stripeSubscription.status,
    });

    const periodStart = new Date(
      stripeSubscription.current_period_start * 1000,
    );
    const periodEnd = new Date(stripeSubscription.current_period_end * 1000);
    const lastPaymentStatus =
      stripeSubscription.latest_invoice?.payment_intent?.status || "pending";

    // ✅ UPDATED: Save all required fields including stripePlanId
    const subscriptionData = {
      userId,
      provider: "stripe",
      planName: newPlan.billingCycle,
      status: lastPaymentStatus === "succeeded" ? "active" : "pending",
      lastPaymentStatus,
      lastPaymentDate: lastPaymentStatus === "succeeded" ? new Date() : null,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      stripeSubscriptionId: stripeSubscription.id, // ✅ For webhook lookups
      stripePlanId: newPlan._id, // ✅ For profile populate
    };

    // ✅ Perform database writes inside multi-document ACID transaction
    await withDbTransaction(async (session) => {
      if (!subscription) {
        // Create new subscription
        subscription = new Subscription(subscriptionData);
        console.log(`${LOG_PREFIX} Creating new subscription in transaction`);
      } else {
        // Update existing subscription
        Object.assign(subscription, subscriptionData);
        console.log(`${LOG_PREFIX} Updating existing subscription in transaction`);
      }

      await subscription.save({ session });
      console.log(`${LOG_PREFIX} Subscription saved in transaction`, {
        subscriptionId: subscription._id,
        stripeSubscriptionId: subscription.stripeSubscriptionId,
        stripePlanId: subscription.stripePlanId,
        status: subscription.status,
      });

      // ✅ Update user's subscription reference and isPremium flag
      const isNowPremium =
        subscription.status === "active" &&
        subscription.currentPeriodEnd > new Date();

      const needsSave =
        !user.subscriptionId ||
        user.subscriptionId.toString() !== subscription._id.toString() ||
        user.isPremium !== isNowPremium;

      if (needsSave) {
        user.subscriptionId = subscription._id;
        user.isPremium = isNowPremium;
        await user.save({ session });
        console.log(`${LOG_PREFIX} User updated in transaction`, {
          subscriptionId: subscription._id,
          isPremium: isNowPremium,
        });
      }
    });

    const isNowPremium =
      subscription.status === "active" &&
      subscription.currentPeriodEnd > new Date();

    const isNewSubOrUpgrade =
      !subscription.lastConfirmationEmailSubscriptionId ||
      subscription.lastConfirmationEmailSubscriptionId !== subscription.stripeSubscriptionId;

    const isRenewal =
      subscription.currentPeriodEnd &&
      subscription.lastConfirmationEmailPeriodEnd &&
      new Date(subscription.currentPeriodEnd).getTime() !== new Date(subscription.lastConfirmationEmailPeriodEnd).getTime();

    const shouldSendEmail = isNowPremium && (isNewSubOrUpgrade || isRenewal);

    if (shouldSendEmail && user.email) {
      subscription.lastConfirmationEmailSentAt = new Date();
      subscription.lastConfirmationEmailSubscriptionId = subscription.stripeSubscriptionId;
      subscription.lastConfirmationEmailPeriodEnd = subscription.currentPeriodEnd;
      await subscription.save().catch(() => {});
      console.log(`[SUBSCRIPTION EMAIL] Triggering confirmation email to ${user.email} via upgrade`);
      void sendSubscriptionConfirmationEmail({
        to: user.email,
        fullName: user.fullName || user.firstName,
        planName: (newPlan.billingCycle || "").toLowerCase() === "annual" ? "Annual Premium" : "Monthly Premium",
        amount: getPlanAmount(newPlan, billingCurrency),
        currency: billingCurrency,
        currentPeriodEnd: subscription.currentPeriodEnd,
      });
    }

    // ---------------- Return Response ----------------
    return responseOnSuccess(
      res,
      200,
      "Subscription created/upgraded successfully",
      {
        isPremium: isNowPremium,
        isActive: isNowPremium,
        subscriptionId: subscription._id,
        planName: subscription.planName,
        provider: subscription.provider,
        status: subscription.status,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        stripeSubscriptionId: subscription.stripeSubscriptionId,
        stripePlanId: subscription.stripePlanId,
        chargedCurrency: billingCurrency,
        chargedAmount: getPlanAmount(newPlan, billingCurrency),
        clientSecret:
          stripeSubscription.latest_invoice?.payment_intent?.client_secret, // for mobile if needed
      },
    );
  } catch (error) {
    console.error(`${LOG_PREFIX} ERROR`, error);
    return responseOnFailure(res, 500, "Failed to upgrade subscription", {
      message: error.message,
    });
  }
};

const cancelSubscriptionPlan = async (req, res) => {
  const LOG_PREFIX = "[CANCEL_SUBSCRIPTION]";

  try {
    const userId = req.user?._id;

    console.log(`${LOG_PREFIX} Request received`, { userId });

    // ---------------- USER ----------------
    const user = await User.findById(userId);
    if (!user) {
      console.error(`${LOG_PREFIX} User not found`, { userId });
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found",
        null,
      );
    }

    console.log(`${LOG_PREFIX} User found`, {
      userId,
      email: user.email,
    });

    // ---------------- SUBSCRIPTION ----------------
    const subscription = await Subscription.findOne({ userId });

    if (!subscription) {
      console.warn(`${LOG_PREFIX} No subscription found`, { userId });
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "No subscription found",
        null,
      );
    }

    console.log(`${LOG_PREFIX} Subscription found`, {
      subscriptionId: subscription._id,
      provider: subscription.provider,
      status: subscription.status,
      stripeSubscriptionId: subscription.stripeSubscriptionId,
      currentPeriodEnd: subscription.currentPeriodEnd,
    });

    // Already canceled
    if (subscription.status === "canceled") {
      console.warn(`${LOG_PREFIX} Subscription already canceled`);
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Subscription already canceled",
        null,
      );
    }

    // ---------------- STRIPE CANCELLATION ----------------
    if (
      subscription.provider === "stripe" &&
      subscription.stripeSubscriptionId
    ) {
      console.log(`${LOG_PREFIX} Canceling Stripe subscription`, {
        stripeSubscriptionId: subscription.stripeSubscriptionId,
      });

      try {
        // ✅ OPTION 1: Cancel at period end (user keeps access until end of billing period)
        const stripeSub = await stripe.subscriptions.update(
          subscription.stripeSubscriptionId,
          { cancel_at_period_end: true },
        );

        console.log(`${LOG_PREFIX} Stripe cancellation scheduled`, {
          stripeStatus: stripeSub.status,
          cancelAt: stripeSub.cancel_at,
          cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
        });

        // Update period end from Stripe if provided
        if (stripeSub.current_period_end) {
          subscription.currentPeriodEnd = new Date(
            stripeSub.current_period_end * 1000,
          );
        }

        // ✅ Mark as "active" but will be canceled at period end
        // Stripe will send a webhook when it actually cancels
        subscription.status = "active"; // Still active until period end
        subscription.lastPaymentStatus = "succeeded";
      } catch (stripeError) {
        console.error(`${LOG_PREFIX} Stripe cancellation failed`, {
          error: stripeError.message,
        });

        // If Stripe fails, still mark as canceled locally
        subscription.status = "canceled";
        subscription.lastPaymentStatus = "canceled";
      }
    } else if (
      subscription.provider === "ios" ||
      subscription.provider === "android"
    ) {
      // For iOS/Android, just mark as canceled
      // The actual cancellation happens in App Store/Play Store
      console.log(
        `${LOG_PREFIX} Marking ${subscription.provider} subscription as canceled`,
      );
      subscription.status = "canceled";
      subscription.lastPaymentStatus = "canceled";
    } else {
      // Unknown provider or no stripeSubscriptionId
      console.warn(
        `${LOG_PREFIX} Unknown provider or missing subscription ID`,
        {
          provider: subscription.provider,
        },
      );
      subscription.status = "canceled";
      subscription.lastPaymentStatus = "canceled";
    }

    // ---------------- UPDATE DB ----------------
    subscription.lastPaymentDate = new Date();
    await subscription.save();

    console.log(`${LOG_PREFIX} Subscription updated`, {
      subscriptionId: subscription._id,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
    });

    // ---------------- RESPONSE ----------------
    const message =
      subscription.provider === "stripe" && subscription.status === "active"
        ? "Subscription will be canceled at the end of the billing period"
        : "Subscription canceled successfully";

    return responseOnSuccess(res, HTTP_STATUS.SUCCESS, message, {
      subscriptionId: subscription._id,
      provider: subscription.provider,
      planName: subscription.planName,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      accessUntil: subscription.currentPeriodEnd, // User keeps access until this date
    });
  } catch (error) {
    console.error(`${LOG_PREFIX} ERROR`, {
      message: error.message,
      stack: error.stack,
    });

    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to cancel subscription",
      error.message,
    );
  }
};

// function calculatePeriodEnd(billingCycleAnchor, interval, intervalCount) {
//   if (!billingCycleAnchor || !interval || !intervalCount) {
//     console.error("Invalid billing cycle parameters", {
//       billingCycleAnchor,
//       interval,
//       intervalCount,
//     });
//     throw new Error("Invalid billing cycle parameters");
//   }

//   const anchorDate = new Date(billingCycleAnchor * 1000);
//   let periodEnd;

//   switch (interval) {
//     case "day":
//       periodEnd = new Date(
//         anchorDate.setDate(anchorDate.getDate() + intervalCount),
//       );
//       break;
//     case "week":
//       periodEnd = new Date(
//         anchorDate.setDate(anchorDate.getDate() + intervalCount * 7),
//       );
//       break;
//     case "month":
//       periodEnd = new Date(
//         anchorDate.setMonth(anchorDate.getMonth() + intervalCount),
//       );
//       break;
//     case "year":
//       periodEnd = new Date(
//         anchorDate.setFullYear(anchorDate.getFullYear() + intervalCount),
//       );
//       break;
//     default:
//       console.error("Unsupported billing interval", { interval });
//       throw new Error(`Unsupported billing interval: ${interval}`);
//   }

//   const calculatedPeriodEnd = Math.floor(periodEnd.getTime() / 1000);
//   console.log("Calculated period end", {
//     interval,
//     intervalCount,
//     periodEnd: calculatedPeriodEnd,
//   });
//   return calculatedPeriodEnd;
// }

function calculateStripePeriodEnd(billingCycleAnchor, interval, intervalCount) {
  console.log("[STRIPE_PERIOD_END] Inputs", {
    billingCycleAnchor,
    interval,
    intervalCount,
  });

  if (!billingCycleAnchor || !interval || !intervalCount) {
    console.error("[STRIPE_PERIOD_END] Invalid parameters", {
      billingCycleAnchor,
      interval,
      intervalCount,
    });
    throw new Error("Invalid Stripe billing cycle parameters");
  }

  const anchorDate = new Date(billingCycleAnchor * 1000);
  let periodEnd;

  switch (interval) {
    case "day":
      periodEnd = new Date(
        anchorDate.setDate(anchorDate.getDate() + intervalCount),
      );
      break;

    case "week":
      periodEnd = new Date(
        anchorDate.setDate(anchorDate.getDate() + intervalCount * 7),
      );
      break;

    case "month":
      periodEnd = new Date(
        anchorDate.setMonth(anchorDate.getMonth() + intervalCount),
      );
      break;

    case "year":
      periodEnd = new Date(
        anchorDate.setFullYear(anchorDate.getFullYear() + intervalCount),
      );
      break;

    default:
      console.error("[STRIPE_PERIOD_END] Unsupported interval", { interval });
      throw new Error(`Unsupported Stripe interval: ${interval}`);
  }

  const unixEnd = Math.floor(periodEnd.getTime() / 1000);

  console.log("[STRIPE_PERIOD_END] Calculated", {
    unixEnd,
    date: new Date(unixEnd * 1000),
  });

  return unixEnd;
}

function calculateAppPeriodEnd(billingCycle) {
  console.log("[APP_PERIOD_END] Called", { billingCycle });

  if (!billingCycle) {
    console.error("[APP_PERIOD_END] billingCycle missing");
    throw new Error("Billing cycle is required");
  }

  const periodEnd = new Date();

  switch (billingCycle) {
    case "monthly":
      periodEnd.setMonth(periodEnd.getMonth() + 1);
      break;

    case "quarterly":
      periodEnd.setMonth(periodEnd.getMonth() + 3);
      break;

    default:
      console.error("[APP_PERIOD_END] Invalid billingCycle", { billingCycle });
      throw new Error(`Invalid billing cycle: ${billingCycle}`);
  }

  console.log("[APP_PERIOD_END] Calculated", {
    periodEnd,
  });

  return periodEnd;
}

const handleWebhook = async (req, res) => {
  const LOG_PREFIX = "[STRIPE_WEBHOOK]";

  try {
    console.log(`${LOG_PREFIX} Webhook received`);

    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    // ---------------- DEV / TEST MODE ----------------
    if (!webhookSecret || !sig || process.env.NODE_ENV !== "production") {
      console.warn(
        `${LOG_PREFIX} Dev mode / missing secret, skipping signature verification`,
      );
      event = req.body; // Accept raw JSON body in dev
    } else {
      // ---------------- PRODUCTION ----------------
      const rawBody = await buffer(req); // Stripe requires raw body for verification
      try {
        event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
      } catch (err) {
        console.error(
          `${LOG_PREFIX} Signature verification failed`,
          err.message,
        );
        return res
          .status(400)
          .send(`Webhook signature verification failed: ${err.message}`);
      }
    }

    console.log(`${LOG_PREFIX} Event verified`, { type: event.type });

    switch (event.type) {
      case "invoice.payment_succeeded": {
        const invoice = event.data.object;
        const stripeSubscriptionId = invoice.subscription;
        const line = invoice.lines.data[0];

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
          provider: "stripe",
        });

        if (!subscription) break;

        const periodEndUnix =
          line?.period?.end || Math.floor(Date.now() / 1000);

        subscription.status = "active";
        subscription.lastPaymentStatus = "succeeded";
        subscription.currentPeriodStart = new Date(line.period.start * 1000);
        subscription.currentPeriodEnd = new Date(periodEndUnix * 1000);

        await subscription.save();

        // ✅ Sync isPremium on the user document
        await User.findByIdAndUpdate(subscription.userId, { isPremium: true });

        console.log(`${LOG_PREFIX} Subscription updated`, {
          subscriptionId: subscription._id,
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const stripeSubscriptionId = invoice.subscription;

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
          provider: "stripe",
        });

        if (!subscription) break;

        subscription.status = "canceled";
        subscription.lastPaymentStatus = "failed";
        await subscription.save();

        // ✅ Revoke premium on the user document
        await User.findByIdAndUpdate(subscription.userId, { isPremium: false });

        console.log(`${LOG_PREFIX} Subscription canceled`, {
          subscriptionId: subscription._id,
        });
        break;
      }

      default:
        console.log(`${LOG_PREFIX} Unhandled event type:`, event.type);
    }

    return res.json({ received: true });
  } catch (error) {
    console.error(`${LOG_PREFIX} ERROR`, error);
    return res.status(500).json({ error: error.message });
  }
};
module.exports = {
  getSubscriptionPlans,
  getStripeConfig,
  getMySubscriptionPlan,
  syncSubscriptionPlan,
  upgradeSubscriptionPlan,
  cancelSubscriptionPlan,
  handleWebhook,
  reconcileStripeSubscription,
};
