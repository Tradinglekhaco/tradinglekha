CREATE TABLE "email_otp_challenges" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "email" VARCHAR(255) NOT NULL,
    "purpose" VARCHAR(30) NOT NULL,
    "code_hash" VARCHAR(64) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "email_otp_challenges_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_otp_challenges_email_purpose_key"
ON "email_otp_challenges"("email", "purpose");

CREATE INDEX "email_otp_challenges_expires_at_idx"
ON "email_otp_challenges"("expires_at");
