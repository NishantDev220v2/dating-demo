const axios = require('axios');
// const { androidpublisher } = require('googleapis');
// const { GoogleAuth } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const Subscription = require('../../models/Subscription');
const User = require('../../models/User');
const { getPlanNameFromProductId } = require('../../utils/planUtils');
const { responseOnFailure, HTTP_STATUS, responseOnSuccess } = require('../../helpers/responseHelper');

// iOS Create/Update
// const createOrUpdateIosSubscription = async (req, res) => {
//     try {
//         const { transactionDate, transactionId, productId, transactionReceipt, status, userId } = req.body;
//         const user = userId ? await User.findById(userId) : req.user;

//         if (!transactionDate || !transactionId || !productId || !transactionReceipt) {
//             return responseOnFailure(
//                 res,
//                 HTTP_STATUS.BAD_REQUEST,
//                 'Missing required iOS fields',
//                 {}
//             );
//         }

//         // Validate receipt with Apple
//         const SHARED_SECRET = process.env.APPLE_SHARED_SECRET;
//         const payload = { 'receipt-data': transactionReceipt, password: SHARED_SECRET };
//         let response = await axios.post('https://buy.itunes.apple.com/verifyReceipt', payload);
//         console.log(response);        
//         if (response.data.status === 21007) {
//             response = await axios.post('https://sandbox.itunes.apple.com/verifyReceipt', payload);
//         }
//         if (response.data.status !== 0) {
//             return responseOnFailure(res, 400, 'Invalid receipt', { status: response.data.status });
//         }

//         const latestReceipt = response.data.latest_receipt_info.find((r) => r.transaction_id === transactionId);
//         if (!latestReceipt) {
//             return responseOnFailure(res, 400, 'Transaction not found in receipt');
//         }
//         const expiry = new Date(parseInt(latestReceipt.expires_date_ms));

//         const planName = getPlanNameFromProductId(productId, 'apple');
//         const updateData = {
//             provider: 'apple',
//             meta_data_ios: { transactionDate: new Date(transactionDate), transactionId, productId, transactionReceipt },
//             planName,
//             status: expiry > new Date() ? 'active' : 'expired',
//             lastPaymentStatus: 'succeeded',
//             lastPaymentDate: new Date(transactionDate),
//             currentPeriodStart: new Date(latestReceipt.original_purchase_date_ms),
//             currentPeriodEnd: expiry,
//             userId: user._id,
//         };

//         const subscription = await Subscription.findOneAndUpdate(
//             { userId: user._id },
//             updateData,
//             { upsert: true, new: true }
//         );

//         // Update user.isPremium
//         const isPremium = subscription.status === 'active' && subscription.currentPeriodEnd > new Date();
//         await User.findByIdAndUpdate(user._id, { isPremium });

//         await sendNotification(user, {
//             title: subscription.status === 'active' ? 'Subscription Created' : 'Subscription Updated',
//             body: `Your ${planName} subscription has been ${subscription.status === 'active' ? 'created' : 'updated'}.`,
//             data: { case: 'Plan' },
//         });

//         return responseOnSuccess(res, 200, 'iOS subscription processed', subscription);
//     } catch (error) {
//         console.error('iOS subscription error:', error);
//         return responseOnFailure(res, 500, 'Failed to process iOS subscription', { message: error.message });
//     }
// };

