const User = require("../../models/User");
const Role = require("../../models/Role");
const OTPRecord = require("../../models/OTPRecord");
const StripePlan = require("../../models/StripePlan");
const Subscription = require("../../models/Subscription");
const jwkToPem = require("jwk-to-pem");
const jwt = require("jsonwebtoken");

const { sendOTPEmail, validateSendGridKey } = require("../../utils/emailService");
const {
  sendPhoneVerification,
  checkPhoneVerification,
} = require("../../utils/twilioService");
const {
  isProfileComplete,
  getIncompleteProfileStep,
  getProfileCompletionPercentage,
} = require("../../utils/checkProfileCompletion");
const {
  validateRegister,
  validateVerifyRegister,
} = require("../../validators/authValidator");
const { formatAuthUser } = require("../../utils/userResponseHelper");
const {
  uploadMultipleToCloudinary,
} = require("../../helpers/fileUploadHelper");

const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../../helpers/jwtHelper");
const axios = require("axios");
const firebaseAdmin = require("firebase-admin");
const {
  normalizeAuthIdentifier,
  normalizePhoneDigits,
  phoneLookupVariants,
  isEmailIdentifier,
} = require("../../utils/authIdentifier");

const normalizeOtpInput = (otp) => String(otp ?? "").trim();

const isOtpMatch = (storedOtp, otp) => {
  const normalizedOtp = normalizeOtpInput(otp);
  if (!storedOtp) return false;
  if (new Date(storedOtp.expiresAt) < new Date()) return false;
  return storedOtp.otp === normalizedOtp;
};

const verifyIdentifierOtp = async (identifier, otp) => {
  if (isEmailIdentifier(identifier)) {
    const storedOtp = await findOtpRecord(identifier);
    if (!isOtpMatch(storedOtp, otp)) return false;
    await deleteOtpRecord(identifier);
    return true;
  }

  return checkPhoneVerification(identifier, otp);
};

const findOtpRecord = async (identifier) => {
  const normalized = normalizeAuthIdentifier(identifier);
  if (!normalized) return null;

  const candidates = new Set([normalized]);
  if (!isEmailIdentifier(normalized)) {
    for (const variant of phoneLookupVariants(normalized)) {
      candidates.add(variant);
    }
  }

  for (const id of candidates) {
    const record = await OTPRecord.findOne({ identifier: id });
    if (record) return record;
  }

  return null;
};

const findUserByIdentifier = async (identifier) => {
  const normalized = normalizeAuthIdentifier(identifier);
  if (!normalized) return null;

  if (isEmailIdentifier(normalized)) {
    return User.findOne({ email: normalized }).populate("role");
  }

  const variants = phoneLookupVariants(normalized);
  return User.findOne({ phoneNumber: { $in: variants } }).populate("role");
};

const upsertOtpRecord = async (identifier, otp, expiresAt) =>
  OTPRecord.findOneAndUpdate(
    { identifier: normalizeAuthIdentifier(identifier) },
    { otp, expiresAt },
    { upsert: true, new: true },
  );

const deleteOtpRecord = async (identifier) => {
  const normalized = normalizeAuthIdentifier(identifier);
  const candidates = new Set([normalized]);
  if (!isEmailIdentifier(normalized)) {
    for (const variant of phoneLookupVariants(normalized)) {
      candidates.add(variant);
    }
  }
  await OTPRecord.deleteMany({ identifier: { $in: [...candidates] } });
};

const createFreeSubscription = async (userId, freePlan) =>
  Subscription.create({
    userId,
    provider: "stripe",
    planName: freePlan.billingCycle,
    status: "active",
    lastPaymentStatus: "succeeded",
    stripePlanId: freePlan._id,
  });

const generateOTPData = (minutes = 5) => {
  const now = Date.now();
  const expiresAt = new Date(now + minutes * 60 * 1000); // Ensure valid date

  if (isNaN(expiresAt.getTime())) {
    throw new Error("Invalid Date generated for OTP expiry");
  }

  return {
    otp: Math.floor(100000 + Math.random() * 900000).toString(),
    expiresAt,
  };
};

/**
 * User register - Send OTP for verification
 * @route POST /api/v1/auth/register
 */
