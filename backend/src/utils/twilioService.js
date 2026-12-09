const twilio = require("twilio");
const { normalizePhoneDigits } = require("./authIdentifier");

let client = null;

function getClient() {
  if (!client) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (!accountSid || !authToken) {
      throw new Error("Twilio credentials are not configured");
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

function getVerifyServiceSid() {
  const sid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid) {
    throw new Error("TWILIO_VERIFY_SERVICE_SID is not configured");
  }
  return sid;
}

function toE164PhoneNumber(phone) {
  const digits = normalizePhoneDigits(phone);
  if (!digits) {
    throw new Error("Invalid phone number");
  }

  // Numbers with country code already included (e.g. 91..., 44..., 1...)
  if (digits.length > 10) {
    return `+${digits}`;
  }

  // 10-digit local numbers default to configured country code (India: 91).
  const defaultCountryCode =
    process.env.DEFAULT_PHONE_COUNTRY_CODE?.replace(/\D/g, "") || "91";
  return `+${defaultCountryCode}${digits}`;
}

async function sendPhoneVerification(phone) {
  const to = toE164PhoneNumber(phone);
  try {
    await getClient()
      .verify.v2.services(getVerifyServiceSid())
      .verifications.create({ to, channel: "sms" });
  } catch (error) {
    console.error("Twilio send verification error:", error.code, error.message);
    throw new Error("Failed to send phone verification code");
  }
}

async function checkPhoneVerification(phone, code) {
  const to = toE164PhoneNumber(phone);
  try {
    const check = await getClient()
      .verify.v2.services(getVerifyServiceSid())
      .verificationChecks.create({ to, code });
    return check.status === "approved";
  } catch (error) {
    if (error.status === 404 || error.code === 20404) {
      return false;
    }
    console.error("Twilio verify check error:", error.message);
    throw new Error("Failed to verify phone code");
  }
}

module.exports = {
  toE164PhoneNumber,
  sendPhoneVerification,
  checkPhoneVerification,
};
