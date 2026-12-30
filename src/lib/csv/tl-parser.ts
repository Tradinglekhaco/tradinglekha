/**
 * Trading Lekha - Exact Broker CSV Parser Core (ported 1:1 from tl-parser.js v2)
 *
 * Never rewrites source values: it only reads, normalises the representation
 * (date -> YYYY-MM-DD HH:mm:ss wall-clock, numbers -> exact BigInt scaled decimal
 * { i, d, v, s }) and WARNS/ERRORS on anything odd.
 */

export const TL_ALIAS: Record<string, readonly string[]> = {
  id: ["tradeid", "id", "ticket", "orderid", "dealid", "positionid", "tradeno", "tradenumber", "fillid", "transactid"],
  market: ["market", "assetclass", "segment", "category", "instrumenttype"],
  symbol: [
    "symbol",
    "symb",
    "sym",
    "instrument",
    "instrumentname",
    "scrip",
    "scripname",
    "pair",
    "contract",
    "asset",
    "ticker",
    "tradingsymbol",
    "security",
    "item",
    "product",
    "coin",
    "crypto",
    "futurestradingpair",
    "coinorcryptopackname",
    "ulsymbol",
    "marketsymbol",
    "futures",
  ],
  side: ["action", "transcode", "botsld", "transactiontype", "buysell", "sidebuyorsell", "sidebuysell", "actiontype", "side", "direction", "tradetype", "type", "position"],
  entry_dt: [
    "entrydatetime",
    "opentime",
    "entrytime",
    "opendatetime",
    "datetime",
    "timestamp",
    "executiontime",
    "orderexecutiontime",
    "dateutc",
    "transactiontime",
    "transacttime",
    "timeutc",
    "timeutc0800",
    "filledtimeutc0800",
    "ordertimeutc0800",
    "dateist",
    "positioncreatetime",
    "updatedatetimee",
    "updatedatetime",
    "placedtime",
    "filledtime",
  ],
  entry_d: ["date", "tradedate", "entrydate", "opendate", "transactiondate", "rundate", "activitydate", "td"],
  entry_t: ["time", "tradetime", "entrytimeonly", "exectime"],
  exit_dt: ["exitdatetime", "closetime", "exittime", "closedatetime", "closingtime", "positionupdatetime"],
  exit_d: ["exitdate", "closedate"],
  exit_t: ["exittimeonly", "closetimeonly"],
  entry_price: [
    "entryprice",
    "openprice",
    "buyprice",
    "avgentryprice",
    "averageopenprice",
    "avgfilledprice",
    "averageprice",
    "avgprice",
    "execprice",
    "tprice",
    "priceattransaction",
    "avgpriceinr",
    "priceinr",
    "openrate",
    "price",
    "entry",
    "rate",
  ],
  exit_price: ["exitprice", "closeprice", "sellprice", "avgexitprice", "averagecloseprice", "closerate", "exit"],
  quantity: [
    "quantity",
    "qty",
    "volume",
    "lots",
    "lotsize",
    "size",
    "units",
    "filledqty",
    "qtyfilled",
    "filledqtycrypto",
    "coinquantity",
    "maxpositionquantity",
    "totalclosequantity",
    "executed",
    "filled",
  ],
  multiplier: ["multiplier", "contractsize", "lotmultiplier"],
  fees: [
    "fees",
    "fee",
    "commission",
    "comm",
    "commision",
    "commissions",
    "commfee",
    "charges",
    "brokerage",
    "totalcharges",
    "feespaid",
    "feecharged",
    "feescharged",
    "feeamount",
    "tradingfee",
    "makerfees",
    "feesandorspread",
    "estfee",
  ],
  gross_pnl: [
    "grosspnl",
    "grossprofit",
    "profit",
    "pnl",
    "pl",
    "realizedpnl",
    "realisedpnl",
    "closingpnl",
    "profitlossc",
    "flattoflatprofitlossc",
    "gross",
    "profitloss",
    "cashflow",
  ],
  net_pnl: ["netpnl", "netprofit", "netprofits", "net", "netresult", "netpl", "realizedprofit", "realisedprofit"],
  currency: ["currency", "ccy", "currencycode", "pricecurrency", "margincurrency"],
  result: ["result", "outcome", "status", "winloss"],
  stake: ["stake", "investment", "invested", "tradeamount", "amount"],
  income: ["income", "grossreturn"],
  payout_rate: ["payoutrate", "payout", "payoutpercent"],
  broker: ["broker", "brokername", "platform"],
};

const LOOK: Record<string, string> = {};
for (const f in TL_ALIAS) {
  TL_ALIAS[f].forEach((a) => {
    if (!(a in LOOK)) LOOK[a] = f;
  });
}

export const normHeader = (s: unknown): string =>
  String(s == null ? "" : s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

export const cleanCell = (s: unknown): string =>
  String(s == null ? "" : s)
    .trim()
    .replace(/^="(.*)"$/, "$1")
    .trim();

const MON: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const p2 = (n: number): string => String(n).padStart(2, "0");

export function decodeBuffer(buf: ArrayBuffer | Uint8Array): string {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder("utf-16le").decode(u);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder("utf-16be").decode(u);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(u).replace(/^\uFEFF/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(u);
  }
}

export function detectDelim(t: string): string {
  const lines = t
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .slice(0, 20);
  let best = ",";
  let top = -1;
  for (const d of [",", ";", "\t", "|"]) {
    const cnt: Record<number, number> = {};
    lines.forEach((l) => {
      const n = l.split(d).length - 1;
      if (n) cnt[n] = (cnt[n] || 0) + 1;
    });
    for (const n in cnt) {
      const numN = Number(n);
      const sc = cnt[numN] * (numN > 0 ? 1 : 0) * 100 + numN;
      if (sc > top) {
        top = sc;
        best = d;
      }
    }
  }
  return best;
}

export function parseCSV(t: string, d: string): string[][] {
  const rows: string[][] = [];
  let r: string[] = [];
  let c = "";
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          c += '"';
          i++;
        } else {
          q = false;
        }
      } else {
        c += ch;
      }
    } else if (ch === '"' && c === "") {
      q = true;
    } else if (ch === d) {
      r.push(c);
      c = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      r.push(c);
      c = "";
      rows.push(r);
      r = [];
    } else {
      c += ch;
    }
  }
  if (c !== "" || r.length) {
    r.push(c);
    rows.push(r);
  }
  return rows.filter((x) => x.some((v) => v.trim() !== ""));
}

