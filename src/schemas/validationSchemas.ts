/**
 * @module schemas/validationSchemas.ts
 * Zod validation schemas for authentication, post creation, messaging, and profile settings.
 */
import { z } from 'zod';

/** Only rejects text that cannot be any of the three; the server decides the rest. */
export function isLoginIdentifier(value: string): boolean {
  const text = value.trim();
  if (/^\+?[\d\s()-]+$/.test(text)) return text.replace(/\D/g, '').length >= 3;
  if (text.lastIndexOf('@') > 0) return z.string().email().safeParse(text).success;
  return /^@?[^\s@]{2,}$/.test(text);
}

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Please enter your username, email, or mobile')
    .refine(isLoginIdentifier, 'Enter a valid username, email or mobile'),
  password: z.string().trim().min(1, 'Please enter your password.'),
});

export const registerSchema = z
  .object({
    mobile: z.string().trim().min(7, 'Enter a valid mobile number.'),
    otp: z.string().trim().min(4, 'Enter the 4–6 digit OTP code.'),
    username: z
      .string()
      .trim()
      .regex(
        /^[a-zA-Z0-9._]{3,40}$/,
        'Username must be 3–40 characters (letters, numbers, dots, underscores).'
      ),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Confirm your password.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const resetPasswordSchema = z
  .object({
    code: z.string().trim().min(4, 'Enter the verification code.'),
    password: z.string().min(6, 'New password must be at least 6 characters.'),
    confirmPassword: z.string().min(6, 'Confirm your new password.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const personalProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(60, 'Name must be 60 characters or less.')
    .regex(/\p{L}/u, 'Name must contain letters.'),
  username: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._]{3,40}$/,
      'Username must be 3–40 characters (letters, numbers, dots, underscores).'
    ),
  email: z.string().trim().email('Enter a valid email address.').or(z.literal('')),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s()-]{6,20}$/, 'Enter a valid phone number.')
    .or(z.literal('')),
  location: z.string().trim().max(120, 'Location must be 120 characters or less.'),
  bio: z.string().max(120, 'Bio must be 120 characters or less.'),
});

const PHOTO_TYPES = ['image/jpeg', 'image/png'];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Why a file cannot be a profile photo, or an empty string when it can. */
export function profilePhotoError(file: File): string {
  if (!PHOTO_TYPES.includes(file.type)) return 'Use JPG or PNG.';
  return file.size > PHOTO_MAX_BYTES ? 'Photo must be 5 MB or smaller.' : '';
}

export const editCaptionSchema = z.object({
  caption: z
    .string()
    .trim()
    .min(1, 'Caption cannot be empty.')
    .max(3000, 'Caption must be 3000 characters or less.'),
});

export const problemReportSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, 'Please describe the issue (at least 5 characters).')
    .max(1000, 'Description must be 1000 characters or less.'),
});

export const verificationRequestSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your full legal name (at least 2 characters).')
    .max(80, 'Name must be 80 characters or less.'),
  documentUrl: z.string().trim().min(1, 'Please upload an ID or proof document first.'),
});

export const chatMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(2000),
});

export const postCreationSchema = z.object({
  caption: z.string().trim().max(3000, 'Caption must be 3000 characters or less.'),
  location: z.string().trim().max(120, 'Location is too long.').optional().default(''),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().trim().min(1, 'Enter your current password.'),
    newPassword: z
      .string()
      .regex(
        /(?=.*[A-Za-z])(?=.*\d).{8,}/,
        'New password must be at least 8 characters and include letters and numbers.'
      ),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'New password and confirmation do not match.',
    path: ['confirmPassword'],
  });

export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    error: result.error.issues[0]?.message || 'Validation failed.',
  };
}