const register = async (req, res) => {
  try {
    const email = req.body.email
      ? String(req.body.email).trim().toLowerCase()
      : undefined;
    const phoneNumber = req.body.phoneNumber
      ? normalizePhoneDigits(req.body.phoneNumber)
      : undefined;

    const validation = await validateRegister({ email, phoneNumber });
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors,
      );
    }

    const identifier = email || phoneNumber;

    // Generate OTP with 10 min expiry
    const expiresIn = 10;

    if (email) {
      const { otp, expiresAt } = generateOTPData(expiresIn);
      await upsertOtpRecord(identifier, otp, expiresAt);
      await sendOTPEmail(email, otp, expiresIn, "register");
    } else {
      await sendPhoneVerification(phoneNumber);
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "OTP sent successfully. Please verify your account.",
    );
  } catch (error) {
    console.error("Registration error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Registration failed",
      { message: error.message },
    );
  }
};

const verifyRegisterOTP = async (req, res) => {
  try {
    const identifier = normalizeAuthIdentifier(req.body.identifier);
    const otp = normalizeOtpInput(req.body.otp);
    const { deviceToken } = req.body;

    const validation = await validateVerifyRegister({
      identifier,
      otp,
      deviceToken,
    });
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors,
      );
    }

    if (!(await verifyIdentifierOtp(identifier, otp))) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Invalid or expired OTP",
      );
    }

    // Step 3: Check if user already exists
    let existingUser = await findUserByIdentifier(identifier);

    if (existingUser) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "User already registered. Please log in.",
      );
    }

    const customerRole = await Role.findOne({ name: "Customer" });

    if (!customerRole) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Customer role not configured",
      );
    }

    const freePlan = await StripePlan.findOne({ price: 0 });
    if (!freePlan) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Free plan not found",
      );
    }

    // Step 6: Determine where to save identifier
    // const isEmail = identifier.includes("@");
    // const isPhone = /^\d{6,}$/.test(identifier);

    // const finalEmail = isEmail ? identifier : undefined;
    // const finalPhone = isPhone ? identifier : undefined;

    // // Step 7: Create and populate user
    // const user = new User({
    //   email: finalEmail,
    //   phoneNumber: finalPhone,
    //   role: customerRole._id,
    //   isActive: true,
    //   isVerified: true,
    // });
    const isEmail = isEmailIdentifier(identifier);
    const isPhone = !isEmail && /^\d{6,}$/.test(identifier);

    const userData = {
      role: customerRole._id,
      isActive: true,
      isVerified: true,
      deviceToken: deviceToken || null,
      deviceTokens: deviceToken
        ? [
            {
              token: deviceToken,
              platform: req.body.platform || "unknown",
              lastActiveAt: new Date(),
            },
          ]
        : [],
    };

    // Omit email for phone-only sign-ups — storing `email: null` breaks the sparse
    // unique index when more than one phone user registers.
    if (isEmail) {
      userData.email = identifier;
    }
    if (isPhone) {
      userData.phoneNumber = identifier;
    }

    const user = new User(userData);

    // const subscription = await Subscription.create({
    //   userId: user._id,
    //   stripePlanId: freePlan._id,
    //   isActive: true,
    //   startDate: new Date(),
    //   expiresAt: null,
    // });

    // user.subscriptionId = subscription._id;

    await user.save();
    await user.populate("role");

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage =
      await getProfileCompletionPercentage(user);

    user.refreshToken = refreshToken;
    await user.save();

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);

    const formattedUser = await formatAuthUser(user, {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
    });

    return responseOnSuccess(res, HTTP_STATUS.OK, "Registration successful", {
      user: formattedUser,
      accessToken,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRE || "7d",
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "OTP verification failed",
      { message: error.message },
    );
  }
};

/**
 * User login - Send OTP for authentication
 * @route POST /api/v1/auth/login
 */
const login = async (req, res) => {
  try {
    const identifier = normalizeAuthIdentifier(req.body.identifier);

    if (!identifier) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Please provide an email or phone number",
      );
    }

    // Check if user exists
    const user = await findUserByIdentifier(identifier);

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    if (user.isDeleted) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is deleted. Please contact an administrator.",
      );
    }

    if (!user.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is inactive. Please contact an administrator.",
      );
    }

    const expiresIn = 5;

    if (isEmailIdentifier(identifier)) {
      const { otp, expiresAt } = generateOTPData(expiresIn);
      await upsertOtpRecord(identifier, otp, expiresAt);
      await sendOTPEmail(identifier, otp, expiresIn, "login");
    } else {
      await sendPhoneVerification(identifier);
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "OTP sent successfully. Please verify your login.",
    );
  } catch (error) {
    console.error("Login OTP error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "OTP request failed",
      { message: error.message },
    );
  }
};

