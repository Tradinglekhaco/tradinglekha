'use client';

import React, { useEffect, useMemo, useState } from "react";
import {
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Download,
  RefreshCw,
  Search,
  Wallet,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";

interface SummaryData {
  activeSubscribers: number;
  proCount: number;
  premiumCount: number;
  monthlyRevenueInr: number;
  monthlyPayingUsers: number;
  totalRevenueInr: number;
  pendingRefunds: number;
}

interface TransactionRow {
  id: string;
  orderId: string;
  paymentId: string | null;
  userId: string;
  userName: string;
  userEmail: string;
  plan: string;
  billingCycle: string;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  fee: number | null;
  tax: number | null;
  contact: string | null;
  vpa: string | null;
  refundRequest: {
    id: string;
    status: string;
    reason: string;
    createdAt: string;
  } | null;
  createdAt: string;
}

interface RazorpayPaymentRow {
  id: string;
  orderId: string;
  userName: string;
  userEmail: string;
  plan: string;
  billingCycle: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  fee: number;
  tax: number;
  contact: string;
  vpa: string;
  errorDescription: string | null;
  createdAt: string;
}

function formatMoney(amount: number, currency = "INR") {
  const curr = currency.toUpperCase();
  if (curr === "USD") {
    return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function AdminSubscriptionsPage() {
  const [activeTab, setActiveTab] = useState<"subscriptions" | "payments">("subscriptions");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"all" | "basic" | "pro" | "premium">("all");
  const [summary, setSummary] = useState<SummaryData>({
    activeSubscribers: 0,
    proCount: 0,
    premiumCount: 0,
    monthlyRevenueInr: 0,
    monthlyPayingUsers: 0,
    totalRevenueInr: 0,
    pendingRefunds: 0,
  });
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [razorpayError, setRazorpayError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [razorpayPayments, setRazorpayPayments] = useState<RazorpayPaymentRow[]>([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await fetch("/api/admin/subscriptions", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `Failed to load subscriptions (${res.status})`);
      }
      setSummary(data.summary);
      setRazorpayConfigured(Boolean(data.razorpayConfigured));
      setRazorpayError(data.razorpayError || null);
      setTransactions(data.transactions || []);
      setRazorpayPayments(data.razorpayPayments || []);
    } catch (err: any) {
      const msg = err?.message || "Failed to load subscription telemetry";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResolveRefund = async (
    refundRequestId: string,
    action: "approved" | "rejected"
  ) => {
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refundRequestId, action }),
      });
      if (!res.ok) throw new Error("Failed to update refund request");
      toast.success(`Refund request ${action}`);
      fetchData();
    } catch (err: any) {
      toast.error(err?.message || "Could not update refund request");
    }
  };

  const filteredTransactions = useMemo(() => {
    const base: TransactionRow[] =
      transactions.length > 0
        ? transactions
        : razorpayPayments.map((p) => ({
            id: p.id,
            orderId: p.orderId,
            paymentId: p.id,
            userId: "",
            userName: p.userName,
            userEmail: p.userEmail,
            plan: p.plan,
            billingCycle: p.billingCycle,
            amount: p.amount,
            currency: p.currency,
            status: p.status,
            method: p.method,
            fee: p.fee,
            tax: p.tax,
            contact: p.contact,
            vpa: p.vpa,
            refundRequest: null,
            createdAt: p.createdAt,
          }));
    const matchesPlan = (planValue: string) => {
      if (planFilter === "all") return true;
      const p = (planValue || "").toLowerCase().trim();
      if (planFilter === "pro") return p === "pro" || p === "monthly";
      if (planFilter === "premium") return p === "premium" || p === "yearly";
      if (planFilter === "basic") return p === "basic" || p === "essential" || p === "free" || !p;
      return true;
    };

    const q = searchQuery.toLowerCase().trim();
    return base.filter((t) => {
      if (!matchesPlan(t.plan)) return false;
      if (!q) return true;
      return (
        t.orderId.toLowerCase().includes(q) ||
        (t.paymentId || "").toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.plan.toLowerCase().includes(q)
      );
    });
  }, [transactions, razorpayPayments, searchQuery, planFilter]);

  // In Payments tab, prefer live Razorpay feed if populated, else show DB payment transactions
  const paymentRows = useMemo(() => {
    const source: RazorpayPaymentRow[] =
      razorpayPayments.length > 0
        ? razorpayPayments
        : transactions.map((t) => ({
            id: t.paymentId || t.orderId,
            orderId: t.orderId,
            userName: t.userName,
            userEmail: t.userEmail,
            plan: t.plan,
            billingCycle: t.billingCycle,
            amount: t.amount,
            currency: t.currency,
            status: t.status,
            method: t.method || "razorpay",
            fee: t.fee ?? 0,
            tax: t.tax ?? 0,
            contact: t.contact || "—",
            vpa: t.vpa || "—",
            errorDescription: null,
            createdAt: t.createdAt,
          }));

    const q = searchQuery.toLowerCase().trim();
    return source.filter((p) => {
      const planStr = (p.plan || "").toLowerCase().trim();
      if (planFilter === "pro" && planStr !== "pro" && planStr !== "monthly") return false;
      if (planFilter === "premium" && planStr !== "premium" && planStr !== "yearly") return false;
      if (planFilter === "basic" && planStr !== "basic" && planStr !== "essential" && planStr !== "free" && planStr !== "") return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.orderId.toLowerCase().includes(q) ||
        p.userName.toLowerCase().includes(q) ||
        p.userEmail.toLowerCase().includes(q) ||
        p.method.toLowerCase().includes(q)
      );
    });
  }, [razorpayPayments, transactions, searchQuery, planFilter]);

  const handleExportCsv = () => {
    const headers = ["OrderID", "PaymentID", "Trader", "Email", "Plan", "Cycle", "Amount", "Currency", "Status", "Date"];
    const rows = transactions.map((t) => [
      t.orderId,
      t.paymentId || "",
      t.userName,
      t.userEmail,
      t.plan,
      t.billingCycle,
      String(t.amount),
      t.currency,
      t.status,
      t.createdAt,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tradinglekha-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Invoices CSV exported");
  };

  const currentMonthLabel = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      {/* Sticky Top Header + Compact Telemetry + Tabs */}
      <div className="sticky top-0 z-30 bg-background -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pb-3 border-b border-border/60 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Subscriptions &amp; Billing
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              Live subscriber counts, monthly revenue, invoices, and Razorpay payment telemetry.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-secondary border border-border text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Compact 3 Live Telemetry Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="bg-card border border-border rounded-xl px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                Active Paid Subscribers
              </span>
              <span className="text-[11px] text-muted-foreground">
                {summary.proCount} Pro • {summary.premiumCount} Premium
              </span>
            </div>
            <div className="text-base sm:text-lg font-bold font-mono text-foreground shrink-0">
              {loading ? "..." : summary.activeSubscribers}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                {currentMonthLabel} Revenue
              </span>
              <span className="text-[11px] text-muted-foreground truncate block">
                {summary.monthlyPayingUsers} paying • Total ₹{summary.totalRevenueInr.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="text-base sm:text-lg font-bold font-mono text-emerald-500 shrink-0">
              {loading ? "..." : `₹${summary.monthlyRevenueInr.toLocaleString("en-IN")}`}
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                Pending Refunds
              </span>
              <span className="text-[11px] text-muted-foreground truncate block">
                {razorpayConfigured
                  ? razorpayError
                    ? `Razorpay: ${razorpayError}`
                    : "Razorpay API connected"
                  : "DB records mode"}
              </span>
            </div>
            <div className="text-base sm:text-lg font-bold font-mono text-amber-500 shrink-0">
              {loading ? "..." : summary.pendingRefunds}
            </div>
          </div>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-secondary/70 border border-border">
            <button
              type="button"
              onClick={() => setActiveTab("subscriptions")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "subscriptions"
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Receipt size={13} />
              <span>Subscriptions &amp; Invoices ({filteredTransactions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("payments")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "payments"
                  ? "bg-card text-foreground shadow-xs border border-border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Wallet size={13} />
              <span>Payments (Razorpay) ({paymentRows.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-secondary/60 border border-border">
              {(
                [
                  { id: "all", label: "All Plans" },
                  { id: "basic", label: "Essential" },
                  { id: "pro", label: "Pro" },
                  { id: "premium", label: "Premium" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlanFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    planFilter === opt.id
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search order, payment ID, trader..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {loadError && (
        <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={fetchData}
            className="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tab 1: Subscriptions & Invoices */}
      {activeTab === "subscriptions" && (
        <div className="bg-card border border-border rounded-xl overflow-auto max-h-[calc(100dvh-270px)] shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-20 bg-card">
              <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-5">Order / Payment</th>
                <th className="py-3 px-4">Trader</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">
                    {loading ? "Loading subscription transactions..." : "No transactions found."}
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="py-3.5 px-5 font-mono">
                      <div className="font-bold text-foreground">{tx.orderId}</div>
                      {tx.paymentId && (
                        <div className="text-[10px] text-muted-foreground">{tx.paymentId}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-foreground">{tx.userName}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{tx.userEmail}</div>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground font-medium capitalize">
                      {tx.plan} ({tx.billingCycle})
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                      {formatMoney(tx.amount, tx.currency)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          tx.status === "captured"
                            ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                            : tx.status === "refund_requested"
                            ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                            : tx.status === "refunded"
                            ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                            : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px] whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {tx.refundRequest && tx.refundRequest.status === "under_review" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleResolveRefund(tx.refundRequest!.id, "approved")}
                            className="px-2 py-1 text-[11px] font-semibold rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 cursor-pointer"
                          >
                            Approve Refund
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveRefund(tx.refundRequest!.id, "rejected")}
                            className="px-2 py-1 text-[11px] font-semibold rounded bg-secondary text-foreground border border-border hover:bg-secondary/80 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {tx.method ? tx.method.toUpperCase() : "Razorpay"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Razorpay Payments */}
      {activeTab === "payments" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {razorpayConfigured
                ? "Showing live payments synced from Razorpay API & database."
                : "Razorpay API keys are not configured — showing database payment transactions."}
            </span>
          </div>

          <div className="bg-card border border-border rounded-xl overflow-auto max-h-[calc(100dvh-290px)] shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-card">
                <tr className="border-b border-border bg-muted/30 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  <th className="py-3 px-5">Payment ID</th>
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Trader / Contact</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Fee / Tax</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs">
                {paymentRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-muted-foreground">
                      {loading ? "Loading Razorpay payments..." : "No payment records found."}
                    </td>
                  </tr>
                ) : (
                  paymentRows.map((p) => (
                    <tr key={`${p.id}-${p.orderId}`} className="hover:bg-secondary/30 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-foreground">{p.id}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-muted-foreground">
                        {p.orderId}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground">{p.userName}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {p.userEmail} {p.contact !== "—" ? `· ${p.contact}` : ""}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 capitalize text-muted-foreground">
                        {p.plan} {p.billingCycle !== "—" ? `(${p.billingCycle})` : ""}
                      </td>
                      <td className="py-3.5 px-4 font-mono uppercase text-[11px] text-foreground">
                        {p.method}
                        {p.vpa !== "—" && (
                          <div className="text-[10px] text-muted-foreground lowercase">{p.vpa}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                        {formatMoney(p.amount, p.currency)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-muted-foreground">
                        {p.fee > 0 || p.tax > 0
                          ? `${formatMoney(p.fee, p.currency)} / ${formatMoney(p.tax, p.currency)}`
                          : "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            p.status === "captured"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : p.status === "refunded"
                              ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                              : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[11px] text-muted-foreground">
                        {new Date(p.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
