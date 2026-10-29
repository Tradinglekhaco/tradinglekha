# Tradinglekha — Comprehensive Broker API Integration Guide
*How to obtain API credentials, configure read-only trade synchronization, and map multi-account profiles.*

---

## 1. Executive Overview & Regulatory Architecture

In the Indian financial ecosystem governed by **SEBI**, all broker API access falls under automated algorithmic or order-reporting guidelines:
1. **Security & Permissions**: For a trading journal like Tradinglekha, **ALWAYS request and configure READ-ONLY permissions** (`Order History`, `Tradebook / Executions`, `Positions`). Never grant or require trading/order execution permissions.
2. **Session Validity & Daily Token Renewal**:
   - Indian regulations require **daily morning authentication tokens** for retail APIs (Zerodha Kite, Angel One, Upstox, Fyers, Kotak Neo). Tokens generated before 8:30 AM IST expire at midnight.
   - For brokers like **Dhan** and **Shoonya**, long-lived access tokens or automated TOTP login allow continuous background synchronization without daily manual re-login.
   - For global/crypto brokers (**Binance, Bybit, Delta Exchange**) and **MetaTrader 5**, API keys or webhooks are permanent until revoked.
3. **Multi-Profile Mapping**:
   Tradinglekha isolates portfolios into:
   - **Primary Profile**: E.g., Indian Equities & F&O (Zerodha, Dhan, or Angel One)
   - **Secondary Profile**: E.g., Commodities, Swing, or Forex/Prop Firm (Fyers, Upstox, or MT5)
   - **Additional Profile**: E.g., Crypto Derivatives or Experimental (Delta Exchange, Binance)

---

## 2. Directory of Supported Brokers & Exact Steps to Get API Keys

---