export function isHtmlStatement(text: string): boolean {
  const head = text.slice(0, 1200).toLowerCase();
  return /<!doctype\s+html|<html[\s>]|<table[\s>]|<tr[\s>]/i.test(head);
}

const decodeHtmlEntities = (s: string): string =>
  s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));

/** Extracts table rows from MT4/MT5 HTML trade statements into string[][] */
export function extractHtmlTableRows(html: string): string[][] {
  const rawRows: string[][] = [];
  const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
  let trMatch: RegExpExecArray | null;
  while ((trMatch = trRegex.exec(html)) !== null) {
    const rowHtml = trMatch[1];
    const cells: string[] = [];
    let cellMatch: RegExpExecArray | null;
    cellRegex.lastIndex = 0;
    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      const text = decodeHtmlEntities(cellMatch[1].replace(/<[^>]+>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
      cells.push(text);
    }
    if (cells.some((v) => v !== "")) {
      rawRows.push(cells);
    }
  }

  // Detect MetaTrader 4/5 multi-table HTML statements (Positions, Orders, Deals, Open Positions, Summary)
  // and isolate the canonical closed-trade section so Orders/Deals/Summary never duplicate or corrupt Positions.
  type MtSectionKind = "positions" | "closed_tx" | "deals" | "orders" | "ignore";
  const classifyHeaderRow = (cells: string[]): MtSectionKind | null => {
    if (cells.length < 6) return null;
    const norm = cells.map((c) => normHeader(c));
    const hasSymbolOrItem = norm.includes("symbol") || norm.includes("item");
    if (!hasSymbolOrItem) return null;
    if (norm.includes("position") && norm.includes("profit")) return "positions";
    if (norm.includes("ticket") && norm.includes("profit") && norm.includes("item")) return "closed_tx";
    if (norm.includes("deal") && norm.includes("profit")) return "deals";
    if (norm.includes("order") && (norm.includes("state") || !norm.includes("profit"))) return "orders";
    return null;
  };

  const isSectionBanner = (cells: string[]): MtSectionKind | null => {
    const nonEmpty = cells.map((c) => c.trim()).filter(Boolean);
    if (nonEmpty.length !== 1) return null;
    const txt = nonEmpty[0].toLowerCase().replace(/:$/, "").trim();
    if (txt === "positions") return "positions";
    if (txt === "closed transactions") return "closed_tx";
    if (txt === "deals") return "deals";
    if (txt === "orders") return "orders";
    if (
      txt === "open positions" ||
      txt === "open trades" ||
      txt === "working orders" ||
      txt === "summary" ||
      txt === "results" ||
      txt === "details"
    ) {
      return "ignore";
    }
    return null;
  };

  const preamble: string[][] = [];
  const sections: Array<{ kind: MtSectionKind; rows: string[][] }> = [];
  let current: { kind: MtSectionKind; rows: string[][] } | null = null;
  let pendingBanner: MtSectionKind | null = null;

  for (const row of rawRows) {
    const hdrKind = classifyHeaderRow(row);
    if (hdrKind) {
      const effectiveKind = pendingBanner && pendingBanner !== "ignore" ? pendingBanner : hdrKind;
      pendingBanner = null;
      current = { kind: effectiveKind, rows: [row] };
      sections.push(current);
      continue;
    }

    const bannerKind = isSectionBanner(row);
    if (bannerKind) {
      pendingBanner = bannerKind;
      if (bannerKind === "ignore") {
        current = null;
      }
      continue;
    }

    if (!current) {
      if (sections.length === 0) {
        preamble.push(row);
      }
    } else if (pendingBanner !== "ignore") {
      current.rows.push(row);
    }
  }

  // Prefer Positions (MT5) or Closed Transactions (MT4); fall back to Deals only if no Positions table exists
  const preferred =
    sections.find((s) => (s.kind === "positions" || s.kind === "closed_tx") && s.rows.length > 1) ||
    sections.find((s) => s.kind === "positions" || s.kind === "closed_tx") ||
    sections.find((s) => s.kind === "deals" && s.rows.length > 1);

  if (preferred) {
    return [...preamble, ...preferred.rows];
  }

  return rawRows;
}

/* ---------- exact decimals: BigInt scaled integers, never floats ---------- */

export interface ExactDecimal {
  i: bigint;
  d: number;
  v: number;
  s: string;
  derived?: boolean;
}

export type ParsedNum = ExactDecimal | { bad: string } | null;

const BI_ZERO = BigInt(0);
const BI_ONE = BigInt(1);
const P10 = (n: number): bigint => (n <= 0 ? BI_ONE : BigInt("1" + "0".repeat(n)));

function toS(i: bigint, d: number): string {
  const neg = i < BI_ZERO;
  let a = (neg ? -i : i).toString();
  if (d > 0) {
    a = a.padStart(d + 1, "0");
    a = a.slice(0, -d) + "." + a.slice(-d);
  }
  return (neg ? "-" : "") + a;
}

export function mk(i: bigint, d: number): ExactDecimal {
  return { i, d, v: Number(i) / Math.pow(10, d), s: toS(i, d) };
}

export const ZERO: ExactDecimal = mk(BI_ZERO, 0);

export const add = (a: ExactDecimal, b: ExactDecimal): ExactDecimal => {
  const d = Math.max(a.d, b.d);
  return mk(a.i * P10(d - a.d) + b.i * P10(d - b.d), d);
};

export const sub = (a: ExactDecimal, b: ExactDecimal): ExactDecimal => add(a, mk(-b.i, b.d));

export const mul = (a: ExactDecimal, b: ExactDecimal): ExactDecimal => mk(a.i * b.i, a.d + b.d);

export const TOL: ExactDecimal = mk(BigInt(11), 3); // brokers round to 2 decimals; allow 0.011

export const within = (a: ExactDecimal, b: ExactDecimal, tol: ExactDecimal = TOL): boolean => {
  const x = sub(a, b);
  const d = Math.max(x.d, tol.d);
  const xi = x.i * P10(d - x.d);
  const ti = tol.i * P10(d - tol.d);
  return (xi < BI_ZERO ? -xi : xi) <= ti;
};

export function fmtD(o: ExactDecimal | null | undefined, cur?: string): string {
  if (o == null) return "";
  const neg = o.i < BI_ZERO;
  const a = (neg ? -o.i : o.i).toString().padStart(o.d + 1, "0");
  let ip = o.d ? a.slice(0, -o.d) : a;
  const fp = o.d ? a.slice(-o.d) : "";
  ip = cur === "INR" ? ip.replace(/\B(?=(\d{2})*\d{3}$)/g, ",") : ip.replace(/\B(?=(\d{3})+$)/g, ",");
  return (neg ? "-" : "") + ip + (fp ? "." + fp : "");
}

export function isBadNum(n: ParsedNum): n is { bad: string } {
  return n != null && "bad" in n;
}

export function isExactDecimal(n: ParsedNum): n is ExactDecimal {
  return n != null && !("bad" in n);
}

/** numbers: returns exact decimal {i,d,v,s}, {bad} when unreadable, null when empty */
export function num(raw: unknown): ParsedNum {
  let s = cleanCell(raw);
  if (s === "") return null;
  let neg = false;
  let pct = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[\u00a0\s]/g, "").replace(/[₹$€£¥]|USDT|USD|INR|EUR|GBP/gi, "");
  if (/-$/.test(s)) {
    neg = !neg;
    s = s.slice(0, -1);
  }
  if (/^\+/.test(s)) s = s.slice(1);
  if (/%$/.test(s)) {
    pct = true;
    s = s.slice(0, -1);
  }
  if (/^[-\u2212]/.test(s)) {
    neg = !neg;
    s = s.slice(1);
  }
  const c = s.lastIndexOf(",");
  const p = s.lastIndexOf(".");
  if (c > -1 && p > -1) {
    s = c > p ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (c > -1) {
    if (/^\d{1,3}(,\d{2,3})+$/.test(s) && !/^\d{1,3},\d{1,2}$/.test(s)) s = s.replace(/,/g, "");
    else if ((s.match(/,/g) || []).length === 1) s = s.replace(",", ".");
    else return { bad: String(raw) };
  } else if ((s.match(/\./g) || []).length > 1) {
    s = s.replace(/\./g, "");
  }
  const m = s.match(/^(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i);
  if (!m || (m[1] === "" && m[2] === "")) return { bad: String(raw) };
  let digits = m[1] + m[2];
  let d = m[2].length - +(m[3] || 0);
  if (d < 0) {
    digits += "0".repeat(-d);
    d = 0;
  }
  let i = BigInt(digits || "0");
  if (pct) d += 2;
  if (neg) i = -i;
  return mk(i, d);
}

/* ---------- dates: wall-clock preserved, no timezone shifting ---------- */

export type DateOrder = "dmy" | "mdy" | "iso";

export function splitDT(raw: unknown): { date: string; tm: RegExpMatchArray | null; tz: string } {
  let s = cleanCell(raw);
  let tm: RegExpMatchArray | null = null;
  let tz = "";
  const m = s.match(
    /(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*([AaPp]\.?[Mm]\.?)?\s*(Z|UTC|GMT|IST|[+-]\d{2}:?\d{2})?/
  );
  if (m && m.index != null) {
    tm = m;
    tz = m[5] || "";
    s = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length))
      .replace(/[T,]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  return { date: s, tm, tz };
}

export function parseDateParts(s: string, order: DateOrder): [number, number, number] | null {
  let m: RegExpMatchArray | null;
  let y = 0;
  let mo = 0;
  let d = 0;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/))) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
  } else if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
  } else if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/))) {
    y = +m[3];
    if (y < 100) y += 2000;
    if (order === "mdy") {
      mo = +m[1];
      d = +m[2];
    } else {
      d = +m[1];
      mo = +m[2];
    }
  } else if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[ \-\/.]([A-Za-z]{3,9})[ \-\/.,]*(\d{2,4})$/))) {
    d = +m[1];
    mo = MON[m[2].slice(0, 3).toLowerCase()] || 0;
    y = +m[3];
    if (y < 100) y += 2000;
  } else if ((m = s.match(/^([A-Za-z]{3,9})[ .]+(\d{1,2})(?:st|nd|rd|th)?[, ]+(\d{2,4})$/))) {
    mo = MON[m[1].slice(0, 3).toLowerCase()] || 0;
    d = +m[2];
    y = +m[3];
    if (y < 100) y += 2000;
  } else {
    return null;
  }
  if (!mo || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return [y, mo, d];
}

