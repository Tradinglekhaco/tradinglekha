'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, EyeOff, Eye, LogIn, UserPlus, User, KeyRound, ArrowRight, RefreshCw } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Logo } from "@/components/logo";
import { motion, AnimatePresence } from 'framer-motion';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { resetAllClientCaches, setCacheUserId } from '@/lib/client-cache';
import { toast } from 'sonner';
import { MobileOtpInput } from "@/components/mobile/mobile-otp-input";
import { playSound } from "@/lib/sound";
import { LegalDrawer } from "@/components/legal-drawer";
import { markManualLoginWelcome } from "@/components/welcome-splash";

export default function AuthPage({ defaultMode = 'login' }: { defaultMode?: 'login' | 'signup' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  
  const [email, setEmail] = useState('');
  const [resolvedOtpEmail, setResolvedOtpEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [useOtpLogin, setUseOtpLogin] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<"terms" | "refund">("terms");
  
  // OTP state via Supabase (required for custom email/password Login and Signup, with graceful fallback)
  const [otpSent, setOtpSent] = useState(false);
  const [otpUnavailable, setOtpUnavailable] = useState(false);
  const [otpUnavailableReason, setOtpUnavailableReason] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isOtpSuccess, setIsOtpSuccess] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCountdown]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState<'none' | 'email' | 'verify'>('none');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const generateStrongPassword = () => {
    const uppers = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lowers = "abcdefghijklmnopqrstuvwxyz";
    const numbers = "0123456789";
    const specials = "!@#$%^&*_-+=";
    const all = uppers + lowers + numbers + specials;
    
    let pass = "";
    pass += uppers[Math.floor(Math.random() * uppers.length)];
    pass += lowers[Math.floor(Math.random() * lowers.length)];
    pass += numbers[Math.floor(Math.random() * numbers.length)];
    pass += specials[Math.floor(Math.random() * specials.length)];
    
    for (let i = 0; i < 12; i++) {
      pass += all[Math.floor(Math.random() * all.length)];
    }
    
    pass = pass.split('').sort(() => 0.5 - Math.random()).join('');
    setPassword(pass);
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setOtpUnavailable(false);
    setOtpUnavailableReason('');

    const normalizedInput = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const cleanUsername = username.trim().toLowerCase().replace(/^@+/, "");

    if (mode === 'signup') {
      if (!emailRegex.test(normalizedInput)) {
        setError('Please enter a valid email address.');
        setIsLoading(false);
        return;
      }
      if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        setError('Username must be 3–24 characters (lowercase letters, numbers, underscores).');
        setIsLoading(false);
        return;
      }
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        setIsLoading(false);
        return;
      }
      if (!agreeTerms) {
        setError('You must agree to the Terms of Service and Privacy Policy to create an account.');
        setIsLoading(false);
        return;
      }
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
      if (!passwordRegex.test(password)) {
        setError('Password must be at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
        setIsLoading(false);
        return;
      }
    } else {
      const loginId = normalizedInput.replace(/^@+/, "");
      if (!emailRegex.test(normalizedInput) && !/^[a-z0-9_]{3,24}$/.test(loginId)) {
        setError('Please enter a valid email address or @username.');
        setIsLoading(false);
        return;
      }
    }

    try {
      // Direct login without OTP when "Login using OTP" toggle is off
      if (mode === 'login' && !useOtpLogin) {
        resetAllClientCaches();
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalizedInput,
            password,
            rememberMe,
            emailVerified: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Invalid credentials');
        }
        if (data.userId) {
          setCacheUserId(data.userId);
        }
        playSound('success_save');
        markManualLoginWelcome();
        window.location.assign('/dashboard');
        return;
      }

      // 1. Validate credentials/account (login) or create account (signup) without issuing session yet
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = mode === 'login'
        ? { email: normalizedInput, rememberMe, verifyOnly: true, otpOnly: true }
        : { email: normalizedInput, username: cleanUsername, password, fullName: fullName.trim(), verifyOnly: true };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      const otpTargetEmail = (data.resolvedEmail || normalizedInput).trim().toLowerCase();
      setResolvedOtpEmail(otpTargetEmail);

      // 2. Send 6-digit OTP via Supabase + Brevo SMTP
      if (supabase && isSupabaseConfigured) {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: otpTargetEmail,
          options: {
            shouldCreateUser: true,
            data: mode === 'signup' ? { full_name: fullName.trim(), username: cleanUsername } : undefined,
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (otpErr) {
          // Daily Brevo quota (300/day) or SMTP failure: let user skip and verify later
          setOtpUnavailable(true);
          setOtpUnavailableReason(
            otpErr.message || 'Unable to send OTP email right now (daily email limit may be reached).'
          );
          return;
        }

        setOtpSent(true);
        setResendCountdown(30);
        playSound('click');
        toast.success(`Verification OTP sent to ${otpTargetEmail}!`);
      } else {
        setOtpUnavailable(true);
        setOtpUnavailableReason('OTP email service is temporarily unavailable.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback when OTP email cannot be sent (e.g. Brevo 300/day quota exhausted)
  const handleSkipOtpAndContinue = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      const normalizedEmail = (resolvedOtpEmail || email).trim().toLowerCase();
      resetAllClientCaches();

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          rememberMe,
          emailVerified: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to sign in');
      }
      if (data.userId) {
        setCacheUserId(data.userId);
      }
      playSound('success_save');
      markManualLoginWelcome();
      window.location.assign(mode === 'signup' ? '/onboarding/congrats' : '/dashboard');
    } catch (err: any) {
      setError(err.message || 'Unable to complete sign in');
      setIsLoading(false);
    }
  };

  // Google OAuth via Supabase
  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setError('');
    try {
      if (supabase && isSupabaseConfigured) {
        resetAllClientCaches();
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            },
          },
        });
        if (error) throw error;
      } else {
        setError('Supabase is connected to Postgres, but NEXT_PUBLIC_SUPABASE_ANON_KEY needs to be added in .env to initiate Google OAuth.');
      }
    } catch (err: any) {
      setError(err.message || 'Google authentication failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Supabase Email OTP: Send 6-digit verification code (required for both Login & Signup)
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!agreeTerms) {
        setError('You must agree to the Terms of Service and Cancellation Policy to create an account.');
        return;
      }
    }

    setIsSendingOtp(true);
    setError('');
    try {
      if (supabase && isSupabaseConfigured) {
        const { error } = await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: {
            shouldCreateUser: mode === 'signup',
            data: mode === 'signup' ? { full_name: fullName.trim() } : undefined,
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) {
          if (error.message?.toLowerCase().includes('signups not allowed')) {
            throw new Error('No account found for this email. Please switch to Sign Up to create one.');
          }
          throw error;
        }
        setOtpSent(true);
        setResendCountdown(30);
        playSound("click");
        toast.success(`Verification OTP sent to ${normalizedEmail}!`);
      } else {
        setError('Please set NEXT_PUBLIC_SUPABASE_ANON_KEY in .env to send OTP emails through Supabase.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP email');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Supabase Email OTP: Verify 6-digit code
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = (resolvedOtpEmail || email).trim().toLowerCase();
    if (!otpCode.trim()) {
      setError('Please enter the 6-digit OTP code sent to your email.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      if (supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: normalizedEmail,
          token: otpCode.trim(),
          type: 'email',
        });
        if (error) throw error;

        const accessToken = data?.session?.access_token;
        if (!accessToken) {
          throw new Error('Verification succeeded, but no session token was returned. Please try again.');
        }

        // Purge any previous account's client caches before binding the new session
        resetAllClientCaches();

        // Synchronize with database and set verified session cookie
        const res = await fetch('/api/auth/supabase-sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            accessToken,
            fullName: mode === 'signup' ? fullName.trim() : undefined,
            rememberMe,
          }),
        });
        const syncData = await res.json();
        if (!res.ok) {
          throw new Error(syncData.error || 'Failed to finalize session');
        }
        if (syncData.userId) {
          setCacheUserId(syncData.userId);
        }

        playSound("success_save");
        setIsOtpSuccess(true);
        markManualLoginWelcome();
        window.location.assign(syncData.redirectTo || (mode === 'signup' ? '/onboarding/congrats' : '/dashboard'));
      }
    } catch (err: any) {
      playSound("error");
      setError(err.message || 'Invalid or expired OTP code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      const normalizedInput = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const loginId = normalizedInput.replace(/^@+/, "");
      if (!emailRegex.test(normalizedInput) && !/^[a-z0-9_]{3,24}$/.test(loginId)) {
        throw new Error('Please enter a valid email address or @username.');
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedInput, verifyOnly: true, otpOnly: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No account found with this email or @username.');
      }

      const targetEmail = (data.resolvedEmail || normalizedInput).trim().toLowerCase();
      setResolvedOtpEmail(targetEmail);

      if (!supabase || !isSupabaseConfigured) {
        throw new Error('OTP email service is temporarily unavailable.');
      }

      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: targetEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (otpErr) {
        throw new Error(otpErr.message || 'Unable to send password reset OTP right now.');
      }

      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setResendCountdown(30);
      setForgotMode('verify');
      playSound('click');
      toast.success(`Password reset OTP sent to ${targetEmail}!`);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      const targetEmail = (resolvedOtpEmail || email).trim().toLowerCase();
      if (!otpCode.trim() || otpCode.trim().length < 6) {
        throw new Error('Please enter the 6-digit OTP code sent to your email.');
      }
      const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
      if (!passwordRegex.test(newPassword)) {
        throw new Error('Password must be at least 8 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('Passwords do not match.');
      }
      if (!supabase) {
        throw new Error('Authentication service unavailable.');
      }

      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: targetEmail,
        token: otpCode.trim(),
        type: 'email',
      });
      if (verifyErr) throw verifyErr;

      const accessToken = data?.session?.access_token;
      if (!accessToken) {
        throw new Error('OTP verified, but no session token was returned. Please try again.');
      }

      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ accessToken, newPassword }),
      });
      const resetData = await res.json();
      if (!res.ok) {
        throw new Error(resetData.error || 'Failed to reset password');
      }

      playSound('success_save');
      toast.success('Password updated! You can now sign in with your new password.');
      setForgotMode('none');
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
    } catch (err: any) {
      playSound('error');
      setError(err.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    window.history.replaceState(null, '', `/auth/${mode}`);
  }, [mode]);

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden bg-gradient-to-b from-sky-100 to-sky-50 dark:from-[#081428] dark:to-[#040914]">
      {/* In-Place Slide-Out Legal Panel */}
      <LegalDrawer 
        isOpen={legalOpen} 
        onClose={() => setLegalOpen(false)} 
        initialTab={legalTab} 
        onAccept={() => setAgreeTerms(true)} 
      />
      
      {/* Background Decor */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[120%] h-[120%] rounded-full border border-white/20 dark:border-white/5 opacity-50" />
        <div className="absolute top-[10%] left-[10%] w-[80%] h-[80%] rounded-full border border-white/30 dark:border-white/5 opacity-50" />
        <div className="absolute top-[30%] left-[30%] w-[40%] h-[40%] rounded-full border border-white/40 dark:border-white/5 opacity-50" />
      </div>

      {/* Top Left Logo */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/" className="flex-shrink-0 transition-opacity hover:opacity-90 block scale-[1.35] origin-left ml-1 w-max">
          <Logo className="h-7 md:h-9 w-auto" />
        </Link>
      </div>

      {/* Theme Toggle in top right */}
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Card */}
      <div 
        className="relative z-10 w-full max-w-[420px] bg-card/75 dark:bg-zinc-900/75 backdrop-blur-2xl p-8 rounded-[2.5rem] border border-white/50 dark:border-white/10 shadow-[0_8px_40px_rgb(0,0,0,0.04)] dark:shadow-none flex flex-col items-center"
      >
        
        {/* Top Icon */}
        <div className="w-14 h-14 bg-card dark:bg-zinc-800 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-700 flex items-center justify-center mb-6">
          {mode === 'login' ? (
            <LogIn className="w-6 h-6 text-foreground dark:text-zinc-200" />
          ) : (
            <UserPlus className="w-6 h-6 text-foreground dark:text-zinc-200" />
          )}
        </div>

        <h1 className="text-2xl font-semibold text-foreground mb-2 text-center">
          {forgotMode !== 'none'
            ? 'Reset your password'
            : otpSent
              ? 'Enter Verification Code'
              : (mode === 'login' ? 'Sign in with email' : 'Create an account')}
        </h1>
        <p className="text-sm text-muted-foreground text-center mb-6 max-w-[280px]">
          {forgotMode === 'email'
            ? 'Enter your email or @username to receive a 6-digit reset OTP.'
            : forgotMode === 'verify'
              ? `Enter the 6-digit OTP sent to ${resolvedOtpEmail || email.trim().toLowerCase()} and your new password.`
              : otpSent
                ? `We sent a 6-digit OTP code to ${email.trim().toLowerCase()}`
                : (mode === 'login'
                  ? 'Enter your email to receive a 6-digit login OTP code.'
                  : 'Verify your email with a 6-digit OTP to create your account.')}
        </p>

        {/* Pill Toggle (Login / Signup) */}
        {!otpSent && !otpUnavailable && forgotMode === 'none' && (
          <div className="flex p-1 bg-zinc-200/50 dark:bg-zinc-800/80 rounded-full mb-8 relative w-full max-w-[240px] z-50 pointer-events-auto">
            <div 
              className="flex-1 relative z-10 text-center py-2 text-sm font-medium cursor-pointer transition-colors"
              onClick={() => { setMode('login'); setError(''); setOtpCode(''); setOtpUnavailable(false); }}
              style={{ color: mode === 'login' ? 'var(--fg-active)' : 'var(--fg-muted)' }}
            >
              Log In
            </div>
            <div 
              className="flex-1 relative z-10 text-center py-2 text-sm font-medium cursor-pointer transition-colors"
              onClick={() => { setMode('signup'); setError(''); setOtpCode(''); setOtpUnavailable(false); }}
              style={{ color: mode === 'signup' ? 'var(--fg-active)' : 'var(--fg-muted)' }}
            >
              Sign Up
            </div>
            {/* Animated Background Pill */}
            <motion.div 
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-card dark:bg-zinc-700 rounded-full shadow-sm"
              animate={{ left: mode === 'login' ? '4px' : 'calc(50%)' }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            />
          </div>
        )}

        {/* Custom Email + Password + OTP Verification Flow (with graceful Skip-OTP fallback) */}
        <div className="w-full flex flex-col gap-3 relative z-50 pointer-events-auto">
          {forgotMode === 'email' ? (
            <form onSubmit={handleForgotSendOtp} className="w-full flex flex-col gap-3">
              <div className="relative flex items-center w-full">
                <Mail className="absolute left-4 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  autoComplete="username"
                  placeholder="Email or @username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full h-12 pl-11 pr-4 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                />
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="text-sm text-red-500 text-center w-full py-1">
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 mt-1 bg-foreground text-background dark:bg-white dark:text-black rounded-xl text-sm font-semibold hover:bg-foreground/90 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer shadow-sm flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Sending Reset OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send Reset OTP</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode('none');
                  setError('');
                }}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-1 cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          ) : forgotMode === 'verify' ? (
            <form onSubmit={handleForgotResetPassword} className="w-full flex flex-col gap-3">
              <div className="py-1">
                <MobileOtpInput
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val);
                    if (error) setError('');
                  }}
                  disabled={isLoading}
                />
              </div>

              <div className="relative flex items-center w-full">
                <Lock className="absolute left-4 w-4 h-4 text-muted-foreground" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full h-12 pl-11 pr-11 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-4 text-muted-foreground hover:text-foreground dark:hover:text-zinc-300"
                >
                  {showNewPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              <div className="relative flex items-center w-full">
                <Lock className="absolute left-4 w-4 h-4 text-muted-foreground" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full h-12 pl-11 pr-4 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                />
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="text-sm text-red-500 text-center w-full py-1">
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={isLoading || otpCode.length < 6}
                className="w-full h-12 mt-1 bg-foreground text-background dark:bg-white dark:text-black rounded-xl text-sm font-semibold hover:bg-foreground/90 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer shadow-sm flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <span>Reset Password</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode('email');
                    setError('');
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Change Email
                </button>
                <button
                  type="button"
                  disabled={resendCountdown > 0 || isLoading}
                  onClick={handleForgotSendOtp}
                  className="text-primary hover:underline disabled:opacity-50 font-medium cursor-pointer"
                >
                  {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          ) : otpUnavailable ? (
            <div className="w-full flex flex-col gap-3 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-left">
              <div className="text-sm font-semibold text-foreground">
                Unable to send OTP right now
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {otpUnavailableReason || "Our daily OTP email limit was reached. You can skip verification for now and verify your email later from your dashboard."}
              </p>
              {error && (
                <div className="text-xs text-red-500 font-medium">{error}</div>
              )}
              <button
                type="button"
                onClick={handleSkipOtpAndContinue}
                disabled={isLoading}
                className="w-full h-11 mt-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-60 disabled:pointer-events-none disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing you in...</span>
                  </>
                ) : (
                  <>
                    <span>Skip Verification &amp; Continue</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpUnavailable(false);
                  setError('');
                }}
                className="text-xs text-muted-foreground hover:text-foreground text-center cursor-pointer py-1"
              >
                Back to {mode === 'login' ? 'Log In' : 'Sign Up'}
              </button>
            </div>
          ) : !otpSent ? (
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
              {mode === 'signup' && (
                <>
                  <div className="relative flex items-center w-full">
                    <User className="absolute left-4 w-4 h-4 text-muted-foreground" />
                    <input 
                      type="text" 
                      autoComplete="name"
                      placeholder="Full Name" 
                      value={fullName} 
                      onChange={(e) => setFullName(e.target.value)} 
                      required
                      className="w-full h-12 pl-11 pr-4 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                    />
                  </div>
                  <div className="relative flex items-center w-full">
                    <span className="absolute left-4 text-sm font-bold text-muted-foreground">@</span>
                    <input 
                      type="text" 
                      autoComplete="username"
                      placeholder="Unique username (e.g. vivektrades)" 
                      value={username} 
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24))} 
                      required
                      className="w-full h-12 pl-9 pr-4 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm font-mono outline-none transition-colors placeholder:text-muted-foreground placeholder:font-sans dark:text-white"
                    />
                  </div>
                </>
              )}

              <div className="relative flex items-center w-full">
                <Mail className="absolute left-4 w-4 h-4 text-muted-foreground" />
                <input 
                  type={mode === 'signup' ? "email" : "text"}
                  autoComplete={mode === 'signup' ? "email" : "username"}
                  placeholder={mode === 'signup' ? "Email address" : "Email or @username"} 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required
                  className="w-full h-12 pl-11 pr-4 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                />
              </div>

              {!(mode === 'login' && useOtpLogin) && (
              <div className="w-full flex flex-col gap-1">
                <div className="relative flex items-center w-full">
                  <Lock className="absolute left-4 w-4 h-4 text-muted-foreground" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder="Password" 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    required
                    className="w-full h-12 pl-11 pr-11 bg-secondary/60 dark:bg-zinc-800/60 border-transparent focus:border-border dark:focus:border-zinc-600 focus:bg-card dark:focus:bg-zinc-800 rounded-xl text-sm outline-none transition-colors placeholder:text-muted-foreground dark:text-white"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 text-muted-foreground hover:text-foreground dark:hover:text-zinc-300"
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {mode === 'login' && !useOtpLogin && (
                  <div className="flex w-full justify-end px-1 mt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setForgotMode('email');
                      }}
                      className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {mode === 'signup' && (
                  <div className="flex w-full justify-end px-1 mt-1">
                    <button 
                      type="button" 
                      onClick={generateStrongPassword}
                      className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Suggest strong password
                    </button>
                  </div>
                )}
              </div>
              )}

              <div className="w-full flex flex-wrap items-center justify-between gap-3 px-1 py-1">
                {mode === 'login' ? (
                  <>
                    <div
                      className="flex items-center gap-2.5 cursor-pointer select-none group"
                      onClick={() => setRememberMe(!rememberMe)}
                    >
                      <div
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out ${
                          rememberMe ? 'bg-primary dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <motion.div
                          initial={false}
                          animate={{ x: rememberMe ? 16 : 0 }}
                          transition={{ type: "spring", stiffness: 600, damping: 30 }}
                          className="h-4 w-4 rounded-full bg-white dark:bg-black shadow-sm"
                        />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                        Remember me
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-2.5 cursor-pointer select-none group"
                      onClick={() => setUseOtpLogin(!useOtpLogin)}
                    >
                      <div
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out ${
                          useOtpLogin ? 'bg-primary dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <motion.div
                          initial={false}
                          animate={{ x: useOtpLogin ? 16 : 0 }}
                          transition={{ type: "spring", stiffness: 600, damping: 30 }}
                          className="h-4 w-4 rounded-full bg-white dark:bg-black shadow-sm"
                        />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                        Login using OTP
                      </span>
                    </div>
                  </>
                ) : (
                  <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer select-none py-1">
                    <input
                      type="checkbox"
                      required
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="rounded border-border text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer accent-emerald-500"
                    />
                    <span>
                      I agree to the{" "}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalTab("terms");
                          setLegalOpen(true);
                        }}
                        className="text-foreground underline font-medium hover:text-emerald-500 transition-colors cursor-pointer"
                      >
                        Terms of Service &amp; Privacy Policy
                      </button>
                    </span>
                  </label>
                )}
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="text-sm text-red-500 text-center w-full py-1">
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button 
                type="submit" 
                disabled={isLoading} 
                className="w-full h-12 mt-2 bg-foreground text-background dark:bg-white dark:text-black rounded-xl text-sm font-semibold hover:bg-foreground/90 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer shadow-sm flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>
                      {mode === 'login' && !useOtpLogin
                        ? 'Signing In...'
                        : 'Sending Verification OTP...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'login'
                        ? useOtpLogin
                          ? 'Sign In & Verify OTP'
                          : 'Sign In'
                        : 'Create Account & Verify OTP'}
                    </span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="w-full flex flex-col gap-3">
              <div className="py-2">
                <MobileOtpInput
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val);
                    if (error) setError('');
                  }}
                  onComplete={(code) => {
                    if (!isLoading && code.length === 6) {
                      handleVerifyOtp({ preventDefault: () => {} } as any);
                    }
                  }}
                  hasError={Boolean(error)}
                  isSuccess={isOtpSuccess}
                  disabled={isLoading}
                />
              </div>

              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setError('');
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Change email
                </button>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || resendCountdown > 0}
                  className="text-xs text-primary hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                >
                  {resendCountdown > 0 ? `Resend code (${resendCountdown}s)` : "Resend code"}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="text-sm text-red-500 text-center w-full py-1">
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button 
                type="submit" 
                disabled={isLoading} 
                className="w-full h-12 mt-2 bg-foreground text-background dark:bg-white dark:text-black rounded-xl text-sm font-semibold hover:bg-foreground/90 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isLoading ? 'Verifying OTP...' : (mode === 'login' ? 'Verify & Sign In' : 'Verify & Create Account')}
              </button>
            </form>
          )}
        </div>

        <div className="w-full flex items-center justify-between gap-3 my-6">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-zinc-200 dark:to-zinc-700" />
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Or continue with</span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-zinc-200 dark:to-zinc-700" />
        </div>

        {/* Google Authentication (Facebook & Apple removed) */}
        <div className="w-full">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
            className="w-full h-11 bg-card dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xs hover:bg-muted dark:hover:bg-zinc-700 flex items-center justify-center gap-2.5 transition-all text-sm font-semibold text-foreground cursor-pointer disabled:opacity-50"
            title="Continue with Google account"
          >
            {/* Official Google G icon */}
            <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>
        </div>

        {/* Legal links footer */}
        <div className="mt-8 pt-4 border-t border-border/40 w-full text-center text-xs text-muted-foreground flex flex-wrap items-center justify-center gap-3">
          <Link href="/terms" className="hover:text-foreground underline">Terms</Link>
          <span>•</span>
          <Link href="/privacy" className="hover:text-foreground underline">Privacy</Link>
          <span>•</span>
          <Link href="/contact" className="hover:text-foreground underline">Contact</Link>
        </div>

        {/* Global style overrides for the tab text color */}
        <style jsx>{`
          div[style*="--fg-active"] {
            color: #000;
          }
          div[style*="--fg-muted"] {
            color: #71717a;
          }
          :global(.dark) div[style*="--fg-active"] {
            color: #fff;
          }
          :global(.dark) div[style*="--fg-muted"] {
            color: #a1a1aa;
          }
        `}</style>
      </div>
    </div>
  );
}
