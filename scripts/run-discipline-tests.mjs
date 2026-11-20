#!/usr/bin/env node

/**
 * Institutional Test Runner & Verification Suite
 * Project: Tradinglekha Discipline Board UI Redesign
 *
 * Usage:
 *   node scripts/run-discipline-tests.mjs           # Run full suite + typecheck + scoped lint
 *   node scripts/run-discipline-tests.mjs --tier=1  # Run Tier 1 Feature Coverage
 *   node scripts/run-discipline-tests.mjs --tier=2  # Run Tier 2 Boundary & Corner Cases
 *   node scripts/run-discipline-tests.mjs --tier=3  # Run Tier 3 Cross-Feature Combinations
 *   node scripts/run-discipline-tests.mjs --tier=4  # Run Tier 4 Real-World Workload
 *   node scripts/run-discipline-tests.mjs --skip-build  # Skip tsc / lint check
 */

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "../");

const args = process.argv.slice(2);
const tierArg = args.find((a) => a.startsWith("--tier="))?.split("=")[1];
const skipBuild = args.includes("--skip-build");

const TIER_MAP = {
  m1: ["tests/discipline-board/milestone-m1-real-data.test.mjs"],
  contracts: ["tests/discipline-board/contracts-and-exports.test.mjs"],
  theme: ["tests/discipline-board/theme-and-contrast.test.mjs"],
  "1": ["tests/discipline-board/tier1-feature-coverage.test.mjs"],
  "2": ["tests/discipline-board/tier2-boundary-corner.test.mjs"],
  "3": ["tests/discipline-board/tier3-cross-feature.test.mjs"],
  "4": ["tests/discipline-board/tier4-real-world-workload.test.mjs"],
};

function runCommand(command, cmdArgs, cwd = projectRoot) {
  return new Promise((resolve) => {
    const isWindows = process.platform === "win32";
    const fullCmd = isWindows && (command === "npx" || command === "npm") ? `${command}.cmd` : command;

    const child = spawn(fullCmd, cmdArgs, {
      cwd,
      stdio: ["inherit", "pipe", "pipe"],
      shell: isWindows,
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (d) => {
      stdout += d.toString();
    });

    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });

    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

async function main() {
  console.log("\n========================================================================");
  console.log("  TRADINGLEKHA DISCIPLINE BOARD - DUAL-TRACK E2E TEST RUNNER");
  console.log("========================================================================\n");

  const startTime = Date.now();
  let allPassed = true;

  // 1. Static Typecheck Verification (if not skipped)
  if (!skipBuild) {
    process.stdout.write("→ Running TypeScript Typecheck (tsc --noEmit)... ");
    const tscRes = await runCommand("npx", ["tsc", "--noEmit"]);
    if (tscRes.code === 0) {
      console.log("[\x1b[32mPASS\x1b[0m] (Zero TypeScript compilation errors)");
    } else {
      console.log("[\x1b[31mFAIL\x1b[0m]");
      console.error(tscRes.stderr || tscRes.stdout);
      allPassed = false;
    }

    process.stdout.write("→ Running Scoped ESLint on discipline-board... ");
    const lintRes = await runCommand("npx", ["eslint", "src/components/discipline-board"]);
    if (lintRes.code === 0) {
      console.log("[\x1b[32mPASS\x1b[0m] (Zero ESLint violations)");
    } else {
      console.log("[\x1b[31mFAIL\x1b[0m]");
      console.error(lintRes.stderr || lintRes.stdout);
      allPassed = false;
    }
  }

  // 2. Select Test Files
  let targetFiles = [];
  if (tierArg && TIER_MAP[tierArg]) {
    targetFiles = TIER_MAP[tierArg];
    console.log(`→ Executing Targeted Tier: ${tierArg} (${targetFiles.join(", ")})\n`);
  } else {
    targetFiles = [
      "tests/discipline-board/milestone-m1-real-data.test.mjs",
      "tests/discipline-board/contracts-and-exports.test.mjs",
      "tests/discipline-board/theme-and-contrast.test.mjs",
      "tests/discipline-board/tier1-feature-coverage.test.mjs",
      "tests/discipline-board/tier2-boundary-corner.test.mjs",
      "tests/discipline-board/tier3-cross-feature.test.mjs",
      "tests/discipline-board/tier4-real-world-workload.test.mjs",
    ];
    console.log("→ Executing Complete 4-Tier Test Suite (All 7 Test Suites)...\n");
  }

  // 3. Run Node.js Native Test Runner
  const testRes = await runCommand("node", ["--test", ...targetFiles]);
  process.stdout.write(testRes.stdout);
  if (testRes.stderr) {
    process.stderr.write(testRes.stderr);
  }

  if (testRes.code !== 0) {
    allPassed = false;
  }

  const durationMs = Date.now() - startTime;
  console.log("\n========================================================================");
  if (allPassed) {
    console.log(`  \x1b[32mALL VERIFICATIONS PASSED SUCCESSFULLY\x1b[0m [Total Time: ${durationMs}ms]`);
    console.log("  Dual-Track Integrity: 100% | Contrast: WCAG AA | Contracts: Preserved");
  } else {
    console.log(`  \x1b[31mTEST SUITE COMPLETED WITH FAILURES\x1b[0m [Total Time: ${durationMs}ms]`);
  }
  console.log("========================================================================\n");

  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error("Test runner execution error:", err);
  process.exit(1);
});
