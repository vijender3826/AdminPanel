/**
 * CollabSkool is India-only: every account's mobile is stored as the 10 digits after +91, with countryCode "+91".
 * Admin and app users type only those 10 digits; the country code is set by the backend.
 */
export const DEFAULT_COUNTRY_CODE = "+91";

/** Reduces "+91 98765 43210", "919876543210" or "09876543210" to "9876543210". Other input keeps its digits only. */
export const normalizeIndianMobile = (value?: unknown): string => {
  const digits = String(value ?? "").trim().replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
};

export const isValidIndianMobile = (mobile: string): boolean => /^\d{10}$/.test(mobile);
