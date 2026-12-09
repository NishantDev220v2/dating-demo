// src/controllers/admin/stripePlanController.js
const StripePlan = require("../../models/StripePlan");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

// const createStripePlan = async (req, res) => {
//   try {
//     const { planName, price, billingCycle, planType, features, application } =
//       req.body;

//     // Validate inputs
//     if (!planName || price === undefined || !billingCycle) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Plan name, price, and billing cycle are required"
//       );
//     }

//     if (planType === "free" && (price !== 0 || billingCycle !== "none")) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Free plans must have price 0 and billingCycle 'none'"
//       );
//     }

//     if (planType === "paid" && !["monthly", "annual"].includes(billingCycle)) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Paid plans must have billingCycle 'monthly' or 'annual'"
//       );
//     }

//     // Validate and format features
//     const formattedFeatures = features || [
//       {
//         swipe: { type: "limited", swipeCount: 15 },
//         messaging: false,
//         visibility: false,
//       },
//     ];

//     // Validate swipe structure
//     for (const feature of formattedFeatures) {
//       if (!feature.swipe || !feature.swipe.type) {
//         return responseOnFailure(
//           res,
//           HTTP_STATUS.BAD_REQUEST,
//           "Each feature must include a swipe type ('unlimited' or 'limited')"
//         );
//       }
//       if (
//         feature.swipe.type === "limited" &&
//         (!Number.isInteger(feature.swipe.swipeCount) ||
//           feature.swipe.swipeCount < 0)
//       ) {
//         return responseOnFailure(
//           res,
//           HTTP_STATUS.BAD_REQUEST,
//           "Swipe count must be a non-negative integer for limited plans"
//         );
//       }
//       if (
//         feature.swipe.type === "unlimited" &&
//         feature.swipe.swipeCount !== undefined
//       ) {
//         return responseOnFailure(
//           res,
//           HTTP_STATUS.BAD_REQUEST,
//           "Swipe count should not be provided for unlimited plans"
//         );
//       }
//     }

//     // Handle paid plan: Create in Stripe
//     let stripePriceId = null;
//     let stripeResponse = {};
//     if (planType === "paid") {
//       // Create Product in Stripe
//       const product = await stripe.products.create({
//         name: planName,
//         description: `Subscription plan: ${planName}`,
//         metadata: {
//           features: JSON.stringify(formattedFeatures), // Store features in Stripe metadata
//         },
//       });

//       // Create Price in Stripe
//       const priceData = await stripe.prices.create({
//         product: product.id,
//         unit_amount: Math.round(price * 100), // Convert to cents
//         currency: "usd", // Adjust as needed
//         recurring: {
//           interval: billingCycle === "monthly" ? "month" : "year",
//         },
//       });

//       stripePriceId = priceData.id;
//       stripeResponse = { product, price: priceData };
//     }

//     // Save plan in database
//     const stripePlan = await StripePlan.create({
//       planName,
//       application,
//       price,
//       billingCycle,
//       planType: planType || "paid",
//       features: formattedFeatures,
//       stripePriceId,
//       stripeResponse,
//     });

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.CREATED,
//       "Stripe plan created successfully",
//       stripePlan
//     );
//   } catch (error) {
//     console.error("Error creating Stripe plan:", error);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to create Stripe plan",
//       { message: error.message }
//     );
//   }
// };


const createStripePlan = async (req, res) => {
  try {
    const { planName, price, billingCycle, planType, features, application } = req.body;

    // Validate inputs
    if (!planName || price === undefined || !billingCycle) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        'Plan name, price, and billing cycle are required'
      );
    }

    if (planType === 'free' && (price !== 0 || billingCycle !== 'none')) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Free plans must have price 0 and billingCycle 'none'"
      );
    }

    if (planType === 'paid' && !['monthly', 'annual'].includes(billingCycle)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Paid plans must have billingCycle 'monthly' or 'annual'"
      );
    }

    // Validate and format features
    const formattedFeatures = features || [
      {
        swipe: { type: 'limited', swipeCount: 15 },
        messaging: false,
        visibility: false,
      },
    ];

    // Validate swipe structure
    for (const feature of formattedFeatures) {
      if (!feature.swipe || !feature.swipe.type) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          "Each feature must include a swipe type ('unlimited' or 'limited')"
        );
      }
      if (
        feature.swipe.type === 'limited' &&
        (!Number.isInteger(feature.swipe.swipeCount) || feature.swipe.swipeCount < 0)
      ) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Swipe count must be a non-negative integer for limited plans'
        );
      }
      if (feature.swipe.type === 'unlimited' && feature.swipe.swipeCount !== undefined) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Swipe count should not be provided for unlimited plans'
        );
      }
    }

    // Handle paid plan: Create in Stripe
    let stripePriceId = null;
    let stripeResponse = {};
    if (planType === 'paid') {
      // Create Product in Stripe
      const product = await stripe.products.create({
        name: planName,
        description: `Subscription plan: ${planName}`,
        metadata: {
          features: JSON.stringify(formattedFeatures),
        },
      });

      // Create Price in Stripe
      const priceData = await stripe.prices.create({
        product: product.id,
        unit_amount: Math.round(price * 100), // Convert to cents
        currency: 'usd',
        recurring: {
          interval: billingCycle === 'monthly' ? 'month' : 'year',
          interval_count: 1, // Explicitly set
        },
      });

      // Validate price
      if (!priceData.id || !priceData.active) {
        throw new Error('Failed to create valid Stripe price');
      }

      stripePriceId = priceData.id;
      stripeResponse = { product, price: priceData };
      console.log('Created Stripe Price:', { stripePriceId, priceData }); // Debug log
    }

    // Save plan in database
    const stripePlan = await StripePlan.create({
      planName,
      application,
      price,
      billingCycle,
      planType: planType || 'paid',
      features: formattedFeatures,
      stripePriceId,
      stripeResponse,
      isActive: true, // Ensure plan is active
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      'Stripe plan created successfully',
      stripePlan
    );
  } catch (error) {
    console.error('Error creating Stripe plan:', error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'Failed to create Stripe plan',
      { message: error.message }
    );
  }
};


