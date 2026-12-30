/**
 * @module hooks/controllers/useAuthController.ts
 * Controller hook managing Auth state, OTP verification, side effects, and API actions.
 */
import { useState, useCallback, useEffect, useRef, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  useForgotPasswordMutation,
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useRefreshTokenMutation,
  useRegisterMutation,
  useResetPasswordMutation,
  useSelectLoginAccountMutation,
  useSendOtpMutation,
  useVerifyFirebasePhoneMutation,
  useVerifyLogin2faMutation,
  useVerifyOtpMutation,
} from '@/services/api';
import { baseApi } from '@/services/api/baseApi';
import {
  registerFcmDeviceWithBackend,
  unregisterFcmDeviceFromBackend,
} from '@/services/notificationsService';
import { normalizeApiError, reportError } from '@/utils/errorHandler';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { confirmPhoneOtp, phoneOtpErrorMessage, sendPhoneOtp } from '@/services/phoneOtpService';
import { normalizeIdentifier, toE164 } from '@/utils/phone';
import { useCountdown } from '@/hooks/useCountdown';
import { isTokenValid } from '@/lib/tokenManager';
import {
  isLoginIdentifier,
  loginSchema,
  resetPasswordSchema,
  validateWithSchema,
} from '@/schemas/validationSchemas';

export interface LoginFieldErrors {
  identifier?: string;
  password?: string;
}

export interface RegisterFieldErrors {
  name?: string;
  phone?: string;
  otp?: string;
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
}

export interface ResetFieldErrors {
  /** Why the server refused the whole request. */
  form?: string;
  target?: string;
  code?: string;
  password?: string;
  confirmPassword?: string;
}

const RESEND_WAIT_SECONDS = 45;

/** How long the server asks to wait after too many tries. */
function retrySeconds(error: unknown): number {
  const seconds = Number((error as { data?: { retryAfterSeconds?: unknown } } | undefined)?.data?.retryAfterSeconds);
  return seconds > 0 ? Math.ceil(seconds) : RESEND_WAIT_SECONDS;
}

function resetTargetError(target: string): string | null {
  if (!target) return 'Enter your email or mobile';
  const looksLikePhone = /^\+?[\d\s()-]+$/.test(target);
  const valid = looksLikePhone ? toE164(target) !== null : isLoginIdentifier(target);
  return valid ? null : 'Enter a valid email or mobile';
}

function extractApiError(error: unknown, fallback: string): {
  status?: number;
  code?: string;
  message: string;
} {
  const errObj = error as {
    status?: number;
    data?: { code?: string; message?: string; error?: { code?: string; message?: string } };
  };
  const status = typeof errObj?.status === 'number' ? errObj.status : undefined;
  const code = errObj?.data?.code || errObj?.data?.error?.code;
  const rawMsg = errObj?.data?.message || errObj?.data?.error?.message;
  const normalized = normalizeApiError(error, fallback);
  return {
    status,
    code,
    message: rawMsg || normalized.message,
  };
}
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearSession,
  setAuthError,
  setCredentials,
  setIdentifier,
  setPassword,
  setRefreshedAccessToken,
  toggleRememberMe,
  toggleShowPassword,
  updateAuthUser,
} from '@/store/slices/authSlice';
import type { AuthUser, LoginResponse } from '@/types';

interface UseAuthControllerOptions {
  onLoginSuccess?: () => void;
  onLogoutSuccess?: () => void;
  /** A verified phone number has no account yet: open the sign-up form. */
  onPhoneNeedsSignUp?: () => void;
}

function welcomeBack({ user, restoredFromPendingDeletion }: LoginResponse) {
  toast.success(`Welcome back, ${user.name || user.username}`);
  if (restoredFromPendingDeletion) toast.success('Your account deletion was cancelled');
}

