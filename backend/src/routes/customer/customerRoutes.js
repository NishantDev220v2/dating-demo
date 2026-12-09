const express = require("express");
const firebaseService = require("../../services/firebaseService");
const guestRoutes = require("./guestRoutes");
const authRoutes = require("./authRoutes");
const profileRoutes = require("./profileRoutes");
const userRoutes = require("./userRoutes");
const settingsRoutes = require("./settingsRoutes");
const discoveryRoutes = require("./discoveryRoutes");
const iceBreakerSetRoutes = require("./iceBreakerSetRoutes");
const interactionRoutes = require("./interactionRoutes");
const reportRoutes = require("./reportRoutes");
const blockRoutes = require("./blockRoutes");
const subscriptionPlanRoutes = require("./subscriptionPlanRoutes");
const inAppPurchaseRoutes = require("./inAppPurchaseRoutes");
const notificationRoutes = require("./notificationRoutes");
const chatRoutes = require("./chatRoutes");
const aiDateSuggestionsRoutes = require("./aiDateSuggestionsRoutes");
const eventRoutes = require("./eventRoutes");
const supportQueryRoutes = require("./supportQueryRoutes");

const { isAuthenticated } = require("../../middleware/authMiddleware");

const router = express.Router();
const User = require("../../models/User");
const Subscription = require("../../models/Subscription");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const { deleteUser } = require("../../controllers/customer/userController");
const {
  sendSubscriptionConfirmationEmail,
} = require("../../utils/emailService");
const { withDbTransaction } = require("../../utils/transactionHelper");

// Mount public routes
router.use("/", guestRoutes);
router.use("/auth", authRoutes);
router.use("/support-queries", supportQueryRoutes);

router.use("/ai-suggestions", aiDateSuggestionsRoutes);

// Mount protected routes requiring authentication
router.use("/profile", isAuthenticated, profileRoutes);
router.use("/settings", isAuthenticated, settingsRoutes);
router.use("/user", isAuthenticated, userRoutes);
router.use("/discovery", isAuthenticated, discoveryRoutes);
router.use("/ice-breaker", isAuthenticated, iceBreakerSetRoutes);
router.use("/interaction", isAuthenticated, interactionRoutes);
router.use("/report", isAuthenticated, reportRoutes);
router.use("/block", isAuthenticated, blockRoutes);
router.use("/subscription-plan", isAuthenticated, subscriptionPlanRoutes);
router.use("/in-app-purchase", inAppPurchaseRoutes);
router.use("/notification", isAuthenticated, notificationRoutes);
router.use("/chat", isAuthenticated, chatRoutes);
router.use("/events", isAuthenticated, eventRoutes);

// Stripe webhook for handling subscription events
/**
 * @route POST /subscription-webhook
 * @desc Handle Stripe webhook events for subscription updates
 * @access Public (Stripe-signed requests)
 *
 * WARNING: Signature verification is DISABLED for testing
 * MUST enable verification before production deployment
 */
