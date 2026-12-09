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
      {
        url: "/images/og-square.png",
        width: 1200,
        height: 1200,
        alt: "Tradinglekha — Master your Discipline",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tradinglekha | Free Trading Journal for Traders",
    description: "Free Trading Journal for Traders. Track execution discipline, detect behavioral leaks, and calculate true net P&L.",
    images: ["/images/og-image.png"],
  },
};

export default function Page() {
  return <LandingClient user={null} />;
}