export function useAuthController({
  onLoginSuccess,
  onLogoutSuccess,
  onPhoneNeedsSignUp,
}: UseAuthControllerOptions = {}) {
  const dispatch = useAppDispatch();
  const {
    identifier,
    password,
    rememberMe,
    showPassword,
    isAuthenticated,
    accessToken,
    refreshToken,
    expiresAt,
    user,
    authError,
  } = useAppSelector((s) => s.auth);

  const [loginMutation, { isLoading: isLoggingIn }] = useLoginMutation();
  const [verifyLogin2faMutation, { isLoading: isVerifying2fa }] = useVerifyLogin2faMutation();
  const [selectLoginAccountMutation, { isLoading: isSelectingAccount }] =
    useSelectLoginAccountMutation();
  const [registerMutation, { isLoading: isRegistering }] = useRegisterMutation();
  const [sendOtpMutation, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [forgotPasswordMutation, { isLoading: isSendingResetCode }] = useForgotPasswordMutation();
  const [resetMutation, { isLoading: isResetting }] = useResetPasswordMutation();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [refreshMutation] = useRefreshTokenMutation();
  const [verifyFirebasePhoneMutation] = useVerifyFirebasePhoneMutation();
  const [verifyOtpMutation] = useVerifyOtpMutation();
  /** An email code works once, so its token is kept for a retry after another field fails. */
  const emailProof = useRef<{ email: string; code: string; token: string } | null>(null);

  const { data: meResponse } = useGetMeQuery(undefined, {
    skip: !isAuthenticated || !accessToken,
  });

  useEffect(() => {
    if (!meResponse) return;
    const rawUser =
      'user' in meResponse && meResponse.user ? meResponse.user : (meResponse as AuthUser);
    if (rawUser && rawUser.id) {
      dispatch(
        updateAuthUser({
          ...rawUser,
          avatar: resolveMediaUrl(rawUser.avatar, true),
          verified: rawUser.verified ?? rawUser.isVerified ?? false,
        })
      );
    }
  }, [dispatch, meResponse]);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regSuccess, setRegSuccess] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingPhoneOtp, setIsSendingPhoneOtp] = useState(false);
  const [isConfirmingPhoneOtp, setIsConfirmingPhoneOtp] = useState(false);
  const [loginFieldErrors, setLoginFieldErrors] = useState<LoginFieldErrors>({});
  const [registerFieldErrors, setRegisterFieldErrors] = useState<RegisterFieldErrors>({});
  const [resetFieldErrors, setResetFieldErrors] = useState<ResetFieldErrors>({});

  const [resetTarget, setResetTarget] = useState('');
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  /** Seconds before another code may be asked for; the server refuses sooner. */
  const [resetWait, setResetWait] = useCountdown();
  const [resetCode, setResetCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  /** Accounts sharing the verified email or number, when the user must say which one to reset. */
  const [resetAccounts, setResetAccounts] = useState<AuthUser[]>([]);

  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [selectionToken, setSelectionToken] = useState<string | null>(null);
  const [loginAccounts, setLoginAccounts] = useState<AuthUser[]>([]);

  const clearRegisterForm = () => {
    setRegName('');
    setRegEmail('');
    setRegMobile('');
    setRegOtp('');
    setRegUsername('');
    setRegPassword('');
    setRegConfirm('');
    setOtpSent(false);
    setRegisterFieldErrors({});
    emailProof.current = null;
  };

  /** Finishes any phone sign-in: a session, a 2FA step, a choice between accounts, or no account yet. */
  const signInWithPhoneToken = async (payload: {
    idToken: string;
    username?: string;
    name?: string;
    email?: string;
    password?: string;
    createNew?: boolean;
  }) => {
    const res = await verifyFirebasePhoneMutation(payload).unwrap();
    if (res.challengeToken && !res.accessToken) {
      setChallengeToken(res.challengeToken);
      setTwoFactorCode('');
      toast('Enter your 6-digit 2FA verification code', { icon: '🔐' });
      return 'pending' as const;
    }
    if (res.selectionToken && res.accounts?.length) {
      setSelectionToken(res.selectionToken);
      setLoginAccounts(res.accounts);
      toast('Select an account to continue', { icon: '👤' });
      return 'pending' as const;
    }
    if (!res.accessToken) return 'no-account' as const;
    dispatch(setCredentials({ ...res, rememberMe }));
    void registerFcmDeviceWithBackend();
    toast.success(`Welcome, ${res.user.name || res.user.username}`);
    onLoginSuccess?.();
    return 'done' as const;
  };

  /** Both return an error message, or null on success. */
  const sendLoginSms = async (phone: string): Promise<string | null> => {
    setIsSendingPhoneOtp(true);
    try {
      await sendPhoneOtp(phone);
      return null;
    } catch (error) {
      return phoneOtpErrorMessage(error);
    } finally {
      setIsSendingPhoneOtp(false);
    }
  };
  const loginWithSmsCode = async (phone: string, code: string): Promise<string | null> => {
    setIsConfirmingPhoneOtp(true);
    try {
      let idToken: string;
      try {
        idToken = await confirmPhoneOtp(phone, code);
      } catch (error) {
        return phoneOtpErrorMessage(error);
      }
      if ((await signInWithPhoneToken({ idToken })) === 'no-account') {
        // The number is already verified, so sign-up reuses it and the same code.
        setRegMobile(toE164(phone) ?? phone);
        setRegOtp(code);
        setOtpSent(true);
        setRegisterFieldErrors({});
        toast('This number has no account yet. Finish signing up', { icon: '👋' });
        onPhoneNeedsSignUp?.();
      }
      return null;
    } catch (error) {
      return extractApiError(error, 'Sign in failed.').message;
    } finally {
      setIsConfirmingPhoneOtp(false);
    }
  };

  const handleLoginSubmit = useCallback(
    async (event?: FormEvent) => {
      if (event) event.preventDefault();
      const nextErrors: LoginFieldErrors = {};
      const identifierCheck = validateWithSchema(loginSchema.shape.identifier, identifier);
      if (!identifierCheck.success) nextErrors.identifier = identifierCheck.error;
      if (password.trim().length < 1) {
        nextErrors.password = 'Please enter your password';
      }
      if (Object.keys(nextErrors).length > 0) {
        setLoginFieldErrors(nextErrors);
        dispatch(setAuthError(nextErrors.identifier || nextErrors.password || ''));
        return;
      }
      const validation = validateWithSchema(loginSchema, { identifier, password });
      if (!validation.success) {
        setLoginFieldErrors({ password: validation.error });
        dispatch(setAuthError(validation.error));
        return;
      }
      setLoginFieldErrors({});
      try {
        const res = await loginMutation({
          identifier: normalizeIdentifier(validation.data.identifier),
          password: validation.data.password,
          rememberMe,
        }).unwrap();
        if (res.challengeToken && (res.twoFactorRequired || res.requiresTwoFactor || !res.accessToken)) {
          setChallengeToken(res.challengeToken);
          setTwoFactorCode('');
          toast('Enter your 6-digit 2FA verification code', { icon: '🔐' });
          return;
        }
        if (res.selectionToken && Array.isArray(res.accounts) && res.accounts.length > 0) {
          setSelectionToken(res.selectionToken);
          setLoginAccounts(res.accounts);
          toast('Select an account to continue', { icon: '👤' });
          return;
        }
        dispatch(setCredentials({ ...res, rememberMe }));
        void registerFcmDeviceWithBackend();
        welcomeBack(res);
        onLoginSuccess?.();
      } catch (error) {
        const apiErr = extractApiError(error, 'Sign in failed.');
        if (
          apiErr.status === 401 ||
          apiErr.status === 403 ||
          apiErr.code === 'INVALID_CREDENTIALS' ||
          apiErr.code === 'ACCOUNT_RESTRICTED'
        ) {
          setLoginFieldErrors({ identifier: ' ', password: apiErr.message });
        } else {
          setLoginFieldErrors({ password: apiErr.message });
        }
        dispatch(setAuthError(apiErr.message));
        toast.error(apiErr.message);
      }
    },
    [dispatch, identifier, loginMutation, onLoginSuccess, password, rememberMe]
  );

  const handleVerify2faSubmit = useCallback(
    async (event?: FormEvent) => {
      if (event) event.preventDefault();
      if (!challengeToken || twoFactorCode.trim().length < 4) {
        toast.error('Enter the 6-digit 2FA code');
        return;
      }
      try {
        const res = await verifyLogin2faMutation({
          challengeToken,
          code: twoFactorCode.trim(),
        }).unwrap();
        setChallengeToken(null);
        setTwoFactorCode('');
        dispatch(setCredentials({ ...res, rememberMe }));
        void registerFcmDeviceWithBackend();
        welcomeBack(res);
        onLoginSuccess?.();
      } catch (error) {
        const apiErr = extractApiError(error, 'Invalid 2FA code.');
        toast.error(apiErr.message);
      }
    },
    [challengeToken, dispatch, onLoginSuccess, rememberMe, twoFactorCode, verifyLogin2faMutation]
  );

  const handleSelectLoginAccount = useCallback(
    async (userId: string) => {
      if (!selectionToken) return;
      try {
        const res = await selectLoginAccountMutation({
          selectionToken,
          userId,
        }).unwrap();
        if (res.challengeToken && (res.twoFactorRequired || res.requiresTwoFactor || !res.accessToken)) {
          setSelectionToken(null);
          setLoginAccounts([]);
          setChallengeToken(res.challengeToken);
          setTwoFactorCode('');
          toast('Enter your 6-digit 2FA verification code', { icon: '🔐' });
          return;
        }
        setSelectionToken(null);
        setLoginAccounts([]);
        dispatch(setCredentials({ ...res, rememberMe }));
        void registerFcmDeviceWithBackend();
        welcomeBack(res);
        onLoginSuccess?.();
      } catch (error) {
        const apiErr = extractApiError(error, 'Could not select account.');
        toast.error(apiErr.message);
      }
    },
    [dispatch, onLoginSuccess, rememberMe, selectLoginAccountMutation, selectionToken]
  );

  const handleRefreshSession = useCallback(async () => {
    if (!refreshToken || !isTokenValid(refreshToken)) {
      dispatch(clearSession());
      onLogoutSuccess?.();
      return false;
    }
    try {
      const res = await refreshMutation({ refreshToken }).unwrap();
      dispatch(setRefreshedAccessToken(res));
      toast.success('Session token refreshed');
      return true;
    } catch {
      dispatch(clearSession());
      onLogoutSuccess?.();
      return false;
    }
  }, [dispatch, onLogoutSuccess, refreshMutation, refreshToken]);

  const handleLogout = useCallback(async () => {
    await unregisterFcmDeviceFromBackend();
    try {
      await logoutMutation(refreshToken ? { refreshToken } : undefined).unwrap();
    } catch {
      // Clear local session regardless of network outcome
    }
    dispatch(clearSession());
    dispatch(baseApi.util.resetApiState());
    toast.success('Signed out safely');
    onLogoutSuccess?.();
  }, [dispatch, logoutMutation, onLogoutSuccess, refreshToken]);

  const handleSendRegisterOtp = useCallback(async () => {
    const mobileVal = regMobile.trim();
    const emailVal = regEmail.trim();
    if (!mobileVal && !emailVal) {
      setRegisterFieldErrors((prev) => ({ ...prev, phone: 'Enter a valid mobile number' }));
      return;
    }
    if (mobileVal && !toE164(mobileVal)) {
      setRegisterFieldErrors((prev) => ({ ...prev, phone: 'Enter a valid mobile number' }));
      return;
    }
    if (mobileVal) {
      setIsSendingPhoneOtp(true);
      try {
        await sendPhoneOtp(mobileVal);
        setOtpSent(true);
        setRegisterFieldErrors((prev) => ({ ...prev, phone: undefined, otp: undefined }));
        toast.success('Verification code sent by SMS');
      } catch (error) {
        const message = phoneOtpErrorMessage(error);
        setRegisterFieldErrors((prev) => ({ ...prev, phone: message }));
        toast.error(message);
      } finally {
        setIsSendingPhoneOtp(false);
      }
      return;
    }
    try {
      const res = await sendOtpMutation({
        channel: 'email',
        target: emailVal,
        purpose: 'register',
      }).unwrap();
      setOtpSent(true);
      setRegisterFieldErrors((prev) => ({ ...prev, phone: undefined, otp: undefined }));
      toast.success(res.message || 'Verification code sent');
    } catch (error) {
      const apiErr = extractApiError(error, 'Failed to send OTP.');
      if (
        apiErr.status === 429 ||
        apiErr.code === 'OTP_COOLDOWN' ||
        apiErr.code === 'OTP_LOCKED' ||
        apiErr.code === 'OTP_INVALID'
      ) {
        setRegisterFieldErrors((prev) => ({ ...prev, otp: apiErr.message }));
      } else {
        setRegisterFieldErrors((prev) => ({ ...prev, phone: apiErr.message }));
      }
      toast.error(apiErr.message);
    }
  }, [regEmail, regMobile, sendOtpMutation]);

  const handleRegisterSubmit = async (event?: FormEvent) => {
      if (event) event.preventDefault();
      const nextErrors: RegisterFieldErrors = {};
      const nameVal = regName.trim();
      const mobileVal = regMobile.trim();
      const emailVal = regEmail.trim();
      const otpVal = regOtp.trim();
      const usernameVal = regUsername.trim();

      if (nameVal.length < 2) {
        nextErrors.name = 'Please enter your full name';
      } else if (!/^\p{L}[\p{L}\p{M} .'’-]*$/u.test(nameVal)) {
        nextErrors.name = 'Name can only contain letters';
      }
      if (!emailVal && !mobileVal) {
        nextErrors.phone = 'Enter a valid mobile number';
      } else if (mobileVal && !toE164(mobileVal)) {
        nextErrors.phone = 'Enter a valid mobile number';
      }
      if (!/^\d{6}$/.test(otpVal)) {
        nextErrors.otp = otpSent || otpVal ? 'Enter the 6-digit OTP' : 'Send the OTP first';
      }
      if (emailVal.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        nextErrors.email = 'Enter a valid email address';
      }
      if (!/^[a-zA-Z0-9._]{3,40}$/.test(usernameVal)) {
        nextErrors.username = 'Username must be 3–40 characters (letters, numbers, . or _ only)';
      }
      if (regPassword.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters';
      }
      if (!regConfirm) {
        nextErrors.confirmPassword = 'Please confirm your password';
      } else if (regConfirm !== regPassword) {
        nextErrors.confirmPassword = 'Passwords do not match';
      }

      if (Object.keys(nextErrors).length > 0) {
        setRegisterFieldErrors(nextErrors);
        return;
      }

      setRegisterFieldErrors({});
      let firebaseIdToken: string | undefined;
      if (mobileVal && otpVal) {
        setIsConfirmingPhoneOtp(true);
        try {
          firebaseIdToken = await confirmPhoneOtp(mobileVal, otpVal);
        } catch (error) {
          setRegisterFieldErrors({ otp: phoneOtpErrorMessage(error) });
          return;
        } finally {
          setIsConfirmingPhoneOtp(false);
        }
      }
      try {
        if (firebaseIdToken) {
          const outcome = await signInWithPhoneToken({
            idToken: firebaseIdToken,
            username: usernameVal,
            name: nameVal,
            email: emailVal || undefined,
            password: regPassword,
            createNew: true,
          });
          if (outcome === 'done') clearRegisterForm();
          if (outcome === 'no-account') setRegisterFieldErrors({ phone: 'Could not create the account. Please try again' });
          if (outcome === 'pending') setRegisterFieldErrors({ phone: 'This number already has an account. Please sign in' });
          return;
        }
        let verificationToken: string | undefined;
        if (otpVal) {
          const known = emailProof.current;
          if (known?.email === emailVal && known.code === otpVal) {
            verificationToken = known.token;
          } else {
            const proof = await verifyOtpMutation({ target: emailVal, purpose: 'register', code: otpVal }).unwrap();
            verificationToken = proof.verificationToken;
            if (verificationToken) emailProof.current = { email: emailVal, code: otpVal, token: verificationToken };
          }
        }
        const res = await registerMutation({
          name: nameVal,
          username: usernameVal,
          email: emailVal || undefined,
          phone: mobileVal ? normalizeIdentifier(mobileVal) : undefined,
          otp: verificationToken ? undefined : otpVal || undefined,
          verificationToken,
          password: regPassword,
        }).unwrap();

        clearRegisterForm();
        if (res.accessToken && res.user) {
          dispatch(setCredentials({ ...res, rememberMe }));
          void registerFcmDeviceWithBackend();
          toast.success(`Welcome to INFLIQ, ${res.user.name || res.user.username}`);
          onLoginSuccess?.();
          return;
        }
        dispatch(setIdentifier(usernameVal));
        setRegSuccess(true);
        toast.success('Account created');
      } catch (error) {
        const apiErr = extractApiError(error, 'Registration failed.');
        const lower = apiErr.message.toLowerCase();
        if (
          apiErr.code === 'OTP_INVALID' ||
          apiErr.code === 'OTP_COOLDOWN' ||
          apiErr.code === 'OTP_LOCKED' ||
          (apiErr.status === 400 && lower.includes('otp')) ||
          apiErr.status === 429
        ) {
          setRegisterFieldErrors({ otp: apiErr.message });
        } else if (apiErr.status === 409) {
          const dupMsg = 'Username, email, or mobile number is already registered';
          const dupErrs: RegisterFieldErrors = {};
          if (lower.includes('username')) dupErrs.username = apiErr.message || dupMsg;
          if (lower.includes('email')) dupErrs.email = apiErr.message || dupMsg;
          if (lower.includes('phone') || lower.includes('mobile')) {
            dupErrs.phone = apiErr.message || dupMsg;
          }
          if (Object.keys(dupErrs).length === 0) {
            dupErrs.username = dupMsg;
            dupErrs.phone = dupMsg;
            if (emailVal) dupErrs.email = dupMsg;
          }
          setRegisterFieldErrors(dupErrs);
          toast.error(apiErr.message || dupMsg);
          return;
        } else if (apiErr.status === 400) {
          const badErrs: RegisterFieldErrors = {};
          if (lower.includes('name') && !lower.includes('username')) badErrs.name = apiErr.message;
          if (lower.includes('username')) badErrs.username = apiErr.message;
          if (lower.includes('email')) badErrs.email = apiErr.message;
          if (lower.includes('phone') || lower.includes('mobile')) badErrs.phone = apiErr.message;
          if (lower.includes('password')) badErrs.password = apiErr.message;
          if (Object.keys(badErrs).length === 0) badErrs.username = apiErr.message;
          setRegisterFieldErrors(badErrs);
        }
        toast.error(apiErr.message);
      }
  };

  const handleSendResetCode = useCallback(async () => {
    const target = resetTarget.trim();
    const targetError = resetTargetError(target);
    if (targetError) {
      setResetFieldErrors((prev) => ({ ...prev, target: targetError }));
      return;
    }
    if (toE164(target)) {
      setIsSendingPhoneOtp(true);
      try {
        await sendPhoneOtp(target);
        setResetCodeSent(true);
        setResetFieldErrors({});
        setResetNotice('Verification code sent by SMS.');
        setResetWait(RESEND_WAIT_SECONDS);
      } catch (error) {
        const message = phoneOtpErrorMessage(error);
        setResetFieldErrors((prev) => ({ ...prev, target: message }));
        toast.error(message);
      } finally {
        setIsSendingPhoneOtp(false);
      }
      return;
    }
    try {
      const res = await forgotPasswordMutation({
        identifier: target,
        channel: 'email',
        target,
      }).unwrap();
      setResetCodeSent(true);
      setResetFieldErrors({});
      setResetNotice(
        [res.message || 'Verification code sent.', res.maskedTarget && `Check ${res.maskedTarget}.`]
          .filter(Boolean)
          .join(' ')
      );
      setResetWait(RESEND_WAIT_SECONDS);
    } catch (error) {
      const apiErr = extractApiError(error, 'Failed to send reset code.');
      setResetNotice('');
      if (apiErr.status === 429) setResetWait(retrySeconds(error));
      setResetFieldErrors((prev) => ({ ...prev, target: apiErr.message }));
      toast.error(apiErr.message);
    }
  }, [forgotPasswordMutation, resetTarget, setResetWait]);

  const submitReset = useCallback(
    async (userId?: string) => {
      const target = resetTarget.trim();
      const nextErrors: ResetFieldErrors = {};
      const targetError = resetTargetError(target);
      if (targetError) nextErrors.target = targetError;
      if (!/^\d{4,6}$/.test(resetCode.trim())) {
        nextErrors.code = 'Enter the 4–6 digit verification code';
      }
      if (resetPassword.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters';
      }
      if (!resetConfirm || resetConfirm !== resetPassword) {
        nextErrors.confirmPassword = 'Passwords do not match';
      }
      if (Object.keys(nextErrors).length > 0) {
        setResetFieldErrors(nextErrors);
        return;
      }
      const validation = validateWithSchema(resetPasswordSchema, {
        code: resetCode,
        password: resetPassword,
        confirmPassword: resetConfirm,
      });
      if (!validation.success) {
        setResetFieldErrors({ password: validation.error });
        return;
      }
      setResetFieldErrors({});
      let firebaseIdToken: string | undefined;
      if (toE164(target)) {
        setIsConfirmingPhoneOtp(true);
        try {
          firebaseIdToken = await confirmPhoneOtp(target, validation.data.code);
        } catch (error) {
          setResetFieldErrors({ code: phoneOtpErrorMessage(error) });
          return;
        } finally {
          setIsConfirmingPhoneOtp(false);
        }
      }
      try {
        await resetMutation({
          identifier: normalizeIdentifier(target),
          ...(firebaseIdToken ? { firebaseIdToken } : { code: validation.data.code }),
          newPassword: validation.data.password,
          userId,
        }).unwrap();
        setResetAccounts([]);
        setResetTarget('');
        setResetCode('');
        setResetPassword('');
        setResetConfirm('');
        setResetCodeSent(false);
        setResetNotice('');
        setResetWait(0);
        dispatch(setPassword(''));
        setResetSuccess(true);
        toast.success('Password updated');
      } catch (error) {
        const data = (error as { data?: { code?: string; accounts?: AuthUser[] } } | undefined)?.data;
        if (data?.code === 'ACCOUNT_SELECTION_REQUIRED' && data.accounts?.length) {
          setResetAccounts(
            data.accounts.map((a) => ({ ...a, avatar: resolveMediaUrl(a.avatar, true) }))
          );
          return;
        }
        setResetAccounts([]);
        setResetNotice('');
        setResetFieldErrors({ form: reportError(error, 'Password reset failed.').message });
      }
    },
    [dispatch, resetCode, resetConfirm, resetMutation, resetPassword, resetTarget, setResetWait]
  );
  const handleResetSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    return submitReset();
  };

  return {
    identifier,
    setIdentifier: (val: string) => {
      setLoginFieldErrors((prev) => ({ ...prev, identifier: undefined }));
      dispatch(setIdentifier(val));
    },
    password,
    setPassword: (val: string) => {
      setLoginFieldErrors((prev) => ({ ...prev, password: undefined }));
      dispatch(setPassword(val));
    },
    loginFieldErrors,
    registerFieldErrors,
    rememberMe,
    toggleRememberMe: () => dispatch(toggleRememberMe()),
    showPassword,
    toggleShowPassword: () => dispatch(toggleShowPassword()),
    isAuthenticated,
    accessToken,
    refreshToken,
    expiresAt,
    isSessionValid: isTokenValid(accessToken),
    user,
    authError,
    isLoggingIn,
    isRegistering: isRegistering || isConfirmingPhoneOtp,
    isSendingOtp: isSendingOtp || isSendingPhoneOtp,
    isSendingResetCode: isSendingResetCode || isSendingPhoneOtp,
    isResetting: isResetting || isConfirmingPhoneOtp,
    isLoggingOut,
    handleLoginSubmit,
    handleRefreshSession,
    handleLogout,
    sendLoginSms,
    loginWithSmsCode,
    isConfirmingPhoneOtp,
    regName,
    setRegName: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, name: undefined }));
      setRegName(val);
    },
    regEmail,
    setRegEmail: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, email: undefined }));
      setRegEmail(val);
    },
    regMobile,
    setRegMobile: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, phone: undefined }));
      setRegMobile(val);
    },
    regOtp,
    setRegOtp: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, otp: undefined }));
      setRegOtp(val);
    },
    regUsername,
    setRegUsername: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, username: undefined }));
      setRegUsername(val);
    },
    regPassword,
    setRegPassword: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, password: undefined }));
      setRegPassword(val);
    },
    regConfirm,
    setRegConfirm: (val: string) => {
      setRegisterFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
      setRegConfirm(val);
    },
    regSuccess,
    setRegSuccess,
    otpSent,
    handleSendRegisterOtp,
    handleRegisterSubmit,
    resetTarget,
    setResetTarget: (val: string) => {
      setResetFieldErrors((prev) => ({ ...prev, target: undefined }));
      setResetTarget(val);
      setResetCodeSent(false);
      setResetNotice('');
      setResetWait(0);
    },
    resetFieldErrors,
    resetCodeSent,
    resetNotice,
    resetWait,
    handleSendResetCode,
    resetCode,
    setResetCode: (val: string) => {
      setResetFieldErrors((prev) => ({ ...prev, code: undefined }));
      setResetCode(val);
    },
    resetPassword,
    setResetPassword: (val: string) => {
      setResetFieldErrors((prev) => ({ ...prev, password: undefined }));
      setResetPassword(val);
    },
    resetConfirm,
    setResetConfirm: (val: string) => {
      setResetFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
      setResetConfirm(val);
    },
    resetSuccess,
    setResetSuccess,
    handleResetSubmit,
    resetAccounts,
    handleResetAccountPick: submitReset,
    clearResetAccounts: () => setResetAccounts([]),
    challengeToken,
    twoFactorCode,
    setTwoFactorCode,
    isVerifying2fa,
    handleVerify2faSubmit,
    clear2faChallenge: () => {
      setChallengeToken(null);
      setTwoFactorCode('');
    },
    selectionToken,
    loginAccounts,
    isSelectingAccount,
    handleSelectLoginAccount,
    clearAccountSelection: () => {
      setSelectionToken(null);
      setLoginAccounts([]);
    },
  };
}