export interface ParsedDT {
  ok: boolean;
  tz?: string;
  noTime?: boolean;
  s?: string;
  bad?: string;
  empty?: boolean;
}

export function parseDT(raw: unknown, order: DateOrder): ParsedDT {
  const r = cleanCell(raw);
  if (!r) return { ok: false };
  if (/^\d{10}(\.\d+)?$/.test(r) || /^\d{13}$/.test(r)) {
    const dt = new Date(r.length === 13 ? +r : parseFloat(r) * 1000);
    return {
      ok: true,
      tz: "UTC (epoch)",
      s: `${dt.getUTCFullYear()}-${p2(dt.getUTCMonth() + 1)}-${p2(dt.getUTCDate())} ${p2(
        dt.getUTCHours()
      )}:${p2(dt.getUTCMinutes())}:${p2(dt.getUTCSeconds())}`,
    };
  }
  if (/^\d{5}(\.\d+)?$/.test(r) && +r > 30000 && +r < 70000) {
    // Excel serial
    const dt = new Date(Math.round((parseFloat(r) - 25569) * 864e5));
    return {
      ok: true,
      tz: "",
      s: `${dt.getUTCFullYear()}-${p2(dt.getUTCMonth() + 1)}-${p2(dt.getUTCDate())} ${p2(
        dt.getUTCHours()
      )}:${p2(dt.getUTCMinutes())}:${p2(dt.getUTCSeconds())}`,
    };
  }
  const { date, tm, tz } = splitDT(r);
  const dd = date ? parseDateParts(date, order) : tm ? ([2026, 1, 1] as [number, number, number]) : null;
  if (!dd) return { ok: false, bad: r };
  let h = 0;
  let mi = 0;
  let sec = 0;
  if (tm) {
    h = +tm[1];
    mi = +tm[2];
    sec = +(tm[3] || 0);
    if (tm[4]) {
      const pm = /p/i.test(tm[4]);
      h = (h % 12) + (pm ? 12 : 0);
    }
    if (h > 23 || mi > 59 || sec > 59) return { ok: false, bad: r };
  }
  return {
    ok: true,
    tz,
    noTime: !tm,
    s: `${dd[0]}-${p2(dd[1])}-${p2(dd[2])} ${p2(h)}:${p2(mi)}:${p2(sec)}`,
  };
}

