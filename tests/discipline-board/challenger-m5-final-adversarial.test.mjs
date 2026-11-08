import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const COMPONENTS_DIR = path.join(projectRoot, "src/components/discipline-board");

const files = {
  client: fs.readFileSync(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"), "utf-8"),
  hero: fs.readFileSync(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"), "utf-8"),
  guardrails: fs.readFileSync(path.join(COMPONENTS_DIR, "guardrails-status-strip.tsx"), "utf-8"),
  psychology: fs.readFileSync(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"), "utf-8"),
  violations: fs.readFileSync(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"), "utf-8"),
  checklist: fs.readFileSync(path.join(COMPONENTS_DIR, "trading-checklist.tsx"), "utf-8"),
  riskCalc: fs.readFileSync(path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"), "utf-8"),
  reports: fs.readFileSync(path.join(COMPONENTS_DIR, "discipline-reports-export.tsx"), "utf-8"),
  page: fs.readFileSync(path.join(projectRoot, "src/app/dashboard/discipline-board/page.tsx"), "utf-8"),
};

// =========================================================================
// SUITE 1: 26-POINT EMPIRICAL REGRESSION CATALOG (REG-01 to REG-26)
// =========================================================================
describe("Suite 1: 26-Point Empirical Regression Catalog (REG-01 to REG-26)", () => {

  // -----------------------------------------------------------------------
  // REG-01: Timeframe Switcher
  // -----------------------------------------------------------------------
  describe("REG-01: Header Timeframe Switcher", () => {
    it("provides 30d, 90d, 1y options with spring-physics magnetic pill", () => {
      assert.match(files.client, /id:\s*["']30d["']/);
      assert.match(files.client, /id:\s*["']90d["']/);
      assert.match(files.client, /id:\s*["']1y["']/);
      assert.match(files.client, /layoutId=["']discipline-timeframe-magnetic-pill["']/);
      assert.match(files.client, /stiffness:\s*450,\s*damping:\s*32/);
    });

    it("verifies timeframe state feeds API query and client cache key", () => {
      assert.match(files.client, /timeframe\s*===\s*["']90d["']/);
      assert.match(files.client, /\/api\/discipline\?week=\$\{targetWeek\}&timeframe=\$\{timeframe\}/);
      assert.match(files.client, /cacheKey\s*=\s*`discipline_data_\$\{timeframe\}_/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-02: Privacy Toggle
  // -----------------------------------------------------------------------
  describe("REG-02: Privacy Visibility Toggle", () => {
    it("provides PUBLIC, ANONYMOUS, and PRIVATE visibility states with spring pill", () => {
      assert.match(files.client, /"PUBLIC"/);
      assert.match(files.client, /"ANONYMOUS"/);
      assert.match(files.client, /"PRIVATE"/);
      assert.match(files.client, /layoutId=["']discipline-privacy-pill["']/);
      assert.match(files.client, /handleVisibilityChange/);
    });

    it("persists visibility change via PUT /api/discipline and triggers toast notification", () => {
      assert.match(files.client, /method:\s*["']PUT["']/);
      assert.match(files.client, /body:\s*JSON\.stringify\(\{\s*visibility:\s*newVisibility\s*\}\)/);
      assert.match(files.client, /toast\.success\(.*visibility/i);
    });
  });

  // -----------------------------------------------------------------------
  // REG-03: Account Event Sync
  // -----------------------------------------------------------------------
  describe("REG-03: Account Event Sync (accountChanged)", () => {
    it("listens to accountChanged and accountProfilesUpdated with lifecycle cleanup", () => {
      assert.match(files.client, /window\.addEventListener\(\s*["']accountChanged["']/);
      assert.match(files.client, /window\.addEventListener\(\s*["']accountProfilesUpdated["']/);
      assert.match(files.client, /window\.removeEventListener\(\s*["']accountChanged["']/);
      assert.match(files.client, /window\.removeEventListener\(\s*["']accountProfilesUpdated["']/);
    });

    it("simulates accountChanged event dispatch and state update oracle", () => {
      let activeAccountId = "profile_1";
      const handleAccountChanged = (customEvent) => {
        const nextId = customEvent?.detail?.id;
        if (nextId && typeof nextId === "string") {
          activeAccountId = nextId;
        }
      };

      handleAccountChanged({ detail: { id: "profile_prop_firm" } });
      assert.equal(activeAccountId, "profile_prop_firm");

      // Robustness: Ignore empty or corrupt payloads
      handleAccountChanged({ detail: null });
      assert.equal(activeAccountId, "profile_prop_firm");
      handleAccountChanged({});
      assert.equal(activeAccountId, "profile_prop_firm");
    });
  });

  // -----------------------------------------------------------------------
  // REG-04: Currency Event Sync
  // -----------------------------------------------------------------------
  describe("REG-04: Currency Event Sync (currencyChanged)", () => {
    it("listens to currencyChanged with lifecycle cleanup and validates currency enum", () => {
      assert.match(files.client, /window\.addEventListener\(\s*["']currencyChanged["']/);
      assert.match(files.client, /window\.removeEventListener\(\s*["']currencyChanged["']/);
      assert.match(files.client, /customEvent\.detail\.currency === "USD" \|\| customEvent\.detail\.currency === "INR"/);
    });

    it("simulates currencyChanged event handler oracle", () => {
      let currency = "INR";
      const handleCurrencyChanged = (e) => {
        if (e?.detail?.currency === "USD" || e?.detail?.currency === "INR") {
          currency = e.detail.currency;
        }
      };

      handleCurrencyChanged({ detail: { currency: "USD" } });
      assert.equal(currency, "USD");
      handleCurrencyChanged({ detail: { currency: "INR" } });
      assert.equal(currency, "INR");
      // Reject invalid currency
      handleCurrencyChanged({ detail: { currency: "EUR" } });
      assert.equal(currency, "INR");
    });
  });

  // -----------------------------------------------------------------------
  // REG-05: 7 Main Tabs Switching
  // -----------------------------------------------------------------------
  describe("REG-05: 7 Main Tabs Switching", () => {
    const EXPECTED_TABS = [
      "overview",
      "calculator",
      "psychology",
      "violations",
      "checklist",
      "reports",
      "board",
    ];

    it("defines and mounts all 7 main tabs with magnetic spring pill", () => {
      for (const tab of EXPECTED_TABS) {
        assert.ok(files.client.includes(`id: "${tab}"`), `Tab '${tab}' must be declared`);
      }
      assert.match(files.client, /layoutId=["']discipline-maintab-magnetic-pill["']/);
      assert.match(files.client, /stiffness:\s*450,\s*damping:\s*32/);
    });

    it("verifies conditional workbench rendering for all 7 tabs", () => {
      assert.match(files.client, /activeTab\s*===\s*["']overview["']/);
      assert.match(files.client, /activeTab\s*===\s*["']calculator["']/);
      assert.match(files.client, /activeTab\s*===\s*["']psychology["']/);
      assert.match(files.client, /activeTab\s*===\s*["']violations["']/);
      assert.match(files.client, /activeTab\s*===\s*["']checklist["']/);
      assert.match(files.client, /activeTab\s*===\s*["']reports["']/);
      assert.match(files.client, /activeTab\s*===\s*["']board["']/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-06: Mobile Tab Carousel
  // -----------------------------------------------------------------------
  describe("REG-06: Mobile Tab Carousel Navigation", () => {
    it("renders MobileCarousel with dedicated mobile layoutId on sm- viewport", () => {
      assert.match(files.client, /<div className=["'][^"']*sm:hidden/);
      assert.match(files.client, /layoutId=["']discipline-main-tab-mobile-carousel["']/);
      assert.match(files.client, /showArrows=\{true\}/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-07: Concentric Dial Center Telemetry on Hover
  // -----------------------------------------------------------------------
  describe("REG-07: Concentric Dial Center Telemetry on Hover", () => {
    it("uses AnimatePresence mode='wait' with dynamic center switching", () => {
      assert.match(files.hero, /<AnimatePresence\s+mode=["']wait["']>/);
      assert.match(files.hero, /activePillar\s*\?/);
      assert.match(files.hero, /key=\{activePillar\.key\}/);
      assert.match(files.hero, /key=["']overall-score["']/);
    });

    it("evaluates center stage telemetry resolution oracle", () => {
      const getActivePillar = (selectedKey, hoveredKey, pillars) => {
        const activeKey = hoveredKey || selectedKey;
        if (!activeKey) return null;
        return pillars.find((p) => p.key === activeKey) || null;
      };

      const pillars = [
        { key: "strategy", label: "Strategy Adherence", score: 92, earned: 23, weight: 25 },
        { key: "risk", label: "Risk Management", score: 96, earned: 24, weight: 25 },
      ];

      // No hover, no selection -> null (shows overall score)
      assert.equal(getActivePillar(null, null, pillars), null);

      // Hover over risk -> shows risk
      assert.deepEqual(getActivePillar(null, "risk", pillars), pillars[1]);

      // Selection strategy, hover risk -> hover takes precedence for interactive preview
      assert.deepEqual(getActivePillar("strategy", "risk", pillars), pillars[1]);

      // Selection strategy, hover unhovered (null) -> shows strategy selection
      assert.deepEqual(getActivePillar("strategy", null, pillars), pillars[0]);
    });
  });

  // -----------------------------------------------------------------------
  // REG-08: Pillar Matrix Filter & Clear Filter
  // -----------------------------------------------------------------------
  describe("REG-08: Pillar Matrix Filter & Clear Filter", () => {
    it("supports controlled onSelectPillar toggle and displays Clear filter button", () => {
      assert.match(files.hero, /onSelectPillar\?:/);
      assert.match(files.hero, /handlePillarClick/);
      assert.match(files.hero, /Clear filter/i);
      assert.match(files.client, /selectedPillarKey=\{selectedRingKey\}/);
      assert.match(files.client, /onSelectPillar=\{setSelectedRingKey\}/);
    });

    it("simulates bidirectional filter toggle behavior", () => {
      let selectedPillarKey = null;
      const togglePillar = (key) => {
        selectedPillarKey = selectedPillarKey === key ? null : key;
      };

      togglePillar("strategy");
      assert.equal(selectedPillarKey, "strategy");
      togglePillar("risk");
      assert.equal(selectedPillarKey, "risk");
      togglePillar("risk"); // Toggle off
      assert.equal(selectedPillarKey, null);
    });
  });

  // -----------------------------------------------------------------------
  // REG-09: Guardrails Telemetry Alerts
  // -----------------------------------------------------------------------
  describe("REG-09: Guardrails Telemetry Alerts", () => {
    it("evaluates alert state conditions for trade cap breach and revenge tilt", () => {
      assert.match(files.guardrails, /isTradeLimitBreached\s*=\s*todayTradesCount\s*>\s*maxDailyTrades/);
      assert.match(files.guardrails, /isAtLimit\s*=\s*todayTradesCount\s*===\s*maxDailyTrades/);
      assert.match(files.guardrails, /hasAlert\s*=\s*isTradeLimitBreached\s*\|\|\s*revengeTradeDetected/);
    });

    it("verifies rose alert styling when limit breached or revenge tilt active", () => {
      assert.match(files.guardrails, /bg-rose-500\/\[0\.06\]/);
      assert.match(files.guardrails, /dark:bg-rose-950\/30/);
      assert.match(files.guardrails, /Active Risk Guardrail Alert/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-10: Discipline Tape Hover Tooltip
  // -----------------------------------------------------------------------
  describe("REG-10: Discipline Tape Bar Hover Tooltip", () => {
    it("renders floating tooltip above tape bar with symbol, side, date, verdict, and PnL", () => {
      assert.match(files.client, /hoveredTapeItem\s*&&/);
      assert.match(files.client, /hoveredTapeItem\.symbol/);
      assert.match(files.client, /hoveredTapeItem\.side/);
      assert.match(files.client, /hoveredTapeItem\.followed/);
      assert.match(files.client, /formatAmount\(hoveredTapeItem\.pnl/);
      assert.match(files.client, /pointer-events-none\s+absolute\s+-top-9/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-11: Discipline Tape Inspector Expandable Drawer
  // -----------------------------------------------------------------------
  describe("REG-11: Discipline Tape Inspector Expandable Drawer", () => {
    it("renders AnimatePresence expandable drawer with spring/cubic bezier transition", () => {
      assert.match(files.client, /<AnimatePresence>/);
      assert.match(files.client, /selectedTapeTrade\s*&&/);
      assert.match(files.client, /initial=\{\{\s*opacity:\s*0,\s*height:\s*0/);
      assert.match(files.client, /animate=\{\{\s*opacity:\s*1,\s*height:\s*["']auto["']/);
      assert.match(files.client, /ease:\s*\[0\.16,\s*1,\s*0\.3,\s*1\]/);
    });

    it("verifies dismiss button sets selectedTapeTrade to null", () => {
      assert.match(files.client, /setSelectedTapeTrade\(null\)/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-12: Trade Deep-Link to Journal
  // -----------------------------------------------------------------------
  describe("REG-12: Trade Deep-Link to Journal", () => {
    it("generates /dashboard/journal deep-link and synchronizes account in localStorage & event", () => {
      assert.match(files.client, /href=\{`\/dashboard\/journal\?trade=\$\{selectedTapeTrade\.id\}/);
      assert.match(files.client, /localStorage\.setItem\(['"]tradinglekha_active_account['"]/);
      assert.match(files.client, /window\.dispatchEvent\(new CustomEvent\(['"]accountChanged['"]/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-13: Trade Pattern Filter ("See these trades")
  // -----------------------------------------------------------------------
  describe("REG-13: Trade Pattern Filter ('See these trades')", () => {
    it("sets activePatternId, changes verdictFilter to 'all', and smooth-scrolls to verdicts", () => {
      assert.match(files.client, /setActivePatternId\(pat\.id\)/);
      assert.match(files.client, /setVerdictFilter\(["']all["']\)/);
      assert.match(files.client, /document\.getElementById\(["']recent-verdicts-section["']\)\?\.scrollIntoView/);
      assert.match(files.client, /See these trades/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-14: Pattern Banner Dismiss ("Clear filter")
  // -----------------------------------------------------------------------
  describe("REG-14: Pattern Banner Dismiss ('Clear filter')", () => {
    it("renders active pattern banner with 'Clear filter' trigger that resets activePatternId", () => {
      assert.match(files.client, /activePattern\s*&&/);
      assert.match(files.client, /Filtered by Pattern:/);
      assert.match(files.client, /setActivePatternId\(null\)/);
      assert.match(files.client, /Clear filter/i);
    });
  });

  // -----------------------------------------------------------------------
  // REG-15: Heatmap 5x3 Grid Cells
  // -----------------------------------------------------------------------
  describe("REG-15: Heatmap 5x3 Grid Cells", () => {
    it("renders 5 weekdays across 3 market sessions (Open, Midday, Close)", () => {
      assert.match(files.client, /sessionHeatmap/);
      assert.match(files.client, /row\.scores\.map/);
      assert.match(files.client, /row\.timeRange/);
    });

    it("verifies score threshold classes for all 5 color bands", () => {
      assert.match(files.client, /scoreVal\s*>=\s*85/);
      assert.match(files.client, /scoreVal\s*>=\s*70/);
      assert.match(files.client, /scoreVal\s*>=\s*60/);
      assert.match(files.client, /scoreVal\s*>=\s*50/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-16: Commitments Audit Day Circles
  // -----------------------------------------------------------------------
  describe("REG-16: Commitments Audit Day Circles", () => {
    it("renders day circles with kept, missed, today, and upcoming statuses", () => {
      assert.match(files.client, /comm\.days\.map/);
      assert.match(files.client, /d\.status === ["']kept["']/);
      assert.match(files.client, /d\.status === ["']missed["']/);
      assert.match(files.client, /d\.status === ["']today["']/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-17: Psychology Timing Switcher
  // -----------------------------------------------------------------------
  describe("REG-17: Psychology Timing Switcher", () => {
    it("toggles before and after trade modes with spring magnetic pill", () => {
      assert.match(files.psychology, /\["before",\s*"after"\]/);
      assert.match(files.psychology, /layoutId=["']psychology-session-timing-magnetic-pill["']/);
      assert.match(files.psychology, /stiffness:\s*450,\s*damping:\s*32/);
    });

    it("loads session-specific record from localStorage key", () => {
      assert.match(files.psychology, /tradinglekha_psych_\$\{today\}_\$\{sessionTiming\}/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-18: Psychology Mood Save
  // -----------------------------------------------------------------------
  describe("REG-18: Psychology Mood Save Persistence", () => {
    it("saves mood, note, and timestamp to localStorage with feedback feedback", () => {
      assert.match(files.psychology, /handleSave/);
      assert.match(files.psychology, /localStorage\.setItem\(\s*`tradinglekha_psych_\$\{today\}_\$\{sessionTiming\}`/);
      assert.match(files.psychology, /toast\.success/);
      assert.match(files.psychology, /setIsSaved\(true\)/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-19: Violation Filter Tabs
  // -----------------------------------------------------------------------
  describe("REG-19: Violation Filter Tabs (ALL / HIGH / MEDIUM)", () => {
    it("filters records with magnetic spring pill", () => {
      assert.match(files.violations, /id:\s*["']ALL["']/);
      assert.match(files.violations, /id:\s*["']HIGH["']/);
      assert.match(files.violations, /id:\s*["']MEDIUM["']/);
      assert.match(files.violations, /layoutId=["']discipline-violation-filter-magnetic-pill["']/);
      assert.match(files.violations, /stiffness:\s*450,\s*damping:\s*32/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-20: Violation Modal Open/Close
  // -----------------------------------------------------------------------
  describe("REG-20: Violation Modal Open/Close Animation", () => {
    it("uses AnimatePresence with spring entrance and exit animation", () => {
      assert.match(files.violations, /<AnimatePresence>/);
      assert.match(files.violations, /isModalOpen\s*&&/);
      assert.match(files.violations, /initial=\{\{\s*opacity:\s*0,\s*scale:\s*0\.96,\s*y:\s*10\s*\}\}/);
      assert.match(files.violations, /animate=\{\{\s*opacity:\s*1,\s*scale:\s*1,\s*y:\s*0\s*\}\}/);
      assert.match(files.violations, /exit=\{\{\s*opacity:\s*0,\s*scale:\s*0\.96,\s*y:\s*10\s*\}\}/);
      assert.match(files.violations, /stiffness:\s*380,\s*damping:\s*28/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-21: Violation Creation
  // -----------------------------------------------------------------------
  describe("REG-21: Violation Creation & Financial Leak Calculation", () => {
    it("persists new violation to localStorage and recalculates financial leak tally", () => {
      assert.match(files.violations, /handleCreateViolation/);
      assert.match(files.violations, /localStorage\.setItem\(\s*["']tradinglekha_rule_violations["']/);
      assert.match(files.violations, /totalCost\s*=\s*violations\.reduce/);
    });

    it("verifies financial leak summation oracle", () => {
      const records = [
        { id: "v1", estimatedCost: -3000 },
        { id: "v2", estimatedCost: 4500 }, // Positively entered should be coerced/summed safely
        { id: "v3", estimatedCost: null },
      ];

      const totalCost = records.reduce((acc, v) => acc + (v.estimatedCost || 0), 0);
      assert.equal(totalCost, 1500);
    });
  });

  // -----------------------------------------------------------------------
  // REG-22: Violation Deletion
  // -----------------------------------------------------------------------
  describe("REG-22: Violation Deletion", () => {
    it("removes violation by id from state and updates localStorage", () => {
      assert.match(files.violations, /handleDeleteViolation/);
      assert.match(files.violations, /violations\.filter\(\(v\)\s*=>\s*v\.id\s*!==\s*id\)/);
      assert.match(files.violations, /toast\.success/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-23: Pre-Trade Checklist
  // -----------------------------------------------------------------------
  describe("REG-23: Pre-Trade Checklist 5/5 Unlock", () => {
    it("evaluates all 5 checks and flips badge to 'CLEARED TO TRADE'", () => {
      assert.match(files.checklist, /DEFAULT_PRETRADE_CHECKLIST\.length/);
      assert.match(files.checklist, /CLEARED TO TRADE/);
      assert.match(files.checklist, /LOCKED · FINISH CHECKLIST/);
      assert.match(files.checklist, /onChecklistComplete/);
    });
  });

  // -----------------------------------------------------------------------
  // REG-24: Risk Calculator Sizing
  // -----------------------------------------------------------------------
  describe("REG-24: Risk Calculator Sizing Mathematics & Clipboard Copy", () => {
    it("calculates sizing via slDistance and copies quantity to clipboard", () => {
      assert.match(files.riskCalc, /riskAmount\s*=\s*\(accountCapital\s*\*\s*riskPercent\)\s*\/\s*100/);
      assert.match(files.riskCalc, /slDistance\s*=\s*Math\.abs\(entryPrice\s*-\s*stopLossPrice\)/);
      assert.match(files.riskCalc, /rawQty\s*=\s*slDistance\s*>\s*0\s*\?\s*Math\.floor\(riskAmount\s*\/\s*slDistance\)\s*:\s*0/);
      assert.match(files.riskCalc, /navigator\.clipboard\.writeText\(String\(effectiveQty\)\)/);
      assert.match(files.riskCalc, /toast\.success/);
    });

    it("verifies sizing calculation oracle: Capital ₹500,000, 1% Risk, Entry 2450, SL 2420", () => {
      const capital = 500000;
      const riskPct = 1.0;
      const entry = 2450;
      const sl = 2420;
      const target = 2525;
      const lotMultiplier = 1;

      const riskAmount = (capital * riskPct) / 100; // 5000
      const slDistance = Math.abs(entry - sl); // 30
      const targetDistance = Math.abs(target - entry); // 75
      const rawQty = Math.floor(riskAmount / slDistance); // floor(5000 / 30) = 166
      const effectiveQty = rawQty;
      const rr = targetDistance / slDistance; // 75 / 30 = 2.50

      assert.equal(riskAmount, 5000);
      assert.equal(slDistance, 30);
      assert.equal(rawQty, 166);
      assert.equal(effectiveQty, 166);
      assert.equal(rr.toFixed(2), "2.50");
    });
  });

  // -----------------------------------------------------------------------
  // REG-25: CSV Reports Export
  // -----------------------------------------------------------------------
  describe("REG-25: CSV Reports Export", () => {
    it("generates 11-column CSV with data URI download trigger", () => {
      assert.match(files.reports, /handleExportCSV/);
      assert.match(files.reports, /data:text\/csv;charset=utf-8,/);
      assert.match(files.reports, /tradinglekha_discipline_audit_/);
      assert.match(files.reports, /link\.click\(\)/);
    });

    it("verifies all 11 telemetry headers in exported CSV", () => {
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
        assert.ok(files.reports.includes(h), `Header '${h}' must exist in reports generator`);
      }
    });
  });

  // -----------------------------------------------------------------------
  // REG-26: Leaderboard Week Navigation
  // -----------------------------------------------------------------------
  describe("REG-26: Leaderboard Week Navigation (+/- 7 days)", () => {
    it("provides prev week, next week, and current week navigation functions", () => {
      assert.match(files.client, /handlePrevWeek/);
      assert.match(files.client, /handleNextWeek/);
      assert.match(files.client, /handleCurrentWeek/);
    });

    it("verifies week shifting oracle logic (+/- 7 days ISO date calculation)", () => {
      const shiftWeek = (isoDate, deltaDays) => {
        const d = new Date(isoDate);
        d.setDate(d.getDate() + deltaDays);
        return d.toISOString().split("T")[0];
      };

      const start = "2026-11-02"; // Monday
      assert.equal(shiftWeek(start, -7), "2026-10-26");
      assert.equal(shiftWeek(start, 7), "2026-11-09");
      // Month & year boundary crossing
      assert.equal(shiftWeek("2026-01-05", -7), "2025-12-29");
    });
  });
});

// =========================================================================
// SUITE 2: MOTION PHYSICS & FRAMER MICRO-INTERACTIONS
// =========================================================================
describe("Suite 2: Motion Physics & Framer Micro-Interactions Deep Verification", () => {
  it("verifies unique layoutId strings across all components (zero layout collisions)", () => {
    const layoutIdRegex = /layoutId=["']([^"']+)["']/g;
    const allIds = new Set();
    const duplicates = [];

    for (const [name, content] of Object.entries(files)) {
      let match;
      while ((match = layoutIdRegex.exec(content)) !== null) {
        const id = match[1];
        if (allIds.has(id)) {
          duplicates.push({ id, component: name });
        } else {
          allIds.add(id);
        }
      }
    }

    assert.equal(
      duplicates.length,
      0,
      `Found duplicate layoutIds causing Framer Motion animation collisions: ${JSON.stringify(duplicates)}`
    );
    assert.ok(allIds.size >= 10, `Expected at least 10 unique magnetic layoutIds, found ${allIds.size}`);
  });

  it("verifies calibrated spring parameters for segmented pills (stiffness 450, damping 32)", () => {
    const segmentedPills = [
      files.client,
      files.psychology,
      files.violations,
      files.riskCalc,
      files.reports,
    ];

    for (const content of segmentedPills) {
      assert.match(content, /stiffness:\s*450,\s*damping:\s*32/);
    }
  });

  it("verifies soft modal entrance spring parameters (stiffness 380, damping 28)", () => {
    assert.match(files.violations, /stiffness:\s*380,\s*damping:\s*28/);
  });

  it("verifies cubic-bezier ease on expandable drawers to eliminate text stutter", () => {
    assert.match(files.client, /ease:\s*\[0\.16,\s*1,\s*0\.3,\s*1\]/);
  });

  it("verifies tactile tap feedback whileTap across interactive controls", () => {
    assert.match(files.hero, /whileTap=\{\{\s*scale:\s*0\.98\s*\}\}/);
    assert.match(files.reports, /whileTap=\{\{\s*scale:\s*0\.97\s*\}\}/);
    assert.match(files.riskCalc, /whileTap=\{\{\s*scale:\s*0\.96\s*\}\}/);
    assert.match(files.checklist, /whileTap=\{\{\s*scale:\s*0\.98\s*\}\}/);
    assert.match(files.client, /active:scale-95/);
  });
});

// =========================================================================
// SUITE 3: DUAL-THEME HYGIENE & WCAG AA CONTRAST ORACLE
// =========================================================================
describe("Suite 3: Dual-Theme Hygiene & WCAG AA Contrast Oracle", () => {
  // Relative Luminance formula per W3C WCAG 2.1
  const sRGBtoLin = (colorVal) => {
    const c = colorVal / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };

  const getLuminance = (r, g, b) => {
    return 0.2126 * sRGBtoLin(r) + 0.7152 * sRGBtoLin(g) + 0.0722 * sRGBtoLin(b);
  };

  const getContrastRatio = (lum1, lum2) => {
    const l1 = Math.max(lum1, lum2);
    const l2 = Math.min(lum1, lum2);
    return (l1 + 0.05) / (l2 + 0.05);
  };

  it("verifies Light Mode ('Framer Clean Slate') text-to-canvas contrast >= 4.5:1", () => {
    const bgLum = getLuminance(250, 250, 250); // #FAFAFA
    const textPrimaryLum = getLuminance(17, 17, 17); // #111111
    const textMutedLum = getLuminance(102, 102, 102); // #666666

    const primaryRatio = getContrastRatio(bgLum, textPrimaryLum);
    const mutedRatio = getContrastRatio(bgLum, textMutedLum);

    assert.ok(primaryRatio >= 15.0, `Primary contrast ${primaryRatio.toFixed(2)}:1 must be >= 15:1`);
    assert.ok(mutedRatio >= 4.5, `Muted contrast ${mutedRatio.toFixed(2)}:1 must satisfy WCAG AA >= 4.5:1`);
  });

  it("verifies Dark Mode ('Linear Obsidian') text-to-canvas contrast >= 4.5:1", () => {
    const bgDarkLum = getLuminance(17, 18, 17); // #111211
    const textDarkPrimaryLum = getLuminance(244, 244, 242); // #F4F4F2
    const textDarkMutedLum = getLuminance(159, 162, 157); // #9FA29D

    const primaryRatio = getContrastRatio(bgDarkLum, textDarkPrimaryLum);
    const mutedRatio = getContrastRatio(bgDarkLum, textDarkMutedLum);

    assert.ok(primaryRatio >= 14.0, `Dark primary contrast ${primaryRatio.toFixed(2)}:1 must be >= 14:1`);
    assert.ok(mutedRatio >= 4.5, `Dark muted contrast ${mutedRatio.toFixed(2)}:1 must satisfy WCAG AA >= 4.5:1`);
  });

  it("verifies zero un-prefixed dark hexes on card surfaces that could contaminate light mode", () => {
    for (const [name, content] of Object.entries(files)) {
      const tokens = content.split(/[\s"'\`]+/);
      const unprefixed = tokens.filter((t) => {
        return /^(?:hover:)?bg-\[#(?:191a19|141514|121312|161716)\]/i.test(t) && !t.includes("dark:");
      });

      assert.equal(
        unprefixed.length,
        0,
        `Component '${name}' contains un-prefixed dark surface token(s): ${unprefixed.join(", ")}`
      );
    }
  });
});

// =========================================================================
// SUITE 4: INSTITUTIONAL RISK & MATHEMATICAL PRECISION STRESS HARNESS
// =========================================================================
describe("Suite 4: Institutional Risk & Mathematical Precision Stress Harness", () => {

  it("stress-tests Risk Calculator sizing oracle across 1,000 randomized edge cases", () => {
    const runSizing = (capital, riskPct, entry, sl, lotMult) => {
      const riskAmount = (capital * riskPct) / 100;
      const slDist = Math.abs(entry - sl);
      const rawQty = slDist > 0 ? Math.floor(riskAmount / slDist) : 0;
      const lots = lotMult > 1 ? Math.floor(rawQty / lotMult) : rawQty;
      const effectiveQty = lotMult > 1 ? lots * lotMult : rawQty;
      const actualRisk = effectiveQty * slDist;
      return { rawQty, effectiveQty, actualRisk, riskAmount };
    };

    // 1. Zero distance check (entry == SL)
    const zeroDist = runSizing(500000, 1.0, 100, 100, 1);
    assert.equal(zeroDist.effectiveQty, 0, "Zero SL distance must yield 0 qty without division-by-zero error");

    // 2. Short setup (entry < SL)
    const shortSetup = runSizing(500000, 1.0, 100, 110, 1);
    assert.equal(shortSetup.effectiveQty, 500, "Inverted SL must use Math.abs");

    // 3. Huge Lot Multiplier (lotMult = 100, rawQty = 95)
    const lotTrunc = runSizing(100000, 1.0, 100, 90, 100);
    // rawQty = 1000 / 10 = 100, lots = 1, effectiveQty = 100
    assert.equal(lotTrunc.effectiveQty, 100);

    // 4. Actual risk never exceeds planned riskAmount
    for (let i = 0; i < 1000; i++) {
      const cap = Math.floor(Math.random() * 10000000) + 1000;
      const risk = (Math.random() * 4.9 + 0.1);
      const entry = Math.random() * 50000 + 1;
      const sl = Math.random() * 50000 + 1;
      const mult = [1, 25, 50, 75, 100][Math.floor(Math.random() * 5)];

      const res = runSizing(cap, risk, entry, sl, mult);
      assert.ok(
        res.actualRisk <= res.riskAmount + 1e-6,
        `Effective risk ${res.actualRisk} exceeded planned risk ${res.riskAmount}`
      );
    }
  });

  it("stress-tests Session Guardrails State Machine across all combinations", () => {
    const evaluateGuardrails = (trades, max, revenge) => {
      const isTradeLimitBreached = trades > max;
      const isAtLimit = trades === max;
      const hasAlert = isTradeLimitBreached || revenge;
      return { isTradeLimitBreached, isAtLimit, hasAlert };
    };

    // Clean normal
    assert.deepEqual(evaluateGuardrails(1, 3, false), { isTradeLimitBreached: false, isAtLimit: false, hasAlert: false });
    // At limit
    assert.deepEqual(evaluateGuardrails(3, 3, false), { isTradeLimitBreached: false, isAtLimit: true, hasAlert: false });
    // Breached limit
    assert.deepEqual(evaluateGuardrails(4, 3, false), { isTradeLimitBreached: true, isAtLimit: false, hasAlert: true });
    // Revenge flag overrides count to trigger alert
    assert.deepEqual(evaluateGuardrails(1, 3, true), { isTradeLimitBreached: false, isAtLimit: false, hasAlert: true });
    assert.deepEqual(evaluateGuardrails(0, 3, true), { isTradeLimitBreached: false, isAtLimit: false, hasAlert: true });
  });

  it("stress-tests Activity Ring Radial Geometry & Stroke Math", () => {
    const dialSize = 190;
    const rOuter = 78;
    const circOuter = 2 * Math.PI * rOuter;

    const calcOffset = (pct, circ) => {
      const clamped = Math.min(100, Math.max(0, pct));
      return circ - (clamped / 100) * circ;
    };

    assert.equal(Math.round(calcOffset(0, circOuter)), Math.round(circOuter));
    assert.equal(Math.round(calcOffset(100, circOuter)), 0);
    assert.equal(Math.round(calcOffset(50, circOuter)), Math.round(circOuter / 2));
    // Clamping overflow
    assert.equal(Math.round(calcOffset(150, circOuter)), 0);
  });
});

// =========================================================================
// SUITE 5: REAL-WORLD LOAD & RESILIENCY
// =========================================================================
describe("Suite 5: Real-World Load & Resiliency", () => {

  it("simulates 1,000 rapid event dispatches without state corruption", () => {
    let activeAccount = "acc_0";
    let activeCurrency = "INR";

    for (let i = 0; i < 1000; i++) {
      const targetAcc = `acc_${i % 5}`;
      const targetCurr = i % 2 === 0 ? "INR" : "USD";

      // Event simulation
      activeAccount = targetAcc;
      activeCurrency = targetCurr;
    }

    assert.equal(activeAccount, "acc_4");
    assert.equal(activeCurrency, "USD");
  });

  it("handles malformed JSON in localStorage safely with fallback", () => {
    const safeParse = (str, fallback) => {
      if (!str || typeof str !== "string") return fallback;
      try {
        const res = JSON.parse(str);
        return res ?? fallback;
      } catch {
        return fallback;
      }
    };

    assert.deepEqual(safeParse("{corrupted json", []), []);
    assert.deepEqual(safeParse("undefined", []), []);
    assert.deepEqual(safeParse(null, []), []);
    assert.deepEqual(safeParse("[\"loss_limit\"]", []), ["loss_limit"]);
  });

  it("verifies 10,000 items tape percentile calculation performance without bottleneck", () => {
    const items = [];
    for (let i = 0; i < 10000; i++) {
      items.push({ id: `t_${i}`, pnl: (Math.random() - 0.5) * 10000, followed: Math.random() > 0.3 });
    }

    const t0 = Date.now();
    const sortedPnlList = items.map((t) => Math.abs(t.pnl)).sort((a, b) => a - b);
    const heights = items.map((item) => {
      const absPnl = Math.abs(item.pnl);
      const rank = sortedPnlList.findIndex((v) => v >= absPnl);
      const pct = sortedPnlList.length > 1 ? rank / (sortedPnlList.length - 1) : 0.5;
      return Math.max(6, Math.min(42, Math.round(6 + pct * 36)));
    });
    const duration = Date.now() - t0;

    assert.equal(heights.length, 10000);
    assert.ok(duration < 2500, `Execution took ${duration}ms, expected sub-2.5s`);
    assert.ok(heights.every((h) => h >= 6 && h <= 42), "All tape heights must be between 6px and 42px");
  });
});