const createOrUpdateIosSubscription = async (req, res) => {
    try {
        const { transactionDate, transactionId, productId, transactionReceipt, status, userId } = req.body;
        const user = userId ? await User.findById(userId) : req.user;

        if (!transactionDate || !transactionId || !productId || !transactionReceipt) {
            return responseOnFailure(res, 400, 'Missing required iOS fields', {});
        }

        const planName = getPlanNameFromProductId(productId, 'apple');

        const expiry = new Date(
            new Date(transactionDate).getTime() +
            (planName === 'monthly'
                ? 30 * 24 * 60 * 60 * 1000 // 1 month
                : 90 * 24 * 60 * 60 * 1000) // 3 months
        );

        const updateData = {
            provider: 'apple',
            meta_data_ios: {
                transactionDate: new Date(transactionDate),
                transactionId,
                productId,
                transactionReceipt,
            },
            planName,
            status: expiry > new Date() ? 'active' : 'expired',
            lastPaymentStatus: 'succeeded',
            lastPaymentDate: new Date(transactionDate),
            currentPeriodStart: new Date(transactionDate),
            currentPeriodEnd: expiry,
            userId: user._id,
        };

        const subscription = await Subscription.findOneAndUpdate(
            { userId: user._id },
            updateData,
            { upsert: true, new: true }
        );

       const isPremium = subscription.status === 'active' && subscription.currentPeriodEnd > new Date();

        await User.findByIdAndUpdate(user._id, { isPremium });

        return responseOnSuccess(
            res,
            HTTP_STATUS.OK,
            'iOS subscription processed', subscription
        );
    } catch (error) {
        console.error('iOS subscription error:', error);
        return responseOnFailure(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Failed to process iOS subscription', { message: error.message });
    }
};

// Android Create/Update
// const createOrUpdateAndroidSubscription = async (req, res) => {
//   try {
//     const { purchaseToken, productId, orderId, packageName, userId } = req.body;
//     const user = userId ? await User.findById(userId) : req.user;

//     if (!purchaseToken || !productId || !packageName) {
//       return responseOnFailure(res, 400, 'Missing required Android fields');
//     }

//     // Validate with Google
//     const auth = new GoogleAuth({ keyFile: './google-service-account.json', scopes: ['https://www.googleapis.com/auth/androidpublisher'] });
//     const publisher = new androidpublisher({ version: 'v3', auth });
//     const response = await publisher.purchases.subscriptions.get({
//       packageName,
//       subscriptionId: productId,
//       token: purchaseToken,
//     });
//     const data = response.data;
//     if (data.paymentState !== 1) {
//       return responseOnFailure(res, 400, 'Invalid purchase');
//     }

//     const expiry = new Date(parseInt(data.expiryTimeMillis));
//     const planName = getPlanNameFromProductId(productId, 'google');
//     const updateData = {
//       provider: 'google',
//       meta_data_android: { purchaseToken, productId, orderId, packageName },
//       planName,
//       status: expiry > new Date() ? 'active' : 'expired',
//       lastPaymentStatus: 'succeeded',
//       lastPaymentDate: new Date(data.startTimeMillis),
//       currentPeriodStart: new Date(data.startTimeMillis),
//       currentPeriodEnd: expiry,
//       userId: user._id,
//     };

//     const subscription = await Subscription.findOneAndUpdate(
//       { userId: user._id },
//       updateData,
//       { upsert: true, new: true }
//     );

//     // Update user.isPremium
//     const isPremium = subscription.status === 'active' && subscription.currentPeriodEnd > new Date();
//     await User.findByIdAndUpdate(user._id, { isPremium });

//     await sendNotification(user, {
//       title: subscription.status === 'active' ? 'Subscription Created' : 'Subscription Updated',
//       body: `Your ${planName} subscription has been ${subscription.status === 'active' ? 'created' : 'updated'}.`,
//       data: { case: 'Plan' },
//     });

//     return responseOnSuccess(res, 200, 'Android subscription processed', subscription);
//   } catch (error) {
//     console.error('Android subscription error:', error);
//     return responseOnFailure(res, 500, 'Failed to process Android subscription', { message: error.message });
//   }
// };

// // Get Status
// const getSubscriptionStatus = async (req, res) => {
//   try {
//     const user = req.user;
//     const subscription = await Subscription.findOne({ userId: user._id });
//     const isActive = subscription && subscription.currentPeriodEnd > new Date() && subscription.status === 'active';

//     // Sync user.isPremium
//     if (isActive !== user.isPremium) {
//       await User.findByIdAndUpdate(user._id, { isPremium: isActive });
//     }

//     return responseOnSuccess(res, 200, 'Subscription status retrieved', { subscription, isActive });
//   } catch (error) {
//     console.error('Status check error:', error);
//     return responseOnFailure(res, 500, 'Failed to retrieve subscription status', { message: error.message });
//   }
// };

// // iOS Webhook
// const handleIosWebhook = async (req, res) => {
//   try {
//     const signedPayload = req.body.signedPayload;
//     // Verify JWT (use Apple's public key or a library like apple-sign-in)
//     const decoded = jwt.decode(signedPayload, { complete: true });
//     const payload = decoded.payload;
//     const { notificationType, data } = payload;

//     // Find subscription by transactionId
//     const subscription = await Subscription.findOne({ 'meta_data_ios.transactionId': data.transactionId });
//     if (!subscription) {
//       console.log('Subscription not found for transactionId:', data.transactionId);
//       return res.status(200).send('OK'); // Acknowledge to avoid retries
//     }

//     let expiry;
//     if (notificationType === 'DID_RENEW') {
//       const receipt = data.latest_receipt_info.find((r) => r.transaction_id === data.transactionId);
//       expiry = new Date(parseInt(receipt.expires_date_ms));
//       subscription.status = 'active';
//       subscription.currentPeriodEnd = expiry;
//       subscription.lastPaymentDate = new Date();
//       subscription.lastPaymentStatus = 'succeeded';
//     } else if (notificationType === 'EXPIRED' || notificationType === 'DID_FAIL_TO_RENEW') {
//       subscription.status = 'expired';
//       subscription.currentPeriodEnd = new Date(); // Set to now if not provided
//     } else if (notificationType === 'CANCEL') {
//       subscription.status = 'canceled';
//     }

//     await subscription.save();

//     // Update user.isPremium based on subscription status
//     const isPremium = subscription.status === 'active' && subscription.currentPeriodEnd > new Date();
//     await User.findByIdAndUpdate(subscription.userId, { isPremium });

//     if (notificationType === 'EXPIRED' || notificationType === 'CANCEL') {
//       await sendNotification(subscription.userId, {
//         title: 'Subscription Expired',
//         body: `Your ${subscription.planName} subscription has ${notificationType === 'EXPIRED' ? 'expired' : 'been canceled'}.`,
//         data: { case: 'Plan' },
//       });
//     }

//     return res.status(200).send('OK');
//   } catch (error) {
//     console.error('iOS webhook error:', error);
//     return res.status(200).send('OK'); // Always acknowledge to prevent retries
//   }
// };

// // Android Webhook
// const handleAndroidWebhook = async (req, res) => {
//   try {
//     const message = Buffer.from(req.body.message.data, 'base64').toString('utf-8');
//     const data = JSON.parse(message);
//     const { notificationType, purchaseToken, subscriptionId } = data.subscriptionNotification;

//     const subscription = await Subscription.findOne({ 'meta_data_android.purchaseToken': purchaseToken });
//     if (!subscription) {
//       console.log('Subscription not found for purchaseToken:', purchaseToken);
//       return res.status(200).send('OK');
//     }

//     // Validate latest state with Google Play API
//     const auth = new GoogleAuth({ keyFile: './google-service-account.json', scopes: ['https://www.googleapis.com/auth/androidpublisher'] });
//     const publisher = new androidpublisher({ version: 'v3', auth });
//     const response = await publisher.purchases.subscriptions.get({
//       packageName: subscription.meta_data_android.packageName,
//       subscriptionId,
//       token: purchaseToken,
//     });
//     const purchaseData = response.data;

//     if (notificationType === 2) { // Renewed
//       subscription.status = 'active';
//       subscription.currentPeriodEnd = new Date(parseInt(purchaseData.expiryTimeMillis));
//       subscription.lastPaymentDate = new Date();
//       subscription.lastPaymentStatus = 'succeeded';
//     } else if (notificationType === 3) { // Canceled
//       subscription.status = 'canceled';
//     } else if (notificationType === 13) { // Expired
//       subscription.status = 'expired';
//       subscription.currentPeriodEnd = new Date(); // Set to now
//     }

//     await subscription.save();

//     // Update user.isPremium
//     const isPremium = subscription.status === 'active' && subscription.currentPeriodEnd > new Date();
//     await User.findByIdAndUpdate(subscription.userId, { isPremium });

//     if (notificationType === 13 || notificationType === 3) {
//       await sendNotification(subscription.userId, {
//         title: 'Subscription Expired',
//         body: `Your ${subscription.planName} subscription has ${notificationType === 13 ? 'expired' : 'been canceled'}.`,
//         data: { case: 'Plan' },
//       });
//     }

//     return res.status(200).send('OK');
//   } catch (error) {
//     console.error('Android webhook error:', error);
//     return res.status(200).send('OK');
//   }
// };

module.exports = {
    createOrUpdateIosSubscription,
    // createOrUpdateAndroidSubscription,
    // getSubscriptionStatus,
    // handleIosWebhook,
    // handleAndroidWebhook
};