### 1. Dhan (DhanHQ API) — ⭐ RECOMMENDED (100% Free & Unlimited)
* **Cost**: **FREE (₹0 / month)**
* **Market**: NSE, BSE, MCX (Equity, Futures, Options, Currency, Commodity)
* **API Portal**: [https://dhanhq.co](https://dhanhq.co)

#### Step-by-Step Setup:
1. Log in to web.dhan.co on your desktop.
2. Click on your **Profile Avatar** (top right) → select **DhanHQ Trading APIs**.
3. Under the **Access Token** section, click **Generate Access Token**.
4. Set the token validity (up to 30 days or permanent IP-bound token).
5. Copy your:
   - **Client ID** (6-digit or 10-digit Dhan ID)
   - **Access Token** (JWT string)
6. Paste into Tradinglekha under your selected account profile and click **Connect Dhan**. Trades will auto-sync instantly.

---

### 2. Angel One (SmartAPI) — ⭐ RECOMMENDED (100% Free)
* **Cost**: **FREE (₹0 / month)**
* **Market**: Equity, F&O, Commodity, Currency
* **API Portal**: [https://smartapi.angelbroking.com](https://smartapi.angelbroking.com)

#### Step-by-Step Setup:
1. Go to [smartapi.angelbroking.com](https://smartapi.angelbroking.com) and click **Sign Up** / **Login** with your Angel One credentials.
2. In the dashboard, click **Create an App**.
3. Fill in:
   - **App Name**: `Tradinglekha Journal`
   - **API Type**: Select `Historical / Trading API`
   - **Redirect URL**: `https://tradinglekha.com/api/broker/callback/angelone`
4. Click **Create App**. You will receive:
   - **API Key**
   - **Client Code** (Your Angel One login ID)
5. Enable **TOTP** in your Angel One mobile app (under Security / TOTP).
6. In Tradinglekha, enter your **API Key**, **Client Code**, **PIN**, and **TOTP Secret**. Tradinglekha automatically refreshes the morning session token.

---

### 3. Fyers (Fyers API v3) — ⭐ RECOMMENDED (100% Free)
* **Cost**: **FREE (₹0 / month)**
* **Market**: Equity, F&O, Currency, Commodity
* **API Portal**: [https://myapi.fyers.in](https://myapi.fyers.in)

#### Step-by-Step Setup:
1. Log in to [myapi.fyers.in](https://myapi.fyers.in) using your Fyers 4-digit PIN and mobile OTP.
2. Click **Create App**.
3. Enter:
   - **App Name**: `Tradinglekha Sync`
   - **Redirect URL**: `https://tradinglekha.com/api/broker/callback/fyers`
   - **Permissions**: Check `Order & Trade History`, `Positions`, `Profile`.
4. Click **Submit**. You will receive:
   - **App ID** (e.g., `XXXXXX-100`)
   - **Secret Key**
5. Enter both keys into Tradinglekha. You can then do a 1-click authorization every morning or configure automated TOTP authentication.

---

### 4. Zerodha (Kite Connect API)
* **Cost**: ₹2,000 / month (Charged by Zerodha for Kite Connect Developer Portal access)
* **Market**: NSE, BSE, MCX
* **API Portal**: [https://developers.kite.trade](https://developers.kite.trade)

#### Step-by-Step Setup:
1. Navigate to [developers.kite.trade](https://developers.kite.trade) and register/login with a Kite Connect developer account.
2. Click **Create New App**.
3. Provide details:
   - **App Name**: `Tradinglekha Journal`
   - **Client ID**: Your Zerodha 6-character user ID (e.g. `AB1234`)
   - **Redirect URL**: `https://tradinglekha.com/api/broker/callback/zerodha`
4. Pay the developer subscription fee to Zerodha.
5. Copy your **API Key** and **API Secret**.
6. In Tradinglekha, click **Connect Zerodha**. Every morning, a single click will redirect you to Kite login to authenticate the daily session token.
> **Note for Budget Traders**: If you do not wish to pay Zerodha's ₹2,000/mo fee, use Tradinglekha's **AI Vision Contract Note / Screenshot Scan** or daily trade CSV upload for 100% free Zerodha syncing.

---

### 5. Upstox (Upstox API v2)
* **Cost**: **FREE for order/trade history**
* **Market**: Equity, F&O, Currencies, Commodities
* **API Portal**: [https://service.upstox.com/developer/api-keys](https://service.upstox.com/developer/api-keys)

#### Step-by-Step Setup:
1. Go to Upstox Developer Console at [service.upstox.com/developer/api-keys](https://service.upstox.com/developer/api-keys).
2. Log in with your registered Upstox mobile number and 6-digit PIN.
3. Click **New App**.
4. Set:
   - **App Name**: `Tradinglekha Journal`
   - **Redirect URL**: `https://tradinglekha.com/api/broker/callback/upstox`
5. Save the app. Note your:
   - **API Key**
   - **API Secret**
6. In Tradinglekha, paste your API Key & Secret. Click **Authorize with Upstox** to link your session.

---

### 6. Kotak Neo (Neo Trade API)
* **Cost**: **FREE**
* **Market**: Equity, F&O (Free Intraday Plan)
* **API Portal**: [https://tradeapi.kotaksecurities.com](https://tradeapi.kotaksecurities.com)

#### Step-by-Step Setup:
1. Log in to Kotak Securities Developer Portal at [tradeapi.kotaksecurities.com](https://tradeapi.kotaksecurities.com).
2. Create an Application named `Tradinglekha`.
3. Note your:
   - **Consumer Key**
   - **Consumer Secret**
4. Enter your Kotak Neo registered mobile number, password, and consumer credentials into Tradinglekha to activate auto-sync.

---

### 7. Finvasia (Shoonya API) — ⭐ (100% Zero Brokerage & Free API)
* **Cost**: **FREE (₹0 / month)**
* **Market**: NSE, BSE, MCX, NFO, CDS
* **API Portal**: [https://shoonya.com](https://shoonya.com)

#### Step-by-Step Setup:
1. Log in to [prism.finvasia.com](https://prism.finvasia.com).
2. Under API services, generate your **API Key**.
3. Credentials required:
   - **User ID**
   - **Password**
   - **API Key**
   - **Vendor Code** (Provided in Prism)
   - **IMEI / Device Identifier**
4. Enter in Tradinglekha for direct execution sync.

---

### 8. Alice Blue (ANT Plus API)
* **Cost**: **FREE**
* **Market**: Equity, F&O, MCX
* **API Portal**: [https://ant.aliceblueonline.com](https://ant.aliceblueonline.com)

#### Step-by-Step Setup:
1. Log in to Alice Blue developer portal.
2. Generate an **API Key** and **Encryption Key**.
3. Provide your User ID and API Key in Tradinglekha Settings.

---

### 9. ICICI Direct (Breeze API)
* **Cost**: **FREE**
* **Market**: NSE, BSE, F&O
* **API Portal**: [https://api.icicidirect.com/breezeapi](https://api.icicidirect.com/breezeapi)

#### Step-by-Step Setup:
1. Log in to Breeze API portal with your ICICI Direct trading account.
2. Click **Register an App**.
3. Save your **App Key** and **Secret Key**.
4. Connect via Breeze session token in Tradinglekha.

---

### 10. Groww (Trade Terminal / API Webhook)
* **Cost**: **FREE**
* **Market**: Stocks, Mutual Funds, F&O
* **Status**: Currently supporting Trade Confirmation Webhooks & Tradebook CSV Import, with Open API bridge rollout.

---

### 11. Delta Exchange (India & Global) — Crypto Derivatives
* **Cost**: **FREE**
* **Market**: BTC, ETH, Altcoins Options & Futures (INR/USDT settled)
* **API Portal**: [https://www.delta.exchange/app/api-keys](https://www.delta.exchange/app/api-keys)

#### Step-by-Step Setup:
1. Log in to Delta Exchange.
2. Go to **Settings** → **API Keys**.
3. Click **Create New API Key**.
4. Select **Permissions**: `Read Only` (Check `Read Orders`, `Read Fills`, leave `Trade / Withdraw` unchecked!).
5. Copy your **API Key** and **API Secret** into Tradinglekha under your **Additional Profile**.

---

### 12. Binance / Bybit / OKX (Global Crypto)
* **Cost**: **FREE**
* **Permissions**: `Read-Only` (Never enable withdrawals or spot trading)
* **Setup**: Generate API Key + Secret in exchange settings; paste into Tradinglekha.

---

### 13. MetaTrader 5 / 4 (MT5 / MT4) & Prop Firms (FTMO, FundedNext)
* **Cost**: **FREE**
* **Method**: Dedicated Webhook URL + Expert Advisor (EA)
* **Setup**:
  1. In Tradinglekha, copy your unique account Webhook URL:
     `https://tradinglekha.com/api/trades/webhook?token=tl_live_xxxxxx`
  2. In MT5, attach the lightweight Tradinglekha EA to any chart.
  3. Every order fill or SL/TP hit is instantly transmitted to Tradinglekha with sub-millisecond latency.

---

## 3. Multi-Account Profile Mapping Table

| Profile Slot | Typical Market Class | Recommended Broker Integration | Sync Method |
| :--- | :--- | :--- | :--- |
| **Primary Account** | Indian Equity & F&O (INR) | Dhan, Angel One, or Zerodha | Daily OAuth / REST API |
| **Secondary Account** | Commodities, Forex, or Prop Firm (USD/INR) | Fyers, Upstox, or MT5 Webhook | REST API / Webhook EA |
| **Additional Account** | Crypto Derivatives or Swing Portfolio | Delta Exchange, Binance, or Bybit | Read-Only API Key |

---

## 4. Strategic Role of "AI Scan" Alongside Broker Sync

A common question from product teams is:
> *"If we have automated broker sync, does the AI Vision Scan become redundant? Should we remove it?"*

### The Verdict: **DO NOT REMOVE IT. Reposition it as the Visual & Fee Intelligence Layer.**

Here is why Broker Sync and AI Scan solve two completely different problems:

```
┌────────────────────────────────────────┐     ┌────────────────────────────────────────┐
│           BROKER API SYNC              │     │             AI VISION SCAN             │
│        (Execution Quantitative)        │     │         (Contextual Qualitative)       │
├────────────────────────────────────────┤     ├────────────────────────────────────────┤
│ • Exact filled price                   │     │ • Chart pattern & technical setup      │
│ • Exact order execution timestamp      │     │ • Confluence detection (VWAP, FVG, OB) │
│ • Quantity & Instrument ticker         │     │ • Contract note itemized taxes & STT   │
│ • Gross P&L                            │     │ • Psychological emotion tags           │
│ • Trade direction (Buy / Sell)         │     │ • Free sync for Zerodha budget users   │
└───────────────────┬────────────────────┘     └───────────────────┬────────────────────┘
                    │                                              │
                    └──────────────────────┬───────────────────────┘
                                           │
                                           ▼
                      ┌────────────────────────────────────────┐
                      │    COMPLETE UNIFIED TRADINGLEKHA LOG   │
                      │  Numbers + Visuals + Psychology + Net  │
                      └────────────────────────────────────────┘
```

### The 4 Irreplaceable Use Cases for AI Scan:
1. **Visual Chart Context (Brokers Have Zero Charts)**:
   A broker API only knows you bought Nifty at 24,500. It has **no concept** of whether you bought off a 15-minute double bottom, a moving average bounce, or a false breakout. AI Scan analyzes the TradingView chart screenshot and auto-tags the technical setup.
2. **Contract Note Hidden Charges Audit**:
   Broker order APIs only return gross execution prices. They do not itemize STT, Exchange Turnover Charges, SEBI fees, GST, Stamp Duty, and DP charges. Uploading the Contract Note image/PDF allows AI Scan to extract net settlement amounts and reveal hidden brokerage leakage.
3. **Zero-Cost Alternative for Zerodha Users**:
   Zerodha charges ₹2,000/month for Kite Connect API. Many retail traders with ₹25,000 accounts refuse to pay ₹2,000/month. For them, snapping a screenshot of their Zerodha Positions page in the evening is completely free.
4. **Prop Firms & Non-API Brokers**:
   Prop trading firms (FundedNext, FTMO, Topstep) and overseas platforms frequently have no public REST APIs. AI Scan is their only automated logging path.
