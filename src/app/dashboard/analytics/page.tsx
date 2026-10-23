"use client";
import { useState, useEffect, useMemo } from "react";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Filter, 
  PieChart, 
  Activity, 
  RefreshCw, 
  Target, 
  HeartHandshake,
  ShieldAlert,
  ArrowUpRight,
  Scale,
  Sparkles,
  Layers,
  Clock
} from "lucide-react";
import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { Grid } from "@/components/charts/grid";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { EquityChart } from "@/components/equity-chart";
import { ExecutionDiagnosticsSection } from "@/components/analytics/execution-diagnostics";
import { AreaChart, Area, XAxis as RXAxis, YAxis as RYAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer } from "recharts";
import { motion, AnimatePresence } from "framer-motion";

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [trades, setTrades] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [activeTab, setActiveTab] = useState<string>("diagnostics");
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");

  useEffect(() => {
    const saved = localStorage.getItem("tradinglekha_currency");
    if (saved === "USD" || saved === "INR") {
      setCurrency(saved);
    }

    const onCurrencyChanged = (e: any) => {
      if (e.detail?.currency && (e.detail.currency === "USD" || e.detail.currency === "INR")) {
        setCurrency(e.detail.currency);
      }
    };
    window.addEventListener("currencyChanged", onCurrencyChanged);
    return () => window.removeEventListener("currencyChanged", onCurrencyChanged);
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [statsRes, tradesRes] = await Promise.all([
        fetch('/api/trades/stats'),
        fetch('/api/trades')
      ]);
      const statsData = await statsRes.json();
      const tradesData = await tradesRes.json();
      if (!statsData.error) setStats(statsData);
      if (Array.isArray(tradesData)) setTrades(tradesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // Financial calculations
  const netPnl = trades.reduce((acc, t) => acc + (Number(t.realizedPnl) || 0), 0);
  const winningTrades = trades.filter(t => Number(t.realizedPnl) > 0);
  const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;
  const grossProfit = stats?.grossProfit || 1;
  const grossLoss = Math.abs(stats?.grossLoss || 1);
  const profitFactor = (grossLoss === 0 || grossProfit === 0) ? 0 : grossProfit / grossLoss;

  const currSym = currency === "USD" ? "$" : "₹";

  // Monthly Bar Chart Data
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyMap = trades.reduce((acc, t) => {
    const d = new Date(t.closedAt || t.openedAt);
    const monthName = months[d.getMonth()];
    acc[monthName] = (acc[monthName] || 0) + (Number(t.realizedPnl) || 0);
    return acc;
  }, {} as Record<string, number>);
  const monthlyData = Object.keys(monthlyMap).sort((a,b) => months.indexOf(a) - months.indexOf(b)).map(k => ({ name: k, value: monthlyMap[k] }));

  return (
    <div className={`space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-16 transition-all ${loading ? 'opacity-70 pointer-events-none' : 'opacity-100'}`}>
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Execution diagnostics, equity dynamics, strategy attribution, and multi-horizon session analysis.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded-lg bg-secondary text-xs font-mono font-medium border border-border text-muted-foreground">
            {trades.length} trades recorded
          </div>
          <button 
            onClick={fetchAnalytics} 
            disabled={loading}
            className="p-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50 border border-border/60"
            title="Refresh Analytics"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Hero Financial KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Net P&L */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs relative overflow-hidden group hover:border-border/90 transition-all">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold mb-1">
            <span>Net Realized P&L</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              netPnl >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
            }`}>
              {netPnl >= 0 ? "PROFIT" : "DRAWDOWN"}
            </span>
          </div>
          <div className={`text-2xl font-bold font-mono tracking-tight my-1 ${
            netPnl >= 0 ? "text-emerald-500" : "text-rose-500"
          }`}>
            {netPnl >= 0 ? "+" : "-"}{currSym}{formatNumberSystem(Math.abs(netPnl), currency)}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-2">
            <span className="text-emerald-500 font-semibold">{winningTrades.length}W</span>
            <span>•</span>
            <span className="text-rose-500 font-semibold">{trades.length - winningTrades.length}L</span>
            <span className="text-muted-foreground/60">({trades.length} Total)</span>
          </div>
        </div>

        {/* Card 2: Profit Factor */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs relative overflow-hidden group hover:border-border/90 transition-all">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold mb-1">
            <span>Profit Factor</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              profitFactor >= 2.0 ? "bg-emerald-500/10 text-emerald-500" :
              profitFactor >= 1.3 ? "bg-blue-500/10 text-blue-500" :
              profitFactor >= 1.0 ? "bg-amber-500/10 text-amber-500" : "bg-rose-500/10 text-rose-500"
            }`}>
              {profitFactor >= 2.0 ? "ELITE" : profitFactor >= 1.3 ? "SOLID" : profitFactor >= 1.0 ? "EVEN" : "DRAG"}
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground tracking-tight my-1">
            {profitFactor.toFixed(2)}
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Gross: <span className="text-emerald-500">+{currSym}{formatCompactNumber(grossProfit, currency)}</span> / <span className="text-rose-500">-{currSym}{formatCompactNumber(grossLoss, currency)}</span>
          </div>
        </div>

        {/* Card 3: Win Rate */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs relative overflow-hidden group hover:border-border/90 transition-all">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold mb-1">
            <span>Win Rate</span>
            <span className="text-xs text-muted-foreground font-mono">
              {winRate.toFixed(1)}%
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground tracking-tight my-1">
            {winRate.toFixed(1)}%
          </div>
          <div className="w-full bg-secondary h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, Math.max(0, winRate))}%` }} 
            />
          </div>
        </div>

        {/* Card 4: Max Drawdown */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs relative overflow-hidden group hover:border-border/90 transition-all">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold mb-1">
            <span>Max Drawdown</span>
            <span className="text-xs text-rose-400 font-mono">
              PEAK DROP
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-rose-500 tracking-tight my-1">
            -{currSym}{formatNumberSystem(Math.abs(stats?.maxDrawdown || 0), currency)}
          </div>
          <div className="text-xs text-muted-foreground mt-2 truncate">
            {stats?.maxDrawdownDate ? `Deepest on ${new Date(stats.maxDrawdownDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "No severe drawdown"}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-border no-scrollbar gap-2">
        {[
          { id: "diagnostics", label: "Execution Diagnostics", icon: <Scale size={14} /> },
          { id: "overview", label: "Equity & Performance", icon: <BarChart3 size={14} /> },
          { id: "setups", label: "Setups & Strategy", icon: <Target size={14} /> },
          { id: "psychology", label: "Psychology & Mindset", icon: <HeartHandshake size={14} /> },
        ].map((tab) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-3 px-3.5 text-xs font-semibold whitespace-nowrap transition-colors relative flex items-center gap-2 ${
              activeTab === tab.id 
                ? 'text-foreground font-bold' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span className={activeTab === tab.id ? 'text-primary' : 'text-muted-foreground'}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <motion.div 
                layoutId="analytics-tab-indicator" 
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" 
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: EXECUTION DIAGNOSTICS & BEHAVIORAL LEAKS */}
        {activeTab === 'diagnostics' && (
          <motion.div
            key="diagnostics"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <ExecutionDiagnosticsSection />
          </motion.div>
        )}

        {/* TAB 2: EQUITY CURVE & DRAWDOWN CHARTS */}
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-bold text-sm text-foreground">Cumulative Equity Curve</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Account capital growth over active trading days</p>
                  </div>
                  <Activity className="text-muted-foreground" size={16} />
                </div>
                <div className="h-64">
                  <EquityChart trades={trades} timeframe="90D" currency={currency} />
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-bold text-sm text-foreground">Drawdown Velocity</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Distance below peak equity watermark</p>
                  </div>
                  <TrendingUp className="text-muted-foreground" size={16} />
                </div>
                <div className="h-64">
                  <DrawdownChart trades={trades} currency={currency} />
                </div>
              </div>
            </div>

            {/* Monthly Performance Histogram */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-sm text-foreground">Monthly P&L Distribution</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Net realized return per calendar month</p>
                </div>
              </div>
              
              <div className="w-full h-[280px]">
                <BarChart data={monthlyData} xDataKey="name" aspectRatio="3/1">
                  <Grid horizontal={true} strokeDasharray="3 3" />
                  <BarXAxis />
                  <BarYAxis />
                  <Bar dataKey="value" fill="#10b981" />
                </BarChart>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: SETUPS & STRATEGY */}
        {activeTab === 'setups' && (
          <motion.div
            key="setups"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="p-6 rounded-2xl border border-border bg-card shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Strategy & Setup Attribution</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Performance segmented by setups defined in your playbook.</p>
                </div>
                <Target size={16} className="text-muted-foreground" />
              </div>

              {Object.keys(stats?.setupStats || {}).length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.entries(stats.setupStats).map(([setupName, s]: [string, any]) => (
                    <div key={setupName} className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-foreground">{setupName}</span>
                        <span className={`text-xs font-mono font-bold ${s.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {s.pnl >= 0 ? "+" : ""}{currSym}{formatNumberSystem(Math.abs(s.pnl), currency)}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex justify-between">
                        <span>{s.count} trades</span>
                        <span>{s.wins}W - {s.losses}L ({s.count > 0 ? Math.round((s.wins / s.count) * 100) : 0}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-8 text-center border border-dashed border-border rounded-xl">
                  Tag your trades with setups to track strategy performance here.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 4: PSYCHOLOGY & MINDSET */}
        {activeTab === 'psychology' && (
          <motion.div
            key="psychology"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="p-6 rounded-2xl border border-border bg-card shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Psychological State Correlation</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Correlation between emotional state tags and bottom-line P&L outcomes.</p>
                </div>
                <HeartHandshake size={16} className="text-muted-foreground" />
              </div>

              {Object.keys(stats?.emotionStats || {}).length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {Object.entries(stats.emotionStats).map(([emotionName, em]: [string, any]) => (
                    <div key={emotionName} className="p-4 rounded-xl border border-border bg-secondary/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-foreground capitalize">{emotionName}</span>
                        <span className={`text-xs font-mono font-bold ${em.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {em.pnl >= 0 ? "+" : ""}{currSym}{formatNumberSystem(Math.abs(em.pnl), currency)}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex justify-between">
                        <span>{em.count} trades</span>
                        <span>{em.wins}W - {em.losses}L ({em.count > 0 ? Math.round((em.wins / em.count) * 100) : 0}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground py-8 text-center border border-dashed border-border rounded-xl">
                  Log emotional state when recording trades to visualize mindset impact here.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function DrawdownChart({ trades = [], currency = 'USD' }: { trades?: any[], currency?: string }) {
  const chartData = useMemo(() => {
    if (!trades || trades.length === 0) return [];

    let peak = 0;
    let cumulative = 0;
    
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysLimit = 90;
    
    const cutoffDate = new Date(now.getTime() - (daysLimit - 1) * msPerDay);
    const tradesInRange = trades.filter(t => new Date(t.closedAt || t.openedAt) >= cutoffDate);
    
    const dailyPnL: Record<string, number> = {};
    tradesInRange.forEach(t => {
      const d = new Date(t.closedAt || t.openedAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!dailyPnL[key]) dailyPnL[key] = 0;
      dailyPnL[key] += Number(t.realizedPnl) || 0;
    });

    const result: { date: string; drawdown: number }[] = [];

    for (let i = daysLimit - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * msPerDay);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      const pnl = dailyPnL[key] || 0;
      cumulative += pnl;
      if (cumulative > peak) {
        peak = cumulative;
      }
      
      result.push({
        date: displayDate,
        drawdown: Math.round((cumulative - peak) * 100) / 100,
      });
    }

    return result;
  }, [trades]);

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-full min-h-[200px] w-full text-xs text-muted-foreground font-medium border border-dashed border-border rounded-xl">Not enough trade data</div>;
  }

  const minDrawdown = Math.min(...chartData.map(d => d.drawdown), 0);
  const maxDrawdown = 0;

  return (
    <div className="w-full h-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="drawdownGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
          <RXAxis 
            dataKey="date" 
            tickLine={false} 
            axisLine={false} 
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} 
            interval="preserveStartEnd" 
          />
          <RYAxis 
            domain={[minDrawdown, maxDrawdown]} 
            tickLine={false} 
            axisLine={false} 
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            tickFormatter={(val: any) => `${currency === 'INR' ? '₹' : '$'}${formatCompactNumber(Math.abs(val), currency)}`}
          />
          <RTooltip 
            content={({ active, payload }: any) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-popover/95 backdrop-blur-md border border-border p-2.5 rounded-xl shadow-lg text-xs font-mono">
                    <p className="text-muted-foreground mb-1 font-sans">{data.date}</p>
                    <p className="font-bold text-rose-500">
                      -{currency === 'INR' ? '₹' : '$'}{formatNumberSystem(Math.abs(data.drawdown), currency)}
                    </p>
                  </div>
                );
              }
              return null;
            }} 
          />
          <Area 
            type="monotone" 
            dataKey="drawdown" 
            stroke="#f43f5e" 
            strokeWidth={1.5} 
            fillOpacity={1} 
            fill="url(#drawdownGradient)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