export function detectOrder(list: string[]): { order: DateOrder | null; note: string } {
  let dmy = 0;
  let mdy = 0;
  let iso = 0;
  let other = 0;
  list.forEach((s) => {
    let m: RegExpMatchArray | null;
    if (/^\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}$/.test(s)) iso++;
    else if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{2,4}$/))) {
      if (+m[1] > 12) dmy++;
      else if (+m[2] > 12) mdy++;
      else other++;
    }
  });
  if (dmy && mdy) return { order: "dmy", note: "conflicting day/month evidence" };
  if (dmy) return { order: "dmy", note: "DD/MM/YYYY (detected from data)" };
  if (mdy) return { order: "mdy", note: "MM/DD/YYYY (detected from data)" };
  if (other) return { order: null, note: "ambiguous" };
  return { order: "iso", note: iso ? "YYYY-MM-DD (ISO)" : "named/other" };
}

export const normSide = (s: unknown): string => {
  const u = cleanCell(s).toUpperCase();
  if (/^(B|BOT|BTO|BTC|BUY|BOUGHT|LONG|BID)$/.test(u) || u.startsWith("BUY")) return "BUY";
  if (/^(S|SLD|SS|STO|STC|SLD SHRT|SELL|SOLD|SHORT|ASK)$/.test(u) || u.startsWith("SELL")) return "SELL";
  if (/^(CALL|UP|HIGHER|RISE)$/.test(u)) return "CALL";
  if (/^(PUT|DOWN|LOWER|FALL)$/.test(u)) return "PUT";
  return u;
};

export const normResult = (s: unknown): string => {
  const u = cleanCell(s).toUpperCase();
  if (/^(W|WIN|WON|PROFIT|WINNER)$/.test(u)) return "WIN";
  if (/^(L|LOSS|LOST|LOSE|LOSER)$/.test(u)) return "LOSS";
  if (/^(TIE|DRAW|BE|BREAKEVEN|BREAK EVEN|REFUND)$/.test(u)) return "BE";
  return u;
};

const pretty = (f: string): string =>
  f
    .replace(/\.[^.]+$/, "")
    .replace(/_trades$/i, "")
    .replace(/[_]+/g, " ")
    .trim();

/* ---------- self-awareness: what kind of statement is this, and what do quantity / multiplier mean? ---------- */

const L = (n: string | number, c?: string): string =>
  typeof n === "string"
    ? n
    : (+n).toLocaleString(c === "INR" ? "en-IN" : "en-US", { maximumFractionDigits: 6 });

const KIND: Record<
  string,
  {
    label: string;
    unit: string;
    size?: string;
    qty: string;
    mult: (m: string | number, c?: string) => string;
  }
