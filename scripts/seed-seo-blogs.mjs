import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";

const { Client } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}

const DEMO_BLOGS = [
  {
    slug: "complete-guide-free-trading-journal-2026",
    title: "The Complete Guide to Keeping a Free Trading Journal in 2026 (F&O, Equities, Forex & Crypto)",
    excerpt:
      "Learn how disciplined traders use a structured trading journal to calculate true net P&L, uncover hidden behavioral leaks, and turn raw trade logs into repeatable edge.",
    category: "Trading Journal",
    tags: ["Trading Journal", "Execution Discipline", "Net P&L", "Indian F&O", "Forex"],
    hashtags: ["#TradingJournal", "#Tradinglekha", "#TradingDiscipline", "#StockMarketIndia", "#ForexTrading"],
    seoKeywords: [
      "free trading journal",
      "best trading journal for traders",
      "online trading journal India",
      "F&O trading journal",
      "options trading journal",
      "crypto trading journal",
      "forex trading journal",
      "trade tracker",
      "Tradinglekha",
    ],
    authorName: "Tradinglekha Editorial",
    isFeatured: true,
    contentHtml: `
      <h2>Why 90% of Active Traders Fail Without a Structured Trading Journal</h2>
      <p>Most traders spend hours analyzing candlestick patterns, option chains, and order flow—yet never audit the one variable that actually determines long-term profitability: <strong>their own execution behavior</strong>. A free trading journal bridges the gap between strategy theory and real-money results.</p>
      <h2>What Makes a Modern Trading Journal Effective?</h2>
      <ul>
        <li><strong>True Net P&amp;L Tracking:</strong> Gross profit is misleading when brokerage, STT, exchange fees, and slippage erode edge. Always track net P&amp;L after costs in both INR and USD.</li>
        <li><strong>Automated Broker CSV Import:</strong> Manual spreadsheets break down after 20 trades. Syncing Zerodha, Groww, AngelOne, Dhan, MetaTrader, or Binance CSVs preserves exact timestamps and quantities.</li>
        <li><strong>Setup &amp; Timeframe Tagging:</strong> Separate your A+ setups from impulsive mid-session entries so you know which playbook actually pays you.</li>
        <li><strong>Screenshot &amp; Chart Archiving:</strong> Attach pre-entry and exit chart screenshots to every trade so you can review market structure objectively on weekends.</li>
      </ul>
      <h2>Deep Analysis: The 4 Metrics Every Trader Should Review Weekly</h2>
      <p>Instead of staring at daily P&amp;L swings, audit four core metrics every Sunday: <strong>Win Rate</strong>, <strong>Profit Factor</strong> (gross profit divided by gross loss), <strong>Average R-Multiple</strong> (actual return relative to initial risk), and <strong>Plan Adherence</strong>.</p>
      <blockquote>Discipline is not about predicting the next candle—it is about executing your tested rules with zero emotional leakage.</blockquote>
      <h2>Start Journaling Free with Tradinglekha</h2>
      <p>Tradinglekha gives traders a fast, clutter-free workspace to log trades, attach chart screenshots, import broker CSVs, and score execution discipline across Indian and global markets.</p>
    `,
  },
  {
    slug: "stop-revenge-trading-6-pillar-behavioral-audit",
    title: "How to Stop Revenge Trading & Overtrading: A 6-Pillar Behavioral Audit Framework",
    excerpt:
      "A quantitative breakdown of how revenge trading, FOMO entries, and post-loss sizing spikes destroy profitable strategies—and how to detect them automatically.",
    category: "Trading Psychology",
    tags: ["Trading Psychology", "Revenge Trading", "Overtrading", "Behavioral Audit"],
    hashtags: ["#TradingPsychology", "#RevengeTrading", "#RiskManagement", "#Discipline"],
    seoKeywords: [
      "how to stop revenge trading",
      "overtrading cure",
      "trading psychology journal",
      "behavioral audit trading",
      "trading discipline tracker",
      "FOMO trading prevention",
    ],
    authorName: "Tradinglekha Research",
    isFeatured: false,
    contentHtml: `
      <h2>The Hidden Cost of Emotional Leaks</h2>
      <p>When a trader reviews 100 trades, they often discover a surprising truth: their core strategy is profitable, but <strong>5 to 10 emotional trades</strong> wiped out an entire month of disciplined gains. These are behavioral leaks.</p>
      <h2>The 6 Pillars of Execution Discipline</h2>
      <ol>
        <li><strong>Pre-Market Plan Adherence:</strong> Did the trade match a pre-defined setup and session window?</li>
        <li><strong>Stop-Loss Integrity:</strong> Was a hard stop-loss placed at entry and respected without widening?</li>
        <li><strong>Post-Loss Cooldown:</strong> Did you wait after a losing trade instead of immediately clicking back in?</li>
        <li><strong>Position Sizing Consistency:</strong> Did risk per trade stay within your 1%–2% rule, or did you double down to recover?</li>
        <li><strong>Daily Loss Limit Compliance:</strong> Did you stop trading once your max daily drawdown was hit?</li>
        <li><strong>Session Timing Discipline:</strong> Are your losses clustered in the last hour of the market or during low-liquidity chop?</li>
      </ol>
      <h2>How to Eliminate Revenge Trading in 14 Days</h2>
      <p>Tag every trade with your emotional state (Focused, FOMO, Revenge, Anxious) inside your trading journal. Within two weeks, your analytics will show the exact rupee or dollar cost of each emotion—making it impossible to ignore.</p>
    `,
  },
  {
    slug: "profit-factor-expectancy-r-multiple-deep-analysis",
    title: "Profit Factor, Expectancy & R-Multiple: Deep Quantitative Analysis of Your Trading Edge",
    excerpt:
      "Win rate alone tells you nothing. Learn how institutional traders combine Profit Factor, Risk-to-Reward, and R-Multiples to scale winning systems safely.",
    category: "Risk Management",
    tags: ["Profit Factor", "R-Multiple", "Expectancy", "Quantitative Trading"],
    hashtags: ["#ProfitFactor", "#RMultiple", "#TradingAnalytics", "#Edge"],
    seoKeywords: [
      "profit factor in trading",
      "what is a good profit factor",
      "r multiple trading calculator",
      "trading expectancy formula",
      "avg win vs avg loss",
      "risk reward ratio journal",
    ],
    authorName: "Tradinglekha Research",
    isFeatured: false,
    contentHtml: `
      <h2>Why Win Rate Alone Is a Trap</h2>
      <p>A trader with an 80% win rate can still blow up an account if their average loss is 5x larger than their average winner. Conversely, a trend follower with a 38% win rate can compound steadily with a 3:1 payoff ratio.</p>
      <h2>The Three Formulas That Define Your Edge</h2>
      <ul>
        <li><strong>Profit Factor:</strong> <code>Total Gross Profit / Total Gross Loss</code>. A Profit Factor above <strong>1.50</strong> indicates a healthy, sustainable edge; above <strong>2.00</strong> is elite.</li>
        <li><strong>R-Multiple:</strong> <code>Net P&amp;L / Initial Risk Amount</code>. Measuring every trade in "R" normalizes performance across different instruments and account sizes.</li>
        <li><strong>Mathematical Expectancy:</strong> <code>(Win% × Avg Win) - (Loss% × Avg Loss)</code>. Positive expectancy means every trade you take following your rules pays you over a large sample.</li>
      </ul>
      <h2>Using Expectancy to Size Up Safely</h2>
      <p>Never increase lot size based on a 3-day winning streak. Only scale risk when your rolling 50-trade Profit Factor and Plan Adherence score remain consistently positive.</p>
    `,
  },
  {
    slug: "broker-csv-sync-turning-trade-logs-into-alpha",
    title: "Automated Broker CSV Sync: Turning Raw Execution Logs into Actionable Trading Alpha",
    excerpt:
      "Stop wasting hours copying order books into spreadsheets. Discover how automated broker CSV normalization unlocks time-of-day, setup, and instrument analytics.",
    category: "Playbook & Analytics",
    tags: ["Broker CSV", "Trade Analytics", "Zerodha", "MT4", "MT5", "TradingView"],
    hashtags: ["#BrokerSync", "#TradingAnalytics", "#AutomatedJournaling", "#Tradinglekha"],
    seoKeywords: [
      "broker csv trade import",
      "zerodha tradebook csv journal",
      "mt4 mt5 trade journal import",
      "trading analytics software",
      "trade log analyzer",
      "automated trading journal",
    ],
    authorName: "Tradinglekha Editorial",
    isFeatured: false,
    contentHtml: `
      <h2>Why Spreadsheets Break Down for Active Traders</h2>
      <p>Copy-pasting executions into Excel or Notion introduces rounding errors, misses partial fills, and becomes a chore you skip on red days—which are the exact days you need to review most.</p>
      <h2>What Clean CSV Trade Ingestion Unlocks</h2>
      <ul>
        <li><strong>Hour-by-Hour P&amp;L Heatmaps:</strong> Discover whether your edge peaks in the opening 45 minutes or during afternoon breakouts.</li>
        <li><strong>Symbol &amp; Asset Class Breakdown:</strong> See if Nifty/BankNifty options are carrying your equity swings—or vice versa.</li>
        <li><strong>Holding Time Analysis:</strong> Compare average hold duration on winners versus losers to spot premature exits and oversized bags.</li>
      </ul>
      <h2>Build a Repeatable Weekly Review Ritual</h2>
      <p>Export your broker tradebook CSV every Friday, import it in seconds, attach your key chart screenshots, and grade your execution before the next week opens.</p>
    `,
  },
];

