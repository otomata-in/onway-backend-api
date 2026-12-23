import { z } from 'zod';
import {
  LanguageSchema,
  UserRoleSchema,
  UserStatusSchema,
  VerificationTypeSchema,
} from '../enums.js';

// ============================================================================
// Auth & Session DTOs (00 D-01, D-20, 04 §2.2)
// ============================================================================

export const E164_PHONE_REGEX = /^\+[1-9]\d{7,14}$/;
export const SIX_DIGIT_OTP_REGEX = /^\d{6}$/;

export const OtpPurposeSchema = z.enum(['LOGIN', 'PHONE_CHANGE']);
export type OtpPurpose = z.infer<typeof OtpPurposeSchema>;
export const OtpPurpose = OtpPurposeSchema.enum;

export const OtpRequestBodySchema = z.object({
  phone: z
    .string()
    .regex(
      E164_PHONE_REGEX,
      'Phone number must be E.164 formatted (e.g. +919876543210)',
    ),
  purpose: OtpPurposeSchema.default('LOGIN'),
});
export type OtpRequestBody = z.infer<typeof OtpRequestBodySchema>;

export const OtpRequestResponseSchema = z.object({
  challengeId: z.string().uuid(),
  expiresAt: z.string().datetime(),
  resendAfterSec: z.number().int().nonnegative(),
  maskedPhone: z.string().min(4),
});
export type OtpRequestResponse = z.infer<typeof OtpRequestResponseSchema>;

export const OtpVerifyBodySchema = z.object({
  challengeId: z.string().uuid(),
  otp: z
    .string()
    .regex(SIX_DIGIT_OTP_REGEX, 'OTP must be a 6-digit numeric code'),
  deviceName: z.string().trim().min(1).max(80).optional(),
  referralCode: z.string().trim().min(3).max(24).optional(),
});
export type OtpVerifyBody = z.infer<typeof OtpVerifyBodySchema>;

export const GoogleAuthBodySchema = z.object({
  idToken: z.string().min(20),
  deviceName: z.string().trim().min(1).max(80).optional(),
  referralCode: z.string().trim().min(3).max(24).optional(),
});
export type GoogleAuthBody = z.infer<typeof GoogleAuthBodySchema>;

export const AuthSessionUserSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().min(1).max(60),
  avatarUrl: z.string().url().nullable().optional(),
  phoneMasked: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  language: LanguageSchema,
  role: UserRoleSchema,
  status: UserStatusSchema,
  verifications: z.array(VerificationTypeSchema),
});
export type AuthSessionUser = z.infer<typeof AuthSessionUserSchema>;

export const AuthSessionResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(20),
  expiresInSec: z.number().int().positive(),
  isNewUser: z.boolean(),
  user: AuthSessionUserSchema,
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const RefreshBodySchema = z.object({
  refreshToken: z.string().min(20),
});
export type RefreshBody = z.infer<typeof RefreshBodySchema>;

export const RefreshResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(20),
  expiresInSec: z.number().int().positive(),
});
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>;

export const LogoutBodySchema = z.object({
  refreshToken: z.string().min(1).optional(),
  allDevices: z.boolean().default(false),
  deviceId: z.string().min(1).max(128).optional(),
});
export type LogoutBody = z.infer<typeof LogoutBodySchema>;

export const LogoutResponseSchema = z.object({
  loggedOut: z.boolean(),
});
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

