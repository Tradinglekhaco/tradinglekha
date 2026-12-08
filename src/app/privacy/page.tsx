import Link from "next/link";
import { ShapeWaves } from "@/components/shape-waves";
import { PublicNavbar } from "@/components/public-navbar";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Privacy Policy | Trading Lekha",
  description:
    "How we collect, use, protect and share your trading information, and the choices you have.",
};

const infoCollectedRows = [
  {
    category: "Account details",
    includes:
      "Name, email address, login credentials (passwords are stored only in protected, hashed form), selected plan and profile settings.",
    source: "You, at sign-up and in settings",
  },
  {
    category: "Trading data you provide",
    includes:
      "Trades entered manually, files you import (such as CSV statements), journal notes, tags, review ratings, daily plans and reviews, study notes, playbook setups and discipline-rule check-ins.",
    source: "You",
  },
  {
    category: "Screenshots you upload",
    includes:
      "Images of trades or platforms that you submit for AI Vision Scans, together with the trade details extracted from them.",
    source: "You",
  },
  {
    category: "Trading profiles",
    includes:
      "Details of the one, two or three trading profiles on your plan (for example Forex, Crypto, Gold or Indian markets) and the data attached to each.",
    source: "You",
  },
  {
    category: "Broker connection data",
    includes:
      "If you choose to connect a broker, the access token or read-only credential the broker issues, plus the trade, order and position information it makes available to us.",
    source: "You and your broker",
  },
  {
    category: "Risk and psychology inputs",
    includes:
      "Entries you make in the Risk Calculator, Discipline Tracker and Psychology Tracker, and the scores and charts calculated from them.",
    source: "You",
  },
  {
    category: "Community and sharing data",
    includes:
      "Display name, leaderboard rankings, achievements and any trade, report or P&L card you choose to share publicly.",
    source: "You",
  },
  {
    category: "Payment details",
    includes:
      "Plan purchased, amount, date, transaction reference and invoice details. Card or bank details are handled by our payment partner, and we do not store them.",
    source: "You and our payment partner",
  },
  {
    category: "Usage and device data",
    includes:
      "Pages visited, features used, scan counts, browser type, device type, operating system and IP address, collected through cookies and similar tools.",
    source: "Automatically",
  },
  {
    category: "Communications",
    includes: "Messages you send to our support team and your marketing preferences.",
    source: "You",
  },
];

const howWeUseRows = [
  {
    purpose: "Provide the Service",
    examples:
      "Create and manage your account, deliver the features you ask for, apply your plan limits (profiles, retention) and show your dashboard, calendar and trade log.",
    basis: "Your consent and delivery of the Service",
  },
  {
    purpose: "Calculate your results",
    examples:
      "Net P&L, win rate, profit factor, performance, time, habits and risk analytics, discipline scores, the Execution Quality Dial and Cognitive Radar.",
    basis: "Your consent and delivery of the Service",
  },
  {
    purpose: "Sync and organise trades",
    examples: "Import from CSV, read trades from screenshots, and sync from connected brokers.",
    basis: "Your consent",
  },
  {
    purpose: "Process payments",
    examples: "Confirm purchases, issue invoices, handle renewals, refunds and service-related notices.",
    basis: "Contract and legal compliance",
  },
  {
    purpose: "Community features",
    examples: "Rank you on leaderboards, award achievements and generate shareable P&L cards, where you have opted in.",
    basis: "Your consent",
  },
  {
    purpose: "Security and integrity",
    examples: "Keep the Service secure, prevent misuse and duplicate or fraudulent activity, and fix problems.",
    basis: "Legitimate interest and legal compliance",
  },
  {
    purpose: "Support",
    examples: "Respond to your questions and requests, including Priority Support on Premium.",
    basis: "Delivery of the Service",
  },
  {
    purpose: "Improve the Service",
    examples:
      "Understand how features are used so that we can improve them, using aggregated or de-identified information where possible.",
    basis: "Legitimate interest",
  },
  {
    purpose: "Updates and offers",
    examples: "Send product news and offers where you have not opted out.",
    basis: "Your consent (opt out any time)",
  },
];

