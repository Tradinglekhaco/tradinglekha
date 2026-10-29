'use client';

import React, { useState } from "react";
import { 
  Receipt, 
  CreditCard, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  RotateCcw, 
  ExternalLink,
  Download
} from "lucide-react";
import { toast } from "sonner";

interface Invoice {
  id: string;
  user: string;
  email: string;
  plan: "Pro (Monthly)" | "Premium (Annual)";
  amount: string;
  gateway: "Razorpay" | "Stripe";
  status: "Paid" | "Disputed" | "Refunded" | "Failed";
  date: string;
}

const INITIAL_INVOICES: Invoice[] = [
  {
    id: "INV-2026-1082",
    user: "Trader Alpha",
    email: "alpha@example.com",
    plan: "Pro (Monthly)",
    amount: "₹199.00",
    gateway: "Razorpay",
    status: "Paid",
    date: "Oct 22, 2026",
  },
  {
    id: "INV-2026-1081",
    user: "Vikram Sethi",
    email: "vikram.sethi@gmail.com",
    plan: "Premium (Annual)",
    amount: "₹1,499.00",
    gateway: "Razorpay",
    status: "Paid",
    date: "Oct 20, 2026",
  },
  {
    id: "INV-2026-1079",
    user: "Devon Vance",
    email: "devon@usmarkets.io",
    plan: "Pro (Monthly)",
    amount: "$29.00",
    gateway: "Stripe",
    status: "Disputed",
    date: "Oct 19, 2026",
  },
  {
    id: "INV-2026-1075",
    user: "Aarav Sharma",
    email: "aarav.s@niftytrader.in",
    plan: "Pro (Monthly)",
    amount: "₹199.00",
    gateway: "Razorpay",
    status: "Refunded",
    date: "Oct 15, 2026",
  },
  {
    id: "INV-2026-1072",
    user: "Elena Rostova",
    email: "elena.r@fxscalp.net",
    plan: "Pro (Monthly)",
    amount: "$29.00",
    gateway: "Stripe",
    status: "Paid",
    date: "Oct 12, 2026",
  },
];

export default function AdminSubscriptionsPage() {
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);

  const handleResolveDispute = (id: string, resolveAs: "Refunded" | "Paid") => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === id) {
          toast.success(`Dispute ${id} resolved as ${resolveAs}`);
          return { ...inv, status: resolveAs };
        }
        return inv;
      })
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Subscriptions & Billing</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Revenue telemetry, subscriber retention, invoice audits, and payment disputes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => toast.success("Tax invoices ledger exported")}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            <Download size={14} />
            <span>Export Invoices</span>
          </button>
        </div>
      </div>

      {/* 3 Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Active Paid Subscribers</span>
            <CreditCard size={16} className="text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">360 Traders</div>
          <div className="text-[11px] text-muted-foreground">318 Pro (₹199) • 42 Premium (₹1,499)</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Monthly Recurring Run-Rate</span>
            <TrendingUp size={16} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-500">₹4,82,450</div>
          <div className="text-[11px] text-muted-foreground">94.2% renewal rate across accounts</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Pending Disputes & Refunds</span>
            <AlertTriangle size={16} className="text-amber-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-500">
            {invoices.filter((i) => i.status === "Disputed").length} Active
          </div>
          <div className="text-[11px] text-muted-foreground">Average resolution SLA: &lt; 4 hours</div>
        </div>
      </div>

      {/* Recent Transactions & Invoices Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground">Payment Invoices & Gateway Stream</h3>
          <span className="text-xs font-mono text-muted-foreground">Razorpay / Stripe Live</span>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-5">Invoice</th>
                <th className="py-3 px-4">Trader</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Gateway</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-bold text-foreground">
                    {inv.id}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-foreground">{inv.user}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{inv.email}</div>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground font-medium">
                    {inv.plan}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-muted-foreground">
                    {inv.gateway}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                    {inv.amount}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inv.status === "Paid"
                          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          : inv.status === "Disputed"
                          ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          : inv.status === "Refunded"
                          ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                          : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                    {inv.date}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {inv.status === "Disputed" ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleResolveDispute(inv.id, "Refunded")}
                          className="px-2 py-1 text-[11px] font-semibold rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 cursor-pointer transition-colors"
                        >
                          Refund
                        </button>
                        <button
                          onClick={() => handleResolveDispute(inv.id, "Paid")}
                          className="px-2 py-1 text-[11px] font-semibold rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20 cursor-pointer transition-colors"
                        >
                          Approve
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => toast.info(`Viewing receipt for ${inv.id}`)}
                        className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Receipt
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
