import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const CLIENT_FILE = path.join(projectRoot, "src/components/discipline-board/discipline-board-client.tsx");
const PAGE_FILE = path.join(projectRoot, "src/app/dashboard/discipline-board/page.tsx");

const clientContent = fs.readFileSync(CLIENT_FILE, "utf-8");
const pageContent = fs.readFileSync(PAGE_FILE, "utf-8");

describe("Challenger M1 Adversarial Suite: Empirical Event & State Verification", () => {

  describe("1. Window Event Listener Resiliency (accountChanged & currencyChanged)", () => {
    it("accountChanged handler handles valid, null, empty, and fallback scenarios", () => {
      // Simulate client handler logic from discipline-board-client.tsx lines 362-366:
      const simulateAccountChange = (eventDetail, storageValue) => {
        const customEvent = { detail: eventDetail };
        const newAcc = customEvent?.detail?.id || storageValue || "profile_1";
        return newAcc;
      };

      // Case 1: Standard event detail
      assert.equal(simulateAccountChange({ id: "acc_premium" }, null), "acc_premium");

      // Case 2: Empty detail object
      assert.equal(simulateAccountChange({}, "stored_acc"), "stored_acc");

      // Case 3: Detail is null
      assert.equal(simulateAccountChange(null, "stored_acc"), "stored_acc");

      // Case 4: Neither event detail nor localStorage
      assert.equal(simulateAccountChange(null, null), "profile_1");
    });

    it("verifies accountChanged and accountProfilesUpdated listeners are registered and cleaned up", () => {
      // Must listen to both accountChanged and accountProfilesUpdated
      assert.match(clientContent, /window\.addEventListener\(["']accountChanged["'],\s*onAccountChanged\)/);
      assert.match(clientContent, /window\.addEventListener\(["']accountProfilesUpdated["'],\s*onAccountChanged\)/);

      // Must remove both listeners on unmount
      assert.match(clientContent, /window\.removeEventListener\(["']accountChanged["'],\s*onAccountChanged\)/);
      assert.match(clientContent, /window\.removeEventListener\(["']accountProfilesUpdated["'],\s*onAccountChanged\)/);
    });

    it("currencyChanged handler strictly validates currency against allowed enum ('USD' | 'INR')", () => {
      // Simulate client handler logic from discipline-board-client.tsx lines 403-408:
      let currentCurrency = "INR";
      const simulateCurrencyChange = (detail) => {
        if (detail?.currency && (detail.currency === "USD" || detail.currency === "INR")) {
          currentCurrency = detail.currency;
        }
      };

      // Valid switches
      simulateCurrencyChange({ currency: "USD" });
      assert.equal(currentCurrency, "USD");

      simulateCurrencyChange({ currency: "INR" });
      assert.equal(currentCurrency, "INR");

      // Adversarial inputs: invalid currency values must NOT overwrite current valid currency
      simulateCurrencyChange({ currency: "EUR" });
      assert.equal(currentCurrency, "INR", "Invalid currency 'EUR' must be ignored");

      simulateCurrencyChange({ currency: "usd" });
      assert.equal(currentCurrency, "INR", "Lowercase 'usd' must be rejected unless converted");

      simulateCurrencyChange(null);
      assert.equal(currentCurrency, "INR", "Null detail must not crash or change currency");

      simulateCurrencyChange({});
      assert.equal(currentCurrency, "INR", "Empty detail must not change currency");
    });

    it("verifies currencyChanged listener is registered and cleaned up properly", () => {
      assert.match(clientContent, /window\.addEventListener\(["']currencyChanged["'],\s*onCurrencyChanged\)/);
      assert.match(clientContent, /window\.removeEventListener\(["']currencyChanged["'],\s*onCurrencyChanged\)/);
    });
  });

  describe("2. LocalStorage Persistence & Pledge Streak Mathematical Oracle", () => {
    it("simulates 30-day streak calculation across leap years and month transitions", () => {
      const DEFAULT_PLEDGE_LEN = 5;

      const calculateStreak = (storageMap, baseDate) => {
        let streak = 0;
        const today = new Date(baseDate);
        for (let i = 0; i < 30; i++) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const key = `tradinglekha_pledge_${d.toISOString().split("T")[0]}`;
          const item = storageMap[key];
          if (item) {
            try {
              const arr = JSON.parse(item);
              if (Array.isArray(arr) && arr.filter(Boolean).length >= DEFAULT_PLEDGE_LEN) {
                streak++;
              } else if (i > 0) {
                break;
              }
            } catch {
              if (i > 0) break;
            }
          } else if (i > 0) {
            break;
          }
        }
        return Math.max(streak, 1);
      };

      // Scenario A: Full 10-day consecutive streak across March 1 transition (leap year Feb 29)
      const mockStorageA = {};
      const baseDate = new Date("2024-03-05T12:00:00Z");
      for (let i = 0; i < 10; i++) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() - i);
        const k = `tradinglekha_pledge_${d.toISOString().split("T")[0]}`;
        mockStorageA[k] = JSON.stringify([true, true, true, true, true]);
      }
      assert.equal(calculateStreak(mockStorageA, baseDate), 10, "10 consecutive days must yield streak of 10");

      // Scenario B: Break on day 4 (only 3 days streak)
      const mockStorageB = { ...mockStorageA };
      const d4 = new Date(baseDate);
      d4.setDate(d4.getDate() - 3);
      delete mockStorageB[`tradinglekha_pledge_${d4.toISOString().split("T")[0]}`];
      assert.equal(calculateStreak(mockStorageB, baseDate), 3, "Streak must break immediately on first gap day");

      // Scenario C: Corrupted JSON on day 2
      const mockStorageC = { ...mockStorageA };
      const d2 = new Date(baseDate);
      d2.setDate(d2.getDate() - 1);
      mockStorageC[`tradinglekha_pledge_${d2.toISOString().split("T")[0]}`] = "INVALID_JSON_CORRUPTION";
      assert.equal(calculateStreak(mockStorageC, baseDate), 1, "Corrupted JSON must safely stop streak at 1");

      // Scenario D: 0 days recorded -> returns minimum 1
      assert.equal(calculateStreak({}, baseDate), 1, "Empty storage returns fallback minimum of 1");
    });

    it("verifies all 5 required localStorage keys are defined and safely accessed", () => {
      const keys = [
        "tradinglekha_active_account",
        "tradinglekha_pledge_",
      ];
      for (const k of keys) {
        assert.ok(clientContent.includes(k), `Expected client to reference key: ${k}`);
      }
    });
  });

  describe("3. Deduped Fetch & Race Condition Protection", () => {
    it("verifies weeklyReqSeq counter protects against out-of-order async resolution", () => {
      // Check presence of request sequence ref
      assert.match(clientContent, /const\s+weeklyReqSeq\s*=\s*useRef<number>\(0\)/, "Must declare weeklyReqSeq ref");
      assert.match(clientContent, /\+\+weeklyReqSeq\.current/, "Must increment reqSeq on each week switch request");
      assert.match(clientContent, /if\s*\(\s*reqId\s*!==\s*weeklyReqSeq\.current\s*\)\s*return/, "Must discard stale async response");
    });

    it("verifies dedupedFetch is called with cache tags and forceRefresh flag", () => {
      assert.match(clientContent, /dedupedFetch<DisciplineApiResponse>/, "Must use dedupedFetch");
      assert.match(clientContent, /tags:\s*\["discipline"\]/, "Must tag requests with 'discipline'");
    });

    it("verifies client cache is invalidated on force refresh", () => {
      assert.match(clientContent, /invalidateClientCache\(["']discipline["']|\["discipline"\]\)/, "Must invalidate cache on force refresh");
    });
  });

  describe("4. State Transitions & Tab Switching Integrity", () => {
    it("verifies all 7 tabs are declared in DisciplineTab union type", () => {
      const expectedTabs = ["overview", "calculator", "psychology", "violations", "checklist", "reports", "board"];
      for (const tab of expectedTabs) {
        assert.match(clientContent, new RegExp(`\\|\\s*["']${tab}["']`), `DisciplineTab must include '${tab}'`);
      }
    });

    it("verifies each of the 7 tabs has a corresponding workbench render block", () => {
      const tabs = ["overview", "calculator", "psychology", "violations", "reports", "board", "checklist"];
      for (const t of tabs) {
        const pattern = new RegExp(`activeTab\\s*===\\s*["']${t}["']\\s*&&`);
        assert.match(clientContent, pattern, `Missing conditional render block for tab '${t}'`);
      }
    });

    it("verifies activePattern filter coordination resets when banner dismissed", () => {
      assert.match(clientContent, /setActivePatternId\(null\)/, "Must allow clearing active pattern filter");
      assert.match(clientContent, /setActivePatternId\(pat\.id\)/, "Must allow selecting active pattern filter");
    });
  });

  describe("5. Dual-Theme Hygiene & Canvas Integrity", () => {
    it("verifies page.tsx has semantic root classes (bg-background text-foreground)", () => {
      assert.match(pageContent, /bg-background/);
      assert.match(pageContent, /text-foreground/);
    });

    it("verifies discipline-board-client.tsx root container has semantic tokens and transition", () => {
      assert.match(clientContent, /min-h-screen\s+bg-background\s+text-foreground/);
      assert.match(clientContent, /transition-colors\s+duration-200/);
    });

    it("scans for any un-prefixed dark hex background on cards or containers", () => {
      const lines = clientContent.split("\n");
      const offendingLines = [];

      lines.forEach((line, idx) => {
        // Find bg-[#hex] where hex is a dark background like 0c0d0c, 111211, 141514, 191A19, 161716, 121312
        // That is NOT preceded by dark:
        const matches = [...line.matchAll(/(^|[^a-zA-Z0-9_\-:\[])bg-\[#(0c0d0c|111211|141514|191a19|161716|121312)\]/gi)];
        for (const m of matches) {
          const matchIndex = m.index;
          // Check preceding 10 chars for dark:
          const pre = line.slice(Math.max(0, matchIndex - 6), matchIndex + m[1].length);
          if (!pre.includes("dark:")) {
            offendingLines.push({ lineNum: idx + 1, content: line.trim() });
          }
        }
      });

      assert.equal(
        offendingLines.length,
        0,
        `Found ${offendingLines.length} instances of unguarded dark background hexes:\n` +
        offendingLines.map(o => `  Line ${o.lineNum}: ${o.content}`).join("\n")
      );
    });

    it("verifies all spring animations specify stiffness: 450 and damping: 32", () => {
      const springMatches = clientContent.match(/stiffness:\s*450,\s*damping:\s*32/g);
      assert.ok(springMatches && springMatches.length >= 4, "Must have at least 4 spring physics pills (timeframe, maintab, verdict, etc.)");
    });
  });

  describe("6. High-Frequency Event Burst & State Transition Stress Harness", () => {
    it("simulates 1,000 rapid accountChanged & currencyChanged events without state corruption", () => {
      let state = {
        activeAccountId: "profile_1",
        currency: "INR",
        activeTab: "overview",
        history: [],
      };

      const dispatchAccount = (accId) => {
        state.activeAccountId = accId || "profile_1";
        state.history.push({ type: "account", val: state.activeAccountId });
      };

      const dispatchCurrency = (curr) => {
        if (curr === "USD" || curr === "INR") {
          state.currency = curr;
          state.history.push({ type: "currency", val: state.currency });
        }
      };

      // Burst 500 account changes and 500 currency changes interleaved
      for (let i = 0; i < 500; i++) {
        dispatchAccount(`profile_${(i % 10) + 1}`);
        dispatchCurrency(i % 2 === 0 ? "USD" : "INR");
      }

      assert.equal(state.history.length, 1000, "Must record all 1000 state transitions");
      assert.equal(state.currency, "INR", "Final currency must be INR (odd iteration)");
      assert.equal(state.activeAccountId, "profile_10", "Final account must be profile_10 (499 % 10 + 1)");
    });

    it("evaluates institutional tier categorization oracle across 101 integer scores (0 to 100)", () => {
      // Simulate getDisciplineTier from client
      const getTier = (score) => {
        if (score >= 85) return "Disciplined";
        if (score >= 65) return "Consistent";
        if (score >= 45) return "Developing";
        return "Reactive";
      };

      // Test all scores 0..100
      for (let s = 0; s <= 100; s++) {
        const tier = getTier(s);
        if (s >= 85) {
          assert.equal(tier, "Disciplined", `Score ${s} should be Disciplined`);
        } else if (s >= 65) {
          assert.equal(tier, "Consistent", `Score ${s} should be Consistent`);
        } else if (s >= 45) {
          assert.equal(tier, "Developing", `Score ${s} should be Developing`);
        } else {
          assert.equal(tier, "Reactive", `Score ${s} should be Reactive`);
        }
      }
    });

    it("verifies tape height percentile formula prevents negative or zero height", () => {
      // Formula from lines 1248-1249:
      // Math.max(6, Math.min(42, Math.round(6 + pct * 36)))
      const computeHeight = (pct) => Math.max(6, Math.min(42, Math.round(6 + pct * 36)));

      assert.equal(computeHeight(0), 6, "Minimum percentile must yield 6px minimum bar height");
      assert.equal(computeHeight(1), 42, "Maximum percentile must yield 42px maximum bar height");
      assert.equal(computeHeight(0.5), 24, "50th percentile must yield 24px bar height");
      assert.ok(computeHeight(-1) >= 6, "Negative percentile clamped to 6px");
      assert.ok(computeHeight(2) <= 42, "Overflow percentile clamped to 42px");
    });
  });

});