> = {
  binary: {
    label: "Binary options",
    unit: "stake",
    qty: "Quantity column is the stake (amount risked), not lots. Win = stake × payout %, loss = −stake.",
    mult: () => "not used (1)",
  },
  fx: {
    label: "Forex spot (CFD)",
    unit: "lot",
    size: "units",
    qty: "Quantity = lots",
    mult: (m, c) => `1 lot = ${L(m, c)} units of base currency`,
  },
  metal: {
    label: "Spot metal (CFD)",
    unit: "lot",
    size: "oz",
    qty: "Quantity = lots",
    mult: (m, c) => `1 lot = ${L(m, c)} oz`,
  },
  comm: {
    label: "Commodity (CFD)",
    unit: "lot",
    size: "units",
    qty: "Quantity = lots",
    mult: (m, c) => `1 lot = ${L(m, c)} units (barrels / mmBtu)`,
  },
  idx: {
    label: "Index (CFD)",
    unit: "lot",
    size: "per point",
    qty: "Quantity = lots",
    mult: (m, c) => `1 lot = ${L(m, c)} per index point`,
  },
  futin: {
    label: "Futures (India)",
    unit: "lot",
    size: "qty",
    qty: "Quantity = lots",
    mult: (m, c) => `lot size ${L(m, c)} (units per lot)`,
  },
  futus: {
    label: "Futures (US)",
    unit: "contract",
    size: "per point",
    qty: "Quantity = contracts",
    mult: (m, c) => `${L(m, c)} per 1-point move, per contract`,
  },
  optin: {
    label: "Options (India)",
    unit: "lot",
    size: "qty",
    qty: "Quantity = lots",
    mult: (m, c) => `lot size ${L(m, c)} (units per lot)`,
  },
  optus: {
    label: "Options (US)",
    unit: "contract",
    size: "shares",
    qty: "Quantity = contracts",
    mult: (m, c) => `1 contract = ${L(m, c)} shares`,
  },
  crypto: {
    label: "Crypto spot",
    unit: "coin",
    qty: "Quantity = coins (fractions allowed)",
    mult: () => "none (1)",
  },
  stock: {
    label: "Stocks / ETFs",
    unit: "share",
    qty: "Quantity = shares",
    mult: () => "none (1)",
  },
  other: {
    label: "Other / custom",
    unit: "unit",
    size: "units",
    qty: "Quantity = units (broker-defined)",
    mult: (m, c) => `multiplier ${L(m, c)}`,
  },
};

const BROKERS: Record<string, string> = {
  zerodha: "India · equities, F&O, currency, commodities",
  groww: "India · equities, F&O",
  dhan: "India · equities, F&O, commodities",
  upstox: "India · equities, F&O, currency, commodities",
  angelone: "India · equities, F&O, commodities",
  coindcx: "India · crypto exchange (INR)",
  coinswitch: "India · crypto (INR)",
  interactivebrokers: "US/global · multi-asset",
  webull: "US · stocks & options",
  tastytrade: "US · options & futures",
  exness: "Forex/CFD broker",
  icmarkets: "Forex/CFD broker",
  pepperstone: "Forex/CFD broker",
  binance: "Crypto exchange",
  bybit: "Crypto exchange",
  okx: "Crypto exchange",
  tradovate: "US futures platform",
  ninjatrader: "US futures platform",
  quotex: "Binary options",
  pocketoption: "Binary options",
  deriv: "Binary options / synthetics",
  iqoption: "Binary options",
  olymptrade: "Binary options",
};

export interface TlParsedRow {
  row: number;
  w: string[];
  e: string[];
  raw: string;
  id: string;
  symbol: string;
  market: string;
  side: string;
  broker: string;
  entry: string;
  exit: string;
  tz: string;
  entry_price: ExactDecimal | null;
  exit_price: ExactDecimal | null;
  quantity: ExactDecimal | null;
  multiplier: ExactDecimal | null;
  fees: ExactDecimal | null;
  gross_pnl: ExactDecimal | null;
  net_pnl: ExactDecimal | null;
  stake: ExactDecimal | null;
  payout_rate: ExactDecimal | null;
  currency: string;
  result: string;
  kind?: string;
  kindLabel?: string;
  multText?: string;
  sizeText?: string;
  qtyText?: string;
  multNote?: string;
  contract?: string;
}

export interface TlParseResult {
  file: string;
  folder: string;
  delimiter: string;
  headerRow?: number;
  dateFormat?: string;
  dateOrderUsed?: DateOrder;
  dateOrderAmbiguous?: boolean;
  map?: Record<string, string>;
  unmapped?: string[];
  rows: TlParsedRow[];
  skipped: { row: number; text: string; why: string }[];
  warnings: string[];
  errors: string[];
  error?: string;
  blocked?: boolean;
  profile?: {
    brokers: string[];
    brokerSource: string;
    known: boolean;
    brokerInfo: string;
    kinds: { kind: string; label: string; qty: string; count: number; mult: string[] }[];
    markets: string[];
    currencies: string[];
    from: string;
    to: string;
    trades: number;
    wins: number;
    losses: number;
  };
}

function classify(r: TlParsedRow): string {
  const sy = r.symbol.toUpperCase();
  const m = r.multiplier ? r.multiplier.v : 1;
  const mkVal = r.market || "";
  const inr = r.currency === "INR";
  if ((r.stake && r.payout_rate) || /binary/i.test(mkVal)) return "binary";
  if (/^\S+ \d{4}-\d{2}-\d{2} [\d.]+ (CE|PE|C|P)$/.test(sy)) return inr ? "optin" : "optus";
  if (/ FUT$/.test(sy)) return "futin";
  if (/^[A-Z]{1,4}[FGHJKMNQUVXZ]\d{2}$/.test(sy)) return "futus";
  if (/^XA[UG]/.test(sy)) return "metal";
  if (/^[A-Z]{6}$/.test(sy) && m === 100000) return "fx";
  if (/crypto/i.test(mkVal) || /^(BTC|ETH|SOL|XRP|DOGE|BNB|ADA)/.test(sy)) return "crypto";
  if (/commod/i.test(mkVal) || /^(NATGAS|USOIL|UKOIL|XTI|XBR|WTI|BRENT)/.test(sy)) return "comm";
  if (/index/i.test(mkVal) || /^(NAS100|SPX500|US30|US500|GER40|UK100|JP225)/.test(sy)) return "idx";
  if (/forex/i.test(mkVal)) return "fx";
  if (/stock|etf/i.test(mkVal)) return "stock";
  return "other";
}

