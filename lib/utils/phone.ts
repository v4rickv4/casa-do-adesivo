const VALID_BRAZILIAN_DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19,
  21, 22, 24, 27, 28,
  31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49,
  51, 53, 54, 55,
  61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79,
  81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export function stripPhoneDigits(input: string): string {
  return input.replace(/\D/g, "");
}

/**
 * Removes country code +55 / 55 when pasted with 12 or 13 digits.
 */
export function extractBrazilianNationalDigits(input: string): string {
  let digits = stripPhoneDigits(input);
  if (digits.startsWith("0055")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0") && (digits.length === 11 || digits.length === 12)) {
    digits = digits.slice(1);
  }
  return digits;
}

/**
 * Applies Brazilian phone mask: (XX) XXXXX-XXXX or (XX) XXXX-XXXX.
 */
export function formatBrazilianPhone(input: string): string {
  const digits = extractBrazilianNationalDigits(input).slice(0, 11);

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

/**
 * Validates whether input represents a valid Brazilian phone/WhatsApp number with DDD.
 */
export function isValidBrazilianPhone(input: string): boolean {
  const digits = extractBrazilianNationalDigits(input);
  if (digits.length !== 10 && digits.length !== 11) {
    return false;
  }

  // Reject repeated identical digits (e.g., 11999999999 or 00000000000)
  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  const ddd = Number(digits.slice(0, 2));
  if (!VALID_BRAZILIAN_DDDS.has(ddd)) {
    return false;
  }

  const subscriber = digits.slice(2);
  if (/^(\d)\1+$/.test(subscriber)) {
    return false;
  }

  if (digits.length === 11) {
    // Brazilian mobile numbers start with 9 followed by non-zero digit
    return subscriber.startsWith("9") && subscriber[1] !== "0";
  }

  // 10-digit WhatsApp Business landlines start with 2-5
  return /^[2-5]/.test(subscriber);
}

/**
 * Normalizes a Brazilian phone number to international E.164 format (+55DDDNUMBER).
 * Returns null if invalid.
 */
export function normalizeBrazilianPhoneToE164(input: string): string | null {
  if (!isValidBrazilianPhone(input)) {
    return null;
  }
  const national = extractBrazilianNationalDigits(input);
  return `+55${national}`;
}

/**
 * Compares two phone strings safely after normalization.
 * Handles 10/11-digit legacy Brazilian mobile mismatches carefully without false positives.
 */
export function phonesMatchE164(a: string, b: string): boolean {
  const normA = normalizeBrazilianPhoneToE164(a);
  const normB = normalizeBrazilianPhoneToE164(b);
  if (normA && normB) {
    return normA === normB;
  }

  const digitsA = stripPhoneDigits(a);
  const digitsB = stripPhoneDigits(b);
  if (!digitsA || !digitsB) return false;
  return digitsA === digitsB;
}
