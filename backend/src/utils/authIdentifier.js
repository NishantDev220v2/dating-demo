/** Normalize email/phone identifiers for OTP storage and user lookup. */

function normalizePhoneDigits(phone) {
  if (phone == null || phone === "") return "";
  return String(phone).replace(/\D/g, "");
}

/**
 * Canonical identifier for OTP records and verify payloads.
 * Email → lowercase trim. Phone → digits only.
 */
function normalizeAuthIdentifier(identifier) {
  if (identifier == null) return "";
  const trimmed = String(identifier).trim();
  if (!trimmed) return "";
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  return normalizePhoneDigits(trimmed);
}

/** Variants used to match stored phone numbers (+91…, 91…, local 10-digit). */
function phoneLookupVariants(phone) {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return [];

  const variants = new Set([digits]);
  if (digits.length > 10) {
    variants.add(digits.slice(-10));
  }
  if (digits.length === 10) {
    variants.add(`91${digits}`);
    variants.add(`+91${digits}`);
  }
  if (!digits.startsWith("+")) {
    variants.add(`+${digits}`);
  }

  return [...variants];
}

function isEmailIdentifier(identifier) {
  return String(identifier).includes("@");
}

module.exports = {
  normalizePhoneDigits,
  normalizeAuthIdentifier,
  phoneLookupVariants,
  isEmailIdentifier,
};
