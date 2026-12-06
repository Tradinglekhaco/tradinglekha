import { LandingClient } from "./landing-client";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Tradinglekha | The Discipline-First AI Trading Journal",
  description: "Stop bleeding profits from revenge trading and emotional leaks. Automated broker CSV sync, 6-pillar execution discipline scoring, and multi-market analytics.",
  openGraph: {
    title: "Tradinglekha | The Discipline-First AI Trading Journal",
    description: "Track execution discipline, detect behavioral leaks, and calculate true net P&L across Indian & Global markets.",
    url: "https://tradinglekha.com",
    siteName: "Tradinglekha",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tradinglekha | AI Trading Journal",
    description: "Track execution discipline, detect behavioral leaks, and calculate true net P&L.",
  },
};

export default function Page() {
  return <LandingClient user={null} />;
}
