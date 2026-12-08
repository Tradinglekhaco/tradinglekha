import Link from "next/link";
import { ShapeWaves } from "@/components/shape-waves";
import { PublicNavbar } from "@/components/public-navbar";
import type { Metadata } from "next";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Terms and Conditions | Trading Lekha",
  description:
    "The agreement between you and Trading Lekha for using our trading journal and analytics Service.",
};

const planRows = [
  {
    feature: "Price",
    essential: "Free",
    pro: "₹299 per month",
    premium: "₹2,799 per year",
  },
  {
    feature: "Trading profiles",
    essential: "1 isolated profile (Forex, Crypto, Gold, Indian markets)",
    pro: "2 profiles (primary and secondary)",
    premium: "3 profiles (multi)",
  },
  {
    feature: "Trade history retention",
    essential: "90-day rolling history",
    pro: "2 years, plus 14-day grace",
    premium: "Lifetime (never pruned)",
  },
  {
    feature: "Dashboard",
    essential: "Net P&L, win %, profit factor",
    pro: "Advanced analytics: Performance, Time, Habits, Insights and Risk",
    premium: "Consolidated cross-profile dashboard",
  },
  {
    feature: "Trade log",
    essential: "Manual entry and CSV import",
    pro: "Included",
    premium: "Included",
  },
  {
    feature: "Calendar",
    essential: "Daily plan and review",
    pro: "Included",
    premium: "Included",
  },
  {
    feature: "Leaderboard and achievements",
    essential: "✓",
    pro: "✓",
    premium: "✓",
  },
  {
    feature: "Discipline Tracker",
    essential: "—",
    pro: "Full, with Execution Quality Dial",
    premium: "Included",
  },
  {
    feature: "Risk Calculator",
    essential: "—",
    pro: "With position sizing",
    premium: "Included",
  },
  {
    feature: "Psychology Tracker",
    essential: "—",
    pro: "With Cognitive Radar",
    premium: "Included",
  },
  {
    feature: "Trade Replay and Coach platform",
    essential: "—",
    pro: "—",
    premium: "✓",
  },
  {
    feature: "P&L card",
    essential: "—",
    pro: "—",
    premium: "✓",
  },
  {
    feature: "Study notes and playbook setups",
    essential: "—",
    pro: "—",
    premium: "Unlimited",
  },
  {
    feature: "Support",
    essential: "Standard",
    pro: "Standard",
    premium: "Priority Support",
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

export default function TermsPage() {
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
              Terms and Conditions
            </h1>
            <p className="text-base md:text-lg text-foreground/85 leading-relaxed font-medium">
              The agreement between you and Trading Lekha for using our trading journal and analytics Service.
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
                  <td className="py-3 px-4 text-muted-foreground">4 December 2026 (Version 2.0)</td>
                </tr>
                <tr>
                  <th className="py-3 px-4 font-bold text-foreground bg-black/[0.02] dark:bg-white/[0.02]">
                    Applies to
                  </th>
                  <td className="py-3 px-4 text-muted-foreground">
                    The Trading Lekha website, web app and all related services (the &quot;Service&quot;), including the Essential (Free), Pro and Premium plans.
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

          {/* Key points in plain language */}
          <div className="p-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
            <h2 className="text-base font-bold text-foreground">Key points in plain language</h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              <li>
                Trading Lekha is a journaling and analytics tool. It is not a broker, and it does not give investment advice or place trades for you.
              </li>
              <li>
                You must be 18 or older and keep your login secure. You own your trading data; we only use it to run the Service for you.
              </li>
              <li>
                Plans: Essential is free, Pro is ₹299 per month and Premium is ₹2,799 per year. Limits on profiles, history depend on your plan.
              </li>
              <li>
                &quot;Unlimited&quot; Premium means unlimited for normal personal use, not automated or bulk use.
              </li>
              <li>
                Trading carries real financial risk. Our scores and analytics are for self-review, not recommendations.
              </li>
              <li>
                Please use the Service lawfully and respectfully. We may suspend accounts that break these Terms.
              </li>
              <li>
                Indian law applies, and disputes are first handled by talking to us at{" "}
                <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                  support@tradinglekha.com
                </Link>
                .
              </li>
            </ul>
          </div>
        </section>

        {/* Detailed Sections */}
        <section className="w-full max-w-[1000px] mx-auto px-6 py-4 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <SectionCard num={1} title="Acceptance of these Terms">
            <p>
              These Terms and Conditions (the &quot;Terms&quot;) form a binding agreement between you and Trading Lekha. By creating an account, clicking to accept, or using the Service, you confirm that you have read and agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the Service.
            </p>
            <p>
              We may update these Terms from time to time. If a change is material, we will notify you by email or within the Service before it takes effect. Continued use after the effective date means you accept the updated Terms.
            </p>
          </SectionCard>

          <SectionCard num={2} title="Eligibility">
            <ul className="list-disc pl-5 space-y-2">
              <li>You must be at least 18 years old and capable of entering a binding contract under Indian law.</li>
              <li>You must provide accurate information and keep it up to date.</li>
              <li>If you use the Service on behalf of an organisation, you confirm you have authority to bind it.</li>
              <li>
                You must not use the Service if you have previously been suspended or removed by us for breach of these Terms, unless we have agreed in writing.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={3} title="About the Service">
            <p>
              Trading Lekha is a trading journal and performance analytics platform. It lets you record trades (manually, by CSV import, or through a connected broker), review your results, track discipline, risk and psychology, and, on eligible plans, use replay and coaching tools.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Trading Lekha is <strong className="text-foreground">not</strong> a stockbroker, exchange, investment adviser, research analyst or portfolio manager.
              </li>
              <li>We do not hold your money, execute trades, or give buy, sell or hold recommendations.</li>
              <li>
                Features may be improved, changed or retired over time. Features described as upcoming or in preview may change or not launch.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={4} title="Your account">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                You are responsible for all activity under your account and for keeping your password and any connected-broker access private.
              </li>
              <li>
                Tell us immediately at{" "}
                <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                  support@tradinglekha.com
                </Link>{" "}
                if you suspect unauthorized use.
              </li>
              <li>One person per account. Accounts may not be shared, sold or transferred.</li>
              <li>
                Each plan includes a set number of trading profiles. Profiles are for your own trading and may not be used to run journals for other people, unless through the coach features we provide.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={5} title="Plans, pricing and features">
            <p>
              The Service is offered in three plans. Prices are in Indian Rupees (₹), inclusive of applicable GST. Higher plans include the features of lower plans unless stated otherwise.
            </p>
            <div className="overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-black/[0.03] dark:bg-white/[0.04] border-b border-black/10 dark:border-white/10 text-foreground">
                    <th className="py-3 px-4 font-bold">Feature</th>
                    <th className="py-3 px-4 font-bold">Essential</th>
                    <th className="py-3 px-4 font-bold">Pro</th>
                    <th className="py-3 px-4 font-bold">Premium</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 dark:divide-white/10">
                  {planRows.map((row) => (
                    <tr key={row.feature}>
                      <td className="py-2.5 px-4 font-semibold text-foreground">{row.feature}</td>
                      <td className="py-2.5 px-4">{row.essential}</td>
                      <td className="py-2.5 px-4">{row.pro}</td>
                      <td className="py-2.5 px-4">{row.premium}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              We may change features, limits or prices. We will give you reasonable notice of any change that reduces what your paid plan includes or increases its price, and a change will not apply to a paid period you have already purchased.
            </p>
          </SectionCard>

          <SectionCard num={6} title="Billing, renewal, cancellation and refunds">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Payment.</strong> Pro is billed monthly and Premium is billed yearly, in advance, through our payment partner. You authorise us and our payment partner to charge the price shown at checkout, plus any applicable taxes.
              </li>
              <li>
                <strong className="text-foreground">Renewal.</strong> Your plan renews automatically at the end of each period until you cancel.
              </li>
              <li>
                <strong className="text-foreground">Cancellation.</strong> You can cancel a paid plan at any time from your account. Cancellation stops future charges, and you keep paid features until the end of the period you have paid for.
              </li>
              <li>
                <strong className="text-foreground">Refunds.</strong> Fees are non-refundable except for duplicate or erroneous charges, where we failed to provide the Service, or where the law requires otherwise. Send refund requests to{" "}
                <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                  support@tradinglekha.com
                </Link>{" "}
                with your transaction reference.
              </li>
              <li>
                <strong className="text-foreground">Failed payments.</strong> If a payment fails, we may retry it and, if it still fails, move your account to Essential.
              </li>
              <li>
                <strong className="text-foreground">Taxes and invoices.</strong> We will issue invoices as required by law. You are responsible for any taxes that apply to you.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={7} title="Changing or ending your plan">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Upgrades.</strong> New features and higher limits are available as soon as payment is confirmed.
              </li>
              <li>
                <strong className="text-foreground">Downgrades and expiry.</strong> If you move to a plan with fewer profiles, or a shorter history window, the new limits apply. Extra profiles become read-only, and history outside the new window remains available for a 14-day grace period so you can export it, after which it may be permanently removed.
              </li>
              <li>
                <strong className="text-foreground">Your responsibility.</strong> Please export any data you want to keep (for example as CSV) before changing or cancelling a plan.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={8} title="Your content and data">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Ownership.</strong> You own the trades, notes, screenshots, tags and other content you submit.
              </li>
              <li>
                <strong className="text-foreground">Licence to us.</strong> You give us a limited, non-exclusive, worldwide licence to host, process, display and back up Your Content only to operate, secure and support the Service for you, as described in our Privacy Policy.
              </li>
              <li>
                <strong className="text-foreground">No model training.</strong> We do not use Your Content to train AI models.
              </li>
              <li>
                <strong className="text-foreground">Your promise.</strong> You confirm that Your Content is yours to submit, is lawful, and does not infringe anyone&apos;s rights or include other people&apos;s confidential data.
              </li>
              <li>
                <strong className="text-foreground">Accuracy.</strong> Results depend on what you enter, import or sync. You are responsible for checking that your data is correct.
              </li>
              <li>
                <strong className="text-foreground">Backups.</strong> We take reasonable steps to protect your data, but you should keep your own copy of important records.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={9} title="Broker connections and third-party services">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Connecting a broker or platform (including MT4/MT5 and supported Indian brokers) is optional and uses read-only access to your trading activity.
              </li>
              <li>
                You must have the right to connect the account and must follow your broker&apos;s own terms. We are not responsible for a broker&apos;s data, outages, errors or API changes.
              </li>
              <li>
                Supported brokers and sync methods may change. Syncing may be delayed or interrupted, and imported data may be incomplete.
              </li>
              <li>
                You can disconnect a broker at any time. We do not endorse any broker, prop firm or other third party shown or linked in the Service.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={10} title="Leaderboards, achievements and public sharing">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Taking part in leaderboards is subject to fair play. Do not submit false, manipulated or demo trades to gain rank or rewards.
              </li>
              <li>
                We may remove rankings, achievements or shared items, and adjust or reset leaderboards, if we suspect manipulation or error.
              </li>
              <li>
                If you share a trade, report or P&amp;L card, others may see, copy or re-share it. Do not share anything you wish to keep private.
              </li>
              <li>
                Sponsored blocks, prizes and promotions on leaderboards may be subject to additional rules shown with them.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={11} title="Not financial advice, and risk disclosure">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                The Service, including analytics, discipline scores, risk calculations, position-size outputs, insights and coaching tools, is provided for information and self-review only.
              </li>
              <li>
                Nothing in the Service is investment, legal, tax or accounting advice, or a recommendation to buy, sell or hold any instrument. Trading Lekha is not registered with SEBI as an investment adviser or research analyst.
              </li>
              <li>
                Trading in Forex, crypto, commodities, derivatives and securities carries a high risk of loss, and you can lose more than you expect. Past performance does not guarantee future results.
              </li>
              <li>
                Calculators and scores rely on the information you enter and on simplifying assumptions. Verify results before acting.
              </li>
              <li>
                You alone are responsible for your trading decisions. Consider speaking to a registered adviser.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={12} title="Acceptable use">
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>break any law or regulation, or use the Service for money laundering, fraud, market manipulation or deceptive schemes;</li>
              <li>upload malware, or attempt to probe, scan, disrupt, overload or bypass security or plan limits of the Service;</li>
              <li>scrape, copy, reverse engineer, decompile or extract source code, data or models from the Service, except as the law allows;</li>
              <li>use bots or automation to log trades, create accounts, or run AI scans beyond fair use;</li>
              <li>share, resell or sublicense your account, or use it to provide a competing service;</li>
              <li>harass, impersonate or mislead others, or post unlawful, hateful or infringing content in any shared area;</li>
              <li>enter another person&apos;s data or credentials without permission;</li>
              <li>misrepresent your trading results or our Service, including in promotions that use our P&amp;L cards.</li>
            </ul>
          </SectionCard>

          <SectionCard num={13} title="Intellectual property">
            <p>
              The Service, including its software, design, text, graphics, logos, trademarks, scores and analytics methods, belongs to Trading Lekha or its licensors and is protected by law. Subject to these Terms, we grant you a personal, limited, non-exclusive, non-transferable, revocable right to use the Service for your own trading review. You may share your own P&amp;L cards and public shares, but you may not remove our branding from them. If you send us feedback or ideas, you allow us to use them freely without obligation to you.
            </p>
          </SectionCard>

          <SectionCard num={14} title="Sponsors, affiliates and promotions">
            <p>
              The Service may show sponsored placements, partner offers or affiliate links, including to brokers. We may earn a fee or commission if you use them. Such placements are marked where required and are not recommendations. Your dealings with any sponsor or partner are solely between you and them.
            </p>
          </SectionCard>

          <SectionCard num={15} title="Privacy">
            <p>
              Our{" "}
              <Link href="/privacy" className="text-emerald-500 underline font-medium">
                Privacy Policy
              </Link>{" "}
              explains how we collect and use your information, including retention by plan, broker connections, AI processing, leaderboards and coach access. It forms part of these Terms.
            </p>
          </SectionCard>

          <SectionCard num={16} title="Suspension and termination">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">By you.</strong> You may stop using the Service and close your account at any time from settings or by emailing{" "}
                <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                  support@tradinglekha.com
                </Link>
                .
              </li>
              <li>
                <strong className="text-foreground">By us.</strong> We may suspend or terminate your access, with notice where reasonable, if you breach these Terms, create risk or legal exposure for us or others, fail to pay, or if we must do so by law. We may end the Service or a plan with reasonable notice.
              </li>
              <li>
                <strong className="text-foreground">Effect.</strong> Paid fees already used are not refunded, except as required by law. We will handle your data as described in the Privacy Policy, and you should export what you need beforehand.
              </li>
              <li>
                <strong className="text-foreground">Survival.</strong> Sections that by nature should continue (including ownership, disclaimers, liability, indemnity and governing law) survive termination.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={17} title="Disclaimers">
            <p>
              The Service is provided &quot;as is&quot; and &quot;as available&quot;. To the fullest extent permitted by law, we disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, accuracy and non-infringement. We do not promise that the Service will be uninterrupted, error-free or secure, that data from brokers or AI scans will be accurate or complete, or that using the Service will improve your trading results.
            </p>
          </SectionCard>

          <SectionCard num={18} title="Limitation of liability">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                To the extent permitted by law, Trading Lekha and its founders, directors, employees and partners are not liable for indirect, incidental, special, consequential or punitive loss, or for loss of profits, trading losses, opportunity, data or goodwill arising from your use of the Service.
              </li>
              <li>
                Nothing in these Terms excludes liability that cannot be excluded by law, such as for fraud or wilful misconduct.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={19} title="Indemnity">
            <p>
              You agree to compensate and hold harmless Trading Lekha and its team from claims, losses and reasonable costs arising out of your breach of these Terms, Your Content, your misuse of the Service, or your violation of any law or third-party right.
            </p>
          </SectionCard>

          <SectionCard num={20} title="Availability, beta features and force majeure">
            <p>
              We aim to keep the Service available but may suspend it for maintenance, upgrades or reasons beyond our control. Beta or preview features are provided without commitment and may be changed or removed. We are not liable for delay or failure caused by events beyond our reasonable control, including outages of internet, cloud, payment, broker or AI providers, natural events, strikes, regulatory action or cyber attacks.
            </p>
          </SectionCard>

          <SectionCard num={21} title="Governing law and disputes">
            <ul className="list-disc pl-5 space-y-2">
              <li>These Terms are governed by the laws of India.</li>
              <li>
                Please first contact us at{" "}
                <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                  support@tradinglekha.com
                </Link>
                . We will try in good faith to resolve any dispute within 30 days.
              </li>
              <li>
                If it is not resolved, the dispute will be referred to arbitration by a sole arbitrator under the Arbitration and Conciliation Act, 1996. The seat and venue will be New Delhi, and the language will be English.
              </li>
              <li>
                Subject to arbitration, the courts at New Delhi have exclusive jurisdiction. Consumers keep any rights that cannot be waived under applicable law.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={22} title="Notices and electronic communication">
            <p>
              You agree that we may send notices by email to your registered address or within the Service. Notices to us should be sent to{" "}
              <Link href="mailto:support@tradinglekha.com" className="text-emerald-500 underline">
                support@tradinglekha.com
              </Link>
              . These Terms and our notices are electronic records under the Information Technology Act, 2000 and do not require a physical signature.
            </p>
          </SectionCard>

          <SectionCard num={23} title="General">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Entire agreement.</strong> These Terms and the Privacy Policy are the whole agreement between you and us about the Service.
              </li>
              <li>
                <strong className="text-foreground">Severability.</strong> If any part is found unenforceable, the rest stays in effect.
              </li>
              <li>
                <strong className="text-foreground">No waiver.</strong> Delay in enforcing a right is not a waiver of it.
              </li>
              <li>
                <strong className="text-foreground">Assignment.</strong> You may not transfer your rights under these Terms. We may assign ours in a merger, acquisition or reorganisation.
              </li>
              <li>
                <strong className="text-foreground">Language.</strong> If these Terms are translated, the English version prevails.
              </li>
            </ul>
          </SectionCard>

          <SectionCard num={24} title="Contact and grievance redressal">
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
                    <td className="py-3 px-4">We acknowledge complaints promptly and aim to resolve them within 30 days.</td>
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
