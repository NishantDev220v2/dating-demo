const express = require("express");
const router = express.Router();
const {
  completeProfileStep1,
  completeProfileStep2,
  completeProfileStep3,
  completeProfileStep4,
  completeProfileStep5,
  completeProfileStep6,
  completeProfileStep7,
  updateUserLocation,
  getProfile,
  getCloudinaryUploadSignature,
  UpdateProfile,
  deleteUserPicture,
  addProfilePicture,
  updateProfilePicture,
  deleteProfilePicture,
  deleteProfile,
  upsertE2eePublicKey,
  getE2eeIdentity,
  upsertE2eeIdentityBackup,
  resetE2eeIdentity,
  completeGuidedTour,
  resetGuidedTour,
} = require("../../controllers/customer/profileController");
const multer = require("multer");
const upload = multer();

// Profile completion routes
/**
 * @route POST /api/v1/profile/complete
 * @desc Complete user profile with additional details and pictures
 * @access Private (after registration/login)
 */
router.post("/complete", upload.array("pictures"), UpdateProfile);

/**
 * @route POST /api/v1/profile/complete/step-1
 * @desc Complete step 1 of user profile (e.g., basic details)
 * @access Private
 */
router.post("/complete/step-1", completeProfileStep1);

/**
 * @route POST /api/v1/profile/complete/step-2
 * @desc Complete step 2 of user profile (e.g., interests or preferences)
 * @access Private
 */
router.post("/complete/step-2", completeProfileStep2);

/**
 * @route POST /api/v1/profile/complete/step-3
 * @desc Complete step 3 of user profile (e.g., photos, about me)
 * @access Private
 */
router.post("/complete/step-3", completeProfileStep3);

/**
 * @route POST /api/v1/profile/complete/step-4
 * @desc Complete step 4 of user profile (e.g., lifestyle or habits)
 * @access Private
 */
router.post("/complete/step-4", completeProfileStep4);

/**
 * @route POST /api/v1/profile/complete/step-5
 * @desc Complete step 5 of user profile (e.g., partner preferences)
 * @access Private
 */
router.post("/complete/step-5", completeProfileStep5);

/**
 * @route POST /api/v1/profile/complete/step-6
 * @desc Complete step 6 of user profile (e.g., additional partner preferences with pictures)
 * @access Private
 */
router.post("/complete/step-6", upload.array("pictures"), completeProfileStep6);

/**
 * @route POST /api/v1/profile/cloudinary-sign
 * @desc Signed upload params for direct browser → Cloudinary uploads
 * @access Private
 */
router.post("/cloudinary-sign", getCloudinaryUploadSignature);

/**
 * @route POST /api/v1/profile/complete/step-7
 * @desc Complete step 7 of user profile (e.g., final profile details)
 * @access Private
 */
router.post("/complete/step-7", completeProfileStep7);

/**
 * @route POST /api/v1/profile/location
 * @desc Sync current GPS location coordinates for discovery & distance calculations
 * @access Private
 */
router.post("/location", updateUserLocation);
router.put("/location", updateUserLocation);

// Profile retrieval route
/**
 * @route GET /api/v1/profile/get
 * @desc Retrieve current user's profile information
 * @access Private
 */
router.get("/get", getProfile);

// Profile update route
/**
 * @route PUT /api/v1/profile/update
 * @desc Update existing user profile details and pictures
 * @access Private
 */
router.put("/update", upload.array("pictures"), UpdateProfile);

// Picture management routes
/**
 * @route DELETE /api/v1/profile/picture/:id
 * @desc Delete a specific user picture by ID
 * @access Private
 */
router.delete("/picture/:id", deleteUserPicture);

/**
 * @route POST /api/v1/profile/profile-picture
 * @desc Add a new profile picture for the user
 * @access Private
 */
router.post("/profile-picture", upload.single("profilePicture"), addProfilePicture);

/**
 * @route PUT /api/v1/profile/profile-picture
 * @desc Update the user's existing profile picture
 * @access Private
 */
router.put("/profile-picture", upload.single("profilePicture"), updateProfilePicture);

/**
 * @route DELETE /api/v1/profile/profile-picture
 * @desc Delete the user's profile picture
 * @access Private
 */
router.delete("/profile-picture", deleteProfilePicture);


router.delete("/delete-profile", deleteProfile);

/**
 * @route PATCH /api/v1/profile/guided-tour/complete
 * @desc Mark the web guided product tour as completed
 * @access Private
 */
router.patch("/guided-tour/complete", completeGuidedTour);

/**
 * @route PATCH /api/v1/profile/guided-tour/reset
 * @desc Reset guided tour so it can be shown again
 * @access Private
 */
router.patch("/guided-tour/reset", resetGuidedTour);

/**
 * @route PUT /api/v1/profile/e2ee-key
 * @desc Publish the current user's ECDH P-256 public JWK for web E2E chat
 * @access Private
 */
router.put("/e2ee-key", upsertE2eePublicKey);

/**
 * @route GET /api/v1/profile/e2ee-identity
 * @desc Load backup secret + optional wrapped identity for device restore
 * @access Private
 */
router.get("/e2ee-identity", getE2eeIdentity);

/**
 * @route PUT /api/v1/profile/e2ee-identity-backup
 * @desc Store client-wrapped ECDH identity backup
 * @access Private
 */
router.put("/e2ee-identity-backup", upsertE2eeIdentityBackup);

/**
 * @route POST /api/v1/profile/e2ee-identity/reset
 * @desc Clear E2E public key + backup (start clean multi-browser identity)
 * @access Private
 */
router.post("/e2ee-identity/reset", resetE2eeIdentity);

module.exports = router;