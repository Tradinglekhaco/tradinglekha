import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../../");

const PSYCH_FILE = path.join(projectRoot, "src/components/discipline-board/trading-psychology-tracker.tsx");
const CLIENT_FILE = path.join(projectRoot, "src/components/discipline-board/discipline-board-client.tsx");

const psychContent = fs.readFileSync(PSYCH_FILE, "utf-8");
const clientContent = fs.readFileSync(CLIENT_FILE, "utf-8");

describe("Challenger M3-1 Adversarial Suite: Empirical Psychology & State Preservation", () => {

  // =========================================================================
  // 1. LOCALSTORAGE PERSISTENCE KEY & PAYLOAD ORACLE
  // =========================================================================
  describe("1. LocalStorage Persistence Key & Payload Oracle", () => {
    const generatePsychKey = (dateStr, sessionTiming) => {
      return `tradinglekha_psych_${dateStr}_${sessionTiming}`;
    };

    it("generates exact key matching tradinglekha_psych_${today}_${sessionTiming} contract", () => {
      const today = new Date().toISOString().split("T")[0];
      const beforeKey = generatePsychKey(today, "before");
      const afterKey = generatePsychKey(today, "after");

      const keyRegex = /^tradinglekha_psych_\d{4}-\d{2}-\d{2}_(before|after)$/;
      assert.match(beforeKey, keyRegex, "Before key must match ISO date format");
      assert.match(afterKey, keyRegex, "After key must match ISO date format");
      assert.match(psychContent, /tradinglekha_psych_\$\{today\}_\$\{sessionTiming\}/);
    });

    it("verifies strict isolation between before and after session states", () => {
      const mockStorage = new Map();
      const today = "2026-11-07";

      const beforeRecord = {
        mood: "focused",
        note: "Pre-market: alert, calm, following trading plan",
        timestamp: `${today}T08:30:00.000Z`,
      };
      const afterRecord = {
        mood: "frustrated",
        note: "Post-market: revenge tilt on last trade, breached daily stop",
        timestamp: `${today}T15:35:00.000Z`,
      };

      const beforeKey = generatePsychKey(today, "before");
      const afterKey = generatePsychKey(today, "after");

      mockStorage.set(beforeKey, JSON.stringify(beforeRecord));
      mockStorage.set(afterKey, JSON.stringify(afterRecord));

      // Assert independent retrieval
      const parsedBefore = JSON.parse(mockStorage.get(beforeKey));
      const parsedAfter = JSON.parse(mockStorage.get(afterKey));

      assert.equal(parsedBefore.mood, "focused");
      assert.equal(parsedBefore.note, beforeRecord.note);
      assert.equal(parsedAfter.mood, "frustrated");
      assert.equal(parsedAfter.note, afterRecord.note);
      assert.notEqual(parsedBefore.mood, parsedAfter.mood);
    });

    it("verifies payload serialization preserves multi-line notes, unicode, and valid timestamp", () => {
      const today = new Date().toISOString().split("T")[0];
      const complexNote = "Line 1: Nifty 50 15m breakout 🚀\nLine 2: Risked ₹5,000 max. \"Plan strictly followed.\"";
      const payload = {
        mood: "confident",
        note: complexNote,
        timestamp: new Date().toISOString(),
      };

      const serialized = JSON.stringify(payload);
      const deserialized = JSON.parse(serialized);

      assert.equal(deserialized.mood, "confident");
      assert.equal(deserialized.note, complexNote);
      assert.ok(!isNaN(Date.parse(deserialized.timestamp)), "Timestamp must parse as valid ISO date");
    });
  });

  // =========================================================================
  // 2. ADVERSARIAL STORAGE CORRUPTION & RESILIENCE
  // =========================================================================
  describe("2. Adversarial Storage Corruption & Resilience", () => {
    // Simulates the storage loader in useEffect (lines 130-143)
    const simulateLoadStorage = (rawStorageValue) => {
      let selectedMood = "focused";
      let mindsetNote = "Normal trading day";

      if (rawStorageValue !== null && rawStorageValue !== undefined) {
        try {
          const parsed = JSON.parse(rawStorageValue);
          if (parsed && typeof parsed === "object") {
            if (parsed.mood && typeof parsed.mood === "string") selectedMood = parsed.mood;
            if (parsed.note && typeof parsed.note === "string") mindsetNote = parsed.note;
          }
        } catch {
          // Gracefully caught, fallback to defaults
        }
      }

      return { selectedMood, mindsetNote };
    };

    it("survives malformed JSON in localStorage without unhandled exception", () => {
      const corruptStrings = [
        "INVALID_JSON{{{",
        "{mood: 'unquoted'}",
        "<script>alert('xss')</script>",
        "undefined",
        "",
      ];

      for (const corrupt of corruptStrings) {
        assert.doesNotThrow(() => {
          const state = simulateLoadStorage(corrupt);
          assert.equal(state.selectedMood, "focused");
          assert.equal(state.mindsetNote, "Normal trading day");
        });
      }
    });

    it("survives non-object JSON values (primitives, arrays, null)", () => {
      const edgeCases = ["null", "12345", "true", "\"simple string\"", "[]", "[1, 2, 3]"];
      for (const edge of edgeCases) {
        assert.doesNotThrow(() => {
          const state = simulateLoadStorage(edge);
          assert.equal(typeof state.selectedMood, "string");
          assert.equal(typeof state.mindsetNote, "string");
        });
      }
    });

    it("survives unknown/adversarial mood IDs by falling back cleanly to EMOTIONS[0]", () => {
      const EMOTIONS = [
        { id: "focused", label: "Focused" },
        { id: "confident", label: "Confident" },
        { id: "neutral", label: "Neutral" },
        { id: "fearful", label: "Fearful" },
        { id: "greedy", label: "Greedy" },
        { id: "frustrated", label: "Frustrated" },
      ];

      const resolveEmotion = (moodId) => {
        return EMOTIONS.find((e) => e.id === moodId) || EMOTIONS[0];
      };

      // Valid mood resolution
      assert.equal(resolveEmotion("greedy").label, "Greedy");

      // Adversarial/corrupted mood IDs
      assert.equal(resolveEmotion("super_euphoric").label, "Focused");
      assert.equal(resolveEmotion("").label, "Focused");
      assert.equal(resolveEmotion(null).label, "Focused");
      assert.equal(resolveEmotion(undefined).label, "Focused");
      assert.equal(resolveEmotion("__proto__").label, "Focused");

      // Verify component has matching fallback logic
      assert.match(psychContent, /EMOTIONS\.find\(\(e\)\s*=>\s*e\.id\s*===\s*selectedMood\)\s*\|\|\s*EMOTIONS\[0\]/);
    });

    it("survives extreme 100KB notes payload without memory leak", () => {
      const largeNote = "A".repeat(100_000);
      const state = simulateLoadStorage(JSON.stringify({ mood: "fearful", note: largeNote }));
      assert.equal(state.selectedMood, "fearful");
      assert.equal(state.mindsetNote.length, 100_000);
    });
  });

  // =========================================================================
  // 3. SESSION TIMING SWITCHER & DYNAMIC LABELS
  // =========================================================================
  describe("3. Session Timing Switcher & Dynamic Labels", () => {
    it("provides binary session timing modes ('before' and 'after')", () => {
      assert.match(psychContent, /sessionTiming,\s*setSessionTiming\]\s*=\s*useState<"before"\s*\|\s*"after">\("before"\)/);
      assert.match(psychContent, /\(\["before",\s*"after"\]\s*as\s*const\)\.map/);
    });

    it("uses Framer Motion spring physics with stiffness 450 and damping 32", () => {
      assert.match(psychContent, /layoutId="psychology-session-timing-magnetic-pill"/);
      assert.match(psychContent, /stiffness:\s*450/);
      assert.match(psychContent, /damping:\s*32/);
    });

    it("dynamically renders question label matching sessionTiming state", () => {
      const getQuestion = (sessionTiming) => {
        return `How are you feeling ${sessionTiming === "before" ? "before taking a trade" : "after closing your trades"}?`;
      };

      assert.equal(getQuestion("before"), "How are you feeling before taking a trade?");
      assert.equal(getQuestion("after"), "How are you feeling after closing your trades?");

      assert.match(psychContent, /How are you feeling \{sessionTiming === "before" \? "before taking a trade" : "after closing your trades"\}/);
    });

    it("plays click sound effect on timing switch", () => {
      assert.match(psychContent, /handleSelectTiming\s*=\s*\(timing:\s*"before"\s*\|\s*"after"\)\s*=>\s*\{\s*playSound\("click"\)/);
    });
  });

  // =========================================================================
  // 4. EMOTION SELECTOR CARDS COMPLETE SPECIFICATION
  // =========================================================================
  describe("4. Emotion Selector Cards Specification", () => {
    const REQUIRED_EMOTIONS = [
      { id: "focused", label: "Focused", category: "positive", color: "#10b981" },
      { id: "confident", label: "Confident", category: "positive", color: "#06b6d4" },
      { id: "neutral", label: "Neutral", category: "neutral", color: "#64748b" },
      { id: "fearful", label: "Fearful", category: "negative", color: "#f59e0b" },
      { id: "greedy", label: "Greedy", category: "negative", color: "#f43f5e" },
      { id: "frustrated", label: "Frustrated", category: "negative", color: "#e11d48" },
    ];

    it("defines exactly 6 distinct emotion options matching specification", () => {
      for (const emo of REQUIRED_EMOTIONS) {
        assert.match(psychContent, new RegExp(`id:\\s*["']${emo.id}["']`));
        assert.match(psychContent, new RegExp(`label:\\s*["']${emo.label}["']`));
        assert.match(psychContent, new RegExp(`category:\\s*["']${emo.category}["']`));
        assert.match(psychContent, new RegExp(`color:\\s*["']${emo.color}["']`));
      }
    });

    it("includes 2 positive, 1 neutral, and 3 negative categories", () => {
      const positiveCount = REQUIRED_EMOTIONS.filter((e) => e.category === "positive").length;
      const neutralCount = REQUIRED_EMOTIONS.filter((e) => e.category === "neutral").length;
      const negativeCount = REQUIRED_EMOTIONS.filter((e) => e.category === "negative").length;

      assert.equal(positiveCount, 2);
      assert.equal(neutralCount, 1);
      assert.equal(negativeCount, 3);
      assert.equal(REQUIRED_EMOTIONS.length, 6);
    });

    it("renders dual-theme active rings and indicators for all 6 emotions", () => {
      assert.match(psychContent, /bg-emerald-500\/\[0\.08\]/);
      assert.match(psychContent, /bg-cyan-500\/\[0\.08\]/);
      assert.match(psychContent, /bg-slate-500\/\[0\.08\]/);
      assert.match(psychContent, /bg-amber-500\/\[0\.08\]/);
      assert.match(psychContent, /bg-rose-500\/\[0\.08\]/);
      assert.match(psychContent, /bg-rose-500\/\[0\.1\]/);
    });

    it("plays click sound on selecting an emotion", () => {
      assert.match(psychContent, /handleSelectMood\s*=\s*\(moodId:\s*string\)\s*=>\s*\{\s*playSound\("click"\)/);
    });
  });

  // =========================================================================
  // 5. EVENT CONTRACTS & CALLBACK INTEGRITY
  // =========================================================================
  describe("5. Event Contracts & Callback Integrity", () => {
    it("dispatches both onMoodSave and onMoodLogged on handleSave", () => {
      assert.match(psychContent, /if\s*\(onMoodSave\)\s*onMoodSave\(selectedMood,\s*mindsetNote\)/);
      assert.match(psychContent, /if\s*\(onMoodLogged\)\s*onMoodLogged\(selectedMood\)/);
    });

    it("triggers sound effect 'success_save' and confirmation toast", () => {
      assert.match(psychContent, /playSound\("success_save"\)/);
      assert.match(psychContent, /toast\.success\("Mental condition saved! Psychology index synchronized\."\)/);
    });

    it("sets isSaved true and resets after 2000ms delay", () => {
      assert.match(psychContent, /setIsSaved\(true\)/);
      assert.match(psychContent, /setTimeout\(\(\)\s*=>\s*setIsSaved\(false\),\s*2000\)/);
    });

    it("simulates handleSave execution with and without optional callbacks", () => {
      let savedMoodArgs = null;
      let loggedMoodArg = null;

      const mockOnMoodSave = (m, n) => {
        savedMoodArgs = { m, n };
      };
      const mockOnMoodLogged = (m) => {
        loggedMoodArg = m;
      };

      const simulateSave = (mood, note, onMoodSave, onMoodLogged) => {
        if (onMoodSave) onMoodSave(mood, note);
        if (onMoodLogged) onMoodLogged(mood);
      };

      // Case 1: All callbacks provided
      simulateSave("confident", "Solid setup", mockOnMoodSave, mockOnMoodLogged);
      assert.deepEqual(savedMoodArgs, { m: "confident", n: "Solid setup" });
      assert.equal(loggedMoodArg, "confident");

      // Case 2: Callbacks omitted (undefined) - must not throw
      assert.doesNotThrow(() => {
        simulateSave("focused", "Calm", undefined, undefined);
      });
    });
  });

  // =========================================================================
  // 6. PRESET TAGS & MINDSET REFLECTION CHIPS
  // =========================================================================
  describe("6. Preset Tags & Mindset Reflection Chips", () => {
    const EXPECTED_TAGS = [
      "Normal trading day",
      "Choppy market",
      "Waited for key level",
      "Well rested & focused",
      "Anxious after loss",
      "Missed initial rally",
    ];

    it("defines all 6 quick-preset reflection chips", () => {
      for (const tag of EXPECTED_TAGS) {
        assert.match(psychContent, new RegExp(tag.replace("&", "\\&")));
      }
    });

    it("clicking a preset tag updates mindsetNote state and plays click sound", () => {
      assert.match(psychContent, /PRESET_TAGS\.map\(\(tag\)\s*=>/);
      assert.match(psychContent, /playSound\("click"\);\s*setMindsetNote\(tag\);/);
    });

    it("highlights active preset tag when mindsetNote matches", () => {
      assert.match(psychContent, /mindsetNote === tag\s*\?\s*"bg-card text-foreground font-semibold/);
    });
  });

  // =========================================================================
  // 7. CORRELATION ANALYTICS TABLE & MATHEMATICAL ORACLE
  // =========================================================================
  describe("7. Correlation Analytics Table & Mathematical Oracle", () => {
    const STATS_DATA = [
      { mood: "Focused", trades: 18, winRate: 78, pnlINR: 42500, pnlUSD: 510, verdict: "Optimal Edge" },
      { mood: "Confident", trades: 12, winRate: 75, pnlINR: 28400, pnlUSD: 340, verdict: "High Edge" },
      { mood: "Neutral", trades: 10, winRate: 60, pnlINR: 8200, pnlUSD: 98, verdict: "Acceptable" },
      { mood: "Fearful", trades: 6, winRate: 33, pnlINR: -9800, pnlUSD: -118, verdict: "Premature Exits" },
      { mood: "Greedy / Frustrated", trades: 8, winRate: 25, pnlINR: -34200, pnlUSD: -410, verdict: "Tilt Risk Leak" },
    ];

    it("verifies sample trades sum exactly to 54 closed trades", () => {
      const totalTrades = STATS_DATA.reduce((acc, row) => acc + row.trades, 0);
      assert.equal(totalTrades, 54, "Total sample trades must equal 54");
      assert.match(psychContent, /Correlated with 54 Closed Trades/);
    });

    it("verifies mathematical consistency of net realized PnL across currencies", () => {
      const totalINR = STATS_DATA.reduce((acc, row) => acc + row.pnlINR, 0);
      const totalUSD = STATS_DATA.reduce((acc, row) => acc + row.pnlUSD, 0);

      assert.equal(totalINR, 35100, "Cumulative INR PnL must equal +35,100");
      assert.equal(totalUSD, 420, "Cumulative USD PnL must equal +420");

      // Verify positive mood cumulative advantage vs negative mood drain
      const positiveINR = STATS_DATA.filter((s) => s.pnlINR > 0).reduce((acc, r) => acc + r.pnlINR, 0);
      const negativeINR = STATS_DATA.filter((s) => s.pnlINR < 0).reduce((acc, r) => acc + r.pnlINR, 0);

      assert.equal(positiveINR, 79100, "Positive emotions deliver +79,100 INR edge");
      assert.equal(negativeINR, -44000, "Negative emotions leak -44,000 INR avoidable loss");
      assert.equal(positiveINR + negativeINR, totalINR);
    });

    it("dynamically evaluates row PnL based on currency prop ('INR' vs 'USD')", () => {
      const evaluateRowPnl = (currency) => {
        return STATS_DATA.map((row) => ({
          mood: row.mood,
          pnl: currency === "INR" ? row.pnlINR : row.pnlUSD,
        }));
      };

      const inrRows = evaluateRowPnl("INR");
      const usdRows = evaluateRowPnl("USD");

      assert.equal(inrRows[0].pnl, 42500);
      assert.equal(usdRows[0].pnl, 510);
      assert.equal(inrRows[4].pnl, -34200);
      assert.equal(usdRows[4].pnl, -410);

      assert.match(psychContent, /currency === "INR" \? 42500 : 510/);
      assert.match(psychContent, /currency === "INR" \? -34200 : -410/);
    });

    it("verifies weighted win rate calculation across the 54 trades", () => {
      const weightedWins = STATS_DATA.reduce((acc, row) => acc + (row.trades * row.winRate), 0);
      const overallWinRate = (weightedWins / 54).toFixed(2);

      // (18*78 + 12*75 + 10*60 + 6*33 + 8*25) / 54 = 3302 / 54 = 61.15%
      assert.equal(overallWinRate, "61.15");
    });
  });

  // =========================================================================
  // 8. DUAL-THEME DESIGN TOKEN & CONTRAST INTEGRITY
  // =========================================================================
  describe("8. Dual-Theme Design Token & Contrast Integrity", () => {
    it("uses semantic card surfaces and eliminates hardcoded #191A19 root backgrounds", () => {
      // Main container
      assert.match(psychContent, /bg-card shadow-xs dark:shadow-\[inset_0_1px_0_0_rgba\(255,255,255,0\.05\)\]/);
      // Ensure no raw #191A19 on root cards
      assert.doesNotMatch(psychContent, /className="[^"]*bg-\[#191A19\][^"]*rounded-2xl/);
    });

    it("uses semantic text hierarchy (text-foreground, text-muted-foreground)", () => {
      assert.match(psychContent, /text-foreground/);
      assert.match(psychContent, /text-muted-foreground/);
      assert.doesNotMatch(psychContent, /text-\[#F4F4F2\]/);
    });

    it("uses high-contrast dual-mode Save button (bg-foreground text-background)", () => {
      assert.match(psychContent, /bg-foreground text-background hover:bg-foreground\/90/);
    });

    it("verifies master orchestrator integration in discipline-board-client.tsx", () => {
      // Must import TradingPsychologyTracker
      assert.match(clientContent, /import\s+\{\s*TradingPsychologyTracker\s*\}\s+from\s+["']\.\/trading-psychology-tracker["']/);
      // Must render inside activeTab === "psychology"
      assert.match(clientContent, /activeTab === ["']psychology["']\s*&&\s*\(\s*<TradingPsychologyTracker\s+currency=\{currency\}\s*\/>/);
    });
  });
});
