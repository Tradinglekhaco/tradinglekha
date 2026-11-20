import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const LOG_TRADE_MODAL = path.join(projectRoot, "src/components/log-trade-modal.tsx");
const PLAYBOOK_PAGE = path.join(projectRoot, "src/app/dashboard/playbook/client-page.tsx");
const DISCIPLINE_API = path.join(projectRoot, "src/app/api/discipline/route.ts");
const USER_DISCIPLINE_API = path.join(projectRoot, "src/app/api/user/discipline/route.ts");
const DISCIPLINE_CLIENT = path.join(projectRoot, "src/components/discipline-board/discipline-board-client.tsx");
const UNIFIED_HERO = path.join(projectRoot, "src/components/discipline-board/unified-discipline-hero.tsx");
const PSYCHOLOGY_TRACKER = path.join(projectRoot, "src/components/discipline-board/trading-psychology-tracker.tsx");
const REPORTS_EXPORT = path.join(projectRoot, "src/components/discipline-board/discipline-reports-export.tsx");

const logModalSrc = fs.readFileSync(LOG_TRADE_MODAL, "utf-8");
const playbookSrc = fs.readFileSync(PLAYBOOK_PAGE, "utf-8");
const discApiSrc = fs.readFileSync(DISCIPLINE_API, "utf-8");
const userDiscApiSrc = fs.readFileSync(USER_DISCIPLINE_API, "utf-8");
const discClientSrc = fs.readFileSync(DISCIPLINE_CLIENT, "utf-8");
const unifiedHeroSrc = fs.readFileSync(UNIFIED_HERO, "utf-8");
const psychTrackerSrc = fs.readFileSync(PSYCHOLOGY_TRACKER, "utf-8");
const reportsExportSrc = fs.readFileSync(REPORTS_EXPORT, "utf-8");

