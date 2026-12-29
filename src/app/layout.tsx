import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ClickBurstEffect } from "@/components/click-burst";
import { ReferralTracker } from "@/components/referral-tracker";
import { VisitorTracker } from "@/components/visitor-tracker";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://tradinglekha.com"),
  title: "Tradinglekha | Free Trading Journal for Traders",
  description: "Free Trading Journal for Traders. Track execution discipline, import broker CSVs, and uncover behavioral leaks across Indian & Global markets.",
  keywords: [
    "Tradinglekha",
    "Trading Lekha",
    "Vipul Pangeni",
    "Founder of Tradinglekha",
    "Founder of Trading Lekha",
    "free trading journal",
    "trading journal for traders",
    "AI trading journal",
    "trade tracker",
    "trading discipline tracker",
    "broker CSV trade import",
    "stock market trading journal",
    "F&O trading journal",
    "options trading journal",
    "forex trading journal",
    "crypto trading journal",
    "trading analytics",
    "trading playbook",
  ],
  authors: [{ name: "Vipul Pangeni", url: "https://tradinglekha.com/about" }],
  creator: "Vipul Pangeni",
  publisher: "Tradinglekha",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
  openGraph: {
    title: "Tradinglekha | Free Trading Journal for Traders",
    description: "Free Trading Journal for Traders. Track execution discipline, detect behavioral leaks, and calculate true net P&L.",
    images: [
      {
        url: "/images/og-image.png",
        width: 1024,
        height: 577,
        alt: "Tradinglekha — Free Trading Journal for Traders",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tradinglekha | Free Trading Journal for Traders",
    description: "Free Trading Journal for Traders. Track execution discipline and true net P&L.",
    images: [
      {
        url: "/images/og-image.png",
        width: 1024,
        height: 577,
        alt: "Tradinglekha — Free Trading Journal for Traders",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "window.__name=window.__name||function(t){return t};",
          }}
        />
      </head>
      <body suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased text-zinc-900 bg-white dark:text-zinc-100 dark:bg-[#09090b]`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SmoothScroll>
            <ReferralTracker />
            <VisitorTracker />
            <ClickBurstEffect />
            {children}
          </SmoothScroll>
          <Toaster richColors position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
