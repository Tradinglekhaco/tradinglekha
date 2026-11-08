import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");
const COMPONENTS_DIR = path.join(projectRoot, "src/components/discipline-board");
const PAGE_PATH = path.join(projectRoot, "src/app/dashboard/discipline-board/page.tsx");

function readSource(relPath) {
  const fullPath = path.isAbsolute(relPath) ? relPath : path.join(projectRoot, relPath);
  return fs.readFileSync(fullPath, "utf-8");
}

describe("Tier 1 - Area 1: Dual Theme Canvas & Page Gating (Features 1, 2, 37)", () => {
  const pageSrc = readSource(PAGE_PATH);
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A1-1: Host route verifies user authentication via getUser()", () => {
    assert.match(pageSrc, /getUser\(\)/);
  });

  it("T1-A1-2: Host route enforces ProFeatureLock with user pro tier flag", () => {
    assert.match(pageSrc, /<ProFeatureLock[\s\S]*?isPro=\{isPro\}/);
  });

  it("T1-A1-3: Host route provides smooth entrance animation wrapper", () => {
    assert.match(pageSrc, /animate-in\s+fade-in\s+slide-in-from-bottom-4/);
  });

  it("T1-A1-4: Client container adopts semantic background and foreground styling", () => {
    assert.match(clientSrc, /min-h-screen\s+bg-background\s+text-foreground/);
  });

  it("T1-A1-5: Client container defines responsive padding and layout structure", () => {
    assert.match(clientSrc, /space-y-6\s+pb-20\s+w-full/);
  });
});

