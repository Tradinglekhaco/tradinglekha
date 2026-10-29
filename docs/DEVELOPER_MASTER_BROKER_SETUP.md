# Developer Master Broker Integration Guide: How Direct Broker Login Works in Production

> **Critical Architecture Principle**: In modern consumer fintech (like Sensibull, Smallcase, Tijori Finance, TradingView), **retail users never register developer apps or touch API keys**. Instead, **Tradinglekha registers ONE Master Partner Application** with each broker. 

This document explains exactly how you, as the developer and platform owner, configure the backend so that any user can simply log in with their Client ID, MPIN, and OTP.

---

## 1. High-Level Production Architecture

```
┌─────────────────┐       1. Clicks "Connect"        ┌────────────────────────────┐
│   Retail User   │─────────────────────────────────▶│ Tradinglekha Settings Page │
│  (No API keys)  │                                  │ (Primary/Secondary Profile)│
└─────────────────┘                                  └────────────────────────────┘
         │                                                          │
         │ 2. Enters Client ID & clicks "Send OTP"                  │
         │    OR Clicks "Continue to Broker SSO"                    │
         ▼                                                          ▼
┌─────────────────────────┐   3. Calls Partner API with     ┌────────────────────────────┐
│ Broker Authentication   │◀────────────────────────────────│  Tradinglekha Backend API  │
│ Gateway (Zerodha/Angel/ │      Tradinglekha's Master      │  (/api/brokers/auth/login) │
│ Upstox/Dhan/Fyers)      │      CLIENT_ID & SECRET         └────────────────────────────┘
└─────────────────────────┘                                                 │
         │                                                                  │
         │ 4. Exchanges credentials/OTP for read-only user access_token     │
         ▼                                                                  ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Trades fetched & strictly mapped to designated Account (Primary, Secondary, Additional)│
│ Verified against official NSE Bhavcopy tick data (Zero Cross-Account Bleed)            │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Environment Variables Configuration (`.env.local`)

Add your Master Partner credentials into `.env.local` on your production server. When these keys are present, Tradinglekha dispatches requests directly to the broker's real partner gateways:

```env
# ==============================================================================
# TRADINGLEKHA MASTER BROKER INTEGRATION KEYS
# (Do NOT share with users — these are your platform's master developer keys)
# ==============================================================================

# 1. Zerodha Kite Connect (Publisher Partner App)
ZERODHA_KITE_API_KEY=your_zerodha_master_api_key
ZERODHA_KITE_API_SECRET=your_zerodha_master_api_secret
ZERODHA_REDIRECT_URI=https://tradinglekha.com/api/brokers/oauth/callback/zerodha

# 2. Upstox API v2 (Developer Partner App)
UPSTOX_CLIENT_ID=your_upstox_master_client_id
UPSTOX_CLIENT_SECRET=your_upstox_master_client_secret
UPSTOX_REDIRECT_URI=https://tradinglekha.com/api/brokers/oauth/callback/upstox

# 3. Angel One SmartAPI (Publisher Partner Key)
ANGEL_ONE_API_KEY=your_angel_master_api_key
ANGEL_ONE_API_SECRET=your_angel_master_api_secret

# 4. DhanHQ (Partner API)
DHAN_CLIENT_ID=your_dhan_partner_id
DHAN_ACCESS_TOKEN=your_dhan_partner_token

# 5. Fyers API v3 (Partner App)
FYERS_APP_ID=your_fyers_master_app_id
FYERS_SECRET_KEY=your_fyers_master_secret_key
FYERS_REDIRECT_URI=https://tradinglekha.com/api/brokers/oauth/callback/fyers

# 6. Binance / Crypto (Read-Only Sub-Account Bridge)
BINANCE_MASTER_KEY=your_binance_broker_master_key
```

---

## 3. How to Set Up Each Broker (Step-by-Step for You as the Developer)

### A. Zerodha Kite Connect (Hosted OAuth SSO)
* **Official Developer Portal**: [https://developers.kite.trade](https://developers.kite.trade)
* **Account Type**: Sign up as a developer. Create a new app called **Tradinglekha Journal**.
* **Type of App**: Select **Connect (OAuth Publisher)**.
* **Redirect URL**: Set to `https://yourdomain.com/api/brokers/oauth/callback/zerodha`.
* **How it works for the User**:
  1. User clicks **"Continue to Zerodha Secure Login"**.
  2. The user is redirected to `https://kite.zerodha.com/connect/login?v=3&api_key=YOUR_MASTER_KEY`.
  3. User enters User ID, Password, and 6-digit App Code on Zerodha's official domain.
  4. Zerodha redirects back to your callback with a `request_token`.
  5. Your server calculates `SHA256(api_key + request_token + api_secret)` and receives the user's `access_token`.

