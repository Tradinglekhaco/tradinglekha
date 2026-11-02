'use client';
import { useState } from "react";
import { Button } from "@/components/base/buttons/button";

export default function TaxReportsPage() {
  const [year, setYear] = useState("2026");
  const [report, setReport] = useState<any>(null);

  const fetchReport = async () => {
    const res = await fetch(`/api/reports/tax?year=${year}`);
    if (res.ok) {
      setReport(await res.json());
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Tax Reporting</h1>
        <p className="text-muted-foreground text-sm mt-1">Generate CA-friendly summaries of your trading performance.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
        <div>
          <label className="block text-sm font-medium mb-1">Financial Year Starting</label>
          <select value={year} onChange={e => setYear(e.target.value)} className="h-10 w-full sm:w-48 rounded-lg border border-border bg-card px-3 py-2 text-base sm:text-sm">
            <option value="2024">2024 - 2025</option>
            <option value="2025">2025 - 2026</option>
            <option value="2026">2026 - 2027</option>
          </select>
        </div>
        <Button onClick={fetchReport} className="bg-primary text-primary-foreground">Generate Report</Button>
      </div>

      {report && (
        <div className="p-6 border border-border rounded-xl bg-card max-w-2xl space-y-4">
          <h2 className="text-xl font-bold">Report Summary FY {report.financialYear}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-sm text-muted-foreground">Total Trades</p><p className="text-lg font-medium">{report.totalTrades}</p></div>
            <div><p className="text-sm text-muted-foreground">Turnover</p><p className="text-lg font-medium">₹{Number(report.turnover || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
            <div><p className="text-sm text-muted-foreground">Gross Profit</p><p className="text-lg font-medium text-emerald-500">₹{Number(report.grossProfit || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
            <div><p className="text-sm text-muted-foreground">Gross Loss</p><p className="text-lg font-medium text-rose-500">₹{Number(report.grossLoss || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
            <div><p className="text-sm text-muted-foreground">Total Fees</p><p className="text-lg font-medium">₹{Number(report.totalFees || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
            <div><p className="text-sm text-muted-foreground">Net PnL</p><p className={`text-xl font-bold ${report.netPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{report.netPnl >= 0 ? '+' : '-'}₹{Math.abs(Number(report.netPnl || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p></div>
          </div>
          <div className="pt-4 flex gap-2">
             <Button color="secondary">Download CSV</Button>
             <Button color="secondary">Download PDF</Button>
          </div>
        </div>
      )}
    </div>
  );
}
