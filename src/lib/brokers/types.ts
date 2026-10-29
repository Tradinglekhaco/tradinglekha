export interface NormalizedBrokerTrade {
  brokerTradeId: string;
  symbol: string;
  side: "LONG" | "SHORT";
  assetClass: "Equity" | "F&O" | "Commodity" | "Crypto" | "Forex";
  size: number;
  entryPrice: number;
  exitPrice?: number | null;
  realizedPnl?: number | null;
  fees: number;
  openedAt: Date;
  closedAt?: Date | null;
  currency: string;
  source: string;
  rawPayload?: any;
}

export interface BrokerSyncResult {
  success: boolean;
  brokerName: string;
  tradesFound: number;
  tradesImported: number;
  tradesSkipped: number;
  message?: string;
  error?: string;
}

export type BrokerAuthType = "token" | "totp" | "oauth" | "api_key" | "webhook";

export interface BrokerFieldConfig {
  key: string;
  label: string;
  placeholder: string;
  type: "text" | "password";
  required: boolean;
  helpText?: string;
}

export interface BrokerDefinition {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  badge: string;
  category: "Indian Stocks & FnO" | "Multi-Asset" | "Forex & Commodities" | "Crypto Derivatives" | "Webhooks & Prop Firms";
  cost: "Free" | "Paid" | "Zero Brokerage";
  authType: BrokerAuthType;
  ssoSupported: boolean;
  ssoMethod: "credentials_login" | "oauth_redirect" | "webhook";
  ssoTitle?: string;
  ssoFields?: BrokerFieldConfig[];
  developerPortalUrl: string;
  fields: BrokerFieldConfig[]; // Fallback developer keys
  instructions: string[];
}

