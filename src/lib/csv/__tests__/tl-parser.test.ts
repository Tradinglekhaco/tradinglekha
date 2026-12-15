import assert from "node:assert/strict";
import {
  decodeBuffer,
  detectDelim,
  parseCSV,
  num,
  add,
  sub,
  mul,
  within,
  TOL,
  fmtD,
  detectOrder,
  parseDT,
  parseTlBuffer,
  isExactDecimal,
  isBadNum,
} from "../tl-parser";
import { deriveTimeframeFromTiming } from "../../timeframe";

function run() {
  // 1. Exact BigInt decimal parsing & arithmetic (no float drift)
  const a = num("0.1");
  const b = num("0.2");
  assert(isExactDecimal(a) && isExactDecimal(b));
  assert.equal(add(a, b).s, "0.3");

  // European decimal comma & thousands dot
  const eu = num("1.234,56");
  assert(isExactDecimal(eu));
  assert.equal(eu.s, "1234.56");
  assert.equal(eu.v, 1234.56);

  // Parentheses negative, trailing minus, Unicode minus, currency & percentage
  const negParen = num("(1,250.50)");
  assert(isExactDecimal(negParen));
  assert.equal(negParen.s, "-1250.50");

  const trailingMinus = num("₹450.25-");
  assert(isExactDecimal(trailingMinus));
  assert.equal(trailingMinus.s, "-450.25");

  const pct = num("85%");
  assert(isExactDecimal(pct));
  assert.equal(pct.s, "0.85");

  const bad = num("not-a-number");
  assert(isBadNum(bad));

  assert.equal(fmtD(eu, "INR"), "1,234.56");
  assert.equal(fmtD(num("123456.78") as any, "INR"), "1,23,456.78");

  // 2. Buffer decoding (UTF-8 BOM & UTF-16LE BOM)
  const utf8Bom = new Uint8Array([0xef, 0xbb, 0xbf, ...Buffer.from("symbol,side\nNIFTY,BUY", "utf8")]);
  assert.equal(decodeBuffer(utf8Bom), "symbol,side\nNIFTY,BUY");

  const utf16Body = Buffer.from("symbol,side\nXAUUSD,SELL", "utf16le");
  const utf16Le = new Uint8Array(2 + utf16Body.length);
  utf16Le[0] = 0xff;
  utf16Le[1] = 0xfe;
  utf16Le.set(utf16Body, 2);
  assert.equal(decodeBuffer(utf16Le), "symbol,side\nXAUUSD,SELL");

  // 3. Delimiter detection & multi-line quoted RFC-4180 CSV
  const semiCsv = 'Symbol;Side;Open Time;Qty;Net PnL\n"EURUSD";"BUY";"25/04/2026 09:30:00";1,50;"1.234,56"\n"GBPUSD\nM15";"SELL";"26/04/2026 10:00:00";1,00;"-200,00"';
  assert.equal(detectDelim(semiCsv), ";");
  const parsedRows = parseCSV(semiCsv, ";");
  assert.equal(parsedRows.length, 3);
  assert.equal(parsedRows[2][0], "GBPUSD\nM15");

  // 4. Whole-file DMY vs MDY detection & wall-clock date preservation
  const dmyOrder = detectOrder(["25/04/2026", "04/05/2026"]);
  assert.equal(dmyOrder.order, "dmy");
  const mdyOrder = detectOrder(["04/25/2026", "04/05/2026"]);
  assert.equal(mdyOrder.order, "mdy");
  const ambigOrder = detectOrder(["04/05/2026", "06/07/2026"]);
  assert.equal(ambigOrder.order, null);

  const dtMdy = parseDT("04/25/2026 02:15:30 PM", "mdy");
  assert.equal(dtMdy.ok, true);
  assert.equal(dtMdy.s, "2026-04-25 14:15:30");

  // Excel serial date (45000 = 2023-03-15)
  const dtExcel = parseDT("45000", "dmy");
  assert.equal(dtExcel.ok, true);
  assert.equal(dtExcel.s?.slice(0, 10), "2023-03-15");

  // 5. Full parseTlBuffer with financial cross-checks & warnings
  const brokerCsv = [
    "Account Statement - MetaTrader",
    "Generated 2026-04-25",
    "Ticket,Symbol,Type,Open Time,Close Time,Volume,Open Price,Close Price,Commission,Profit,Currency",
    '="1001",XAUUSD,Buy,25/04/2026 09:30:00,25/04/2026 10:15:00,1,2300.50,2310.50,5.00,1000.00,USD',
    '="1002",EURUSD,Sell,26/04/2026 11:00:00,26/04/2026 11:30:00,1,1.1000,1.1020,2.00,-200.00,USD',
    "Total,,,,,,,,,,800.00",
  ].join("\n");

  const res = parseTlBuffer("exness_trades.csv", brokerCsv);
  assert.equal(res.headerRow, 3);
  assert.equal(res.rows.length, 2);
  assert.equal(res.skipped.length, 1); // Total row skipped
  assert.equal(res.rows[0].id, "1001");
  assert.equal(res.rows[0].entry, "2026-04-25 09:30:00");
  assert.equal(res.rows[0].gross_pnl?.s, "1000.00");
  assert.equal(res.rows[0].net_pnl?.s, "995.00"); // derived exact 1000.00 - 5.00
  assert.equal(res.rows[0].result, "WIN");
  assert.equal(res.rows[1].result, "LOSS");
  assert(within(sub(res.rows[0].gross_pnl!, res.rows[0].fees!), res.rows[0].net_pnl!, TOL));
  assert(mul(res.rows[0].quantity!, res.rows[0].entry_price!).s === "2300.50");

  // 6. Exact individual timeframe derivation down to the second
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T09:00:45Z"), "45s");
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T09:04:12Z"), "4m 12s");
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T10:25:10Z"), "1h 25m 10s");

  // 7. MT5 HTML table statement with duplicate Time & Price columns + Position ID
  const mt5Html = `<!doctype html><html><body><table>
    <tr><td>Account:</td><td>70123456 (USD, Exness-MT5Real, real, Hedge)</td></tr>
    <tr><td>Positions</td></tr>
    <tr><th>Time</th><th>Position</th><th>Symbol</th><th>Type</th><th></th><th>Volume</th><th>Price</th><th>S / L</th><th>T / P</th><th>Time</th><th>Price</th><th>Commission</th><th>Swap</th><th>Profit</th></tr>
    <tr><td>2026.10.01 09:52:00</td><td>63900633</td><td>EURUSD</td><td>sell</td><td></td><td>0.01</td><td>1.08980</td><td>1.09414</td><td>1.08329</td><td>2026.10.01 11:05:00</td><td>1.08894</td><td>-0.06</td><td>0.00</td><td>0.86</td></tr>
    <tr><td></td><td>-0.06</td><td>0.00</td><td>0.86</td></tr>
    <tr><td>Results</td></tr>
  </table></body></html>`;
  const mt5Res = parseTlBuffer("MT5_Report.html", mt5Html);
  assert.equal(mt5Res.blocked, false);
  assert.equal(mt5Res.rows.length, 1);
  assert.equal(mt5Res.rows[0].id, "63900633");
  assert.equal(mt5Res.rows[0].side, "SELL");
  assert.equal(mt5Res.rows[0].entry_price?.s, "1.08980");
  assert.equal(mt5Res.rows[0].exit_price?.s, "1.08894");
  assert.equal(mt5Res.rows[0].entry, "2026-10-01 09:52:00");
  assert.equal(mt5Res.rows[0].exit, "2026-10-01 11:05:00");
  assert.equal(mt5Res.rows[0].currency, "USD");

  console.log("All TLParser tests passed!");
}

run();