describe("Milestone M1: Real Data Enforcement & Zero Mock Data Verification", () => {

  describe("Feature 1: Trade logging setup selector lists only user setups and excludes demo setups", () => {
    it("excludes hardcoded demo setups array fallback from loadPlaybookSetups", () => {
      // Must not inject hardcoded demo setups into availableSetups
      assert.doesNotMatch(
        logModalSrc,
        /\[\s*\{\s*id:\s*["']mother-candle-breakout["'][\s\S]*?\.forEach\(\(s\)\s*=>\s*addSetup\(s,\s*["']default["']\)\)/,
        "Must not inject hardcoded default demo setups in loadPlaybookSetups"
      );
    });

    it("defines DEMO_SETUP_NAMES and DEMO_SETUP_IDS sets to filter out mock/demo strategies", () => {
      assert.match(logModalSrc, /DEMO_SETUP_NAMES\s*=\s*new\s+Set/);
      assert.match(logModalSrc, /DEMO_SETUP_IDS\s*=\s*new\s+Set/);
      assert.match(logModalSrc, /mother candle breakout/i);
      assert.match(logModalSrc, /breakout-pullback/);
      assert.match(logModalSrc, /DEMO_SETUP_NAMES\.has\(normalized\)\s*\|\|\s*\(item\.id\s*&&\s*DEMO_SETUP_IDS\.has\(item\.id\)\)/);
    });

    it("fetches genuine user setups from /api/setups as database source of truth", () => {
      assert.match(logModalSrc, /fetch\(["']\/api\/setups["']\)/);
    });
  });

  describe("Feature 2: Adding a playbook displays only the two standard template setups: Breakout and Pullback", () => {
    it("prunes TEMPLATES array strictly to Breakout and Pullback", () => {
      assert.match(playbookSrc, /const\s+TEMPLATES\s*=\s*\[/);
      assert.match(playbookSrc, /name:\s*["']Breakout["']/);
      assert.match(playbookSrc, /name:\s*["']Pullback["']/);

      // Must not contain any of the removed demo templates
      assert.doesNotMatch(playbookSrc, /name:\s*["']Mother Candle Breakout["']/);
      assert.doesNotMatch(playbookSrc, /name:\s*["']9:20 Scalp["']/);
      assert.doesNotMatch(playbookSrc, /name:\s*["']VWAP Pullback["']/);
      assert.doesNotMatch(playbookSrc, /name:\s*["']Opening Range Gap Fill["']/);
      assert.doesNotMatch(playbookSrc, /name:\s*["']ICT Liquidity Sweep["']/);
    });

    it("initializes DEFAULT_STRATEGIES with zero metrics and empty recentTrades", () => {
      // Check zeroed numbers in DEFAULT_STRATEGIES
      assert.match(playbookSrc, /executedCount:\s*0/);
      assert.match(playbookSrc, /missedTradesCount:\s*0/);
      assert.match(playbookSrc, /realizedPnl:\s*0/);
      assert.match(playbookSrc, /winRate:\s*0/);
      assert.match(playbookSrc, /recentTrades:\s*\[\]/);

      // Must not contain old mock trade values like executedCount: 14 or realizedPnl: 21300
      assert.doesNotMatch(playbookSrc, /executedCount:\s*14/);
      assert.doesNotMatch(playbookSrc, /realizedPnl:\s*21300/);
      assert.doesNotMatch(playbookSrc, /executedCount:\s*22/);
      assert.doesNotMatch(playbookSrc, /realizedPnl:\s*9800/);
    });
  });

  describe("Feature 3: Playbook list and detail views render zero/empty states with no mock figures", () => {
    it("liveStrategies resets metrics to zero when matchingTrades length is 0", () => {
      assert.match(playbookSrc, /if\s*\(\s*matchingTrades\.length\s*===\s*0\s*\)\s*\{/);
      assert.match(playbookSrc, /executedCount:\s*0/);
      assert.match(playbookSrc, /realizedPnl:\s*0/);
      assert.match(playbookSrc, /winRate:\s*0/);
      assert.match(playbookSrc, /recentTrades:\s*\[\]/);
      assert.match(playbookSrc, /matchingTrades:\s*\[\]/);
    });

    it("renders empty state message when no trades logged with setup", () => {
      assert.match(playbookSrc, /No trades logged with this playbook yet/i);
    });
  });

  describe("Feature 4: Discipline board displays metrics calculated exclusively from real user trades with zero fake/mock data", () => {
    it("/api/discipline returns disciplineScore 0 and zeroed pillar points when totalTrades === 0", () => {
      assert.match(discApiSrc, /if\s*\(\s*totalTrades\s*===\s*0\s*\)\s*\{[\s\S]*?disciplineScore:\s*0[\s\S]*?strategyPoints:\s*0[\s\S]*?riskPoints:\s*0[\s\S]*?stopLossPoints:\s*0[\s\S]*?noOvertradingPoints:\s*0[\s\S]*?psychologyPoints:\s*0[\s\S]*?journalPoints:\s*0/);

      // Must not return fake score 86 when totalTrades === 0
      assert.doesNotMatch(discApiSrc, /if\s*\(\s*totalTrades\s*===\s*0\s*\)\s*\{[\s\S]*?disciplineScore:\s*86/);
    });

    it("session heatmap returns score 0 (not baseline 70) when cell.total === 0", () => {
      assert.match(discApiSrc, /if\s*\(\s*cell\.total\s*===\s*0\s*\)\s*return\s*0;/);
      assert.doesNotMatch(discApiSrc, /if\s*\(\s*cell\.total\s*===\s*0\s*\)\s*return\s*70;/);
    });

    it("note tags does not inject fake tags when real tags are empty", () => {
      assert.doesNotMatch(discApiSrc, /whenFollowed\.push\(\s*\{\s*tag:\s*["']Waited for setup["']/);
      assert.doesNotMatch(discApiSrc, /whenBrokeRule\.push\(\s*\{\s*tag:\s*["']FOMO entry["']/);
    });

    it("tradesLogged in tapeStats returns actual userTrades.length without fake 46 fallback", () => {
      assert.match(discApiSrc, /tradesLogged:\s*userTrades\.length/);
      assert.doesNotMatch(discApiSrc, /tradesLogged:\s*userTrades\.length\s*>\s*0\s*\?\s*userTrades\.length\s*:\s*46/);
    });

    it("/api/user/discipline initializes 6 pillars at 0 points", () => {
      assert.match(userDiscApiSrc, /let\s+strategyPoints\s*=\s*0;/);
      assert.match(userDiscApiSrc, /let\s+riskPoints\s*=\s*0;/);
      assert.match(userDiscApiSrc, /let\s+stopLossPoints\s*=\s*0;/);
      assert.match(userDiscApiSrc, /let\s+noOvertradingPoints\s*=\s*0;/);
      assert.match(userDiscApiSrc, /let\s+psychPoints\s*=\s*0;/);
      assert.match(userDiscApiSrc, /let\s+journalPoints\s*=\s*0;/);

      assert.doesNotMatch(userDiscApiSrc, /let\s+strategyPoints\s*=\s*22;/);
      assert.doesNotMatch(userDiscApiSrc, /let\s+riskPoints\s*=\s*24;/);
    });

    it("discipline-board-client.tsx defaults to score 0 and streak 0", () => {
      assert.match(discClientSrc, /const\s+score\s*=\s*userDisc\s*\?\s*Math\.max\(0,\s*Math\.min\(100,\s*userDisc\.score\)\)\s*:\s*0;/);
      assert.doesNotMatch(discClientSrc, /const\s+score\s*=\s*userDisc\s*\?\s*Math\.max\(0,\s*Math\.min\(100,\s*userDisc\.score\)\)\s*:\s*86;/);
      assert.match(discClientSrc, /streakDays=\{userDisc\?\.tapeStats\?\.currentStreak\s*\|\|\s*0\}/);
      assert.doesNotMatch(discClientSrc, /streakDays=\{userDisc\?\.tapeStats\?\.currentStreak\s*\|\|\s*7\}/);
    });

    it("unified-discipline-hero.tsx defaults to score 0, streak 0, and Unrated tier", () => {
      assert.match(unifiedHeroSrc, /const\s+score\s*=\s*propScore\s*\?\?\s*metrics\?\.score\s*\?\?\s*0;/);
      assert.doesNotMatch(unifiedHeroSrc, /const\s+score\s*=\s*propScore\s*\?\?\s*metrics\?\.score\s*\?\?\s*85;/);
      assert.match(unifiedHeroSrc, /const\s+streakDays\s*=\s*propStreak\s*\?\?\s*metrics\?\.streakDays\s*\?\?\s*0;/);
      assert.doesNotMatch(unifiedHeroSrc, /const\s+streakDays\s*=\s*propStreak\s*\?\?\s*metrics\?\.streakDays\s*\?\?\s*7;/);
      assert.match(unifiedHeroSrc, /"Unrated"/);
    });

    it("trading-psychology-tracker.tsx computes psychology metrics dynamically from user trade emotions", () => {
      assert.match(psychTrackerSrc, /calculateMoodStats/);
      assert.match(psychTrackerSrc, /Correlated with \{totalTradesCount\} Closed Trades/);
      assert.doesNotMatch(psychTrackerSrc, /Correlated with 54 Closed Trades/);
    });

    it("discipline-reports-export.tsx exports real audit rows and does not use fake sampleRows", () => {
      assert.match(reportsExportSrc, /auditRows/);
      assert.doesNotMatch(reportsExportSrc, /const\s+sampleRows\s*=\s*\[/);
      assert.match(reportsExportSrc, /\[headers\.join\(","\),\s*\.\.\.auditRows\.map/);
    });
  });
});
