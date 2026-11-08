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

describe("Component Contracts & Module Boundaries", () => {
  it("should have all 8 discipline board components and page route present", () => {
    const requiredFiles = [
      PAGE_PATH,
      path.join(COMPONENTS_DIR, "discipline-board-client.tsx"),
      path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"),
      path.join(COMPONENTS_DIR, "guardrails-status-strip.tsx"),
      path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"),
      path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"),
      path.join(COMPONENTS_DIR, "trading-checklist.tsx"),
      path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"),
      path.join(COMPONENTS_DIR, "discipline-reports-export.tsx"),
    ];

    for (const file of requiredFiles) {
      assert.ok(fs.existsSync(file), `Required file missing: ${file}`);
    }
  });

  it("should verify Host Page exports default component and enforces authentication & ProFeatureLock", () => {
    const content = readSource(PAGE_PATH);
    assert.match(content, /export\s+default\s+async\s+function\s+DisciplineBoardPage/);
    assert.match(content, /getUser\(\)/, "Host page must call getUser() for route authentication barrier");
    assert.match(content, /<ProFeatureLock/, "Host page must include ProFeatureLock gating");
    assert.match(content, /<DisciplineBoardClient\s*\/>/, "Host page must mount DisciplineBoardClient");
    assert.match(content, /animate-in\s+fade-in/, "Host page must have entrance animation classes");
  });

  it("should verify DisciplineBoardClient exports and top-level sub-view mounts", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    assert.match(content, /export\s+function\s+DisciplineBoardClient/);
    assert.match(content, /<UnifiedDisciplineHero/, "DisciplineBoardClient must mount UnifiedDisciplineHero");
    assert.match(content, /<GuardrailsStatusStrip/, "DisciplineBoardClient must mount GuardrailsStatusStrip");
    assert.match(content, /<TradingPsychologyTracker/, "DisciplineBoardClient must mount TradingPsychologyTracker");
    assert.match(content, /<RuleViolationTracker/, "DisciplineBoardClient must mount RuleViolationTracker");
    assert.match(content, /<TradingChecklist/, "DisciplineBoardClient must mount TradingChecklist");
    assert.match(content, /<RiskCalculatorInline/, "DisciplineBoardClient must mount RiskCalculatorInline");
    assert.match(content, /<DisciplineReportsExport/, "DisciplineBoardClient must mount DisciplineReportsExport");
  });

  it("should verify UnifiedDisciplineHero exports and props interface", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));
    assert.match(content, /export\s+function\s+UnifiedDisciplineHero/);
    assert.match(content, /export\s+interface\s+DisciplinePillar/);
    assert.match(content, /interface\s+UnifiedDisciplineHeroProps/);
    assert.match(content, /selectedPillarKey/);
    assert.match(content, /onSelectPillar/);
    assert.match(content, /pillars/);
  });

  it("should verify GuardrailsStatusStrip exports and props interface", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "guardrails-status-strip.tsx"));
    assert.match(content, /export\s+function\s+GuardrailsStatusStrip/);
    assert.match(content, /todayTradesCount/);
    assert.match(content, /maxDailyTrades/);
    assert.match(content, /revengeTradeDetected/);
  });

  it("should verify TradingPsychologyTracker exports and emotion interface", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"));
    assert.match(content, /export\s+function\s+TradingPsychologyTracker/);
    assert.match(content, /focused/);
    assert.match(content, /confident/);
    assert.match(content, /neutral/);
    assert.match(content, /fearful/);
    assert.match(content, /greedy/);
    assert.match(content, /frustrated/);
  });

  it("should verify RuleViolationTracker exports and RuleViolationRecord interface", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));
    assert.match(content, /export\s+function\s+RuleViolationTracker/);
    assert.match(content, /export\s+interface\s+RuleViolationRecord/);
    assert.match(content, /violationType:\s*string/);
    assert.match(content, /severity:\s*"HIGH"\s*\|\s*"MEDIUM"\s*\|\s*"LOW"/);
    assert.match(content, /estimatedCost\?:\s*number/);
  });

  it("should verify TradingChecklist exports and 5 mandatory pretrade items", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "trading-checklist.tsx"));
    assert.match(content, /export\s+function\s+TradingChecklist/);
    assert.match(content, /DEFAULT_PRETRADE_CHECKLIST/);
    assert.match(content, /loss_limit/);
    assert.match(content, /setup_confirmed/);
    assert.match(content, /risk_calculated/);
    assert.match(content, /news_calendar/);
    assert.match(content, /mindset_check/);
  });

  it("should verify RiskCalculatorInline exports and sizing parameter interface", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "risk-calculator-inline.tsx"));
    assert.match(content, /export\s+function\s+RiskCalculatorInline/);
    assert.match(content, /currency\?:\s*"INR"\s*\|\s*"USD"/);
    assert.match(content, /initialCapital\?:\s*number/);
  });

  it("should verify DisciplineReportsExport exports and CSV trigger", () => {
    const content = readSource(path.join(COMPONENTS_DIR, "discipline-reports-export.tsx"));
    assert.match(content, /export\s+function\s+DisciplineReportsExport/);
    assert.match(content, /handleExportCSV/);
    assert.match(content, /tradinglekha_discipline_audit_/);
  });
});

