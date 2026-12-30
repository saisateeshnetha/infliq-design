/**
 * @module services/phoneOtpService.ts
 * Real SMS codes through Firebase Phone Auth: sends the code, checks it, and returns the ID token the API accepts.
 */
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';

interface PendingCode {
  phone: string;
  confirmation: ConfirmationResult;
  /** Firebase accepts a code once, so the token is kept for a retry after another field fails. */
  verified?: { code: string; idToken: string };
}

let pending: PendingCode | null = null;
let verifier: RecaptchaVerifier | null = null;

/** Firebase needs the country code; plain 10-digit numbers are treated as Indian. Returns null when unclear. */
export function toE164(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (raw.trim().startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

export function phoneOtpErrorMessage(error: unknown): string {
  switch ((error as { code?: string } | undefined)?.code) {
    case 'auth/invalid-phone-number':
      return 'Enter a valid mobile number with country code';
    case 'auth/too-many-requests':
    case 'auth/quota-exceeded':
      return 'Too many attempts. Please try again later';
    case 'auth/invalid-verification-code':
      return 'Incorrect code. Check the SMS and try again';
    case 'auth/code-expired':
      return 'This code has expired. Request a new one';
    case 'auth/operation-not-allowed':
      return 'SMS codes are not available for this country yet';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again';
    default:
      return 'Could not verify this number. Please try again';
  }
}

export async function sendPhoneOtp(rawPhone: string): Promise<void> {
  const phone = toE164(rawPhone);
  if (!phone) throw { code: 'auth/invalid-phone-number' };
  const { RecaptchaVerifier: Verifier, signInWithPhoneNumber } = await import('firebase/auth');
  pending = null;
  verifier?.clear();
  document.getElementById('phone-otp-recaptcha')?.remove();
  const holder = document.createElement('div');
  holder.id = 'phone-otp-recaptcha';
  document.body.append(holder);
  const auth = getFirebaseAuth();
  auth.useDeviceLanguage();
  verifier = new Verifier(auth, holder, { size: 'invisible' });
  pending = { phone, confirmation: await signInWithPhoneNumber(auth, phone, verifier) };
}

/** Checks the typed code and returns the Firebase ID token for that number. */
export async function confirmPhoneOtp(rawPhone: string, code: string): Promise<string> {
  if (!pending || pending.phone !== toE164(rawPhone)) throw { code: 'auth/code-expired' };
  if (pending.verified?.code === code) return pending.verified.idToken;
  const { user } = await pending.confirmation.confirm(code);
  const idToken = await user.getIdToken();
  pending.verified = { code, idToken };
  // INFLIQ keeps its own session, so the Firebase one is not needed.
  await getFirebaseAuth().signOut();
  return idToken;
}