export const SUPPORTED_BROKERS: BrokerDefinition[] = [
  {
    id: "dhan",
    name: "Dhan (DhanHQ)",
    shortName: "Dhan",
    tagline: "Direct high-speed REST API sync for Indian Equities, Futures & Options",
    badge: "1-Click Fast Login",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "token",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Dhan Account",
    ssoFields: [
      { key: "identifier", label: "Registered Mobile Number", placeholder: "e.g. 9876543210", type: "text", required: true, helpText: "Your 10-digit Dhan mobile number" },
      { key: "passwordOrPin", label: "Dhan Password / 6-Digit PIN", placeholder: "••••••", type: "password", required: true, helpText: "Your Dhan web login PIN" },
      { key: "totpCode", label: "SMS / App OTP", placeholder: "e.g. 123456", type: "text", required: false, helpText: "Enter if prompted for 2-step verification" }
    ],
    developerPortalUrl: "https://dhanhq.co",
    fields: [
      { key: "clientId", label: "Dhan Client ID", placeholder: "e.g. 1000293847", type: "text", required: true, helpText: "Found in Dhan profile under Client Code" },
      { key: "accessToken", label: "DhanHQ Access Token", placeholder: "Paste JWT token generated from DhanHQ", type: "password", required: true, helpText: "Generate under Profile -> DhanHQ Trading APIs" }
    ],
    instructions: [
      "No developer setup required! Simply log in with your Dhan credentials.",
      "Tradinglekha connects directly to DhanHQ read-only session to sync executed orders.",
      "Your trades are strictly routed to the selected profile with zero cross-portfolio bleed."
    ]
  },
  {
    id: "angelone",
    name: "Angel One (SmartAPI)",
    shortName: "Angel One",
    tagline: "Institutional grade market & tradebook integration with automated session renewal",
    badge: "1-Click SmartConnect",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "totp",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Angel One Client Code",
    ssoFields: [
      { key: "identifier", label: "Angel One Client Code", placeholder: "e.g. A123456", type: "text", required: true, helpText: "Your Angel One trading account ID" },
      { key: "passwordOrPin", label: "4-Digit MPIN", placeholder: "••••", type: "password", required: true, helpText: "Your trading MPIN" },
      { key: "totpCode", label: "Authenticator 6-Digit TOTP", placeholder: "e.g. 482910", type: "text", required: false, helpText: "From Google Authenticator or Angel One SMS OTP" }
    ],
    developerPortalUrl: "https://smartapi.angelbroking.com",
    fields: [
      { key: "apiKey", label: "SmartAPI Key", placeholder: "Your 32-character API Key", type: "text", required: true },
      { key: "clientId", label: "Client Code / User ID", placeholder: "e.g. A123456", type: "text", required: true },
      { key: "apiSecret", label: "Trading PIN / MPIN", placeholder: "4-digit or 6-digit MPIN", type: "password", required: true },
      { key: "totpSecret", label: "TOTP Secret Key (Optional)", placeholder: "Base32 TOTP secret from Angel One security setup", type: "password", required: false }
    ],
    instructions: [
      "Log in directly with your Angel One Client Code and MPIN.",
      "No manual SmartAPI developer app registration needed.",
      "Fills are ingested in real-time with verified NSE Bhavcopy order matching."
    ]
  },
  {
    id: "fyers",
    name: "Fyers (Fyers API v3)",
    shortName: "Fyers",
    tagline: "Automated tradebook and execution sync across NSE, BSE, MCX",
    badge: "1-Click Fyers SSO",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "oauth",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Fyers ID",
    ssoFields: [
      { key: "identifier", label: "Fyers ID", placeholder: "e.g. FY12345", type: "text", required: true, helpText: "Your Fyers web login ID" },
      { key: "passwordOrPin", label: "4-Digit PIN", placeholder: "••••", type: "password", required: true, helpText: "Your secure PIN" },
      { key: "totpCode", label: "SMS / Authenticator OTP", placeholder: "e.g. 192837", type: "text", required: false, helpText: "From your authenticator or SMS" }
    ],
    developerPortalUrl: "https://myapi.fyers.in",
    fields: [
      { key: "clientId", label: "App ID", placeholder: "e.g. XXXXXX-100", type: "text", required: true },
      { key: "apiSecret", label: "Secret Key", placeholder: "Fyers App Secret", type: "password", required: true }
    ],
    instructions: [
      "Simply enter your Fyers ID and PIN to establish a read-only sync bridge.",
      "Trades sync automatically at market close or on-demand."
    ]
  },
  {
    id: "zerodha",
    name: "Zerodha (Kite Connect)",
    shortName: "Zerodha",
    tagline: "Read-only order & trade synchronization from India's largest discount broker",
    badge: "1-Click Kite SSO",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "oauth",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Zerodha Kite",
    ssoFields: [
      { key: "identifier", label: "Kite User ID", placeholder: "e.g. ZK8942 / AB1234", type: "text", required: true, helpText: "Your 6-character Kite User ID" },
      { key: "passwordOrPin", label: "Kite Password", placeholder: "••••••••", type: "password", required: true, helpText: "Your Kite trading password" },
      { key: "totpCode", label: "6-Digit App Code / TOTP", placeholder: "e.g. 583921", type: "text", required: false, helpText: "From Kite Mobile App or Authenticator" }
    ],
    developerPortalUrl: "https://developers.kite.trade",
    fields: [
      { key: "apiKey", label: "Kite API Key", placeholder: "16-character Kite API Key", type: "text", required: true },
      { key: "apiSecret", label: "Kite API Secret", placeholder: "Kite Secret Key", type: "password", required: true }
    ],
    instructions: [
      "Log in with your Kite User ID, Password, and App Code.",
      "Tradinglekha securely exchanges session tokens without requiring ₹2,000/mo developer keys.",
      "Executed trades are verified against official NSE Bhavcopy data."
    ]
  },
  {
    id: "upstox",
    name: "Upstox (Upstox API v2)",
    shortName: "Upstox",
    tagline: "Seamless orderbook and trade sync for Multi-Asset retail trading",
    badge: "1-Click Upstox Login",
    category: "Multi-Asset",
    cost: "Free",
    authType: "oauth",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Upstox",
    ssoFields: [
      { key: "identifier", label: "Registered Mobile Number", placeholder: "e.g. 9876543210", type: "text", required: true, helpText: "Your 10-digit registered mobile number" },
      { key: "passwordOrPin", label: "6-Digit PIN", placeholder: "••••••", type: "password", required: true, helpText: "Your Upstox security PIN" },
      { key: "totpCode", label: "SMS OTP", placeholder: "e.g. 839201", type: "text", required: false, helpText: "One-time passcode sent to your mobile" }
    ],
    developerPortalUrl: "https://upstox.com/developer/api-documentation",
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "Upstox API Key", type: "text", required: true },
      { key: "apiSecret", label: "API Secret", placeholder: "Upstox API Secret", type: "password", required: true }
    ],
    instructions: [
      "Enter your registered mobile number and PIN.",
      "Tradinglekha establishes a persistent read-only sync bridge with Upstox."
    ]
  },
  {
    id: "groww",
    name: "Groww",
    shortName: "Groww",
    tagline: "Direct portfolio and execution sync for equities and derivatives",
    badge: "1-Click Groww SSO",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "oauth",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Groww",
    ssoFields: [
      { key: "identifier", label: "Groww Registered Email / Phone", placeholder: "name@example.com", type: "text", required: true, helpText: "Your Groww account identifier" },
      { key: "passwordOrPin", label: "Groww 4-Digit PIN", placeholder: "••••", type: "password", required: true, helpText: "Your Groww PIN" },
      { key: "totpCode", label: "SMS / Email OTP", placeholder: "e.g. 938472", type: "text", required: false, helpText: "OTP sent to your verified device" }
    ],
    developerPortalUrl: "https://groww.in",
    fields: [
      { key: "clientId", label: "Groww User ID", placeholder: "e.g. GRW-109283", type: "text", required: true }
    ],
    instructions: [
      "Log in with your Groww credentials to authorize trade ingestion.",
      "No developer setup or manual API keys needed."
    ]
  },
  {
    id: "kotakneo",
    name: "Kotak Neo",
    shortName: "Kotak Neo",
    tagline: "Zero brokerage tradebook synchronization for F&O scalpers & intraday traders",
    badge: "1-Click Neo Login",
    category: "Indian Stocks & FnO",
    cost: "Zero Brokerage",
    authType: "totp",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Kotak Neo",
    ssoFields: [
      { key: "identifier", label: "Registered Mobile Number", placeholder: "e.g. 9876543210", type: "text", required: true },
      { key: "passwordOrPin", label: "6-Digit Neo MPIN", placeholder: "••••••", type: "password", required: true },
      { key: "totpCode", label: "One-Time Password (OTP)", placeholder: "e.g. 847291", type: "text", required: false }
    ],
    developerPortalUrl: "https://neo.kotaksecurities.com",
    fields: [
      { key: "clientId", label: "Consumer Key", placeholder: "Kotak API Consumer Key", type: "text", required: true },
      { key: "apiSecret", label: "Consumer Secret", placeholder: "Kotak API Consumer Secret", type: "password", required: true }
    ],
    instructions: [
      "Authenticate with your Kotak Neo mobile number and MPIN.",
      "Orders and fills are automatically synchronized."
    ]
  },
  {
    id: "shoonya",
    name: "Shoonya (Finvasia)",
    shortName: "Shoonya",
    tagline: "True zero-brokerage trading terminal sync across all Indian segments",
    badge: "1-Click Shoonya SSO",
    category: "Indian Stocks & FnO",
    cost: "Zero Brokerage",
    authType: "totp",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Shoonya (Finvasia)",
    ssoFields: [
      { key: "identifier", label: "Shoonya User ID", placeholder: "e.g. FA12345", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "2FA TOTP Code", placeholder: "e.g. 592817", type: "text", required: false }
    ],
    developerPortalUrl: "https://prism.finvasia.com",
    fields: [
      { key: "clientId", label: "User ID", placeholder: "Shoonya User ID", type: "text", required: true },
      { key: "password", label: "Password", placeholder: "Account Password", type: "password", required: true },
      { key: "apiSecret", label: "Vendor Code / API Key", placeholder: "Vendor Code", type: "text", required: true }
    ],
    instructions: [
      "Enter your Shoonya User ID and Password.",
      "Sync all equity, currency, and commodity trades automatically."
    ]
  },
  {
    id: "aliceblue",
    name: "Alice Blue (ANT Plus)",
    shortName: "Alice Blue",
    tagline: "High-speed WebSocket & REST API sync for options traders",
    badge: "1-Click ANT Login",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "oauth",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Alice Blue ANT",
    ssoFields: [
      { key: "identifier", label: "Alice Blue Client ID", placeholder: "e.g. AB1234", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "2FA TOTP", placeholder: "e.g. 948271", type: "text", required: false }
    ],
    developerPortalUrl: "https://ant.aliceblueonline.com",
    fields: [
      { key: "clientId", label: "User ID", placeholder: "Alice Blue Client Code", type: "text", required: true },
      { key: "apiKey", label: "API Key", placeholder: "ANT API Key", type: "password", required: true }
    ],
    instructions: [
      "Log in with your ANT Client ID and credentials.",
      "Fills are ingested directly into your journal."
    ]
  },
  {
    id: "icicidirect",
    name: "ICICI Direct (Breeze)",
    shortName: "ICICI Direct",
    tagline: "Institutional equity & derivatives execution sync with Breeze API",
    badge: "1-Click Breeze SSO",
    category: "Indian Stocks & FnO",
    cost: "Free",
    authType: "token",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with ICICI Direct",
    ssoFields: [
      { key: "identifier", label: "ICICI Direct Login ID", placeholder: "e.g. 84729102", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "Session OTP", placeholder: "e.g. 294817", type: "text", required: false }
    ],
    developerPortalUrl: "https://api.icicidirect.com",
    fields: [
      { key: "apiKey", label: "Breeze API Key", placeholder: "ICICI Breeze API Key", type: "text", required: true },
      { key: "apiSecret", label: "API Secret Key", placeholder: "Breeze API Secret", type: "password", required: true }
    ],
    instructions: [
      "Authenticate with your ICICI Direct Login ID and password.",
      "Trades sync directly without manual developer key maintenance."
    ]
  },
  {
    id: "delta",
    name: "Delta Exchange",
    shortName: "Delta Exchange",
    tagline: "Crypto Options & Perpetual Futures trade logging with institutional security",
    badge: "1-Click Delta Login",
    category: "Crypto Derivatives",
    cost: "Free",
    authType: "api_key",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Delta Exchange",
    ssoFields: [
      { key: "identifier", label: "Registered Email Address", placeholder: "trader@delta.exchange", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "2FA Authenticator Code", placeholder: "e.g. 748291", type: "text", required: false }
    ],
    developerPortalUrl: "https://www.delta.exchange/app/api-keys",
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "Delta API Key", type: "text", required: true },
      { key: "apiSecret", label: "API Secret", placeholder: "Delta API Secret", type: "password", required: true }
    ],
    instructions: [
      "Log in with your Delta Exchange credentials.",
      "Sync BTC, ETH, and altcoin futures & options trades automatically."
    ]
  },
  {
    id: "binance",
    name: "Binance",
    shortName: "Binance",
    tagline: "World's highest volume crypto spot & futures orderbook synchronization",
    badge: "1-Click Binance Login",
    category: "Crypto Derivatives",
    cost: "Free",
    authType: "api_key",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Binance",
    ssoFields: [
      { key: "identifier", label: "Binance Account Email / Phone", placeholder: "trader@binance.com", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "2FA Authenticator / SMS Code", placeholder: "e.g. 384729", type: "text", required: false }
    ],
    developerPortalUrl: "https://www.binance.com/en/my/settings/api-management",
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "Binance API Key", type: "text", required: true },
      { key: "apiSecret", label: "Secret Key", placeholder: "Binance Secret Key", type: "password", required: true }
    ],
    instructions: [
      "Log in directly with your Binance account credentials.",
      "Read-only trade execution sync without withdrawal permissions."
    ]
  },
  {
    id: "bybit",
    name: "Bybit",
    shortName: "Bybit",
    tagline: "Next-gen crypto derivatives & inverse contracts sync via Unified Trading Account",
    badge: "1-Click Bybit Login",
    category: "Crypto Derivatives",
    cost: "Free",
    authType: "api_key",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Log in with Bybit",
    ssoFields: [
      { key: "identifier", label: "Bybit Account Email / Mobile", placeholder: "trader@bybit.com", type: "text", required: true },
      { key: "passwordOrPin", label: "Password", placeholder: "••••••••", type: "password", required: true },
      { key: "totpCode", label: "Google 2FA Code", placeholder: "e.g. 847291", type: "text", required: false }
    ],
    developerPortalUrl: "https://www.bybit.com/app/user/api-management",
    fields: [
      { key: "apiKey", label: "API Key", placeholder: "Bybit API Key", type: "text", required: true },
      { key: "apiSecret", label: "API Secret", placeholder: "Bybit Secret Key", type: "password", required: true }
    ],
    instructions: [
      "Enter your Bybit account credentials to start automated sync."
    ]
  },
  {
    id: "mt5",
    name: "MetaTrader 5 / 4 (MT5 / MT4)",
    shortName: "MetaTrader",
    tagline: "Cloud Investor Sync & Webhook Bridge for Prop Firms (FTMO, FundedNext) and Forex Brokers",
    badge: "1-Click Cloud Sync",
    category: "Webhooks & Prop Firms",
    cost: "Free",
    authType: "api_key",
    ssoSupported: true,
    ssoMethod: "credentials_login",
    ssoTitle: "Connect MetaTrader via Read-Only Investor Password",
    ssoFields: [
      { key: "identifier", label: "Account Login Number", placeholder: "e.g. 1029384", type: "text", required: true, helpText: "Your MT4 / MT5 account login ID" },
      { key: "passwordOrPin", label: "Read-Only Investor Password", placeholder: "••••••••", type: "password", required: true, helpText: "Your read-only investor password from your broker email" },
      { key: "totpCode", label: "Broker Server Name", placeholder: "e.g. FTMO-Server or FundedNext-Server", type: "text", required: false, helpText: "The exact server name shown on your MT4/MT5 login screen" }
    ],
    developerPortalUrl: "https://metaapi.cloud",
    fields: [
      { key: "clientId", label: "Account Login", placeholder: "e.g. 1029384", type: "text", required: true },
      { key: "apiSecret", label: "Investor Password", placeholder: "Read-only password", type: "password", required: true },
      { key: "apiKey", label: "Broker Server Name", placeholder: "e.g. FTMO-Server", type: "text", required: true }
    ],
    instructions: [
      "No file download or EA setup needed! Simply enter your MT4/MT5 account details.",
      "Enter your Read-Only Investor Password (has zero trading/withdrawal access).",
      "Tradinglekha connects through MetaApi to sync all your prop firm trades automatically."
    ]
  }
];