describe("State Persistence & Window Event Contract Integrity", () => {
  it("should strictly preserve all 5 core LocalStorage persistence keys", () => {
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    const psychCode = readSource(path.join(COMPONENTS_DIR, "trading-psychology-tracker.tsx"));
    const violCode = readSource(path.join(COMPONENTS_DIR, "rule-violation-tracker.tsx"));
    const checkCode = readSource(path.join(COMPONENTS_DIR, "trading-checklist.tsx"));

    // 1. tradinglekha_active_account
    assert.match(clientCode, /tradinglekha_active_account/, "Active account localStorage key missing");
    // 2. tradinglekha_pledge_${date}
    assert.match(clientCode, /tradinglekha_pledge_\$\{/, "Pledge streak localStorage key missing");
    // 3. tradinglekha_psych_${today}_${sessionTiming}
    assert.match(psychCode, /tradinglekha_psych_\$\{/, "Psychology localStorage key missing");
    // 4. tradinglekha_rule_violations
    assert.match(violCode, /tradinglekha_rule_violations/, "Rule violations localStorage key missing");
    // 5. tradinglekha_pretrade_checklist_${today}
    assert.match(checkCode, /tradinglekha_pretrade_checklist_\$\{/, "Pre-trade checklist localStorage key missing");
  });

  it("should strictly preserve window event listeners for accountChanged and currencyChanged", () => {
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    assert.match(clientCode, /window\.addEventListener\(\s*["']accountChanged["']/, "accountChanged listener missing");
    assert.match(clientCode, /window\.addEventListener\(\s*["']currencyChanged["']/, "currencyChanged listener missing");
  });

  it("should verify 7 main discipline tabs in DisciplineBoardClient", () => {
    const clientCode = readSource(path.join(COMPONENTS_DIR, "discipline-board-client.tsx"));
    const expectedTabs = ["overview", "calculator", "psychology", "violations", "checklist", "reports", "board"];
    for (const tab of expectedTabs) {
      assert.match(clientCode, new RegExp(`["']${tab}["']`), `Tab ${tab} definition missing`);
    }
  });

  it("should verify 6 institutional discipline pillars in UnifiedDisciplineHero with 100 total weight", () => {
    const heroCode = readSource(path.join(COMPONENTS_DIR, "unified-discipline-hero.tsx"));
    const expectedPillars = [
      { key: "strategy", weight: 25 },
      { key: "risk", weight: 25 },
      { key: "stopLoss", weight: 15 },
      { key: "noOvertrading", weight: 15 },
      { key: "psychology", weight: 10 },
      { key: "journaling", weight: 10 },
    ];

    let totalWeight = 0;
    for (const p of expectedPillars) {
      assert.match(heroCode, new RegExp(`key:\\s*["']${p.key}["']`), `Pillar ${p.key} missing`);
      assert.match(heroCode, new RegExp(`weight:\\s*${p.weight}`), `Pillar weight ${p.weight} for ${p.key} missing`);
      totalWeight += p.weight;
    }
    assert.equal(totalWeight, 100, "Pillar weights must sum to exactly 100");
  });
});