router.post("/subscription-webhook", async (req, res) => {
  const LOG_PREFIX = "[STRIPE_WEBHOOK]";
  console.log(`${LOG_PREFIX} Webhook triggered`);

  const SKIP_VERIFICATION = process.env.SKIP_STRIPE_VERIFICATION === "true";
  let event;

  if (SKIP_VERIFICATION) {
    console.warn(
      `${LOG_PREFIX} ⚠️ SIGNATURE VERIFICATION DISABLED - TESTING ONLY`,
    );
    try {
      if (Buffer.isBuffer(req.body)) {
        event = JSON.parse(req.body.toString());
      } else if (typeof req.body === "string") {
        event = JSON.parse(req.body);
      } else {
        event = req.body;
      }
      console.log(`${LOG_PREFIX} Event parsed without verification`);
    } catch (err) {
      console.error(`${LOG_PREFIX} Failed to parse event:`, err.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `Failed to parse webhook event: ${err.message}`,
        null,
      );
    }
  } else {
    const sig = req.headers["stripe-signature"];
    const isLive = (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_live");
    const webhookSecret = isLive
      ? (process.env.STRIPE_WEBHOOK_SECRET_LIVE || process.env.STRIPE_WEBHOOK_SECRET)
      : (process.env.STRIPE_WEBHOOK_SECRET_TEST || process.env.STRIPE_WEBHOOK_SECRET);
    if (!sig || !webhookSecret) {
      console.error(`${LOG_PREFIX} Missing signature or webhook secret`);
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Missing Stripe signature or webhook secret",
        null,
      );
    }
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      console.log(`${LOG_PREFIX} Signature verified successfully`);
    } catch (err) {
      console.error(
        `${LOG_PREFIX} Webhook signature verification failed:`,
        err.message,
      );
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `Webhook signature verification failed: ${err.message}`,
        null,
      );
    }
  }

  console.log(`${LOG_PREFIX} Event type:`, event.type);

  try {
    switch (event.type) {
      case "invoice.payment_succeeded": {
        const invoice = event.data.object;

        // ✅ FIXED: Extract subscription ID from multiple possible locations in real Stripe invoices
        let stripeSubscriptionId = null;

        // Location 1: Direct field (older API versions or expanded)
        if (invoice.subscription) {
          stripeSubscriptionId =
            typeof invoice.subscription === "string"
              ? invoice.subscription
              : invoice.subscription?.id;
        }

        // Location 2: parent.subscription_details.subscription (NEW FORMAT - most common)
        if (
          !stripeSubscriptionId &&
          invoice.parent?.subscription_details?.subscription
        ) {
          stripeSubscriptionId =
            invoice.parent.subscription_details.subscription;
        }

        // Location 3: In line items (fallback)
        if (
          !stripeSubscriptionId &&
          invoice.lines?.data?.[0]?.parent?.subscription_item_details
            ?.subscription
        ) {
          stripeSubscriptionId =
            invoice.lines.data[0].parent.subscription_item_details.subscription;
        }

        console.log(`${LOG_PREFIX} Invoice data:`, {
          invoiceId: invoice.id,
          subscriptionId: stripeSubscriptionId,
          status: invoice.status,
          amountPaid: invoice.amount_paid,
          customer: invoice.customer,
        });

        if (!stripeSubscriptionId) {
          console.error(`${LOG_PREFIX} No subscription ID found in invoice`);
          console.error(
            `${LOG_PREFIX} Checked locations: invoice.subscription, parent.subscription_details, lines.data[0]`,
          );
          break;
        }

        console.log(
          `${LOG_PREFIX} Payment succeeded for subscription:`,
          stripeSubscriptionId,
        );

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
        });

        if (!subscription) {
          console.error(
            `${LOG_PREFIX} Subscription not found for Stripe ID:`,
            stripeSubscriptionId,
          );
          console.log(
            `${LOG_PREFIX} This might be a subscription created outside your system`,
          );

          // Log available subscriptions for debugging
          const allSubs = await Subscription.find(
            { provider: "stripe" },
            { stripeSubscriptionId: 1, userId: 1, status: 1 },
          ).limit(5);
          console.log(`${LOG_PREFIX} Sample subscriptions in DB:`, allSubs);
          break;
        }

        // Extract period from line items
        const line = invoice.lines?.data?.[0];
        let periodStart = subscription.currentPeriodStart;
        let periodEnd = subscription.currentPeriodEnd;

        if (line?.period) {
          periodStart = new Date(line.period.start * 1000);
          periodEnd = new Date(line.period.end * 1000);
        }

        // Check if confirmation email needs to be sent (new subscription, upgrade, or billing renewal)
        const isNewSubOrUpgrade =
          !subscription.lastConfirmationEmailSubscriptionId ||
          subscription.lastConfirmationEmailSubscriptionId !== stripeSubscriptionId;

        const isRenewal =
          periodEnd &&
          subscription.lastConfirmationEmailPeriodEnd &&
          new Date(periodEnd).getTime() !== new Date(subscription.lastConfirmationEmailPeriodEnd).getTime();

        const shouldSendEmail = isNewSubOrUpgrade || isRenewal;

        if (shouldSendEmail) {
          subscription.lastConfirmationEmailSentAt = new Date();
          subscription.lastConfirmationEmailSubscriptionId = stripeSubscriptionId;
          subscription.lastConfirmationEmailPeriodEnd = periodEnd;
        }

        let userToNotify = null;

        // Perform database updates inside multi-document ACID transaction
        await withDbTransaction(async (session) => {
          subscription.status = "active";
          subscription.lastPaymentStatus = "succeeded";
          subscription.lastPaymentDate = new Date();
          subscription.currentPeriodStart = periodStart;
          subscription.currentPeriodEnd = periodEnd;
          await subscription.save({ session });

          const user = await User.findById(subscription.userId).session(session);
          if (user) {
            user.subscriptionId = subscription._id;
            user.isPremium = true;
            await user.save({ session });
            userToNotify = user;
          }
        });

        console.log(`${LOG_PREFIX} ✅ Subscription updated successfully in transaction:`, {
          subscriptionId: subscription._id,
          stripeSubscriptionId: subscription.stripeSubscriptionId,
          status: subscription.status,
          userId: subscription.userId,
          periodEnd: periodEnd,
        });

        if (shouldSendEmail && userToNotify && userToNotify.email) {
          console.log(`[SUBSCRIPTION EMAIL] Triggering confirmation email to ${userToNotify.email} via webhook`);
          void sendSubscriptionConfirmationEmail({
            to: userToNotify.email,
            fullName: userToNotify.fullName || userToNotify.firstName,
            planName: (subscription.planName || "").toLowerCase().includes("annual")
              ? "Annual Premium"
              : "Monthly Premium",
            amount: invoice.amount_paid ? (invoice.amount_paid / 100).toFixed(2) : null,
            currency: (invoice.currency || "eur").toUpperCase(),
            currentPeriodEnd: periodEnd,
          });
        }

        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;

        // Extract subscription ID from multiple locations
        let stripeSubscriptionId = invoice.subscription;
        if (
          !stripeSubscriptionId &&
          invoice.parent?.subscription_details?.subscription
        ) {
          stripeSubscriptionId =
            invoice.parent.subscription_details.subscription;
        }
        if (
          !stripeSubscriptionId &&
          invoice.lines?.data?.[0]?.parent?.subscription_item_details
            ?.subscription
        ) {
          stripeSubscriptionId =
            invoice.lines.data[0].parent.subscription_item_details.subscription;
        }

        console.log(
          `${LOG_PREFIX} Payment failed for subscription:`,
          stripeSubscriptionId,
        );

        if (!stripeSubscriptionId) {
          console.error(`${LOG_PREFIX} No subscription ID in invoice`);
          break;
        }

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
        });

        if (!subscription) {
          console.error(
            `${LOG_PREFIX} Subscription not found for Stripe ID:`,
            stripeSubscriptionId,
          );
          break;
        }

        subscription.status = "past_due";
        subscription.lastPaymentStatus = "failed";
        subscription.lastPaymentDate = new Date();
        await subscription.save();

        console.log(`${LOG_PREFIX} ✅ Subscription marked as past_due`);
        break;
      }

      case "customer.subscription.updated": {
        const stripeSubscription = event.data.object;
        const stripeSubscriptionId = stripeSubscription.id;

        console.log(
          `${LOG_PREFIX} Subscription updated event:`,
          stripeSubscriptionId,
        );

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
        });

        if (!subscription) {
          console.error(
            `${LOG_PREFIX} Subscription not found for Stripe ID:`,
            stripeSubscriptionId,
          );
          break;
        }

        // Map Stripe status to your status
        const statusMap = {
          active: "active",
          past_due: "past_due",
          canceled: "canceled",
          unpaid: "unpaid",
          trialing: "trialing",
          incomplete: "pending",
          incomplete_expired: "canceled",
        };

        subscription.status =
          statusMap[stripeSubscription.status] || stripeSubscription.status;
        subscription.currentPeriodStart = new Date(
          stripeSubscription.current_period_start * 1000,
        );
        subscription.currentPeriodEnd = new Date(
          stripeSubscription.current_period_end * 1000,
        );

        if (stripeSubscription.status === "active") {
          subscription.lastPaymentStatus = "succeeded";
          subscription.lastPaymentDate = new Date();
        }

        await withDbTransaction(async (session) => {
          await subscription.save({ session });

          const isNowActive =
            subscription.status === "active" &&
            subscription.currentPeriodEnd > new Date();

          await User.findByIdAndUpdate(
            subscription.userId,
            {
              isPremium: Boolean(isNowActive),
              subscriptionId: subscription._id,
            },
            { session }
          );
        });

        const isNowActive =
          subscription.status === "active" &&
          subscription.currentPeriodEnd > new Date();

        console.log(`${LOG_PREFIX} ✅ Subscription synced from Stripe in transaction:`, {
          status: subscription.status,
          isPremium: Boolean(isNowActive),
        });
        break;
      }

      case "customer.subscription.deleted": {
        const stripeSubscription = event.data.object;
        const stripeSubscriptionId = stripeSubscription.id;

        console.log(
          `${LOG_PREFIX} Subscription deleted:`,
          stripeSubscriptionId,
        );

        const subscription = await Subscription.findOne({
          stripeSubscriptionId,
        });

        if (!subscription) {
          console.error(
            `${LOG_PREFIX} Subscription not found for Stripe ID:`,
            stripeSubscriptionId,
          );
          break;
        }

        await withDbTransaction(async (session) => {
          subscription.status = "canceled";
          subscription.lastPaymentStatus = "canceled";
          subscription.lastPaymentDate = new Date();
          await subscription.save({ session });

          await User.findByIdAndUpdate(
            subscription.userId,
            {
              isPremium: false,
            },
            { session }
          );
        });

        console.log(`${LOG_PREFIX} ✅ Subscription canceled and User set to free in transaction`);
        break;
      }

      default:
        console.log(`${LOG_PREFIX} Unhandled event type:`, event.type);
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.SUCCESS,
      "Webhook processed successfully",
      { received: true, eventType: event.type },
    );
  } catch (error) {
    console.error(`${LOG_PREFIX} ERROR processing event:`, error);
    return responseOnFailure(
      res,
      HTTP_STATUS.SERVER_ERROR,
      "Failed to process webhook",
      error.message,
    );
  }
});

router.delete("/users/:email", deleteUser);

module.exports = router;