const sharingRows = [
  {
    recipient: "Service providers",
    why: "Cloud hosting, payment processing, email delivery, analytics, customer support tools and AI processing.",
    safeguards: "They may use your data only to perform services for us and must protect it.",
  },
  {
    recipient: "Your broker",
    why: "To establish and maintain a connection you have requested.",
    safeguards: "Only what is needed to read your activity.",
  },
  {
    recipient: "Coaches you authorise",
    why: "To let a coach you invited review your data.",
    safeguards: "Only data you allow, withdrawable at any time.",
  },
  {
    recipient: "Legal and safety reasons",
    why: "Where disclosure is required by law, a court order or a lawful request by authorities, or is needed to protect the rights and safety of users or the Service.",
    safeguards: "We disclose only what is required and, where permitted, tell you.",
  },
  {
    recipient: "Business changes",
    why: "A merger, acquisition or restructuring.",
    safeguards: "We will tell you and your protections will continue.",
  },
  {
    recipient: "Public sharing you choose",
    why: "Trades, reports or P&L cards you make public.",
    safeguards: "Your decision, visible to others.",
  },
];

const retentionRows = [
  {
    data: "Trade history",
    howLong:
      "According to your plan: 90-day rolling window (Essential), 2 years plus a 14-day grace period (Pro), lifetime while your account is active (Premium).",
  },
  {
    data: "Account details and settings",
    howLong: "For as long as your account is active.",
  },
  {
    data: "Broker tokens",
    howLong: "Until you disconnect the broker or close your account.",
  },
  {
    data: "Screenshots",
    howLong: "Kept with the trade they relate to, and removed when that trade or your account is deleted.",
  },
  {
    data: "Payment and invoice records",
    howLong: "As long as required for legal, tax and accounting obligations.",
  },
  {
    data: "Support messages",
    howLong: "As long as needed to resolve your request and handle follow-ups.",
  },
  {
    data: "Logs and security records",
    howLong: "For a limited period needed to keep the Service secure.",
  },
];