const getStripePlans = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, planType } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (search) {
      query.planName = { $regex: new RegExp(search, "i") };
    }
    if (planType) {
      query.planType = planType;
    }

    const plans = await StripePlan.find(query)
      .populate("application", "name")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await StripePlan.countDocuments(query);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Stripe plans retrieved successfully",
      {
        plans,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching Stripe plans:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve Stripe plans",
      { message: error.message }
    );
  }
};

const updateStripePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      planName,
      price,
      billingCycle,
      planType,
      features,
      isActive,
      application,
    } = req.body;

    const plan = await StripePlan.findById(id);
    if (!plan) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Stripe plan not found"
      );
    }

    // Validate planType changes
    if (planType === "free" && (price !== 0 || billingCycle !== "none")) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Free plans must have price 0 and billingCycle 'none'"
      );
    }

    if (planType === "paid" && !["monthly", "annual"].includes(billingCycle)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Paid plans must have billingCycle 'monthly' or 'annual'"
      );
    }

    // Validate features if provided
    if (features) {
      for (const feature of features) {
        if (!feature.swipe || !feature.swipe.type) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "Each feature must include a swipe type ('unlimited' or 'limited')"
          );
        }
        if (
          feature.swipe.type === "limited" &&
          (!Number.isInteger(feature.swipe.swipeCount) ||
            feature.swipe.swipeCount < 0)
        ) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "Swipe count must be a non-negative integer for limited plans"
          );
        }
        if (
          feature.swipe.type === "unlimited" &&
          feature.swipe.swipeCount !== undefined
        ) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "Swipe count should not be provided for unlimited plans"
          );
        }
      }
    }

    // Update Stripe Product if planName or features change (for paid plans)
    if (plan.planType === "paid" && planName && planName !== plan.planName) {
      await stripe.products.update(plan.stripeResponse.product.id, {
        name: planName,
        description: `Subscription plan: ${planName}`,
        metadata: {
          features: JSON.stringify(features || plan.features),
        },
      });
    }

    // If price, billingCycle, or planType changes for paid plans, create a new Price
    let newPriceId = plan.stripePriceId;
    let newStripeResponse = plan.stripeResponse;
    if (
      planType === "paid" &&
      (price !== plan.price || billingCycle !== plan.billingCycle)
    ) {
      const newPrice = await stripe.prices.create({
        product: plan.stripeResponse.product.id,
        unit_amount: Math.round((price || plan.price) * 100),
        currency: "usd",
        recurring: {
          interval: billingCycle === "monthly" ? "month" : "year",
        },
      });
      newPriceId = newPrice.id;
      newStripeResponse = {
        product: plan.stripeResponse.product,
        price: newPrice,
      };

      // Deactivate old price
      if (plan.stripePriceId) {
        await stripe.prices.update(plan.stripePriceId, { active: false });
      }
    }

    // If switching to free plan, clear Stripe data
    if (planType === "free" && plan.planType === "paid") {
      newPriceId = null;
      newStripeResponse = {};
      if (plan.stripeResponse.product) {
        await stripe.products.update(plan.stripeResponse.product.id, {
          active: false,
        });
        await stripe.prices.update(plan.stripePriceId, { active: false });
      }
    }

    // Update database
    const updatedPlan = await StripePlan.findByIdAndUpdate(
      id,
      {
        planName: planName || plan.planName,
        price: price !== undefined ? price : plan.price,
        billingCycle: billingCycle || plan.billingCycle,
        planType: planType || plan.planType,
        features: features || plan.features,
        isActive: isActive !== undefined ? isActive : plan.isActive,
        application: application || plan.application,
        stripePriceId: newPriceId,
        stripeResponse: newStripeResponse,
      },
      { new: true }
    ).populate("application", "name");

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Stripe plan updated successfully",
      updatedPlan
    );
  } catch (error) {
    console.error("Error updating Stripe plan:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update Stripe plan",
      { message: error.message }
    );
  }
};

const deleteStripePlan = async (req, res) => {
  try {
    const { id } = req.params;

    const plan = await StripePlan.findById(id);
    if (!plan) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Stripe plan not found"
      );
    }

    // Deactivate in Stripe for paid plans
    if (plan.planType === "paid" && plan.stripeResponse.product) {
      await stripe.products.update(plan.stripeResponse.product.id, {
        active: false,
      });
      await stripe.prices.update(plan.stripePriceId, { active: false });
    }

    // Soft delete in database
    await StripePlan.findByIdAndUpdate(id, { isActive: false });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Stripe plan deactivated successfully",
      null
    );
  } catch (error) {
    console.error("Error deactivating Stripe plan:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to deactivate Stripe plan",
      { message: error.message }
    );
  }
};

module.exports = {
  createStripePlan,
  getStripePlans,
  updateStripePlan,
  deleteStripePlan,
};