/**
 * Verify OTP and authenticate user
 * @route POST /api/v1/auth/verify-otp
 */
const verifyLoginOTP = async (req, res) => {
  try {
    const identifier = normalizeAuthIdentifier(req.body.identifier);
    const otp = normalizeOtpInput(req.body.otp);
    const { deviceToken } = req.body;

    if (!identifier || !otp) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Please provide identifier and OTP",
      );
    }

    if (!(await verifyIdentifierOtp(identifier, otp))) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Invalid or expired OTP",
      );
    }

    let user = await findUserByIdentifier(identifier);

    // Check if user exists
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first.",
      );
    }

    if (!user.isVerified) {
      user.isVerified = true;
    }

    // Check if active
    if (!user.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is inactive. Please contact support.",
      );
    }

    if (deviceToken) {
      user.deviceToken = deviceToken;
      if (!Array.isArray(user.deviceTokens)) user.deviceTokens = [];
      const existingTokenIndex = user.deviceTokens.findIndex(
        (dt) => dt.token === deviceToken,
      );
      if (existingTokenIndex >= 0) {
        user.deviceTokens[existingTokenIndex].lastActiveAt = new Date();
      } else {
        user.deviceTokens.push({
          token: deviceToken,
          platform: req.body.platform || "unknown",
          lastActiveAt: new Date(),
        });
      }
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage =
      await getProfileCompletionPercentage(user);

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();

    // Set cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const userData = await formatAuthUser(user, {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
    });

    return responseOnSuccess(res, HTTP_STATUS.OK, "Login successful", {
      user: userData,
      accessToken,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRE || "7d",
    });
  } catch (error) {
    console.error("OTP login error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "OTP verification failed",
      { message: error.message },
    );
  }
};

/**
 * User logout - invalidate refresh token
 * @route POST /api/v1/auth/logout
 */
const logout = async (req, res) => {
  try {
    // Get access token from Authorization header
    const authHeader = req.headers.authorization;
    let accessToken;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      accessToken = authHeader.split(" ")[1];
    }

    if (!accessToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Access token is required",
      );
    }

    // Decode access token (allow expired tokens)
    let decoded;
    try {
      decoded = verifyAccessToken(accessToken, { ignoreExpiration: true });
    } catch (error) {
      console.error("Access token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        `Invalid access token: ${error.message}`,
      );
    }

    // Block the token by adding it to the session's blocked tokens array
    if (!req.session.blockedTokens) {
      req.session.blockedTokens = []; // Initialize blockedTokens if it doesn't exist
    }
    req.session.blockedTokens.push(accessToken);

    // Find user by ID and clear refresh token
    const tokenToRemove = req.body?.deviceToken;
    const updateObj = { refreshToken: null };
    if (tokenToRemove) {
      updateObj.$pull = { deviceTokens: { token: tokenToRemove } };
    } else {
      updateObj.deviceToken = null;
      updateObj.deviceTokens = [];
    }

    const user = await User.findByIdAndUpdate(
      decoded.id,
      updateObj,
      { new: true },
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Clear refresh token cookie (optional, since you're not using it in frontend)
    res.clearCookie("refreshToken");

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Logged out successfully",
      null,
    );
  } catch (error) {
    console.error("Logout error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Logout failed",
      { message: error.message },
    );
  }
};

/**
 * Refresh access token using refresh token
 * @route POST /api/v1/auth/refresh-token
 */