function SectionCard({
  num,
  title,
  children,
}: {
  num: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-6 sm:p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-950/70 border border-black/5 dark:border-white/10 shadow-xs space-y-3">
      <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-black flex items-center justify-center shrink-0">
          {num}
        </span>
        <span>{title}</span>
      </h2>
      {children}
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#FDFCF8] dark:bg-[#09090B] selection:bg-emerald-500/30 font-sans text-foreground overflow-x-clip relative flex flex-col justify-between">
      <PublicNavbar />

      <main className="pt-32 pb-16 flex flex-col items-center flex-1">
        {/* Header & Summary */}
        <section className="w-full max-w-[1000px] mx-auto px-6 py-10 md:py-14 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
              TRADING LEKHA
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-foreground mb-3">
              Privacy Policy
            </h1>
            <p className="text-base md:text-lg text-foreground/85 leading-relaxed font-medium">
              How we collect, use, protect and share your trading information, and the choices you have.
            </p>
          </div>

          {/* Metadata Table */}
          <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70">
            <table className="w-full text-left text-xs sm:text-sm">
              <tbody className="divide-y divide-black/10 dark:divide-white/10">
                <tr>
                  <th className="py-3 px-4 font-bold text-foreground w-36 sm:w-44 bg-black/[0.02] dark:bg-white/[0.02]">
                    Effective date
                  </th>
                  <td className="py-3 px-4 text-muted-foreground">4 December 2026 (Version 1.0)</td>
                </tr>
                <tr>
                  <th className="py-3 px-4 font-bold text-foreground bg-black/[0.02] dark:bg-white/[0.02]">
                    Applies to
                  </th>
                  <td className="py-3 px-4 text-muted-foreground">
                    The Trading Lekha website, web app and all related services (together, the &quot;Service&quot;), across the Essential (Free), Pro and Premium plans.
                  </td>
                </tr>
                <tr>
                  <th className="py-3 px-4 font-bold text-foreground bg-black/[0.02] dark:bg-white/[0.02]">
                    Operated by
                  </th>
                  <td className="py-3 px-4 text-muted-foreground">
                    TRADING LEKHA (&quot;Trading Lekha&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;)
                  </td>
                </tr>
                <tr>
                  <th className="py-3 px-4 font-bold text-foreground bg-black/[0.02] dark:bg-white/[0.02]">
                    Contact
                  </th>
                  <td className="py-3 px-4 text-muted-foreground">
                    <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline font-medium">
                      support@tradinglekha.com
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Privacy at a glance */}
          <div className="p-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
            <h2 className="text-base font-bold text-foreground">Privacy at a glance</h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              <li>
                We collect only what we need to run and improve the Service: account details, the trading data you give us, usage data and support messages.
              </li>
              <li>
                We do not sell or rent your personal information. Your individual trading data is never shown to other users unless you choose to share it.
              </li>
              <li>
                Connecting a broker is optional. We ask for read-only access, store tokens encrypted, and you can disconnect at any time.
              </li>
              <li>
                AI Vision Scans process your screenshot only to read trade details. You review and correct everything before it is saved.
              </li>
              <li>
                How long we keep your trade history depends on your plan: 90 days (Essential), 2 years plus a 14-day grace period (Pro), or lifetime (Premium).
              </li>
              <li>
                Leaderboards, P&amp;L cards, public sharing and coach access happen only when you switch them on.
              </li>
              <li>
                You can access, correct, delete or take your data, withdraw consent, and opt out of marketing whenever you like.
              </li>
            </ul>
          </div>
        </section>

        {/* Detailed Sections */}
        <section className="w-full max-w-[1000px] mx-auto px-6 py-4 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <SectionCard num={1} title="Our commitment">
            <p>
              At Trading Lekha, we respect your privacy and take the responsibility of looking after your trading information seriously. This policy explains what we collect, why we collect it, who may see it, how long we keep it and the choices you have. It applies to the Trading Lekha website, web app and related services (together, the &quot;Service&quot;). By creating an account or using the Service, you accept the practices described here. If anything is unclear, please write to us at{" "}
              <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                support@tradinglekha.com
              </Link>{" "}
              and we will be glad to help.
            </p>
            <p>
              This policy should be read together with our Terms and Conditions. We process personal data in line with applicable Indian law, including the Information Technology Act, 2000 and the rules made under it, and the Digital Personal Data Protection Act, 2023 as it comes into force.
            </p>
          </SectionCard>

          <SectionCard num={2} title="Information we collect">
            <p>
              We collect only what we need to run and improve the Service. The table below sets out each category, what it includes and where it comes from.
            </p>
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold">Category</th>
                    <th className="py-3 px-4 font-bold">What it includes</th>
                    <th className="py-3 px-4 font-bold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {infoCollectedRows.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-semibold text-foreground align-top">{row.category}</td>
                      <td className="py-3 px-4 align-top">{row.includes}</td>
                      <td className="py-3 px-4 align-top">{row.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2 space-y-2">
              <h3 className="text-sm font-bold text-foreground">What we do not collect</h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>We do not store your full card or bank details.</li>
                <li>
                  We do not ask for your broker login or trading password, and we do not place, modify or cancel trades on your behalf.
                </li>
                <li>We do not knowingly collect personal information from anyone under 18.</li>
              </ul>
            </div>
          </SectionCard>

          <SectionCard num={3} title="How we use your information">
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold">Purpose</th>
                    <th className="py-3 px-4 font-bold">Examples</th>
                    <th className="py-3 px-4 font-bold">Basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {howWeUseRows.map((row) => (
                    <tr key={row.purpose}>
                      <td className="py-3 px-4 font-semibold text-foreground align-top">{row.purpose}</td>
                      <td className="py-3 px-4 align-top">{row.examples}</td>
                      <td className="py-3 px-4 align-top">{row.basis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard num={4} title="Broker connections">
            <p>
              Connecting a broker is always your choice. We request only the access needed to read your trading activity: the connection is read-only, and we do not place or modify orders.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Access tokens and read-only credentials are stored in encrypted form.</li>
              <li>We use broker data only to build your journal and analytics and to keep it in sync.</li>
              <li>
                You can disconnect a broker at any time from your settings or by contacting us. When you do, we stop syncing and delete the stored token or credential.
              </li>
              <li>Trades already imported remain in your journal under your plan&apos;s retention rules until you delete them.</li>
            </ul>
          </SectionCard>

          <SectionCard num={5} title="Your plan and your data">
            <p>
              The number of trading profiles, the number of AI scans and the length of your trade history depend on your plan.
            </p>
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold" />
                    <th className="py-3 px-4 font-bold">Essential (Free)</th>
                    <th className="py-3 px-4 font-bold">Pro (₹299 / month)</th>
                    <th className="py-3 px-4 font-bold">Premium (₹2,799 / year)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-foreground">Trading profiles</td>
                    <td className="py-3 px-4">1 (isolated)</td>
                    <td className="py-3 px-4">2 (primary and secondary)</td>
                    <td className="py-3 px-4">3 (multi), with a consolidated cross-profile dashboard</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-foreground">Trade history kept</td>
                    <td className="py-3 px-4">90-day rolling window</td>
                    <td className="py-3 px-4">2 years, plus a 14-day grace period</td>
                    <td className="py-3 px-4">Lifetime (never pruned while your account is active)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="list-disc pl-5 space-y-2 pt-2">
              <li>
                <strong className="text-foreground">Isolated and multi-profile data.</strong> On Essential, your single profile is isolated. On Pro and Premium, each profile keeps its own data, and Premium can show a consolidated view across all three profiles for you alone.
              </li>
              <li>
                <strong className="text-foreground">Rolling window.</strong> On Essential, trades older than 90 days are removed automatically from your journal.
              </li>
              <li>
                <strong className="text-foreground">Grace period.</strong> If your Pro history passes two years, or you move to a plan with a shorter window, data outside the new window stays available for 14 days so you can export it, after which it may be permanently removed.
              </li>
              <li>
                <strong className="text-foreground">Downgrades and cancellations.</strong> The same grace rule applies when a paid plan ends. Please export what you need (for example as CSV) before your plan changes.
              </li>
              <li>
                <strong className="text-foreground">Lifetime retention.</strong> &quot;Lifetime&quot; means for as long as your account is active and the Service operates. It does not override your right to delete your data.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={6} title="Community features: leaderboards, achievements and sharing">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Leaderboard and achievements.</strong> If you take part, your chosen display name and ranking metrics are visible to other users. You can choose a display name that does not reveal your identity.
              </li>
              <li>
                <strong className="text-foreground">P&amp;L cards and public sharing.</strong> If you share a trade, report or P&amp;L card publicly, the details you choose to share become visible to anyone with the link and may be copied or re-shared by others. If you prefer to keep your information private, simply do not use public sharing.
              </li>
              <li>
                <strong className="text-foreground">Sponsored placements.</strong> Leaderboards may display sponsor names or logos. Sponsors do not receive your personal data through these placements.
              </li>
              <li>
                <strong className="text-foreground">Your control.</strong> You can opt out of leaderboards and remove shared items from your settings. Copies already made by others are outside our control.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={7} title="Who we share information with">
            <p>We do not sell or rent your personal information. We share it only in these limited situations:</p>
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold">Recipient</th>
                    <th className="py-3 px-4 font-bold">Why</th>
                    <th className="py-3 px-4 font-bold">Safeguards</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {sharingRows.map((row) => (
                    <tr key={row.recipient}>
                      <td className="py-3 px-4 font-semibold text-foreground align-top">{row.recipient}</td>
                      <td className="py-3 px-4 align-top">{row.why}</td>
                      <td className="py-3 px-4 align-top">{row.safeguards}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Your individual trading data is never shown to other users unless you choose to share it. We may share aggregated or de-identified statistics that do not identify you.
            </p>
          </SectionCard>

          <SectionCard num={8} title="Cookies and analytics">
            <p>
              We use cookies and similar technologies to keep you signed in, remember your preferences and measure how the Service is used. Our analytics partners may receive standard technical information such as IP address and browser type. You can manage or block cookies in your browser settings, though some features may not work as well without them.
            </p>
          </SectionCard>

          <SectionCard num={9} title="Payments">
            <p>
              Payments for Pro and Premium are handled by our payment partner. We receive confirmation of the transaction, the plan, the amount and a reference, but we do not store your full card or bank details. We keep invoice and transaction records as required for tax and accounting purposes. Please also read your payment partner&apos;s privacy policy.
            </p>
          </SectionCard>

          <SectionCard num={10} title="How we protect your information">
            <p>
              We use reasonable technical and organisational safeguards, including encryption of sensitive data in transit and at rest, access controls, restricted staff access and secure infrastructure. No online service can be guaranteed to be completely secure, so we also encourage you to use a strong, unique password and to keep your credentials private. If you believe your account has been compromised, please contact us immediately. If a breach affects your personal data, we will notify you and the authorities as required by law.
            </p>
          </SectionCard>

          <SectionCard num={11} title="How long we keep your data">
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold">Data</th>
                    <th className="py-3 px-4 font-bold">How long</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {retentionRows.map((row) => (
                    <tr key={row.data}>
                      <td className="py-3 px-4 font-semibold text-foreground align-top">{row.data}</td>
                      <td className="py-3 px-4 align-top">{row.howLong}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              If you close your account or ask us to delete your data, we will remove or anonymise it within a reasonable time, except where we must keep certain records to meet legal, tax or security obligations. Backups are overwritten on a regular cycle.
            </p>
          </SectionCard>

          <SectionCard num={12} title="Your rights and choices">
            <p>You may, at any time:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>ask to access or receive a copy of your personal data;</li>
              <li>ask us to correct inaccurate or incomplete information;</li>
              <li>ask us to delete your data and close your account;</li>
              <li>
                withdraw consent you have given, including disconnecting a broker, leaving the leaderboard or removing coach access;
              </li>
              <li>export your trades (for example as CSV) before a plan change;</li>
              <li>opt out of marketing emails using the unsubscribe link or by writing to us;</li>
              <li>nominate another person to exercise your rights if you are unable to, as the law allows.</li>
            </ul>
            <p>
              To use any of these rights, or to raise a concern about how we handle your data, email{" "}
              <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                support@tradinglekha.com
              </Link>
              . We may need to verify your identity first. We aim to respond within 30 days and will work with you to resolve the matter. If you are not satisfied, you may approach the Data Protection Board of India or other competent authority as the law allows.
            </p>
          </SectionCard>

          <SectionCard num={13} title="Children">
            <p>
              The Service is intended for adults and is not directed at anyone under 18. If you believe a minor has provided us with personal information, please contact us and we will remove it.
            </p>
          </SectionCard>

          <SectionCard num={14} title="Where your data is processed">
            <p>
              Your information may be stored and processed on servers located in India or other countries where our service providers operate. Wherever it is processed, we take steps to ensure it is handled with appropriate protection and in line with applicable law.
            </p>
          </SectionCard>

          <SectionCard num={15} title="Third-party links">
            <p>
              The Service may link to broker sites, sponsors, coaches or other third parties. We do not control their practices and this policy does not apply to them. Please read their privacy policies.
            </p>
          </SectionCard>

          <SectionCard num={16} title="Changes to this policy">
            <p>
              We may update this policy from time to time, for example when we add features or change plans. When we make material changes, we will update the date at the top and notify you by email or within the Service. Continued use of the Service after an update means you accept the revised policy. If you do not agree, you may stop using the Service and close your account.
            </p>
          </SectionCard>

          <SectionCard num={17} title="Contact us and grievance redressal">
            <p>Questions, concerns or requests about privacy are always welcome.</p>
            <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold w-36 sm:w-44" />
                    <th className="py-3 px-4 font-bold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-foreground">Company</td>
                    <td className="py-3 px-4 text-foreground font-semibold">TRADING LEKHA</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-foreground">Email</td>
                    <td className="py-3 px-4">
                      <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                        support@tradinglekha.com
                      </Link>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-foreground">Response time</td>
                    <td className="py-3 px-4">We acknowledge grievances promptly and aim to resolve them within 30 days.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </SectionCard>
        </section>
      </main>

      <ShapeWaves />
    </div>
  );
}
