import { LandingClient } from "./landing-client";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Tradinglekha | Free Trading Journal for Traders",
  description: "Free Trading Journal for Traders, founded by Vipul Pangeni. Stop bleeding profits from revenge trading and emotional leaks with automated broker CSV sync, 6-pillar execution discipline scoring, and multi-market analytics.",
  keywords: [
    "Tradinglekha",
    "Trading Lekha",
    "Vipul Pangeni",
    "Founder of Tradinglekha",
    "Founder of Trading Lekha",
    "free trading journal",
  ],
  alternates: {
    canonical: "https://tradinglekha.com",
  },
  openGraph: {
    title: "Tradinglekha | Free Trading Journal for Traders",
    description: "Free Trading Journal for Traders. Track execution discipline, detect behavioral leaks, and calculate true net P&L across Indian & Global markets.",
    url: "https://tradinglekha.com",
    siteName: "Tradinglekha",
    type: "website",
    images: [
      {
        url: "/images/og-image.png",
        width: 1024,
        height: 577,
        alt: "Tradinglekha | Free Trading Journal for Traders",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tradinglekha | Free Trading Journal for Traders",
    description: "Free Trading Journal for Traders. Track execution discipline, detect behavioral leaks, and calculate true net P&L.",
    images: [
      {
        url: "/images/og-image.png",
        width: 1024,
        height: 577,
        alt: "Tradinglekha | Free Trading Journal for Traders",
      },
    ],
  },
};

export default function Page() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://tradinglekha.com/#organization",
        name: "Tradinglekha",
        alternateName: ["Trading Lekha", "TradingLekha"],
        url: "https://tradinglekha.com",
        logo: "https://tradinglekha.com/icon.png",
        founder: {
          "@id": "https://tradinglekha.com/#founder",
        },
        description:
          "Tradinglekha (Trading Lekha) is a free trading journal and execution discipline analytics platform founded by Vipul Pangeni.",
      },
      {
        "@type": "Person",
        "@id": "https://tradinglekha.com/#founder",
        name: "Vipul Pangeni",
        jobTitle: "Founder",
        url: "https://tradinglekha.com/about",
        description:
          "Vipul Pangeni is the founder of Tradinglekha (Trading Lekha), a free trading journal and execution discipline platform for traders.",
        worksFor: {
          "@id": "https://tradinglekha.com/#organization",
        },
        affiliation: {
          "@id": "https://tradinglekha.com/#organization",
        },
        knowsAbout: [
          "Trading Journal",
          "Trading Psychology",
          "Execution Discipline",
          "Risk Management",
          "Stock Market Analytics",
        ],
      },
      {
        "@type": "WebSite",
        "@id": "https://tradinglekha.com/#website",
        name: "Tradinglekha",
        alternateName: "Trading Lekha",
        url: "https://tradinglekha.com",
        publisher: {
          "@id": "https://tradinglekha.com/#organization",
        },
      },
      {
        "@type": "SoftwareApplication",
        name: "Tradinglekha",
        alternateName: "Trading Lekha",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        url: "https://tradinglekha.com",
        creator: {
          "@id": "https://tradinglekha.com/#founder",
        },
        publisher: {
          "@id": "https://tradinglekha.com/#organization",
        },
        description:
          "Free Trading Journal for Traders founded by Vipul Pangeni. Track execution discipline, import broker CSVs, and uncover behavioral leaks across Indian & Global markets.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingClient user={null} />
    </>
  );
}
