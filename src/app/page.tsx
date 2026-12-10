import { LandingClient } from "./landing-client";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Tradinglekha | Free Trading Journal for Traders",
  description: "Free Trading Journal for Traders. Stop bleeding profits from revenge trading and emotional leaks with automated broker CSV sync, 6-pillar execution discipline scoring, and multi-market analytics.",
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
        alt: "Tradinglekha — Free Trading Journal for Traders",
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
        alt: "Tradinglekha — Free Trading Journal for Traders",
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
        name: "Tradinglekha",
        url: "https://tradinglekha.com",
        logo: "https://tradinglekha.com/icon.png",
      },
      {
        "@type": "WebSite",
        name: "Tradinglekha",
        url: "https://tradinglekha.com",
      },
      {
        "@type": "SoftwareApplication",
        name: "Tradinglekha",
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        url: "https://tradinglekha.com",
        description:
          "Free Trading Journal for Traders. Track execution discipline, import broker CSVs, and uncover behavioral leaks across Indian & Global markets.",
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
