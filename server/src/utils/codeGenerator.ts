import crypto from 'crypto';

/**
 * Unambiguous uppercase alphanumeric alphabet (excludes 0, 1, I, O)
 * so generated event and booking codes are easy to read and share.
 */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(length: number): string {
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return result;
}

/**
 * Generates a readable, high-entropy event code in the format:
 * `<CATEGORY_PREFIX>-<YEAR>-<6_CHAR_CODE>` (e.g. `CON-2027-K9M4P2`).
 */
export function generateEventCode(category: string, eventDate: Date): string {
  const letters = category.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const prefix = letters.length >= 2 ? letters.slice(0, 3) : 'EVT';
  const year = eventDate.getUTCFullYear();
  return `${prefix}-${year}-${randomChars(6)}`;
}

/**
 * Generates a readable, high-entropy booking reference code in the format:
 * `BKG-<8_CHAR_CODE>` (e.g. `BKG-K9M4P2Q7`).
 */
export function generateBookingCode(): string {
  return `BKG-${randomChars(8)}`;
}