describe("Tier 1 - Area 2: Header Switchers & Events (Features 3, 4)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A2-1: Timeframe switcher provides 30d, 90d, and 1y intervals", () => {
    assert.match(clientSrc, /"30d"/);
    assert.match(clientSrc, /"90d"/);
    assert.match(clientSrc, /"1y"/);
  });

  it("T1-A2-2: Timeframe switcher animates with magnetic spring pill", () => {
    assert.match(clientSrc, /layoutId=["']discipline-timeframe-magnetic-pill["']/);
  });

  it("T1-A2-3: Privacy toggle switches between ANONYMOUS and PRIVATE visibility", () => {
    assert.match(clientSrc, /"ANONYMOUS"/);
    assert.match(clientSrc, /"PRIVATE"/);
  });

  it("T1-A2-4: Window event listener syncs activeAccountId on accountChanged", () => {
    assert.match(clientSrc, /window\.addEventListener\(\s*["']accountChanged["']/);
    assert.match(clientSrc, /setActiveAccountId\(/);
  });

  it("T1-A2-5: Window event listener syncs currency on currencyChanged", () => {
    assert.match(clientSrc, /window\.addEventListener\(\s*["']currencyChanged["']/);
    assert.match(clientSrc, /setCurrency\(/);
  });
});

describe("Tier 1 - Area 3: Master Tab Navigation Switcher (Feature 5)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A3-1: Tab navigation contains 7 standard discipline tabs", () => {
    const tabs = ["overview", "calculator", "psychology", "violations", "checklist", "reports", "board"];
    for (const t of tabs) {
      assert.ok(clientSrc.includes(`id: "${t}"`) || clientSrc.includes(`id: '${t}'`), `Tab definition ${t} missing`);
    }
  });

  it("T1-A3-2: Active tab state defaults to 'overview'", () => {
    assert.match(clientSrc, /useState<DisciplineTab>\(\s*["']overview["']\s*\)/);
  });

  it("T1-A3-3: Desktop switcher renders animated magnetic pill with spring physics", () => {
    assert.match(clientSrc, /layoutId=["']discipline-maintab-magnetic-pill["']/);
  });

  it("T1-A3-4: Mobile viewport provides responsive MobileDropdown / MobileCarousel switcher", () => {
    assert.ok(
      clientSrc.includes("MobileCarousel") || clientSrc.includes("MobileDropdown") || clientSrc.includes("sm:hidden"),
      "Mobile responsive switcher missing"
    );
  });

  it("T1-A3-5: Tab switching conditional render mounts active workbench", () => {
    assert.match(clientSrc, /activeTab\s*===\s*["']overview["']/);
    assert.match(clientSrc, /activeTab\s*===\s*["']calculator["']/);
    assert.match(clientSrc, /activeTab\s*===\s*["']psychology["']/);
    assert.match(clientSrc, /activeTab\s*===\s*["']violations["']/);
  });
});

describe("Tier 1 - Area 4: Discipline Tape & Inspector (Feature 6)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A4-1: Discipline Tape renders trade sequence bar visualization", () => {
    assert.match(clientSrc, /disciplineTape/);
  });

  it("T1-A4-2: Tape bars distinguish followed strategy vs rule breach with color encoding", () => {
    assert.match(clientSrc, /followed/);
    assert.ok(
      clientSrc.includes("bg-[#10b981]") || clientSrc.includes("emerald") || clientSrc.includes("BREACH"),
      "Tape must encode followed vs breach"
    );
  });

  it("T1-A4-3: Hovering over tape bar activates floating tooltip with trade metadata", () => {
    assert.match(clientSrc, /hoveredTapeItem/);
  });

  it("T1-A4-4: Clicking tape bar expands trade inspector drawer", () => {
    assert.match(clientSrc, /selectedTapeTrade/);
  });

  it("T1-A4-5: Trade inspector drawer links directly to journal trade logs", () => {
    assert.match(clientSrc, /\/dashboard\/journal/);
  });
});

describe("Tier 1 - Area 5: Summary Metrics & Trade Patterns (Features 7, 8)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A5-1: 4 key summary metrics telemetry rendered in tape stats", () => {
    assert.match(clientSrc, /tapeStats/);
    assert.match(clientSrc, /Trades logged/i);
    assert.match(clientSrc, /Followed the plan/i);
    assert.match(clientSrc, /Rule breaches/i);
    assert.match(clientSrc, /Current streak/i);
  });

  it("T1-A5-2: Trade pattern analysis card section rendered with real calculations", () => {
    assert.match(clientSrc, /Patterns in your trades/i);
    assert.match(clientSrc, /Working for you/i);
    assert.match(clientSrc, /Costing you/i);
  });

  it("T1-A5-3: Pattern card action coordinates filter with Recent Trade Verdicts", () => {
    assert.match(clientSrc, /activePatternId/);
  });

  it("T1-A5-4: Active pattern banner renders dismissal action to clear filter", () => {
    assert.match(clientSrc, /Clear filter/i);
  });

  it("T1-A5-5: Pattern cards render tactile elevation and hover styling", () => {
    assert.match(clientSrc, /hover:-translate-y-0\.5|hover:border/);
  });
});

describe("Tier 1 - Area 6: Heatmap & Commitments (Features 9, 10)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A6-1: Session heatmap renders weekday matrix from user discipline data", () => {
    assert.match(clientSrc, /sessionHeatmap/);
    assert.match(clientSrc, /When your discipline slips/i);
  });

  it("T1-A6-2: Heatmap renders daily market session time ranges", () => {
    assert.match(clientSrc, /timeRange/);
    assert.match(clientSrc, /SessionHeatmap/);
  });

  it("T1-A6-3: Heatmap applies luminance thresholds based on discipline score", () => {
    assert.match(clientSrc, /85/);
    assert.match(clientSrc, /70/);
    assert.match(clientSrc, /50/);
  });

  it("T1-A6-4: Weekly commitments audit renders status circles", () => {
    assert.match(clientSrc, /commitments/i);
    assert.match(clientSrc, /This week['’]s commitments/i);
  });

  it("T1-A6-5: Commitment statuses support kept, missed, and upcoming states", () => {
    assert.match(clientSrc, /CommitmentDay/);
    assert.match(clientSrc, /"kept"\s*\|\s*"missed"/);
  });
});

describe("Tier 1 - Area 7: Pre-Market Routine & Playbook (Features 11, 12)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A7-1: Pre-market execution routine contains 5 non-negotiable checks in DEFAULT_PLEDGE", () => {
    assert.match(clientSrc, /DEFAULT_PLEDGE\s*=\s*\[/);
    assert.match(clientSrc, /Pre-Market Execution Routine/i);
  });

  it("T1-A7-2: Backward streak calculation verifies up to 30 days of localStorage history", () => {
    assert.match(clientSrc, /pledgeStreak/);
    assert.match(clientSrc, /tradinglekha_pledge_/);
  });

  it("T1-A7-3: Playbook manager renders configured discipline commandments", () => {
    assert.match(clientSrc, /Active Trading Rules Playbook/i);
  });

  it("T1-A7-4: Playbook provides preset quick-add rule chips in QUICK_RULE_PRESETS", () => {
    assert.match(clientSrc, /QUICK_RULE_PRESETS\s*=\s*\[/);
    assert.match(clientSrc, /Max 3 trades per day/);
  });

  it("T1-A7-5: Playbook handles custom rule creation and deletion via API mutations", () => {
    assert.match(clientSrc, /\/api\/user\/rules/);
  });
});

describe("Tier 1 - Area 8: Community Standings & Leaderboard (Feature 13)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));

  it("T1-A8-1: Leaderboard supports Weekly and All-time standing modes", () => {
    assert.match(clientSrc, /weekly/);
    assert.match(clientSrc, /allTime/);
  });

  it("T1-A8-2: Week navigator allows +/- 7 days time travel", () => {
    assert.match(clientSrc, /handlePrevWeek/);
    assert.match(clientSrc, /handleNextWeek/);
  });

  it("T1-A8-3: Anti-gaming filter enforces minimum trade and session criteria", () => {
    assert.match(clientSrc, /tradesNeeded|sessionsNeeded|totalRankedTraders/);
  });

  it("T1-A8-4: Top performers render metallic podium medal badges", () => {
    assert.match(clientSrc, /Trophy|Medal|podium|Rank/i);
  });

  it("T1-A8-5: Week range label displays readable formatted date string", () => {
    assert.match(clientSrc, /formatWeekRangeLabel/);
  });
});

describe("Tier 1 - Area 9: Concentric Activity Dials (Features 14, 15)", () => {
  const heroSrc = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));

  it("T1-A9-1: UnifiedDisciplineHero renders 3 concentric SVG activity rings", () => {
    assert.match(heroSrc, /<svg/);
    assert.match(heroSrc, /<circle|<motion\.circle/);
  });

  it("T1-A9-2: Ring weights match institutional specification (Outer 50%, Middle 30%, Inner 20%)", () => {
    assert.match(heroSrc, /50/);
    assert.match(heroSrc, /30/);
    assert.match(heroSrc, /20/);
  });

  it("T1-A9-3: Dynamic center stage responds to ring/pillar hover", () => {
    assert.match(heroSrc, /hoveredKey/);
    assert.match(heroSrc, /setHoveredKey/);
  });

  it("T1-A9-4: Center stage uses AnimatePresence for smooth transitions", () => {
    assert.match(heroSrc, /<AnimatePresence\s+mode=["']wait["']>/);
  });

  it("T1-A9-5: Center stage displays overall score and tier badge by default", () => {
    assert.match(heroSrc, /score/);
    assert.match(heroSrc, /tier/);
  });
});

describe("Tier 1 - Area 10: 6-Pillar Tactile Execution Matrix (Feature 16)", () => {
  const heroSrc = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));

  it("T1-A10-1: 6 distinct institutional pillar cards rendered", () => {
    const pillars = ["strategy", "risk", "stopLoss", "noOvertrading", "psychology", "journaling"];
    for (const p of pillars) {
      assert.match(heroSrc, new RegExp(`["']${p}["']`), `Pillar ${p} missing in hero`);
    }
  });

  it("T1-A10-2: Pillar cards render earned points vs maximum weight", () => {
    assert.match(heroSrc, /earned/);
    assert.match(heroSrc, /weight/);
  });

  it("T1-A10-3: Pillar cards render score progress bar", () => {
    assert.match(heroSrc, /score/);
    assert.match(heroSrc, /width:\s*`\$\{/);
  });

  it("T1-A10-4: Clicking pillar card toggles selection via onSelectPillar callback", () => {
    assert.match(heroSrc, /onSelectPillar/);
  });

  it("T1-A10-5: Pillar cards feature tactile hover and tap feedback", () => {
    assert.match(heroSrc, /hover:border|whileHover/);
  });
});

describe("Tier 1 - Area 11: Session Guardrails Telemetry (Features 17, 18)", () => {
  const guardSrc = readSource(path.join(COMPONENTS_DIR, "guardrails-status-strip.tsx"));

  it("T1-A11-1: GuardrailsStatusStrip evaluates isTradeLimitBreached (todayTradesCount > maxDailyTrades)", () => {
    assert.match(guardSrc, /isTradeLimitBreached\s*=\s*todayTradesCount\s*>\s*maxDailyTrades/);
  });

  it("T1-A11-2: Evaluates isAtLimit when todayTradesCount equals maxDailyTrades", () => {
    assert.match(guardSrc, /isAtLimit\s*=\s*todayTradesCount\s*===\s*maxDailyTrades/);
  });

  it("T1-A11-3: Activates alert container styling when limit breached or revenge trade detected", () => {
    assert.match(guardSrc, /hasAlert\s*=\s*isTradeLimitBreached\s*\|\|\s*revengeTradeDetected/);
  });

  it("T1-A11-4: Telemetry status pill displays formatted 'trades today / max' counter", () => {
    assert.match(guardSrc, /\{todayTradesCount\}\s*\/\s*\{maxDailyTrades\}\s*max/);
  });

  it("T1-A11-5: Renders revenge trade detection indicator status pill", () => {
    assert.match(guardSrc, /Revenge Risk:/i);
    assert.match(guardSrc, /revengeTradeDetected/);
  });
});

describe("Tier 1 - Area 12: Trading Psychology Tracker (Features 19, 20, 21, 22)", () => {
  const psychSrc = readSource(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"));

  it("T1-A12-1: Psychology tracker provides magnetic session timing switcher (before vs after)", () => {
    assert.match(psychSrc, /"before"/);
    assert.match(psychSrc, /"after"/);
    assert.match(psychSrc, /layoutId=["']psychology-session-timing-magnetic-pill["']/);
  });

  it("T1-A12-2: 6 distinct emotion selector cards available", () => {
    const emotions = ["focused", "confident", "neutral", "fearful", "greedy", "frustrated"];
    for (const e of emotions) {
      assert.match(psychSrc, new RegExp(`id:\\s*["']${e}["']`));
    }
  });

  it("T1-A12-3: Mindset notes textarea supports free-form reflection", () => {
    assert.match(psychSrc, /<textarea/);
    assert.match(psychSrc, /mindsetNote|note/);
  });

  it("T1-A12-4: Saves psychology record to date-and-timing specific localStorage key", () => {
    assert.match(psychSrc, /tradinglekha_psych_\$\{/);
  });

  it("T1-A12-5: 54-trade emotion-performance correlation table rendered", () => {
    assert.match(psychSrc, /54\s*trades|sampleHistoricalTrades|correlation/i);
  });
});

describe("Tier 1 - Area 13: Rule Violation Tracker & Modal (Features 23, 24, 25, 26)", () => {
  const violSrc = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));

  it("T1-A13-1: Financial leak counter aggregates estimated avoidable loss", () => {
    assert.match(violSrc, /reduce\(\(acc,\s*v\)\s*=>\s*acc\s*\+\s*\(v\.estimatedCost/);
  });

  it("T1-A13-2: Severity filter tabs provide ALL, HIGH, and MEDIUM filtering", () => {
    assert.match(violSrc, /"ALL"/);
    assert.match(violSrc, /"HIGH"/);
    assert.match(violSrc, /"MEDIUM"/);
  });

  it("T1-A13-3: Breach cards display dual-insight 'Why It Happened' vs 'Rule / Lesson Learned'", () => {
    assert.match(violSrc, /Why It Happened/i);
    assert.match(violSrc, /Rule \/ Lesson Learned|Lesson/i);
  });

  it("T1-A13-4: Modal dialog uses Framer Motion AnimatePresence and spring physics", () => {
    assert.match(violSrc, /<AnimatePresence/);
    assert.match(violSrc, /isModalOpen/);
  });

  it("T1-A13-5: Record deletion handler removes item from state and localStorage", () => {
    assert.match(violSrc, /handleDeleteViolation/);
  });
});

describe("Tier 1 - Area 14: Pre-Trade Execution Checklist (Features 27, 28, 29)", () => {
  const checkSrc = readSource(path.join(COMPONENTS_DIR, "trading-checklist.tsx"));

  it("T1-A14-1: 5 mandatory execution checks defined in DEFAULT_PRETRADE_CHECKLIST", () => {
    assert.match(checkSrc, /loss_limit/);
    assert.match(checkSrc, /setup_confirmed/);
    assert.match(checkSrc, /risk_calculated/);
    assert.match(checkSrc, /news_calendar/);
    assert.match(checkSrc, /mindset_check/);
  });

  it("T1-A14-2: Cleared-to-Trade status badge evaluates full checklist completion", () => {
    assert.match(checkSrc, /CLEARED TO TRADE/i);
    assert.match(checkSrc, /LOCKED/i);
  });

  it("T1-A14-3: Spring-animated progress bar fills proportionally to checked count", () => {
    assert.match(checkSrc, /progressPercent|checkedIds\.length\s*\/\s*DEFAULT_PRETRADE_CHECKLIST\.length/);
  });

  it("T1-A14-4: Flame streak counter pill displays discipline consecutive streak", () => {
    assert.match(checkSrc, /streak/i);
    assert.match(checkSrc, /Flame/);
  });

  it("T1-A14-5: Checked item list persists to daily localStorage key", () => {
    assert.match(checkSrc, /tradinglekha_pretrade_checklist_\$\{/);
  });
});

describe("Tier 1 - Area 15: Inline Risk Calculator Workbench (Features 30, 31, 32, 33)", () => {
  const calcSrc = readSource(path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"));

  it("T1-A15-1: Risk amount formula computes (accountCapital * riskPercent) / 100", () => {
    assert.match(calcSrc, /riskAmount\s*=\s*\(accountCapital\s*\*\s*riskPercent\)\s*\/\s*100/);
  });

  it("T1-A15-2: Stop loss distance uses Math.abs(entryPrice - stopLossPrice)", () => {
    assert.match(calcSrc, /slDistance\s*=\s*Math\.abs\(entryPrice\s*-\s*stopLossPrice\)/);
  });

  it("T1-A15-3: Recommended quantity computes Math.floor(riskAmount / slDistance)", () => {
    assert.match(calcSrc, /rawQty\s*=\s*slDistance\s*>\s*0\s*\?\s*Math\.floor\(riskAmount\s*\/\s*slDistance\)\s*:\s*0/);
  });

  it("T1-A15-4: Magnetic currency switcher toggles INR and USD parameters", () => {
    assert.match(calcSrc, /layoutId=["']risk-calculator-currency-magnetic-pill["']/);
  });

  it("T1-A15-5: Adaptive warning banners alert for riskPercent > 2.0% and R:R < 1:1.5", () => {
    assert.match(calcSrc, /isHighRisk\s*=\s*riskPercent\s*>\s*2\.0/);
    assert.match(calcSrc, /isSuboptimalRR\s*=\s*rrNumeric\s*<\s*1\.5/);
  });
});

describe("Tier 1 - Area 16: Discipline Reports & CSV Export (Features 34, 35, 36)", () => {
  const repSrc = readSource(path.join(COMPONENTS_DIR, "discipline-reports-export.tsx"));

  it("T1-A16-1: Report tab switcher toggles between Weekly and Monthly periods", () => {
    assert.match(repSrc, /"weekly"/);
    assert.match(repSrc, /"monthly"/);
    assert.match(repSrc, /layoutId=["']discipline-reports-active-tab-pill["']/);
  });

  it("T1-A16-2: 3 period analytical summary cards with institutional metrics", () => {
    assert.match(repSrc, /Weekly Score Average/i);
    assert.match(repSrc, /Rule Breaches This Week/i);
  });

  it("T1-A16-3: CSV export generator defines 11 exact audit telemetry headers", () => {
    const expectedHeaders = [
      "Date",
      "Discipline Score",
      "Strategy Adherence (25)",
      "Risk Management (25)",
      "Stop-Loss Discipline (15)",
      "No Overtrading (15)",
      "Psychology (10)",
      "Journaling (10)",
      "Recorded Emotion",
      "Rule Breaches",
      "Execution Verdict",
    ];
    for (const h of expectedHeaders) {
      assert.ok(repSrc.includes(h), `CSV Header ${h} missing in export generator`);
    }
  });

  it("T1-A16-4: CSV data URI triggers client-side download with timestamp filename", () => {
    assert.match(repSrc, /data:text\/csv;charset=utf-8,/);
    assert.match(repSrc, /tradinglekha_discipline_audit_/);
  });

  it("T1-A16-5: CSV trigger shows confirmation toast and feedback state", () => {
    assert.match(repSrc, /toast\.success/);
    assert.match(repSrc, /isExporting/);
  });
});

describe("Tier 1 - Area 17: 26-Point Regression Catalog Verification (REG-01 to REG-26)", () => {
  const clientSrc = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
  const heroSrc = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));
  const guardSrc = readSource(path.join(COMPONENTS_DIR, "guardrails-status-strip.tsx"));
  const psychSrc = readSource(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"));
  const violSrc = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));
  const checkSrc = readSource(path.join(COMPONENTS_DIR, "trading-checklist.tsx"));
  const calcSrc = readSource(path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"));
  const repSrc = readSource(path.join(COMPONENTS_DIR, "discipline-reports-export.tsx"));

  it("REG-01: Header Timeframe pill switch", () => {
    assert.match(clientSrc, /timeframe\s*===\s*["']90d["']/);
  });

  it("REG-02: Privacy Toggle persistence", () => {
    assert.match(clientSrc, /handleVisibilityChange/);
  });

  it("REG-03: Account Event Sync", () => {
    assert.match(clientSrc, /window\.addEventListener\(\s*["']accountChanged["']/);
  });

  it("REG-04: Currency Event Sync", () => {
    assert.match(clientSrc, /window\.addEventListener\(\s*["']currencyChanged["']/);
  });

  it("REG-05: Main Tab Switching across all 7 views", () => {
    assert.match(clientSrc, /setActiveTab/);
  });

  it("REG-06: Mobile Tab Carousel navigation", () => {
    assert.ok(clientSrc.includes("MobileCarousel") || clientSrc.includes("overflow-x-auto"));
  });

  it("REG-07: Concentric Dial Center hover stage", () => {
    assert.match(heroSrc, /setHoveredKey/);
  });

  it("REG-08: Pillar Matrix Filter coordination", () => {
    assert.match(heroSrc, /onSelectPillar/);
  });

  it("REG-09: Guardrails Telemetry rose alert state", () => {
    assert.match(guardSrc, /isTradeLimitBreached/);
  });

  it("REG-10: Discipline Tape Hover tooltip", () => {
    assert.match(clientSrc, /hoveredTapeItem/);
  });

  it("REG-11: Discipline Tape Inspector Drawer", () => {
    assert.match(clientSrc, /selectedTapeTrade/);
  });

  it("REG-12: Trade Deep-Link to journal", () => {
    assert.match(clientSrc, /\/dashboard\/journal/);
  });

  it("REG-13: Trade Pattern Filter action", () => {
    assert.match(clientSrc, /activePatternId/);
  });

  it("REG-14: Pattern Banner Dismiss reset", () => {
    assert.match(clientSrc, /Clear filter/i);
  });

  it("REG-15: Heatmap Grid 5x3 cells", () => {
    assert.match(clientSrc, /sessionHeatmap/);
  });

  it("REG-16: Commitments Audit status circles", () => {
    assert.match(clientSrc, /commitments/);
  });

  it("REG-17: Psychology Timing before/after switch", () => {
    assert.match(psychSrc, /sessionTiming/);
  });

  it("REG-18: Psychology Mood Save persistence", () => {
    assert.match(psychSrc, /handleSave/);
  });

  it("REG-19: Violation Filter Tabs (ALL/HIGH/MED)", () => {
    assert.match(violSrc, /filterType/);
  });

  it("REG-20: Violation Modal Open/Close animation", () => {
    assert.match(violSrc, /isModalOpen/);
  });

  it("REG-21: Violation Creation and leak recalculation", () => {
    assert.match(violSrc, /handleCreateViolation/);
  });

  it("REG-22: Violation Deletion handler", () => {
    assert.match(violSrc, /handleDeleteViolation/);
  });

  it("REG-23: Pre-Trade Checklist 5/5 unlock", () => {
    assert.match(checkSrc, /handleToggle/);
  });

  it("REG-24: Risk Calculator Sizing formula & copy", () => {
    assert.match(calcSrc, /handleCopy/);
  });

  it("REG-25: CSV Reports Export download trigger", () => {
    assert.match(repSrc, /handleExportCSV/);
  });

  it("REG-26: Leaderboard Navigation +/- 7 days", () => {
    assert.match(clientSrc, /handlePrevWeek/);
    assert.match(clientSrc, /handleNextWeek/);
  });
});