const refreshToken = async (req, res) => {
  try {
    // Get access token from Authorization header or request body
    const authHeader = req.headers.authorization;
    const tokenFromBody = req.body.accessToken;
    let accessToken;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      accessToken = authHeader.split(" ")[1];
    } else if (tokenFromBody) {
      accessToken = tokenFromBody;
    }

    if (!accessToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Access token is required",
      );
    }

    // Decode access token (allow expired tokens)
    let decoded;
    try {
      decoded = verifyAccessToken(accessToken, { ignoreExpiration: true });
      console.log("Decoded access token payload:", decoded);
    } catch (error) {
      console.error("Access token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        `Invalid access token: ${error.message}`,
      );
    }

    // Find user by ID
    const user = await User.findById(decoded.id).populate("role");
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.UNAUTHORIZED, "User not found");
    }

    // Check if refresh token exists and is valid
    if (!user.refreshToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "No refresh token found for this user - please log in again",
      );
    }

    try {
      decoded = verifyRefreshToken(user.refreshToken);
      console.log("Stored refresh token is valid:", user.refreshToken);
    } catch (error) {
      console.error("Stored refresh token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Stored refresh token is invalid or expired - please log in again",
      );
    }

    // Check user status
    if (!user.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is inactive",
      );
    }
    if (!user.isVerified) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "User is not verified",
      );
    }

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Update refresh token in database
    user.refreshToken = newRefreshToken;
    await user.save();
    console.log("Refresh - New refresh token saved:", newRefreshToken);

    // Return only the new access token
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Token refreshed successfully",
      {
        accessToken: newAccessToken,
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRE || "15m",
      },
    );
  } catch (error) {
    console.error("Unexpected error in refreshToken:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Token refresh failed",
      { message: error.message },
    );
  }
};

