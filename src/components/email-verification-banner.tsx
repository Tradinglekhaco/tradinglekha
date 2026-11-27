'use client';

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { MailCheck, AlertTriangle, X, RefreshCw } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { MobileOtpInput } from "@/components/mobile/mobile-otp-input";
import { toast } from "sonner";

export function EmailVerificationBanner({
  email,
  initialVerified = true,
  variant = "banner",
}: {
  email?: string;
  initialVerified?: boolean;
  variant?: "banner" | "card";
}) {
  const [isVerified, setIsVerified] = useState(initialVerified);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!email) return null;
  if (variant === "banner" && isVerified) return null;

  const sendOtp = async () => {
    setIsSending(true);
    setError("");
    try {
      if (!supabase || !isSupabaseConfigured) {
        throw new Error("Email OTP service is currently unavailable. Please try again later.");
      }
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (otpErr) {
        throw new Error(
          otpErr.message || "Unable to send OTP right now (daily email limit may still be active)."
        );
      }
      setOtpSent(true);
      toast.success(`Verification OTP sent to ${email}`);
    } catch (err: any) {
      setError(err?.message || "Unable to send OTP right now. Please try again later.");
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenVerify = () => {
    setIsModalOpen(true);
    setOtpCode("");
    setError("");
    if (!otpSent) {
      sendOtp();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setIsVerifying(true);
    setError("");
    try {
      if (!supabase) throw new Error("Supabase client unavailable.");
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpCode.trim(),
        type: "email",
      });
      if (verifyErr) throw verifyErr;

      const accessToken = data?.session?.access_token;
      if (!accessToken) {
        throw new Error("Verification succeeded, but no session token was returned.");
      }

      const res = await fetch("/api/auth/supabase-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ accessToken, rememberMe: true }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to update verification status");
      }

      setIsVerified(true);
      setIsModalOpen(false);
      toast.success("Email verified successfully!");
    } catch (err: any) {
      setError(err?.message || "Invalid or expired OTP code.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <>
      {variant === "card" ? (
        <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-secondary/35">
          <div className="flex items-center gap-2.5 min-w-0">
            {isVerified ? (
              <MailCheck size={16} className="text-emerald-500 shrink-0" />
            ) : (
              <AlertTriangle size={16} className="text-amber-500 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                {isVerified ? "Email address verified" : "Email verification pending"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {isVerified
                  ? `${email} is confirmed for account recovery & alerts.`
                  : `Verify ${email} to secure your account.`}
              </p>
            </div>
          </div>
          {!isVerified ? (
            <button
              type="button"
              onClick={handleOpenVerify}
              className="px-3.5 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0 self-start sm:self-auto"
            >
              Verify Email
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold shrink-0 self-start sm:self-auto">
              Verified
            </span>
          )}
        </div>
      ) : (
        <div className="w-full bg-amber-500/10 border-b border-amber-500/25 px-3 sm:px-4 md:px-8 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-medium min-w-0">
            <AlertTriangle size={14} className="shrink-0 text-amber-500" />
            <span className="sm:hidden truncate">Email not verified</span>
            <span className="hidden sm:inline truncate">
              Your email (<span className="font-semibold">{email}</span>) is not verified yet. Verify to secure your account.
            </span>
          </div>
          <button
            type="button"
            onClick={handleOpenVerify}
            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] transition-colors cursor-pointer shrink-0"
          >
            Verify
          </button>
        </div>
      )}

      {isModalOpen && mounted && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 backdrop-blur-md p-4 animate-in fade-in duration-150"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MailCheck size={18} className="text-emerald-500" />
                <h3 className="text-base font-bold text-foreground">Verify Your Email</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              {otpSent
                ? `Enter the 6-digit verification code sent to ${email}.`
                : `Sending a 6-digit verification code to ${email}...`}
            </p>

            {isSending ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <RefreshCw size={16} className="animate-spin text-emerald-500" />
                <span>Sending OTP...</span>
              </div>
            ) : otpSent ? (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <MobileOtpInput
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val);
                    if (error) setError("");
                  }}
                  onComplete={(code) => {
                    if (!isVerifying && code.length === 6) {
                      handleVerifyOtp({ preventDefault: () => {} } as any);
                    }
                  }}
                  hasError={Boolean(error)}
                  disabled={isVerifying}
                />

                {error && <div className="text-xs text-red-500 text-center">{error}</div>}

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={sendOtp}
                    disabled={isSending}
                    className="text-xs text-primary hover:underline cursor-pointer"
                  >
                    Resend code
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isVerifying ? "Verifying..." : "Confirm Code"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                {error && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-600 dark:text-amber-300">
                    {error}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-secondary text-xs font-semibold text-foreground cursor-pointer"
                  >
                    Verify Later
                  </button>
                  <button
                    type="button"
                    onClick={sendOtp}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