async function main() {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS "blog_posts" (
        "id" TEXT PRIMARY KEY,
        "slug" TEXT UNIQUE NOT NULL,
        "title" TEXT NOT NULL,
        "excerpt" TEXT NOT NULL,
        "content_html" TEXT NOT NULL,
        "cover_image" TEXT,
        "category" TEXT NOT NULL DEFAULT 'Trading Psychology',
        "tags_json" TEXT NOT NULL DEFAULT '[]',
        "hashtags_json" TEXT NOT NULL DEFAULT '[]',
        "seo_keywords_json" TEXT NOT NULL DEFAULT '[]',
        "author_name" TEXT NOT NULL DEFAULT 'Tradinglekha Editorial',
        "read_time_minutes" INTEGER NOT NULL DEFAULT 4,
        "is_featured" BOOLEAN NOT NULL DEFAULT false,
        "is_published" BOOLEAN NOT NULL DEFAULT true,
        "published_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    let inserted = 0;
    for (const post of DEMO_BLOGS) {
      const words = post.contentHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().split(" ").length;
      const readTime = Math.max(1, Math.ceil(words / 200));
      const res = await client.query(
        `
        INSERT INTO "blog_posts" (
          "id", "slug", "title", "excerpt", "content_html", "cover_image",
          "category", "tags_json", "hashtags_json", "seo_keywords_json",
          "author_name", "read_time_minutes", "is_featured", "is_published"
        ) VALUES ($1, $2, $3, $4, $5, NULL, $6, $7, $8, $9, $10, $11, $12, true)
        ON CONFLICT ("slug") DO NOTHING
        RETURNING "id";
        `,
        [
          `blog_${crypto.randomUUID()}`,
          post.slug,
          post.title,
          post.excerpt,
          post.contentHtml.trim(),
          post.category,
          JSON.stringify(post.tags),
          JSON.stringify(post.hashtags),
          JSON.stringify(post.seoKeywords),
          post.authorName,
          readTime,
          post.isFeatured,
        ]
      );
      if (res.rowCount > 0) inserted++;
    }

    console.log(`Seeded ${inserted} new demo SEO blog posts (total demo templates: ${DEMO_BLOGS.length}).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Blog seed failed:", err);
  process.exit(1);
});
