import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { buildOtpEmailHtml } from "@/lib/email-templates";

export type EmailOtpPurpose = "login" | "signup" | "reset_password" | "verify_email";

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const OTP_EMAIL_CONTENT: Record<EmailOtpPurpose, { subject: string; description: string }> = {
  login: {
    subject: "Your Tradinglekha sign-in code",
    description: "Use this code to sign in to Tradinglekha.",
  },
  signup: {
    subject: "Verify your Tradinglekha account",
    description: "Use this code to verify your email and create your Tradinglekha account.",
  },
  reset_password: {
    subject: "Reset your Tradinglekha password",
    description: "Use this code to reset your Tradinglekha password.",
  },
  verify_email: {
    subject: "Verify your Tradinglekha email",
    description: "Use this code to verify your Tradinglekha email address.",
  },
};

export class InvalidEmailOtpError extends Error {}

export class EmailOtpCooldownError extends Error {
  constructor(public readonly retryAfterSeconds: number) {
    super("Please wait before requesting another code.");
  }
}

function hashOtp(email: string, purpose: EmailOtpPurpose, code: string): string {
  const secret = process.env.EMAIL_OTP_SECRET || process.env.JWT_SECRET_KEY || process.env.BREVO_API_KEY;
  if (!secret) {
    throw new Error("Configure EMAIL_OTP_SECRET, JWT_SECRET_KEY, or BREVO_API_KEY to protect OTP codes.");
  }
  return createHmac("sha256", secret).update(`${email}:${purpose}:${code}`).digest("hex");
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function sendEmailOtp(params: {
  email: string;
  purpose: EmailOtpPurpose;
  fullName?: string | null;
}): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    throw new Error("Configure BREVO_API_KEY and BREVO_SENDER_EMAIL to send OTP emails.");
  }

  const email = params.email.trim().toLowerCase();
  const now = new Date();
  const key = { email_purpose: { email, purpose: params.purpose } };
  const existing = await prisma.emailOtpChallenge.findUnique({ where: key });
  if (existing) {
    const remaining = OTP_RESEND_COOLDOWN_MS - (now.getTime() - existing.createdAt.getTime());
    if (remaining > 0) {
      throw new EmailOtpCooldownError(Math.ceil(remaining / 1000));
    }
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  await prisma.emailOtpChallenge.upsert({
    where: key,
    create: {
      email,
      purpose: params.purpose,
      codeHash: hashOtp(email, params.purpose, code),
      attempts: 0,
      createdAt: now,
      expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
    },
    update: {
      codeHash: hashOtp(email, params.purpose, code),
      attempts: 0,
      createdAt: now,
      expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
    },
  });

  const name = params.fullName?.trim() || email.split("@")[0];
  const content = OTP_EMAIL_CONTENT[params.purpose];
  const templateIdRaw = process.env.BREVO_OTP_TEMPLATE_ID;
  const templateId = templateIdRaw ? Number(templateIdRaw) : NaN;
  const useTemplateId = Number.isInteger(templateId) && templateId > 0;

  const htmlContent = buildOtpEmailHtml({
    subject: content.subject,
    description: content.description,
    code,
  });

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(
      useTemplateId
        ? {
            sender: {
              name: process.env.BREVO_SENDER_NAME || "Trading Lekha",
              email: senderEmail,
            },
            to: [{ email, name }],
            templateId,
            params: { OTP: code },
          }
        : {
            sender: {
              name: process.env.BREVO_SENDER_NAME || "Trading Lekha",
              email: senderEmail,
            },
            to: [{ email, name }],
            subject: content.subject,
            textContent: `Hi ${name},\n\n${content.description}\n\nYour code is ${code}. It expires in 10 minutes. Do not share it with anyone.`,
            htmlContent,
          }
    ),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Brevo rejected the OTP email with HTTP ${response.status}.`);
  }
}

export async function consumeEmailOtp(
  rawEmail: string,
  purpose: EmailOtpPurpose,
  code: string
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^\d{6}$/.test(code)) {
    throw new InvalidEmailOtpError("Enter the 6-digit code sent to your email.");
  }

  const challenge = await prisma.emailOtpChallenge.findUnique({
    where: { email_purpose: { email, purpose } },
  });
  const now = new Date();
  if (!challenge || challenge.expiresAt <= now || challenge.attempts >= OTP_MAX_ATTEMPTS) {
    if (challenge && challenge.expiresAt <= now) {
      await prisma.emailOtpChallenge.deleteMany({ where: { id: challenge.id } });
    }
    throw new InvalidEmailOtpError("That code is invalid or expired. Request a new one.");
  }

  const storedHash = Buffer.from(challenge.codeHash, "hex");
  const submittedHash = Buffer.from(hashOtp(email, purpose, code), "hex");
  if (
    storedHash.length !== submittedHash.length ||
    !timingSafeEqual(storedHash, submittedHash)
  ) {
    await prisma.emailOtpChallenge.updateMany({
      where: { id: challenge.id, attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    throw new InvalidEmailOtpError("That code is invalid or expired. Request a new one.");
  }

  const deleted = await prisma.emailOtpChallenge.deleteMany({
    where: {
      id: challenge.id,
      codeHash: challenge.codeHash,
      attempts: { lt: OTP_MAX_ATTEMPTS },
      expiresAt: { gt: now },
    },
  });
  if (deleted.count !== 1) {
    throw new InvalidEmailOtpError("That code is invalid or expired. Request a new one.");
  }
}