function describe(r: TlParsedRow): void {
  const k = classify(r);
  const K = KIND[k];
  const q = r.quantity;
  const m = r.multiplier ? r.multiplier.v : 1;
  const c = r.currency;
  r.kind = k;
  r.kindLabel = K.label;
  r.multText = k === "binary" ? "n/a" : r.multiplier ? fmtD(r.multiplier, c) : "1";
  r.sizeText = "";
  if (k === "binary") {
    r.qtyText = r.stake ? "stake " + fmtD(r.stake, c) : "";
  } else if (q) {
    r.qtyText =
      k === "crypto"
        ? fmtD(q, c) + " " + r.symbol.replace(/(USDT?|INR)$/, "")
        : fmtD(q, c) + " " + K.unit + (q.v === 1 ? "" : "s");
    if (m !== 1 && K.size && r.multiplier) r.sizeText = fmtD(mul(q, r.multiplier), c) + " " + K.size;
  } else {
    r.qtyText = "";
  }
  r.multNote = K.mult(r.multiplier ? fmtD(r.multiplier, c) : "1", c);
  let o = r.symbol.match(/^\S+ (\d{4}-\d{2}-\d{2}) ([\d.]+) (CE|PE|C|P)$/);
  r.contract = o
    ? `${/^C/.test(o[3]) ? "Call" : "Put"} · strike ${o[2]} · exp ${o[1]}`
    : (o = r.symbol.match(/^\S+ ([A-Z]{3}\d{4}) FUT$/))
    ? "Future · exp " + o[1]
    : "";
}

function buildProfile(out: TlParseResult, text: string): TlParseResult["profile"] {
  const rows = out.rows;
  const brokers = [...new Set(rows.map((r) => r.broker))];
  let src = out.map && out.map.broker != null ? "broker column" : "file name";
  let known = brokers.some((b) => Boolean(BROKERS[normHeader(b)]));
  if (!known && (!out.map || out.map.broker == null)) {
    const hit = Object.keys(BROKERS).find((k) => normHeader(text.slice(0, 1500)).includes(k));
    if (hit) {
      brokers.length = 0;
      brokers.push(hit);
      known = true;
      src = "file contents";
    }
  }
  const ks: Record<string, { kind: string; label: string; qty: string; count: number; mult: Set<string> }> = {};
  rows.forEach((r) => {
    const k = r.kind || "other";
    if (!ks[k]) {
      ks[k] = {
        kind: k,
        label: r.kindLabel || KIND.other.label,
        qty: KIND[k].qty,
        count: 0,
        mult: new Set(),
      };
    }
    ks[k].count++;
    if (r.multNote) ks[k].mult.add(r.multNote);
  });
  const d = rows.map((r) => r.entry).sort();
  return {
    brokers,
    brokerSource: src,
    known,
    brokerInfo: known ? BROKERS[normHeader(brokers[0])] : "not in the known-broker list; generic parser used",
    kinds: Object.values(ks).map((k) => ({ ...k, mult: [...k.mult] })),
    markets: [...new Set(rows.map((r) => r.market))],
    currencies: [...new Set(rows.map((r) => r.currency))],
    from: (d[0] || "").slice(0, 10),
    to: (d[d.length - 1] || "").slice(0, 10),
    trades: rows.length,
    wins: rows.filter((r) => r.result === "WIN").length,
    losses: rows.filter((r) => r.result === "LOSS").length,
  };
}

