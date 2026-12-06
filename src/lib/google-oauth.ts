export function getGoogleOAuthConfig(requestUrl: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth is not configured");
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(requestUrl).origin;

  return {
    clientId,
    clientSecret,
    baseUrl,
    redirectUri: new URL("/api/auth/google/callback", baseUrl).toString(),
  };
}
