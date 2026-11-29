import { toast } from "sonner";
import { getTradeAccountCategory, getAccountName } from "@/lib/trade-accounts";
import { resolveTradeTimeframe } from "@/lib/timeframe";

export interface CsvExportOptions {
  filenamePrefix?: string;
  accountName?: string;
}

function escapeCsvCell(val: any): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCsvDateTime(val: any): string {
  if (!val) return "";
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
  } catch {
    return String(val);
  }
}

function formatCsvDate(val: any): string {
  if (!val) return "";
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toISOString().split("T")[0];
  } catch {
    return String(val);
  }
}

/**
 * Exports trade records to a clean, standard CSV file with UTF-8 BOM encoding.
 * Compatible with Excel, Google Sheets, LibreOffice, and Numbers.
 */
export function exportTradesToCsv(trades: any[], options?: CsvExportOptions): boolean {
  if (!trades || !Array.isArray(trades) || trades.length === 0) {
    toast.error("No trade records available to export.");
    return false;
  }

  try {
    const headers = [
      "Trade ID",
      "Account",
      "Date",
      "Entry Time",
      "Exit Time",
      "Symbol",
      "Side",
      "Trade Type",
      "Timeframe",
      "Quantity / Size",
      "Entry Price",
      "Exit Price",
      "Gross P&L",
      "Brokerage / Charges",
      "Net P&L",
      "Currency",
      "Stop Loss",
      "Target Price",
      "Risk / Reward",
      "Risk Amount",
      "Followed Plan",
      "Emotion / Psychology",
      "Mistakes",
      "Setup / Strategy",
      "Entry Reason / Notes",
      "Exit Reason",
      "Lesson Learned",
      "Screenshot URL",
      "Source",
      "Broker",
    ];

    const rows = trades.map((t) => {
      const entryTime = t.entryTime || t.openedAt;
      const exitTime = t.exitTime || t.closedAt;
      const date = formatCsvDate(entryTime || t.createdAt);
      const accCategory = getTradeAccountCategory(t);
      const accountName = t.account?.name || getAccountName(accCategory);

      // Handle setup name
      let setupName = "";
      if (t.setup && typeof t.setup === "object" && t.setup.name) {
        setupName = t.setup.name;
      } else if (typeof t.setup === "string") {
        setupName = t.setup;
      } else if (t.setupLegacy) {
        setupName = t.setupLegacy;
      }

      // Handle mistakes
      let mistakesStr = "";
      if (Array.isArray(t.mistakes)) {
        mistakesStr = t.mistakes.filter(Boolean).join("; ");
      } else if (typeof t.mistakes === "string") {
        mistakesStr = t.mistakes;
      }

      // Handle followed plan
      let followedPlanStr = "";
      if (t.followedPlan === true) followedPlanStr = "Yes";
      else if (t.followedPlan === false) followedPlanStr = "No";

      // Net P&L & Gross P&L
      const netPnl = t.realizedPnl !== undefined && t.realizedPnl !== null ? Number(t.realizedPnl) : (t.pnl !== undefined && t.pnl !== null ? Number(t.pnl) : "");
      const fees = t.fees !== undefined && t.fees !== null ? Number(t.fees) : 0;
      let grossPnl = "";
      if (t.grossPnl !== undefined && t.grossPnl !== null) {
        grossPnl = String(t.grossPnl);
      } else if (typeof netPnl === "number") {
        grossPnl = String(netPnl + fees);
      }

      // Trade type (unified single column)
      const isBinaryTrade =
        t.tradeMode === "BINARY" ||
        t.tradeMetadata?.tradeMode === "BINARY" ||
        t.assetClass === "Binary Options" ||
        t.assetClass === "Binary";
      const tradeType = isBinaryTrade
        ? "Binary Options"
        : (t.assetClass || t.tradeType || t.tradeMetadata?.tradeType || "Equity");

      const riskAmount = isBinaryTrade
        ? (t.tradeMetadata?.stake ?? t.tradeMetadata?.amount ?? (Number(t.riskAmount) > 1 ? t.riskAmount : null) ?? t.riskAmount ?? "")
        : (t.riskAmount !== undefined && t.riskAmount !== null ? t.riskAmount : (t.tradeMetadata?.stake ?? ""));

      const rowData = [
        t.id || "",
        accountName,
        date,
        formatCsvDateTime(entryTime),
        formatCsvDateTime(exitTime),
        t.symbol || "",
        t.side || "",
        tradeType,
        resolveTradeTimeframe(t) || "",
        t.size ?? "",
        t.entryPrice ?? "",
        t.exitPrice ?? "",
        grossPnl,
        fees,
        netPnl !== "" ? netPnl : "",
        t.currency || "INR",
        t.stopLoss ?? "",
        t.target ?? "",
        t.riskReward ?? t.plannedRr ?? t.rMultiple ?? "",
        riskAmount,
        followedPlanStr,
        t.emotion || "",
        mistakesStr,
        setupName,
        t.entryReason || t.notes || "",
        t.exitReason || "",
        t.lessonLearned || "",
        t.screenshotUrl || "",
        t.source || "manual",
        t.brokerName || t.tradeMetadata?.broker || "",
      ];

      return rowData.map(escapeCsvCell).join(",");
    });

    const csvContent = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    // Prepend UTF-8 BOM (\uFEFF) for native Excel/Sheets unicode support
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const dateStr = new Date().toISOString().split("T")[0];
    const prefix = options?.filenamePrefix || (options?.accountName ? `Tradinglekha_${options.accountName.replace(/\s+/g, "_")}` : "Tradinglekha_Trades");
    const filename = `${prefix}_${dateStr}.csv`;

    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${trades.length} trade${trades.length > 1 ? "s" : ""} to CSV successfully!`);
    return true;
  } catch (err: any) {
    console.error("Failed to generate trades CSV export", err);
    toast.error("Failed to export trades to CSV: " + (err?.message || "Unknown error"));
    return false;
  }
}
