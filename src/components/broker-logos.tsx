import React from "react";

export function BrokerLogo({
  brokerId,
  size = 32,
  className = "",
}: {
  brokerId: string;
  size?: number;
  className?: string;
}) {
  const s = size;
  const id = brokerId.toLowerCase();

  switch (id) {
    case "zerodha":
    case "kite":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#387ED1" />
          <path d="M12 36L26 12L36 29L22 36H12Z" fill="#FFFFFF" />
          <path d="M26 12L36 29H28L22 19L26 12Z" fill="#FF5722" />
        </svg>
      );

    case "dhan":
    case "dhanhq":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#00D09C" />
          <path
            d="M14 24C14 18.4772 18.4772 14 24 14C29.5228 14 34 18.4772 34 24C34 29.5228 29.5228 34 24 34H14V24Z"
            fill="#FFFFFF"
          />
          <circle cx="24" cy="24" r="5" fill="#00D09C" />
        </svg>
      );

    case "angelone":
    case "angel":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#0F172A" />
          <path
            d="M12 34L24 14L36 34H29L24 24L19 34H12Z"
            fill="url(#angel_grad)"
          />
          <circle cx="24" cy="18" r="3.5" fill="#F25C05" />
          <defs>
            <linearGradient id="angel_grad" x1="12" y1="14" x2="36" y2="34">
              <stop stopColor="#F25C05" />
              <stop offset="1" stopColor="#E50914" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "groww":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="20" cy="24" r="8" fill="#00D09C" />
          <circle cx="28" cy="24" r="8" fill="#5367FF" fillOpacity="0.85" />
        </svg>
      );

    case "upstox":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#5A2D82" />
          <path
            d="M16 16V26C16 30.4183 19.5817 34 24 34C28.4183 34 32 30.4183 32 26V16H27V26C27 27.6569 25.6569 29 24 29C22.3431 29 21 27.6569 21 26V16H16Z"
            fill="#FFFFFF"
          />
          <circle cx="24" cy="13" r="2.5" fill="#C084FC" />
        </svg>
      );

    case "fyers":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#0066FF" />
          <path
            d="M15 14H33V19H21V23H30V28H21V34H15V14Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "kotak":
    case "kotakneo":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#DA251D" />
          {/* Kotak Neo Modern Icon */}
          <circle cx="24" cy="24" r="14" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.25" />
          <path
            d="M16 28C16 22 21 16 27 16C31 16 33 18.5 33 21C33 24 30.5 25.5 27 25.5C21 25.5 17 28 17 31C17 32.5 18 33 19.5 33C22 33 25 31.5 27.5 29.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="31.5" cy="21" r="2.5" fill="#FFFFFF" />
        </svg>
      );

    case "icici":
    case "icicidirect":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#931A1D" />
          {/* ICICI Direct Flame/Arch Branding */}
          <path
            d="M24 10C24 10 32 17 32 24C32 28.4183 28.4183 32 24 32C19.5817 32 16 28.4183 16 24C16 19 20 14 24 10Z"
            fill="#F37021"
          />
          <path
            d="M24 16C24 16 28.5 20.5 28.5 24.5C28.5 27 26.5 29 24 29C21.5 29 19.5 27 19.5 24.5C19.5 22 22 18.5 24 16Z"
            fill="#FFFFFF"
          />
          <circle cx="24" cy="24" r="2" fill="#F37021" />
        </svg>
      );

    case "shoonya":
    case "finvasia":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#0B132B" />
          <circle cx="24" cy="24" r="11" stroke="#00B4D8" strokeWidth="3.5" />
          <circle cx="24" cy="24" r="4.5" fill="#00B4D8" />
        </svg>
      );

    case "aliceblue":
    case "alice":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#0A66C2" />
          <path d="M24 12L34 33H27.5L24 24.5L20.5 33H14L24 12Z" fill="#FFFFFF" />
        </svg>
      );

    case "mt5":
    case "mt4":
    case "metatrader":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#131B2E" />
          {/* Official MetaTrader 3-Node Connected Crest */}
          <g transform="translate(4, 3)">
            {/* Top Node (Green) */}
            <circle cx="20" cy="12" r="5.5" fill="#10B981" />
            <path d="M20 17.5V23" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
            
            {/* Bottom Left Node (Blue) */}
            <circle cx="12" cy="27" r="5.5" fill="#3B82F6" />
            <path d="M16 24L20 20" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" />
            
            {/* Bottom Right Node (Orange/Yellow) */}
            <circle cx="28" cy="27" r="5.5" fill="#F59E0B" />
            <path d="M24 20L28 24" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
            
            {/* Interconnecting Base Line */}
            <path d="M17.5 27H22.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
          </g>
          {/* Subtle "4" or "5" identifier */}
          <text
            x="36"
            y="41"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="middle"
            fillOpacity="0.85"
          >
            {id === "mt4" ? "4" : "5"}
          </text>
        </svg>
      );

    case "xm":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#111111" />
          <path
            d="M11 16L17.5 24L11 32H15.2L19.6 26.5L24 32H28.2L21.7 24L28.2 16H24L19.6 21.5L15.2 16H11Z"
            fill="#E11D48"
          />
          <path
            d="M27 32V16H30.8L34.5 23.2L38.2 16H42V32H38.5V22.2L35.4 28.2H33.6L30.5 22.2V32H27Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "delta":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#0A0E17" />
          <path d="M24 12L36 34H12L24 12Z" fill="#00E599" />
          <path d="M24 19L31 32H17L24 19Z" fill="#0A0E17" />
        </svg>
      );

    case "binance":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#181A20" />
          <path
            d="M24 13L28.5 17.5L24 22L19.5 17.5L24 13ZM15 22L19.5 26.5L15 31L10.5 26.5L15 22ZM33 22L37.5 26.5L33 31L28.5 26.5L33 22ZM24 25.5L28.5 30L24 34.5L19.5 30L24 25.5Z"
            fill="#F3BA2F"
          />
        </svg>
      );

    case "bybit":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#121214" />
          <path
            d="M14 16H22C24.2 16 26 17.8 26 20C26 21.3 25.4 22.4 24.4 23.1C25.9 23.8 27 25.3 27 27C27 29.8 24.8 32 22 32H14V16ZM19 22H21.5C22.6 22 23.5 21.1 23.5 20C23.5 18.9 22.6 18 21.5 18H19V22ZM19 30H22C23.1 30 24 29.1 24 28C24 26.9 23.1 26 22 26H19V30Z"
            fill="#F7A600"
          />
          <rect x="29" y="16" width="5" height="16" rx="2" fill="#FFFFFF" />
        </svg>
      );

    case "tradingview":
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#131722" />
          <path
            d="M12 28L18 18L24 25L32 15L36 21"
            stroke="#2962FF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="36" cy="21" r="3" fill="#2962FF" />
        </svg>
      );

    default:
      return (
        <div
          style={{ width: s, height: s }}
          className={`rounded-xl bg-secondary border border-border flex items-center justify-center font-bold font-mono text-xs text-foreground ${className}`}
        >
          {brokerId.slice(0, 2).toUpperCase()}
        </div>
      );
  }
}