const googleAuth = async (req, res) => {
  try {
    const { idToken, user, deviceToken } = req.body;

    if (!idToken || !user?.email) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "idToken and user email are required",
      );
    }

    // Verify Google token
    const tokenInfo = await axios.get(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?id_token=${idToken}`,
    );

    if (tokenInfo.data.email !== user.email) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Email does not match Google token data",
      );
    }

    // Find user
    let dbUser = await User.findOne({ email: user.email });

    // Get customer role
    const customerRole = await Role.findOne({ name: "Customer" });
    if (!customerRole) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Customer role not configured",
      );
    }

    let isNewUser = false;

    // If user doesn't exist, register new user
    if (!dbUser) {
      isNewUser = true;
      dbUser = await User.create({
        email: user.email,
        fullName: user.name,
        role: customerRole._id,
        profilePicture: {
          url: user.photo,
          publicId: "",
          type: "image",
        },
        isVerified: true,
        isActive: true,
        authProvider: "social",
        deviceToken: deviceToken || null, // Save deviceToken if provided
        deviceTokens: deviceToken
          ? [
              {
                token: deviceToken,
                platform: req.body.platform || "unknown",
                lastActiveAt: new Date(),
              },
            ]
          : [],
      });

      const freePlan = await StripePlan.findOne({ price: 0 });
      if (!freePlan) {
        return responseOnFailure(
          res,
          HTTP_STATUS.INTERNAL_SERVER_ERROR,
          "Free plan not found",
        );
      }

      const subscription = await createFreeSubscription(dbUser._id, freePlan);

      dbUser.subscriptionId = subscription._id;
    } else {
      // Update deviceToken for existing user if provided
      if (deviceToken) {
        dbUser.deviceToken = deviceToken;
        if (!Array.isArray(dbUser.deviceTokens)) dbUser.deviceTokens = [];
        const existingTokenIndex = dbUser.deviceTokens.findIndex(
          (dt) => dt.token === deviceToken,
        );
        if (existingTokenIndex >= 0) {
          dbUser.deviceTokens[existingTokenIndex].lastActiveAt = new Date();
        } else {
          dbUser.deviceTokens.push({
            token: deviceToken,
            platform: req.body.platform || "unknown",
            lastActiveAt: new Date(),
          });
        }
      }
    }

    // Generate tokens and update refreshToken
    const accessToken = generateAccessToken(dbUser);
    const refreshToken = generateRefreshToken(dbUser);
    const profileComplete = await isProfileComplete(dbUser);
    const incompleteProfileStep = await getIncompleteProfileStep(dbUser);
    const profileCompletionPercentage =
      await getProfileCompletionPercentage(dbUser);

    dbUser.refreshToken = refreshToken;
    await dbUser.save();

    // Set refresh token cookie
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);

    const formattedUser = await formatAuthUser(dbUser, {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      isNewUser ? "Google signup successful" : "Google login successful",
      {
        user: formattedUser,
        accessToken,
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRE || "7d",
      },
    );
  } catch (error) {
    console.error("Google Auth Error:", error.message);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Google authentication failed",
      { message: error.message },
    );
  }
};

const phoneAuth = async (req, res) => {
  const { idToken, phoneNumber, deviceToken } = req.body;

  try {
    // Validate input
    if (!idToken || !phoneNumber) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "idToken and phoneNumber are required",
      );
    }

    // Verify Firebase ID token
    const decodedToken = await firebaseAdmin.auth().verifyIdToken(idToken);
    const tokenPhoneNumber = decodedToken.phone_number;

    // Validate phoneNumber matches token
    if (tokenPhoneNumber !== phoneNumber) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Phone number does not match authenticated user",
      );
    }

    // Check if user exists
    let dbUser = await User.findOne({ phoneNumber: tokenPhoneNumber });

    // Get customer role
    const customerRole = await Role.findOne({ name: "Customer" });
    if (!customerRole) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Customer role not configured",
      );
    }

    let isNewUser = false;

    // If user doesn't exist, register new user
    if (!dbUser) {
      isNewUser = true;
      dbUser = await User.create({
        role: customerRole._id,
        phoneNumber: phoneNumber,
        isVerified: true,
        isActive: true,
        authProvider: "social",
        deviceToken: deviceToken || null,
        deviceTokens: deviceToken
          ? [
              {
                token: deviceToken,
                platform: req.body.platform || "unknown",
                lastActiveAt: new Date(),
              },
            ]
          : [],
      });

      const freePlan = await StripePlan.findOne({ price: 0 });
      if (!freePlan) {
        return responseOnFailure(
          res,
          HTTP_STATUS.INTERNAL_SERVER_ERROR,
          "Free plan not found",
        );
      }

      const subscription = await createFreeSubscription(dbUser._id, freePlan);

      dbUser.subscriptionId = subscription._id;
    } else {
      // Update deviceToken for existing user if provided
      if (deviceToken) {
        dbUser.deviceToken = deviceToken;
        if (!Array.isArray(dbUser.deviceTokens)) dbUser.deviceTokens = [];
        const existingTokenIndex = dbUser.deviceTokens.findIndex(
          (dt) => dt.token === deviceToken,
        );
        if (existingTokenIndex >= 0) {
          dbUser.deviceTokens[existingTokenIndex].lastActiveAt = new Date();
        } else {
          dbUser.deviceTokens.push({
            token: deviceToken,
            platform: req.body.platform || "unknown",
            lastActiveAt: new Date(),
          });
        }
      }
    }

    // Generate tokens and update refreshToken
    const accessToken = generateAccessToken(dbUser);
    const refreshToken = generateRefreshToken(dbUser);
    const profileComplete = await isProfileComplete(dbUser);
    const incompleteProfileStep = await getIncompleteProfileStep(dbUser);
    const profileCompletionPercentage =
      await getProfileCompletionPercentage(dbUser);

    dbUser.refreshToken = refreshToken;
    await dbUser.save();

    // Set refresh token cookie
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);

    const formattedUser = await formatAuthUser(dbUser, {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      isNewUser
        ? "Phone Number signup successful"
        : "Phone Number login successful",
      {
        user: formattedUser,
        accessToken,
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRE || "7d",
      },
    );
  } catch (error) {
    console.error("Phone Number Auth Error:", error.message);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Phone Number authentication failed",
      { message: error.message },
    );
  }
};

const validateSendGrid = async (req, res) => {
  try {
    await validateSendGridKey();
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "SendGrid API key is valid",
    );
  } catch (error) {
    console.error("SendGrid validation error:", error);
    const sendgridBody = error?.response?.body;
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "SendGrid validation failed",
      {
        message: error?.message || String(error),
        details: sendgridBody?.errors || sendgridBody,
      },
    );
  }
};

const appleAuth = async (req, res) => {
  try {
    const { identityToken, user, deviceToken } = req.body;

    // Validate input
    if (!identityToken || !user?.email) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "identityToken and user email are required",
      );
    }

    // Fetch Apple's public keys
    const applePublicKeys = await axios.get(
      "https://appleid.apple.com/auth/keys",
    );
    const decodedToken = jwt.decode(identityToken, { complete: true });

    // Find matching public key
    const key = applePublicKeys.data.keys.find(
      (k) => k.kid === decodedToken.header.kid,
    );
    if (!key) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Invalid Apple identity token",
      );
    }

    // Convert JWK to PEM and verify token
    const publicKey = jwkToPem(key);
    const verifiedToken = jwt.verify(identityToken, publicKey);

    // Validate token email and issuer
    if (
      verifiedToken.email !== user.email ||
      verifiedToken.iss !== "https://appleid.apple.com"
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Email does not match Apple token or invalid issuer",
      );
    }

    // Check if user exists
    let dbUser = await User.findOne({ email: user.email });

    // Get customer role
    const customerRole = await Role.findOne({ name: "Customer" });
    if (!customerRole) {
      return responseOnFailure(
        res,
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        "Customer role not configured",
      );
    }

    let isNewUser = false;

    // If user doesn't exist, register new user
    if (!dbUser) {
      isNewUser = true;
      dbUser = await User.create({
        email: user.email,
        fullName: user.name || `Apple User ${Date.now()}`,
        role: customerRole._id,
        profilePicture: {
          url: user.photo || "",
          publicId: "",
          type: "image",
        },
        isVerified: true,
        isActive: true,
        authProvider: "social",
        deviceToken: deviceToken || null,
        deviceTokens: deviceToken
          ? [
              {
                token: deviceToken,
                platform: req.body.platform || "unknown",
                lastActiveAt: new Date(),
              },
            ]
          : [],
      });

      const freePlan = await StripePlan.findOne({ price: 0 });
      if (!freePlan) {
        return responseOnFailure(
          res,
          HTTP_STATUS.INTERNAL_SERVER_ERROR,
          "Free plan not found",
        );
      }

      const subscription = await createFreeSubscription(dbUser._id, freePlan);

      dbUser.subscriptionId = subscription._id;
    } else {
      // Update deviceToken for existing user if provided
      if (deviceToken) {
        dbUser.deviceToken = deviceToken;
        if (!Array.isArray(dbUser.deviceTokens)) dbUser.deviceTokens = [];
        const existingTokenIndex = dbUser.deviceTokens.findIndex(
          (dt) => dt.token === deviceToken,
        );
        if (existingTokenIndex >= 0) {
          dbUser.deviceTokens[existingTokenIndex].lastActiveAt = new Date();
        } else {
          dbUser.deviceTokens.push({
            token: deviceToken,
            platform: req.body.platform || "unknown",
            lastActiveAt: new Date(),
          });
        }
      }
    }

    // Generate tokens and update refreshToken
    const accessToken = generateAccessToken(dbUser);
    const refreshToken = generateRefreshToken(dbUser);
    const profileComplete = await isProfileComplete(dbUser);
    const incompleteProfileStep = await getIncompleteProfileStep(dbUser);
    const profileCompletionPercentage =
      await getProfileCompletionPercentage(dbUser);

    dbUser.refreshToken = refreshToken;
    await dbUser.save();

    // Set refresh token cookie
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);

    const formattedUser = await formatAuthUser(dbUser, {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      extraFields: {
        name: dbUser.fullName,
        is_apple: true,
      },
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      isNewUser ? "Apple signup successful" : "Apple login successful",
      {
        user: formattedUser,
        accessToken,
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRE || "7d",
      },
    );
  } catch (error) {
    console.error("Apple Auth Error:", error.message);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Apple authentication failed",
      { message: error.message },
    );
  }
};

/**
 * Get a Firebase Custom Auth Token for the authenticated user.
 * Enables the client (web/mobile) to sign in to Firebase Auth and securely access RTDB.
 * @route GET /api/v1/auth/firebase-token
 * @access Private (Bearer JWT)
 */
const getFirebaseToken = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Authentication required",
      );
    }

    const { getFirebaseCustomToken } = require("../../services/firebaseService");
    const firebaseToken = await getFirebaseCustomToken(userId);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Firebase custom token generated successfully",
      {
        firebaseToken,
        uid: String(userId),
      },
    );
  } catch (error) {
    console.error("Firebase custom token error:", error.message);
    const statusCode =
      error.message === "User not found"
        ? HTTP_STATUS.NOT_FOUND
        : error.message.includes("inactive") || error.message.includes("deleted")
          ? HTTP_STATUS.FORBIDDEN
          : HTTP_STATUS.INTERNAL_SERVER_ERROR;

    return responseOnFailure(
      res,
      statusCode,
      "Failed to generate Firebase token",
      { message: error.message },
    );
  }
};

module.exports = {
  register,
  verifyRegisterOTP,
  login,
  verifyLoginOTP,
  logout,
  refreshToken,
  googleAuth,
  phoneAuth,
  appleAuth,
  validateSendGrid,
  getFirebaseToken,
};
