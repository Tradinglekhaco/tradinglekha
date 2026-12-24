'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  ArrowLeft, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Building2,
  Receipt,
  Scale
} from "lucide-react";
import { Button } from "@/components/base/buttons/button";
import { LazyViewportSection } from "@/components/ui/lazy-viewport-section";
import { toast } from "sonner";

export default function TaxReportsPage() {
  const [year, setYear] = useState("2025");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async (selectedYear: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/tax?year=${selectedYear}`);
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      } else {
        toast.error("Failed to load tax report for this financial year.");
      }
    } catch (err) {
      toast.error("Network error while generating tax report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(year);
  }, [year]);

  const downloadCSV = () => {
    if (!report || !report.trades || report.trades.length === 0) {
      toast.error("No trade records available to export for this financial year.");
      return;
    }

    const headers = [
      "Trade ID",
      "Date",
      "Symbol",
      "Side",
      "Asset Class",
      "Quantity/Lots",
      "Entry Price (INR)",
      "Exit Price (INR)",
      "Buy Value (INR)",
      "Sell Value (INR)",
      "Gross P&L (INR)",
      "Brokerage & Charges (INR)",
      "Net P&L (INR)",
      "Turnover u/s 43(5) (INR)",
      "Tax Classification",
    ];

    const rows = report.trades.map((t: any) => [
      `"${t.id}"`,
      `"${t.date}"`,
      `"${t.symbol}"`,
      `"${t.side}"`,
      `"${t.assetClass}"`,
      t.size,
      t.entryPrice,
      t.exitPrice,
      t.buyValue,
      t.sellValue,
      t.grossPnl,
      t.fees,
      t.netPnl,
      t.turnover,
      `"${t.taxClassification}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r: any) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Tradinglekha_Indian_Tax_Audit_${report.financialYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Tax audit CSV downloaded for ${report.financialYear}`);
  };

  const downloadPDF = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-16">
      {/* Top Header with Breadcrumbs & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/70 pb-6 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link 
              href="/dashboard/settings" 
              className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Back to Settings & Profile</span>
            </Link>
            <span className="text-muted-foreground/40">•</span>
            <span className="text-xs font-mono font-bold text-primary">Indian Tax Circle</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Scale className="text-primary" size={28} />
            <span>Indian Tax & CA Audit Statement</span>
            <Link
              href="/dashboard/support?section=account"
              title="Learn about Tax Reports & CA Audit Statements"
              aria-label="Tax Reports help"
              className="w-6 h-6 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              <HelpCircle size={13} />
            </Link>
          </h1>
        </div>

        {/* Year Selector & Print/CSV Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-secondary/80 p-1.5 rounded-xl border border-border">
            <span className="text-xs font-semibold text-muted-foreground px-2">Financial Year:</span>
            <select 
              value={year} 
              onChange={(e) => setYear(e.target.value)} 
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="2024">FY 2024–25 (AY 2025–26)</option>
              <option value="2025">FY 2025–26 (AY 2026–27)</option>
              <option value="2026">FY 2026–27 (AY 2027–28)</option>
            </select>
          </div>

          <Button 
            onClick={downloadCSV} 
            color="secondary"
            className="flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-500" />
            <span>Download CSV</span>
          </Button>

          <Button 
            onClick={downloadPDF} 
            className="bg-primary text-primary-foreground flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <Printer size={14} />
            <span>Print / Save PDF</span>
          </Button>
        </div>
      </div>

      {/* Printable CA Audit Header (Visible in print & web) */}
      {report && (
        <div className="space-y-6">
          <div className="bg-card rounded-2xl border border-border/80 p-6 shadow-xs relative overflow-hidden">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/60 pb-5">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                  ASSESSMENT YEAR: {report.assessmentYear}
                </span>
                <h2 className="text-2xl font-bold text-foreground mt-2">
                  Tax Audit Summary — {report.financialYear}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Period: <strong>{report.period}</strong> • Jurisdiction: {report.taxJurisdiction}
                </p>
              </div>

              <div className="text-left sm:text-right space-y-1">
                <p className="text-xs font-bold text-foreground">{report.traderName}</p>
                <p className="text-xs text-muted-foreground font-mono">{report.traderEmail}</p>
                <p className="text-[11px] text-muted-foreground font-mono">Suggested Filing Form: <strong className="text-foreground">{report.taxCompliance.suggestedItrForm}</strong></p>
              </div>
            </div>

            {/* Sec 44AB Tax Audit Compliance Banner */}
            <div className={`mt-5 p-4 rounded-xl border flex items-start gap-3 ${
              report.taxCompliance.section44AB_TaxAuditApplicable 
                ? "bg-amber-500/10 border-amber-500/20 text-amber-900 dark:text-amber-200" 
                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-900 dark:text-emerald-200"
            }`}>
              {report.taxCompliance.section44AB_TaxAuditApplicable ? (
                <AlertTriangle size={20} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 size={20} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-bold">
                  {report.taxCompliance.section44AB_TaxAuditApplicable 
                    ? "Section 44AB Tax Audit Condition Triggered" 
                    : "No Mandatory Tax Audit Required u/s 44AB"}
                </p>
                <p className="opacity-90 leading-relaxed">
                  {report.taxCompliance.taxAuditReason}
                </p>
              </div>
            </div>
          </div>

          {/* Key Financial Telemetry Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Turnover u/s 43(5) */}
            <div className="bg-card rounded-2xl border border-border/80 p-3.5 sm:p-5 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted-foreground uppercase font-bold tracking-wider truncate block">
                  Turnover u/s 43(5)
                </span>
                <p className="text-base sm:text-xl lg:text-2xl font-bold font-mono text-foreground mt-1 whitespace-nowrap overflow-hidden text-ellipsis" title={`₹${Number(report.turnover || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}>
                  ₹{Number(report.turnover || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                Absolute sum of profits &amp; losses
              </p>
            </div>

            {/* Gross Profit */}
            <div className="bg-card rounded-2xl border border-border/80 p-3.5 sm:p-5 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted-foreground uppercase font-bold tracking-wider truncate block">
                  Gross Profitable Trades
                </span>
                <p className="text-base sm:text-xl lg:text-2xl font-bold font-mono text-emerald-500 mt-1 whitespace-nowrap overflow-hidden text-ellipsis" title={`+₹${Number(report.grossProfit || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}>
                  <span className="inline-block whitespace-nowrap">+₹{Number(report.grossProfit || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                Across {report.winningTrades} winning executions
              </p>
            </div>

            {/* Gross Loss */}
            <div className="bg-card rounded-2xl border border-border/80 p-3.5 sm:p-5 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted-foreground uppercase font-bold tracking-wider truncate block">
                  Gross Loss Incurred
                </span>
                <p className="text-base sm:text-xl lg:text-2xl font-bold font-mono text-rose-500 mt-1 whitespace-nowrap overflow-hidden text-ellipsis" title={`-₹${Number(report.grossLoss || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}>
                  <span className="inline-block whitespace-nowrap">-₹{Number(report.grossLoss || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                Across {report.losingTrades} loss executions
              </p>
            </div>

            {/* Net Taxable Business PnL */}
            <div className="bg-card rounded-2xl border border-border/80 p-3.5 sm:p-5 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-mono text-muted-foreground uppercase font-bold tracking-wider truncate block">
                  Net Taxable Business P&L
                </span>
                <p className={`text-base sm:text-xl lg:text-2xl font-bold font-mono mt-1 whitespace-nowrap overflow-hidden text-ellipsis ${report.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`} title={`${report.netPnl >= 0 ? "+₹" : "-₹"}${Math.abs(Number(report.netPnl || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}>
                  <span className="inline-block whitespace-nowrap">{report.netPnl >= 0 ? "+₹" : "-₹"}{Math.abs(Number(report.netPnl || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                After ₹{Number(report.totalFees || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })} deductible charges
              </p>
            </div>
          </div>

          {/* Business Income Segregation & Statutory Charges */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Non-Speculative vs Speculative Segregation */}
            <div className="bg-card rounded-2xl border border-border/80 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                <span>Business Income Classification (ITR-3)</span>
              </h3>

              <div className="space-y-3 pt-1">
                {/* Non-Speculative (F&O) */}
                <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-foreground">Non-Speculative Business: Equity & Currency F&O</span>
                    <span className="text-xs font-mono font-bold text-primary">Sec 43(5)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Trades</p>
                      <p className="font-bold text-foreground font-mono">{report.fnoSummary.tradeCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono">Turnover</p>
                      <p className="font-bold text-foreground font-mono">₹{Number(report.fnoSummary.turnover).toLocaleString("en-IN")}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono truncate">Net Result</p>
                      <p className={`font-bold font-mono whitespace-nowrap truncate ${report.fnoSummary.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        <span className="inline-block whitespace-nowrap">{report.fnoSummary.netPnl >= 0 ? "+₹" : "-₹"}{Math.abs(report.fnoSummary.netPnl).toLocaleString("en-IN")}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Speculative (Intraday Equity) */}
                <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-foreground">Speculative Business: Intraday Equity Cash</span>
                    <span className="text-xs font-mono font-bold text-amber-500">Sec 43(5) Proviso</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono truncate">Trades</p>
                      <p className="font-bold text-foreground font-mono truncate">{report.equitySummary.tradeCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-mono truncate">Turnover</p>
                      <p className="font-bold text-foreground font-mono truncate">₹{Number(report.equitySummary.turnover).toLocaleString("en-IN")}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] text-muted-foreground uppercase font-mono truncate">Net Result</p>
                      <p className={`font-bold font-mono whitespace-nowrap truncate ${report.equitySummary.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                        <span className="inline-block whitespace-nowrap">{report.equitySummary.netPnl >= 0 ? "+₹" : "-₹"}{Math.abs(report.equitySummary.netPnl).toLocaleString("en-IN")}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Deductible Trading Expenses & Statutory Charges */}
            <div className="bg-card rounded-2xl border border-border/80 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Receipt size={16} className="text-primary" />
                <span>Statutory Deductions & Brokerage Breakdown</span>
              </h3>

              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex justify-between py-1.5 border-b border-border/60">
                  <span className="text-muted-foreground">Brokerage Charged</span>
                  <span className="font-mono font-bold text-foreground">₹{Number(report.statutoryCharges.brokerage).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border/60">
                  <span className="text-muted-foreground">Securities Transaction Tax (STT/CTT)</span>
                  <span className="font-mono font-bold text-foreground">₹{Number(report.statutoryCharges.stt).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border/60">
                  <span className="text-muted-foreground">Exchange Turnover & Clearing Charges</span>
                  <span className="font-mono font-bold text-foreground">₹{Number(report.statutoryCharges.exchangeCharges).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border/60">
                  <span className="text-muted-foreground">GST (18% on Brokerage & Exchange)</span>
                  <span className="font-mono font-bold text-foreground">₹{Number(report.statutoryCharges.gst).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border/60">
                  <span className="text-muted-foreground">Stamp Duty & SEBI Turnover Fees</span>
                  <span className="font-mono font-bold text-foreground">₹{Number(report.statutoryCharges.stampDuty + report.statutoryCharges.sebiCharges).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between py-2 text-sm font-bold bg-secondary/40 px-3 rounded-lg border border-border">
                  <span>Total Allowable Business Expenses</span>
                  <span className="font-mono text-primary">₹{Number(report.statutoryCharges.total).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Trade Transaction Ledger Table */}
          <LazyViewportSection minHeight="260px">
          <div className="bg-card rounded-2xl border border-border/80 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-border/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="text-base font-bold text-foreground">Itemized Trade Audit Ledger</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Showing all {report.trades.length} completed transactions for FY {report.financialYear}</p>
              </div>
              <button 
                onClick={downloadCSV}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Download size={13} />
                <span>Export to CSV for Excel/Tally</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-secondary/60 text-muted-foreground font-mono uppercase text-[10px] tracking-wider border-b border-border">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Script / Symbol</th>
                    <th className="p-3">Side</th>
                    <th className="p-3">Qty</th>
                    <th className="p-3">Buy Val (₹)</th>
                    <th className="p-3">Sell Val (₹)</th>
                    <th className="p-3">Gross P&L (₹)</th>
                    <th className="p-3">Charges (₹)</th>
                    <th className="p-3">Net P&L (₹)</th>
                    <th className="p-3">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {report.trades.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-muted-foreground">
                        No closed trades found for Financial Year {report.financialYear}.
                      </td>
                    </tr>
                  ) : (
                    report.trades.map((t: any) => (
                      <tr key={t.id} className="hover:bg-secondary/20 transition-colors font-mono">
                        <td className="p-3 text-muted-foreground whitespace-nowrap">{t.date}</td>
                        <td className="p-3 font-bold text-foreground">{t.symbol}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.side === "LONG" ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                          }`}>
                            {t.side}
                          </span>
                        </td>
                        <td className="p-3 text-foreground">{t.size}</td>
                        <td className="p-3 text-muted-foreground">{t.buyValue.toLocaleString("en-IN")}</td>
                        <td className="p-3 text-muted-foreground">{t.sellValue.toLocaleString("en-IN")}</td>
                        <td className={`p-3 font-bold ${t.grossPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {t.grossPnl >= 0 ? "+" : ""}{t.grossPnl.toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-muted-foreground">{t.fees.toLocaleString("en-IN")}</td>
                        <td className={`p-3 font-bold ${t.netPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {t.netPnl >= 0 ? "+" : ""}{t.netPnl.toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-[11px] font-sans text-muted-foreground whitespace-nowrap">
                          {t.taxClassification}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </LazyViewportSection>
        </div>
      )}
    </div>
  );
}
