"use client";
import { useState, useEffect, useMemo } from "react";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { BlurGlideHover } from "@/components/ui/blur-glide-hover";
import { BarChart3, TrendingUp, Calendar, Filter, PieChart, Activity, RefreshCw } from "lucide-react";
import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { Grid } from "@/components/charts/grid";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { EquityChart } from "@/components/equity-chart";
import { AreaChart, Area, XAxis as RXAxis, YAxis as RYAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer } from "recharts";

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
const [trades, setTrades] = useState<any[]>([]);
const [stats, setStats] = useState<any>({});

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

// Computations
const netPnl = trades.reduce((acc, t) => acc + (Number(t.realizedPnl) || 0), 0);
const winningTrades = trades.filter(t => Number(t.realizedPnl) > 0);
const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;
const grossProfit = stats?.grossProfit || 1;
const grossLoss = Math.abs(stats?.grossLoss || 1);
const profitFactor = (grossLoss === 0 || grossProfit === 0) ? 0 : grossProfit / grossLoss;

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
    <div className={`space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 transition-all ${loading ? 'opacity-50 pointer-events-none animate-pulse' : 'opacity-100'}`}>
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">Deep dive into your performance metrics and trading edge.</p>
          </div>
          <button 
            onClick={fetchAnalytics} 
            disabled={loading}
            className="p-1.5 ml-2 mt-2 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg text-sm font-medium text-foreground hover:bg-secondary transition-all shadow-sm">
            <Calendar size={16} />
            <span>This Month</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg text-sm font-medium text-foreground hover:bg-secondary transition-all shadow-sm">
            <Filter size={16} />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-border no-scrollbar pt-2">
        <BlurGlideHover
          className="flex space-x-2 px-1"
          itemClassName="px-4 py-3"
          activeId="overview"
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'setups', label: 'Setups & Strategy' },
            { id: 'timing', label: 'Timing' },
            { id: 'execution', label: 'Execution' },
            { id: 'psychology', label: 'Psychology' }
          ]}
          renderItem={(item, isHovered, isActive) => (
            <button className={`text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
              {item.label}
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary" />
              )}
            </button>
          )}
        />
      </div>

      <div className="space-y-6">
        
        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
            <div className="text-muted-foreground text-xs font-medium mb-1">Net P&L</div>
            <div className={`text-xl font-semibold ${netPnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{netPnl >= 0 ? "+$" : "-$"}{formatNumberSystem(Math.abs(netPnl), "USD")}</div>
            <div className="text-xs text-muted-foreground mt-2">{winningTrades.length} green / {trades.length - winningTrades.length} red trades</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
            <div className="text-muted-foreground text-xs font-medium mb-1">Max Drawdown</div>
            <div className="text-xl font-semibold text-rose-600 dark:text-rose-400">-${formatNumberSystem(Math.abs(stats?.maxDrawdown || 0), "USD")}</div>
            <div className="text-xs text-muted-foreground mt-2">
              {stats?.maxDrawdownDate ? `Deepest on ${new Date(stats.maxDrawdownDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "No drawdown recorded"}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
            <div className="text-muted-foreground text-xs font-medium mb-1">Profit Factor</div>
            <div className="text-xl font-semibold text-foreground">{profitFactor.toFixed(2)}</div>
            <div className={`text-xs mt-2 font-medium ${
              profitFactor >= 2.0 ? "text-emerald-500" :
              profitFactor >= 1.3 ? "text-emerald-600 dark:text-emerald-400" :
              profitFactor >= 1.0 ? "text-amber-500" : "text-rose-500"
            }`}>
              {profitFactor >= 2.0 ? "Elite Edge" :
               profitFactor >= 1.5 ? "Excellent" :
               profitFactor >= 1.2 ? "Solid Profitability" :
               profitFactor >= 1.0 ? "Breakeven Edge" :
               profitFactor > 0 ? "Underperforming" : "No Loss Data"}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
            <div className="text-muted-foreground text-xs font-medium mb-1">Win Rate</div>
            <div className="text-xl font-semibold text-foreground">{winRate.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground mt-2">Based on {trades.length} trades</div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-foreground">Equity Curve</h3>
                <p className="text-xs text-muted-foreground mt-1">Cumulative net P&L</p>
              </div>
              <Activity className="text-muted-foreground" size={18} />
            </div>
            <div className="h-64">
              <EquityChart trades={trades} timeframe="90D" currency={trades[0]?.currency || "USD"} />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-foreground">Drawdown</h3>
                <p className="text-xs text-muted-foreground mt-1">Distance below peak equity</p>
              </div>
              <TrendingUp className="text-muted-foreground" size={18} />
            </div>
            <div className="h-64">
              <DrawdownChart trades={trades} currency={trades[0]?.currency || "USD"} />
            </div>
          </div>
        </div>

        {/* Breakdown Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="p-6 border-b border-border flex items-center justify-between bg-card">
            <div>
              <h3 className="font-semibold text-foreground">Monthly Performance</h3>
            </div>
            <div className="flex bg-secondary p-1 rounded-lg border border-border">
              <button className="px-3 py-1 text-xs font-medium rounded-md bg-card text-foreground shadow-sm">Bars</button>
              <button className="px-3 py-1 text-xs font-medium rounded-md text-muted-foreground hover:text-foreground">Table</button>
            </div>
          </div>
          
          <div className="p-6">
                                    <div className="w-full h-[320px]">
              <BarChart data={monthlyData} xDataKey="name" aspectRatio="3/1">
                <Grid horizontal={true} strokeDasharray="3 3" />
                <BarXAxis />
                <BarYAxis />
                <Bar dataKey="value" fill="#10b981" />
              </BarChart>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}








function DrawdownChart({ trades = [], currency = 'USD' }: { trades?: any[], currency?: string }) {
  const chartData = useMemo(() => {
    if (!trades || trades.length === 0) return [];

    let peak = 0;
    let cumulative = 0;
    
    // Process trades to build cumulative equity and drawdown curve
    // Similar to EquityChart but we compute distance from peak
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

  const formatDollar = (val: number) => {
    const symbol = currency === 'INR' ? '\u20B9' : '$';
    if (val === 0) return `${symbol}0`;
    return `-${symbol}${formatCompactNumber(Math.abs(val), currency)}`;
  };

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-full min-h-[200px] w-full text-sm text-muted-foreground font-medium border border-dashed border-border rounded-xl">Not enough trade data</div>;
  }

  return (
    <div className="w-full h-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
        >
          <defs>
            <linearGradient id="drawdownGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.06} />
          <RXAxis 
            dataKey="date" 
            tick={{ fontSize: 11, fill: '#888888' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <RYAxis 
            tick={{ fontSize: 11, fill: '#888888' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatDollar}
            width={55}
          />
          <RTooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: '13px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
            labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600, marginBottom: 4 }}
            formatter={(value: any) => {
              const symbol = currency === 'INR' ? '\u20B9' : '$';
              return [`-${symbol}${formatNumberSystem(Math.abs(value), currency)}`, 'Drawdown'];
            }}
          />
          <Area 
            type="monotone" 
            dataKey="drawdown" 
            stroke="#f43f5e" 
            strokeWidth={2} 
            fill="url(#drawdownGradient)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--card))' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