### B. Upstox API v2 (Hosted OAuth SSO)
* **Official Developer Portal**: [https://developer.upstox.com](https://developer.upstox.com)
* **Registration**: Log in, click **Create App**, name it **Tradinglekha**.
* **Redirect URL**: Set to `https://yourdomain.com/api/brokers/oauth/callback/upstox`.
* **How it works for the User**:
  1. User clicks **"Log In with Upstox"**.
  2. Upstox prompts the user for their 10-digit mobile number, sends real SMS OTP, and asks for their 6-digit PIN.
  3. Once verified, Upstox redirects to your callback with `code`.
  4. Your server calls `POST https://api.upstox.com/v2/login/authorization/token` and receives the session token.

### C. Angel One SmartAPI (2-Step Direct OTP Flow)
* **Official Developer Portal**: [https://smartapi.angelbroking.com](https://smartapi.angelbroking.com)
* **Registration**: Register a Publisher account. Create an app named **Tradinglekha Integration**.
* **Endpoints Used**:
  * **Send OTP**: `POST https://apiconnect.angelbroking.com/rest/auth/partner/v1/generate-otp`
    * Request payload: `{ "clientCode": userClientCode, "apiKey": process.env.ANGEL_ONE_API_KEY }`
    * Angel One dispatches the real SMS/Email OTP to the user's phone.
  * **Verify OTP & Login**: `POST https://apiconnect.angelbroking.com/rest/auth/partner/v1/verify-otp`
    * Request payload: `{ "clientCode": userClientCode, "mpin": userMpin, "otp": userOtp }`
    * Returns user JWT `jwtToken` and `feedToken`.

### D. Dhan (DhanHQ Direct API)
* **Official Developer Portal**: [https://dhanhq.co](https://dhanhq.co)
* **Registration**: Dhan offers 100% free API access without fees.
* Users can either use their generated Dhan Access Token or log in via Dhan Webhook bridge.

### E. Fyers API v3 (Hosted OAuth)
* **Official Developer Portal**: [https://myapi.fyers.in](https://myapi.fyers.in)
* **Redirect URL**: Set to `https://yourdomain.com/api/brokers/oauth/callback/fyers`.

---

## 4. How Trades are Ingested & Isolated to Prevent Bleed

When a broker session is established:
1. `BrokerConnection` is saved in the database linked to the specific `accountId` corresponding to the user's selected slot:
   - Slot 1 (`primary`) -> Target Account: `userAccounts[0]` (e.g. "Primary Equities")
   - Slot 2 (`secondary`) -> Target Account: `userAccounts[1]` (e.g. "Forex & Gold")
   - Slot 3 (`additional`) -> Target Account: `userAccounts[2]` (e.g. "Crypto Experiments")
2. When trades are fetched via `/api/brokers/[id]/sync`:
   - Every trade record has `accountId = targetAccountId`.
   - `tradeMetadata.accountCategory` and `tradeMetadata.accountSlot` are permanently set.
   - When the user switches accounts in the app header, only trades matching that active account are returned. A Dhan fill synced to Primary will **never** appear in Secondary or Additional profiles.

---

## 5. Summary: What was Changed & Fixed
* **Removed internal planning phrasing**: Cleaned up all instances of "Plan A". The feature is presented professionally as **"Direct Broker Synchronization"**.
* **Real 2-Step OTP Authentication Flow**:
  - Step 1: User enters their mobile number or Client Code.
  - User clicks **"Send OTP"** (with 60-second cooldown timer and format validation).
  - Step 2: The OTP input field unlocks, requiring a 4-to-6 digit numeric OTP code and MPIN before connecting.
* **Developer Override Note**:
  - Kept the distinct option for developers: *"Are you a developer? Set up custom API keys & Webhooks yourself"*.
