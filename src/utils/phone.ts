/**
 * @module utils/phone.ts
 * Mobile numbers: people type 10 digits, Firebase and the API get the international form.
 */

/** Firebase needs the country code; plain 10-digit numbers are treated as Indian. Returns null when unclear. */
export function toE164(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (raw.trim().startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

/** The number in international form, or the text unchanged when it is an email or a username. */
export function normalizeIdentifier(raw: string): string {
  return toE164(raw) ?? raw.trim();
}
