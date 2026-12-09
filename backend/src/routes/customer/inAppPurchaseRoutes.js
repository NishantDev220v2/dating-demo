const express = require('express');
const router = express.Router();
const inAppPurchaseController = require('../../controllers/customer/inAppPurchaseController');
const { isAuthenticated } = require('../../middleware/authMiddleware');


router.post('/ios/subscribe', isAuthenticated , inAppPurchaseController.createOrUpdateIosSubscription);
// router.post('/android/subscribe', isAuthenticated, inAppPurchaseController.createOrUpdateAndroidSubscription);
// router.get('/status', isAuthenticated, inAppPurchaseController.getSubscriptionStatus);
// router.post('/webhook/ios', inAppPurchaseController.handleIosWebhook); // Public, verify signature
// router.post('/webhook/android', inAppPurchaseController.handleAndroidWebhook); // Public, verify Pub/Sub

module.exports = router;