export function parseTlBuffer(
  name: string,
  buf: ArrayBuffer | Uint8Array | string,
  o?: { folder?: string; ambiguous?: DateOrder | "" }
): TlParseResult {
  const opts = o || {};
  const amb = opts.ambiguous || "";
  const text = typeof buf === "string" ? buf.replace(/^\uFEFF/, "") : decodeBuffer(buf);
  const htmlMode = isHtmlStatement(text);
  const delim = htmlMode ? "\t" : detectDelim(text);
  let all = htmlMode ? extractHtmlTableRows(text) : parseCSV(text, delim);
  // Headerless Sterling Trader Pro (.txt): 11/02/2026,13:12:00,AAPL,25,234.15,Sell
  if (
    all.length > 0 &&
    all[0].length === 6 &&
    /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(cleanCell(all[0][0])) &&
    /^\d{1,2}:\d{2}(:\d{2})?$/.test(cleanCell(all[0][1])) &&
    /^(BUY|SELL|SS|SLD|BOT|BC|SLD SHRT)$/i.test(cleanCell(all[0][5]))
  ) {
    all = [["Date", "Time", "Symbol", "Quantity", "Price", "Side"], ...all];
  }
  const out: TlParseResult = {
    file: name,
    folder: opts.folder || "",
    delimiter: delim,
    rows: [],
    skipped: [],
    warnings: [],
    errors: [],
  };

  let bi = -1;
  let best = 0;
  for (let i = 0; i < Math.min(all.length, 40); i++) {
    const sc = new Set(all[i].map((c) => LOOK[normHeader(c)]).filter(Boolean)).size;
    if (sc > best) {
      best = sc;
      bi = i;
    }
  }
  if (best < 4) {
    out.error = "No header row recognised (need at least 4 known column names)";
    return out;
  }

  out.headerRow = bi + 1;
  const hdr = all[bi];
  const normHdrs = hdr.map((h) => normHeader(h));
  const hasExplicitSide = normHdrs.some((h) =>
    ["side", "direction", "action", "buysell", "tradetype", "type"].includes(h)
  );
  const map: Record<string, number> = {};
  hdr.forEach((h, i) => {
    const nh = normHeader(h);
    let f = LOOK[nh];
    if (nh === "position" && hasExplicitSide) f = "id";
    if (f === "entry_price" && "entry_price" in map && nh === "price" && !("exit_price" in map)) {
      f = "exit_price";
    }
    if ((f === "entry_dt" || f === "entry_t") && ("entry_dt" in map || "entry_t" in map) && nh === "time" && !("exit_dt" in map)) {
      f = "exit_dt";
    }
    if (f && !(f in map)) map[f] = i;
  });
  // If MT5 has two "Time" columns, ensure first is entry_dt and second is exit_dt
  if (map.entry_t != null && map.entry_dt == null && normHdrs.filter((h) => h === "time").length >= 2) {
    map.entry_dt = map.entry_t;
    delete map.entry_t;
  }
  const used = new Set(Object.values(map));
  out.unmapped = hdr.filter((h, i) => !used.has(i) && h.trim());
  out.map = Object.fromEntries(Object.entries(map).map(([f, i]) => [f, hdr[i]]));

  // Extract account currency from MT4/MT5 preamble rows if present
  const preambleText = all
    .slice(0, bi)
    .flat()
    .join(" ");
  const preambleCurrMatch =
    preambleText.match(/Currency:\s*(USD|INR|EUR|GBP)/i) ||
    preambleText.match(/\((USD|INR|EUR|GBP)\s*,/i);
  const preambleCurrency = preambleCurrMatch ? preambleCurrMatch[1].toUpperCase() : "";

  const body = all.slice(bi + 1);
  const g = (r: string[], f: string): string => (map[f] == null ? "" : cleanCell(r[map[f]]));
  const dtRaw = (r: string[], p: string): string =>
    g(r, p + "_dt") || [g(r, p + "_d"), g(r, p + "_t")].filter(Boolean).join(" ");

  const ds: string[] = [];
  body.forEach((r) =>
    ["entry", "exit"].forEach((p) => {
      const x = dtRaw(r, p);
      if (x) ds.push(splitDT(x).date);
    })
  );
  const det = detectOrder(ds);
  const order: DateOrder = det.order || (amb as DateOrder) || "dmy";
  out.dateOrderUsed = order;
  out.dateOrderAmbiguous = !det.order;
  out.dateFormat = det.order
    ? det.note
    : amb
    ? `ambiguous, you chose ${amb === "dmy" ? "DD/MM" : "MM/DD"}`
    : "ambiguous, waiting for your choice";

  if (det.note === "conflicting day/month evidence") {
    out.errors.push("Some dates prove DD/MM and others MM/DD inside one file, so it cannot be imported safely.");
  } else if (!det.order && !amb) {
    out.errors.push(
      "Day/month order cannot be proven from this file (every date has day and month 12 or less). Choose DD/MM or MM/DD at the top and it will import."
    );
  }
  if (map.entry_dt == null && map.entry_d == null && map.entry_t != null) {
    map.entry_dt = map.entry_t;
    delete map.entry_t;
  }
  if (map.entry_dt == null && map.entry_d == null) {
    out.error = "No entry date/time column found";
    return out;
  }

  const broker0 = pretty(name.split("/").pop() || name);
  let reachedSummarySection = false;
  body.forEach((r) => {
    if (reachedSummarySection) return;
    const firstNonEmpty = cleanCell(r.find((c) => cleanCell(c) !== "") || "");
    const firstCol = cleanCell(r[0] || "");
    if (
      /^(closed p\/l:|open trades:|open positions:?|working orders:?|orders:?|deals:?|summary:?|results:?|details:?|no transactions)$/i.test(firstNonEmpty) ||
      (/^(ticket|time)$/i.test(firstCol) && normHeader(r.join(" ")).includes("symbol"))
    ) {
      if (/^(open trades:|open positions:?|working orders:?|orders:?|deals:?|summary:?|results:?|details:?)$/i.test(firstNonEmpty)) {
        reachedSummarySection = true;
      }
      out.skipped.push({ row: all.indexOf(r) + 1, text: r.join(delim).slice(0, 120), why: "statement summary/section row" });
      return;
    }

    const row: TlParsedRow = {
      row: all.indexOf(r) + 1,
      w: [],
      e: [],
      raw: r.join(delim),
      id: "",
      symbol: "",
      market: "",
      side: "",
      broker: "",
      entry: "",
      exit: "",
      tz: "",
      entry_price: null,
      exit_price: null,
      quantity: null,
      multiplier: null,
      fees: null,
      gross_pnl: null,
      net_pnl: null,
      stake: null,
      payout_rate: null,
      currency: "",
      result: "",
    };
    const W = (m: string) => row.w.push(m);
    const E = (m: string) => row.e.push(m);
    const ent = parseDT(dtRaw(r, "entry"), order);
    const sym = g(r, "symbol");
    const id = g(r, "id");

    if (
      !(sym || id) ||
      /^(sub)?total|^grand total|^sum$|^total net p&l/i.test(sym || id) ||
      /^total net p&l/i.test(firstNonEmpty) ||
      (firstCol === "" && !ent.ok)
    ) {
      out.skipped.push({ row: row.row, text: r.join(delim).slice(0, 120), why: "summary or footer row" });
      return;
    }
    if (!ent.ok) {
      out.errors.push(`row ${row.row}: entry date unreadable "${ent.bad || ""}", this trade was not imported`);
      return;
    }
    const xr = dtRaw(r, "exit");
    const ext: ParsedDT = xr ? parseDT(xr, order) : { ok: false, empty: true };
    row.id = id;
    row.symbol = sym;
    row.market = g(r, "market") || (opts.folder || "").replace(/^\d+_/, "").replace(/_/g, " ");
    row.side = normSide(g(r, "side"));
    row.broker = g(r, "broker") || broker0;
    row.entry = ent.s || "";
    row.exit = ext.ok && ext.s ? ext.s : "";
    row.tz = [ent.tz, ext.tz]
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join("/");
    if (ent.noTime) W("entry has no time-of-day in source (shown as 00:00:00)");
    if (!ext.ok && !ext.empty) E(`exit date unreadable: "${ext.bad}"`);
    if (ext.ok && ext.s && ent.s && ext.s < ent.s) W("exit is before entry");

    const N: Record<string, ExactDecimal | null> = {};
    const numFields = [
      "entry_price",
      "exit_price",
      "quantity",
      "multiplier",
      "fees",
      "gross_pnl",
      "net_pnl",
      "stake",
      "payout_rate",
    ] as const;

    numFields.forEach((f) => {
      const n = num(g(r, f));
      if (isBadNum(n)) {
        E(`${f}: unreadable value "${n.bad}"`);
        N[f] = null;
      } else {
        N[f] = n;
      }
      row[f] = N[f];
    });

    if (N.payout_rate && N.payout_rate.v > 1.5) {
      N.payout_rate = mk(N.payout_rate.i, N.payout_rate.d + 2);
      row.payout_rate = N.payout_rate;
      W("payout looked like a percent (e.g. 90); converted exactly to 0.90");
    }

    const rawM = [g(r, "gross_pnl"), g(r, "net_pnl"), g(r, "fees"), g(r, "entry_price")].join(" ");
    row.currency =
      g(r, "currency").toUpperCase() ||
      (/₹/.test(rawM) ? "INR" : /\$/.test(rawM) ? "USD" : /€/.test(rawM) ? "EUR" : /£/.test(rawM) ? "GBP" : "") ||
      preambleCurrency;
    if (!row.currency) W("currency not stated");
    row.result = normResult(g(r, "result"));

    const binary = /binary/i.test(row.market) || !!(N.stake && N.payout_rate);
    const isExecutionFill =
      map.exit_dt == null &&
      map.exit_d == null &&
      map.exit_price == null &&
      map.gross_pnl == null &&
      map.net_pnl == null;
    if (!binary && row.side !== "BUY" && row.side !== "SELL") E(`side not recognised: "${g(r, "side")}"`);
    if (!binary && !N.quantity) E("quantity missing");
    if (!isExecutionFill && !N.gross_pnl && !N.net_pnl) E("no profit/loss amount in this row");
    if (!N.gross_pnl && N.net_pnl) {
      row.gross_pnl = { ...add(N.net_pnl, N.fees || ZERO), derived: true };
      W("gross_pnl derived exactly from net + fees (not in file)");
    }
    if (!N.net_pnl && N.gross_pnl) {
      row.net_pnl = { ...sub(N.gross_pnl, N.fees || ZERO), derived: true };
      W("net_pnl derived exactly from gross - fees (not in file)");
    }
    if (!row.result && row.net_pnl) {
      row.result = row.net_pnl.i > BI_ZERO ? "WIN" : row.net_pnl.i < BI_ZERO ? "LOSS" : "BE";
      W("result derived from net_pnl");
    }

    const G = row.gross_pnl;
    const NT = row.net_pnl;
    const F = N.fees || ZERO;
    if (G && NT && !within(sub(G, F), NT, TOL)) {
      E(`net_pnl ${NT.s} does not equal gross ${G.s} minus fees ${F.s}`);
    }
    if (N.fees && N.fees.i < BI_ZERO) {
      W("fees are negative in source; shown as-is, check the sign convention");
    }
    if (!binary && N.entry_price && N.exit_price && N.quantity && (row.side === "BUY" || row.side === "SELL") && G) {
      const dd = row.side === "BUY" ? sub(N.exit_price, N.entry_price) : sub(N.entry_price, N.exit_price);
      const e = mul(mul(dd, N.quantity), N.multiplier || mk(BI_ONE, 0));
      if (!within(e, G, TOL)) {
        W(`gross_pnl ${G.s} differs from price math ${e.s}`);
      }
    }
    if (binary && N.stake && N.payout_rate && G) {
      const e =
        row.result === "WIN"
          ? mul(N.stake, N.payout_rate)
          : row.result === "LOSS"
          ? mk(-N.stake.i, N.stake.d)
          : ZERO;
      if (!within(e, G, TOL)) {
        W(`gross_pnl ${G.s} differs from stake x payout ${e.s}`);
      }
    }
    if (NT && row.result && ((NT.i > BI_ZERO && row.result === "LOSS") || (NT.i < BI_ZERO && row.result === "WIN"))) {
      E(`result ${row.result} contradicts net_pnl ${NT.s}`);
    }
    out.rows.push(row);
  });

  out.blocked = out.errors.length > 0 || out.rows.some((r) => r.e.length > 0);
  out.rows.forEach(describe);
  out.profile = buildProfile(out, text);
  if (out.skipped.length) out.warnings.push(`${out.skipped.length} row(s) skipped (see details)`);
  return out;
}
