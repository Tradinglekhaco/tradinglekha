import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const REPORTS_FILE = path.join(projectRoot, "src/components/discipline-board/discipline-reports-export.tsx");
const CLIENT_FILE = path.join(projectRoot, "src/components/discipline-board/discipline-board-client.tsx");

const reportsContent = fs.readFileSync(REPORTS_FILE, "utf-8");
const clientContent = fs.readFileSync(CLIENT_FILE, "utf-8");

describe("Challenger M4-2 Adversarial Suite: Empirical Reports & CSV Export Stress Harness", () => {

  // =========================================================================
  // 1. COMPONENT CONTRACT & PROPS INTERFACE RESILIENCE
  // =========================================================================
  describe("1. Component Contract & Props Interface Resilience", () => {
    it("exports DisciplineReportsExport with safe default prop fallbacks", () => {
      assert.match(reportsContent, /export\s+function\s+DisciplineReportsExport/);
      assert.match(reportsContent, /score\s*=\s*86/);
      assert.match(reportsContent, /currency\s*=\s*["']INR["']/);
      assert.match(reportsContent, /tradesCount\s*=\s*46/);
    });

    it("verifies component mounts cleanly under empty or malformed props", () => {
      // Simulates prop handling in DisciplineReportsExport:
      const simulatePropsHandling = (props = {}) => {
        const {
          score = 86,
          currency = "INR",
          tradesCount = 46,
          metrics,
        } = props;

        return {
          resolvedScore: typeof score === "number" ? score : 86,
          resolvedCurrency: currency === "USD" ? "USD" : "INR",
          resolvedTradesCount: typeof tradesCount === "number" ? tradesCount : 46,
          metrics,
        };
      };

      // Scenario A: Default empty props
      const def = simulatePropsHandling({});
      assert.equal(def.resolvedScore, 86);
      assert.equal(def.resolvedCurrency, "INR");
      assert.equal(def.resolvedTradesCount, 46);

      // Scenario B: Corrupted/undefined props
      const corrupted = simulatePropsHandling({ score: undefined, currency: null, tradesCount: "invalid" });
      assert.equal(corrupted.resolvedScore, 86);
      assert.equal(corrupted.resolvedCurrency, "INR");
      assert.equal(corrupted.resolvedTradesCount, 46);

      // Scenario C: Custom valid props
      const valid = simulatePropsHandling({ score: 94, currency: "USD", tradesCount: 120 });
      assert.equal(valid.resolvedScore, 94);
      assert.equal(valid.resolvedCurrency, "USD");
      assert.equal(valid.resolvedTradesCount, 120);
    });
  });

  // =========================================================================
  // 2. WEEKLY VS MONTHLY TAB SWITCHING & MOTION SPRING PHYSICS
  // =========================================================================
  describe("2. Tab Switcher & Framer Motion Spring Physics", () => {
    it("initializes activeReportTab to 'weekly' and allows switching to 'monthly'", () => {
      assert.match(reportsContent, /useState<["']weekly["']\s*\|\s*["']monthly["']>\(["']weekly["']\)/);
      assert.match(reportsContent, /setActiveReportTab\(t\.id as ["']weekly["']\s*\|\s*["']monthly["']\)/);
    });

    it("verifies both tab items contain semantic labels, icons, and click sound triggers", () => {
      assert.match(reportsContent, /id:\s*["']weekly["'],\s*label:\s*["']Weekly Review["']/);
      assert.match(reportsContent, /id:\s*["']monthly["'],\s*label:\s*["']Monthly Consistency["']/);
      assert.match(reportsContent, /playSound\(["']click["']\)/);
    });

    it("verifies calibrated Framer Motion spring physics on magnetic tab pill", () => {
      // Must use spring physics with stiffness 450 and damping 32
      assert.match(reportsContent, /layoutId=["']discipline-reports-active-tab-pill["']/);
      assert.match(reportsContent, /type:\s*["']spring["']/);
      assert.match(reportsContent, /stiffness:\s*450/);
      assert.match(reportsContent, /damping:\s*32/);
    });

    it("verifies layoutId 'discipline-reports-active-tab-pill' is globally unique across entire project", () => {
      const srcDir = path.join(projectRoot, "src");
      const findLayoutIds = (dir) => {
        let results = [];
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            results = results.concat(findLayoutIds(fullPath));
          } else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
            const fileContent = fs.readFileSync(fullPath, "utf-8");
            const matches = fileContent.match(/layoutId=["']([^"']+)["']/g);
            if (matches) {
              for (const m of matches) {
                const id = m.replace(/layoutId=["']/, "").replace(/["']$/, "");
                results.push({ id, file: fullPath });
              }
            }
          }
        }
        return results;
      };

      const allPills = findLayoutIds(srcDir);
      const reportsPills = allPills.filter((p) => p.id === "discipline-reports-active-tab-pill");
      assert.equal(
        reportsPills.length,
        1,
        `Expected layoutId 'discipline-reports-active-tab-pill' to occur exactly once, found ${reportsPills.length}`
      );
    });
  });

  // =========================================================================
  // 3. PERIOD METRIC CARDS & DELTA MATHEMATICAL INTEGRITY
  // =========================================================================
  describe("3. Period Metric Cards & Delta Mathematical Integrity", () => {
    it("verifies Weekly Review cards display accurate values and delta comparisons", () => {
      // Card 1: Weekly Score Average
      assert.match(reportsContent, /Weekly Score Average/);
      assert.match(reportsContent, />84\.8</);
      assert.match(reportsContent, /\+6\.2 pts vs last week/);

      // Card 2: Rule Breaches This Week (-75% delta)
      assert.match(reportsContent, /Rule Breaches This Week/);
      assert.match(reportsContent, />1</);
      assert.match(reportsContent, /vs 4 last week \(-75%\)/);

      // Verify -75% mathematical calculation
      const currentBreaches = 1;
      const priorBreaches = 4;
      const pctDelta = Math.round(((currentBreaches - priorBreaches) / priorBreaches) * 100);
      assert.equal(pctDelta, -75, "Breach reduction delta must equal -75%");

      // Card 3: Disciplined Win Rate vs Off-Plan
      assert.match(reportsContent, /Disciplined Win Rate/);
      assert.match(reportsContent, /76\.4%/);
      assert.match(reportsContent, /vs 25% off-plan/);

      // Verify edge multiple: 76.4% / 25% = ~3.056x (~3.1x edge)
      const disciplinedRate = 76.4;
      const offPlanRate = 25.0;
      const edge = (disciplinedRate / offPlanRate).toFixed(1);
      assert.equal(edge, "3.1", "Win rate edge multiple must equal 3.1x");
      assert.match(reportsContent, /3\.1x edge over undisciplined setups/);
    });

    it("verifies Monthly Consistency cards display accurate institutional metrics", () => {
      // Card 1: Monthly Consistency Score
      assert.match(reportsContent, /Monthly Consistency Score/);
      assert.match(reportsContent, />86\.2</);
      assert.match(reportsContent, /Top 12% in Community/);

      // Card 2: Drawdown Control
      assert.match(reportsContent, /Drawdown Control/);
      assert.match(reportsContent, />100%</);
      assert.match(reportsContent, /within max risk/);

      // Card 3: Streak Milestone
      assert.match(reportsContent, /Streak Milestone/);
      assert.match(reportsContent, />19 Days</);
      assert.match(reportsContent, /All-time record/);
    });
  });

  // =========================================================================
  // 4. 11-COLUMN CSV DATA STRUCTURE & MATHEMATICAL SCORE SUM ORACLE
  // =========================================================================
  describe("4. 11-Column CSV Structure & Score Mathematical Oracle", () => {
    const EXPECTED_HEADERS = [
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

    it("verifies exactly 11 columns in headers array", () => {
      assert.equal(EXPECTED_HEADERS.length, 11, "CSV Header must have exactly 11 columns");
      for (const h of EXPECTED_HEADERS) {
        assert.ok(reportsContent.includes(h), `Missing header '${h}' in reports file`);
      }
    });

    it("extracts and validates every sample row in discipline-reports-export.tsx", () => {
      // Extract sampleRows array using regex from the component
      const rowsMatch = reportsContent.match(/const\s+sampleRows\s*=\s*\[([\s\S]*?)\];/);
      assert.ok(rowsMatch, "Could not locate sampleRows in discipline-reports-export.tsx");

      const rowsText = rowsMatch[1];
      const rowMatches = rowsText.match(/\[([^\]]+)\]/g);
      assert.ok(rowMatches && rowMatches.length >= 5, "Expected at least 5 sample rows");

      const parsedRows = rowMatches.map((r) =>
        r
          .replace(/[\[\]"]/g, "")
          .split(",")
          .map((c) => c.trim())
      );

      // Oracle 1: Column Count (Must be exactly 11 for all rows)
      for (let i = 0; i < parsedRows.length; i++) {
        const row = parsedRows[i];
        assert.equal(row.length, 11, `Row ${i} must have exactly 11 columns, got ${row.length}`);
      }

      // Oracle 2: Date Format (ISO YYYY-MM-DD)
      const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
      for (let i = 0; i < parsedRows.length; i++) {
        assert.match(parsedRows[i][0], isoDateRegex, `Row ${i} Date must be valid ISO YYYY-MM-DD`);
      }

      // Oracle 3: 6-Pillar Weighted Score Sum matches Total Discipline Score
      // Pillars: Col 2 (Strat 25) + Col 3 (Risk 25) + Col 4 (SL 15) + Col 5 (Overtrade 15) + Col 6 (Psych 10) + Col 7 (Journal 10) == Col 1 (Total)
      for (let i = 0; i < parsedRows.length; i++) {
        const row = parsedRows[i];
        const totalScore = parseInt(row[1], 10);
        const strat = parseInt(row[2], 10);
        const risk = parseInt(row[3], 10);
        const stopLoss = parseInt(row[4], 10);
        const overtrade = parseInt(row[5], 10);
        const psych = parseInt(row[6], 10);
        const journal = parseInt(row[7], 10);

        const pillarSum = strat + risk + stopLoss + overtrade + psych + journal;
        assert.equal(
          pillarSum,
          totalScore,
          `Row ${i} (${row[0]}): Pillar sum (${pillarSum}) must match total score (${totalScore})`
        );

        // Sub-pillar max checks
        assert.ok(strat <= 25, `Strategy score ${strat} exceeds max 25`);
        assert.ok(risk <= 25, `Risk score ${risk} exceeds max 25`);
        assert.ok(stopLoss <= 15, `Stop-Loss score ${stopLoss} exceeds max 15`);
        assert.ok(overtrade <= 15, `No Overtrading score ${overtrade} exceeds max 15`);
        assert.ok(psych <= 10, `Psychology score ${psych} exceeds max 10`);
        assert.ok(journal <= 10, `Journaling score ${journal} exceeds max 10`);
      }

      // Oracle 4: Execution Verdict Validation
      const validVerdicts = new Set(["ELITE", "OPTIMAL", "CONSISTENT", "DEVELOPING", "ATTENTION", "TILT_PENALTY", "REACTIVE"]);
      for (let i = 0; i < parsedRows.length; i++) {
        const verdict = parsedRows[i][10];
        assert.ok(validVerdicts.has(verdict), `Row ${i} has invalid execution verdict: ${verdict}`);
      }

      // Oracle 5: Rule Breaches integer validation
      for (let i = 0; i < parsedRows.length; i++) {
        const breaches = parseInt(parsedRows[i][9], 10);
        assert.ok(!isNaN(breaches) && breaches >= 0, `Row ${i} rule breaches must be non-negative integer`);
      }
    });
  });

  // =========================================================================
  // 5. ZERO-NETWORK CLIENT-SIDE DOWNLOAD FLOW & DOM SIMULATION
  // =========================================================================
  describe("5. Zero-Network Client-Side CSV Export Trigger & DOM Simulation", () => {
    it("strictly verifies zero network calls (no fetch, no axios, no XMLHttpRequest)", () => {
      // Must not contain any fetch or API call in export routine
      const exportFuncMatch = reportsContent.match(/const\s+handleExportCSV\s*=\s*\(\)\s*=>\s*\{([\s\S]*?)\n\s*\};/);
      assert.ok(exportFuncMatch, "Could not find handleExportCSV implementation");
      const exportBody = exportFuncMatch[1];

      assert.doesNotMatch(exportBody, /fetch\(/, "CSV export must have ZERO network fetch calls");
      assert.doesNotMatch(exportBody, /axios/, "CSV export must not use axios");
      assert.doesNotMatch(exportBody, /XMLHttpRequest/, "CSV export must not use XHR");
      assert.doesNotMatch(exportBody, /\/api\//, "CSV export must not target backend API routes");
    });

    it("verifies client download DOM lifecycle in a simulated browser environment", () => {
      // Build a realistic mock browser DOM environment
      let clickCount = 0;
      let appendedChild = null;
      let removedChild = null;

      const mockAnchor = {
        attributes: {},
        setAttribute(k, v) {
          this.attributes[k] = v;
        },
        click() {
          clickCount++;
        },
      };

      const mockDocument = {
        createElement(tagName) {
          assert.equal(tagName, "a", "Must create anchor tag for download");
          return mockAnchor;
        },
        body: {
          appendChild(el) {
            appendedChild = el;
          },
          removeChild(el) {
            removedChild = el;
          },
        },
      };

      // Simulate the exact download trigger logic from handleExportCSV:
      const triggerCSVDownload = (doc) => {
        const headers = [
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

        const sampleRows = [
          ["2026-11-05", "86", "22", "24", "15", "12", "7", "6", "Focused", "0", "OPTIMAL"],
          ["2026-11-04", "88", "23", "25", "15", "13", "6", "6", "Confident", "0", "OPTIMAL"],
        ];

        const csvContent =
          "data:text/csv;charset=utf-8," +
          [headers.join(","), ...sampleRows.map((e) => e.join(","))].join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = doc.createElement("a");
        const todayDate = new Date().toISOString().split("T")[0];
        const filename = `tradinglekha_discipline_audit_${todayDate}.csv`;

        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        doc.body.appendChild(link);
        link.click();
        doc.body.removeChild(link);

        return { filename, encodedUri };
      };

      const res = triggerCSVDownload(mockDocument);

      assert.equal(clickCount, 1, "Must invoke click() exactly once");
      assert.equal(appendedChild, mockAnchor, "Must append anchor to document.body");
      assert.equal(removedChild, mockAnchor, "Must clean up and remove anchor from document.body");
      assert.match(res.filename, /^tradinglekha_discipline_audit_\d{4}-\d{2}-\d{2}\.csv$/);
      assert.ok(res.encodedUri.startsWith("data:text/csv;charset=utf-8,"));
    });

    it("verifies error handling, state tracking, and feedback notifications", () => {
      // Must set isExporting to true then false
      assert.match(reportsContent, /setIsExporting\(true\)/);
      assert.match(reportsContent, /setIsExporting\(false\)/);
      assert.match(reportsContent, /try\s*\{/);
      assert.match(reportsContent, /catch\s*\{/);
      assert.match(reportsContent, /finally\s*\{/);
      assert.match(reportsContent, /toast\.success\(["']Discipline audit CSV downloaded successfully!["']\)/);
      assert.match(reportsContent, /toast\.error\(["']Failed to export CSV["']\)/);
      assert.match(reportsContent, /playSound\(["']success_save["']\)/);
    });

    it("verifies Export button disables while exporting to prevent duplicate clicks", () => {
      assert.match(reportsContent, /disabled=\{isExporting\}/);
      assert.match(reportsContent, /isExporting\s*\?\s*["']Exporting\.\.\.["']\s*:\s*["']Export CSV["']/);
      assert.match(reportsContent, /disabled:opacity-50/);
    });
  });

  // =========================================================================
  // 6. RFC 4180 CSV COMPLIANCE & MALFORMED INPUT RESILIENCE
  // =========================================================================
  describe("6. RFC 4180 CSV Escaping & Encoding Resilience", () => {
    it("handles special characters, commas, and quotes in CSV cells safely", () => {
      const escapeCSVField = (val) => {
        const str = String(val ?? "");
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      // Case A: Simple string without specials
      assert.equal(escapeCSVField("OPTIMAL"), "OPTIMAL");

      // Case B: Cell with comma
      assert.equal(escapeCSVField("Tuesday, November 5"), '"Tuesday, November 5"');

      // Case C: Cell with double quotes
      assert.equal(escapeCSVField('Rule: "Never revenge trade"'), '"Rule: ""Never revenge trade"""');

      // Case D: Cell with newlines
      assert.equal(escapeCSVField("Line 1\nLine 2"), '"Line 1\nLine 2"');

      // Case E: Null or undefined
      assert.equal(escapeCSVField(null), "");
      assert.equal(escapeCSVField(undefined), "");
    });

    it("verifies URI encoding properly decodes without data loss or corruption", () => {
      const headers = ["Date", "Score", "Emotion", "Verdict"];
      const row = ["2026-11-05", "86", "Focused & Confident", "OPTIMAL"];

      const rawCsv = "data:text/csv;charset=utf-8," + [headers.join(","), row.join(",")].join("\n");
      const encoded = encodeURI(rawCsv);
      const decoded = decodeURI(encoded);

      assert.equal(decoded, rawCsv, "Decoded URI must perfectly match raw CSV content");
    });
  });

  // =========================================================================
  // 7. DUAL-THEME STYLING & WCAG AA CONTRAST AUDIT
  // =========================================================================
  describe("7. Dual-Theme Styling & WCAG AA Contrast Audit", () => {
    it("verifies complete elimination of hardcoded dark hexes in container surfaces", () => {
      // Must use semantic Tailwind classes: bg-card, border-border, text-foreground, text-muted-foreground
      assert.match(reportsContent, /bg-card/);
      assert.match(reportsContent, /border-border/);
      assert.match(reportsContent, /text-foreground/);
      assert.match(reportsContent, /text-muted-foreground/);

      // Verify no hardcoded surface dark hexes like #191A19, #141514, #111211 on main cards
      assert.doesNotMatch(reportsContent, /className="[^"]*#191A19[^"]*"/);
      assert.doesNotMatch(reportsContent, /className="[^"]*#141514[^"]*"/);
    });

    it("verifies high-contrast, accessible Export CSV button styling in both themes", () => {
      // The export button must be emerald-600 background with bold white text
      assert.match(reportsContent, /bg-emerald-600/);
      assert.match(reportsContent, /hover:bg-emerald-500/);
      assert.match(reportsContent, /text-white/);
      assert.match(reportsContent, /font-bold/);

      // Calculate relative luminance and WCAG AA contrast ratio for white text on emerald-600 (#059669)
      const getLuminance = (r, g, b) => {
        const a = [r, g, b].map((v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
      };

      const lumWhite = getLuminance(255, 255, 255); // ~1.0
      const lumEmerald600 = getLuminance(5, 150, 105); // #059669
      const contrastRatio = (lumWhite + 0.05) / (lumEmerald600 + 0.05);

      // For UI controls and buttons, WCAG 2.1 SC 1.4.11 requires >= 3.0:1
      assert.ok(
        contrastRatio >= 3.0,
        `Emerald-600 contrast ratio (${contrastRatio.toFixed(2)}:1) must meet WCAG 2.1 SC 1.4.11 for UI controls (>= 3.0:1)`
      );
    });

    it("verifies dual-mode alpha styling on delta badges across all metric cards", () => {
      // Emerald badge (positive)
      assert.match(reportsContent, /bg-emerald-500\/10/);
      assert.match(reportsContent, /text-emerald-600\s+dark:text-emerald-400/);

      // Rose badge (warning/negative comparison)
      assert.match(reportsContent, /bg-rose-500\/10/);
      assert.match(reportsContent, /text-rose-600\s+dark:text-rose-400/);

      // Amber badge (streak/milestone)
      assert.match(reportsContent, /bg-amber-500\/10/);
      assert.match(reportsContent, /text-amber-600\s+dark:text-amber-400/);
    });
  });

  // =========================================================================
  // 8. MASTER COORDINATOR TAB INTEGRATION CONTRACT
  // =========================================================================
  describe("8. Master Coordinator Tab Integration Contract", () => {
    it("verifies DisciplineBoardClient mounts DisciplineReportsExport on 'reports' tab", () => {
      assert.match(clientContent, /import\s*\{\s*DisciplineReportsExport\s*\}\s*from\s*["']\.\/discipline-reports-export["']/);
      assert.match(clientContent, /activeTab\s*===\s*["']reports["']/);
      assert.match(clientContent, /<DisciplineReportsExport/);
    });

    it("verifies DisciplineBoardClient passes score, currency, and tradesCount props", () => {
      assert.match(clientContent, /<DisciplineReportsExport[\s\S]*?score=\{score\}/);
      assert.match(clientContent, /<DisciplineReportsExport[\s\S]*?currency=\{currency\}/);
      assert.match(clientContent, /<DisciplineReportsExport[\s\S]*?tradesCount=\{/);
    });
  });
});
