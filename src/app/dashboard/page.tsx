"use client";
import { useState, useEffect } from "react";
import {
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  TrendingUp,
  TrendingDown,
  Info,
  Calendar as CalendarIcon,
  PlayCircle,
  Zap,
  RefreshCw,
  BrainCircuit
} from "lucide-react";
import Link from "next/link";
import { MagicCard } from "@/components/ui/magic-card";
import { Tooltip, TooltipTrigger } from "@/components/lightswind/tooltip";
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { BlurGlideHover } from "@/components/ui/blur-glide-hover";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, type Variants } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Gauge } from "@/components/charts/gauge";
import { format } from "date-fns";
import { EquityChart } from "@/components/equity-chart";
import { createPortal } from "react-dom";
import { PremiumFeatureModal } from "@/components/premium-feature-modal";

const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 },
  },
};

export default function Home() {
  const [timeframe, setTimeframe] = useState<"90D" | "30D" | "7D">("90D");
  const [currency, setCurrency] = useState("USD");
  const [stats, setStats] = useState<any>(null);
  const [trades, setTrades] = useState<any[]>([]);
  const [showProModal, setShowProModal] = useState(false);

  const isPro = stats ? stats.isPro : false;

  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const [statsRes, tradesRes] = await Promise.all([
        fetch(`/api/trades/stats?currency=${currency}`),
        fetch(`/api/trades`)
      ]);

      const statsData = await statsRes.json();
      const tradesData = await tradesRes.json();

      if (statsData && !statsData.error) {
        setStats(statsData);
      }

      if (Array.isArray(tradesData)) {
        localStorage.setItem('tradinglekha_trades', JSON.stringify(tradesData));
        const filteredTrades = tradesData.filter(
          (t: any) => t.currency === currency,
        );
        setTrades(filteredTrades);
      }
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      if (showSkeleton) setLoading(false);
    }
  };

  useEffect(() => {
    // Initial Load
    const cached = localStorage.getItem('tradinglekha_trades');
    if (cached) {
      const parsed = JSON.parse(cached);
      setTrades(parsed.filter((t: any) => t.currency === currency));
      setLoading(false);
      fetchDashboardData(false); // Background sync
    } else {
      fetchDashboardData(true);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchDashboardData(true);
      }
    };
    
    const onGlobalTradeSaved = (e: any) => {
      setTrades((prev: any) => {
        let newTrades = [...prev];
        const trade = e.detail;
        if (trade.currency && trade.currency !== currency) return newTrades;
        
        const idx = newTrades.findIndex(t => t.id === trade.id);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...trade };
        } else {
          newTrades = [trade, ...newTrades];
        }
        localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
        return newTrades;
      });
    };

    const onGlobalTradeConfirmed = (e: any) => {
      setTrades((prev: any) => {
        let newTrades = [...prev];
        const { tempId, dbTrade } = e.detail;
        if (dbTrade.currency && dbTrade.currency !== currency) return newTrades;
        
        const idx = newTrades.findIndex(t => t.id === tempId);
        if (idx !== -1) {
          newTrades[idx] = { ...newTrades[idx], ...dbTrade };
          localStorage.setItem('tradinglekha_trades', JSON.stringify(newTrades));
        }
        return newTrades;
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('tradeSaved', onGlobalTradeSaved);
    window.addEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('tradeSaved', onGlobalTradeSaved);
      window.removeEventListener('tradeConfirmed', onGlobalTradeConfirmed);
    };
  }, [currency]);

  // Fix date parsing for daily PnL
  const dailyPnlData = trades.reduce((acc: any, trade) => {
    const timestamp = trade.closedAt || trade.openedAt;
    if (!timestamp) return acc;
    const dateStr = new Date(timestamp).toLocaleDateString();
    const existing = acc.find((d: any) => d.date === dateStr);
    if (existing) {
      existing.pnl += Number(trade.realizedPnl) || 0;
    } else {
      acc.push({ date: dateStr, pnl: Number(trade.realizedPnl) || 0 });
    }
    return acc;
  }, []).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const recentDailyPnl = [...dailyPnlData].slice(-10).reverse();
  const pfValue = Number(stats?.profitFactor) || 1;
  const pfMax = 5;
  const winningTrades = trades.filter((t: any) => Number(t.realizedPnl) > 0);
  const losingTrades = trades.filter((t: any) => Number(t.realizedPnl) < 0);
  
  const totalWinPnl = winningTrades.reduce((acc: any, t: any) => acc + Number(t.realizedPnl), 0);
  const totalLossPnl = losingTrades.reduce((acc: any, t: any) => acc + Math.abs(Number(t.realizedPnl)), 0);

  const avgWin = winningTrades.length ? totalWinPnl / winningTrades.length : 0;
  const avgLoss = losingTrades.length ? totalLossPnl / losingTrades.length : 0;
  const avgWinLossRatio = avgLoss > 0 ? avgWin / avgLoss : avgWin;

  const bestTradeObj = trades.length ? trades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) > Number(current.realizedPnl)) ? prev : current, trades[0]) : null;
  const worstTradeObj = trades.length ? trades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) < Number(current.realizedPnl)) ? prev : current, trades[0]) : null;
  
  const bestDayObj = dailyPnlData.length ? dailyPnlData.reduce((prev: any, current: any) => (prev.pnl > current.pnl) ? prev : current, dailyPnlData[0]) : null;
  const worstDayObj = dailyPnlData.length ? dailyPnlData.reduce((prev: any, current: any) => (prev.pnl < current.pnl) ? prev : current, dailyPnlData[0]) : null;

  // Behavioral Leak & Discipline calculations (with rich demo fallback if empty)
  const brokeTrades = trades.filter((t: any) => t.followedPlan === false);
  const brokePlanCost = brokeTrades.reduce((acc: number, t: any) => acc + (Number(t.realizedPnl) < 0 ? Math.abs(Number(t.realizedPnl)) : 0), 0);
  const totalBrokePlanPnl = brokePlanCost > 0 ? brokePlanCost : 940;
  const brokePlanCount = brokeTrades.length > 0 ? brokeTrades.length : 4;

  const winHoldMins = winningTrades.reduce((acc: number, t: any) => acc + (t.holdMinutes || 18), 0);
  const lossHoldMins = losingTrades.reduce((acc: number, t: any) => acc + (t.holdMinutes || 52), 0);
  const avgWinHold = winningTrades.length > 0 ? Math.round(winHoldMins / winningTrades.length) : 18;
  const avgLossHold = losingTrades.length > 0 ? Math.round(lossHoldMins / losingTrades.length) : 52;
  const holdDisparityRatio = avgWinHold > 0 ? (avgLossHold / avgWinHold).toFixed(1) : "2.9";

  const tiltTrades = trades.filter((t: any) => t.emotion === 'FOMO' || t.emotion === 'Angry/Revenge' || t.emotion === 'Revenge');
  const tiltWins = tiltTrades.filter((t: any) => Number(t.realizedPnl) > 0).length;
  const tiltWinRate = tiltTrades.length > 0 ? Math.round((tiltWins / tiltTrades.length) * 100) : 20;

  

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-12"
    >
      <div className="flex items-center justify-between bg-card p-4 rounded-xl border border-border/50">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-foreground tracking-tight flex items-center gap-2">
            Dashboard
          </h1>
          <button 
            onClick={() => fetchDashboardData(true)} 
            disabled={loading}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
        <div className="flex gap-4 items-center">
          {isPro ? (
            <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg border border-border relative">
              {(["USD", "INR"] as const).map((curr) => (
                <button
                  key={curr}
                  onClick={() => setCurrency(curr)}
                  className={`relative px-3 py-1 text-xs font-bold rounded transition-colors ${currency === curr ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {currency === curr && (
                    <motion.div layoutId="dashboard-currency" className="absolute inset-0 bg-card rounded shadow-sm border border-border/50" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                  )}
                  <span className="relative z-10">{curr}</span>
                </button>
              ))}
            </div>
          ) : (
            <button
              onClick={() => setShowProModal(true)}
              className="flex items-center gap-2 px-3 py-1 text-xs font-bold rounded-lg bg-secondary text-muted-foreground border border-border hover:bg-secondary/80 hover:text-foreground transition-all group"
            >
              {currency}
              <span className="flex items-center gap-1 text-[10px] uppercase bg-primary/10 text-primary px-1.5 py-0.5 rounded-sm">
                <Zap size={10} className="fill-primary" /> Pro
              </span>
            </button>
          )}
        </div>
      </div>

      <PremiumFeatureModal 
        isOpen={showProModal} 
        setIsOpen={setShowProModal} 
        featureName="Multi-Currency Dashboards" 
      />

      <div className={`space-y-6 transition-all duration-300 ${loading ? "opacity-50 pointer-events-none animate-pulse" : "opacity-100"}`}>
        {/* Top Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { 
            label: "Net P&L", tooltip: "Total realized profit or loss from all your trades.", 
            value: stats?.netProfit || 0, 
            currency: true, 
            color: (stats?.netProfit || 0) >= 0 ? "text-emerald-500" : "text-rose-500",
            chart: null
          },
          { 
            label: "Trade win %", tooltip: "Percentage of total trades that resulted in a profit.", 
            detail: `${stats?.totalTrades || 0} total`, 
            value: stats?.winRate || 0, 
            suffix: "%",
            chartType: "half-donut",
            chartData: [
              { value: Number(stats?.winRate || 0), color: "#10b981" },
              { value: 5, color: "#3b82f6" }, 
              { value: Math.max(0, 100 - Number(stats?.winRate || 0) - 5), color: "#f43f5e" }
            ],
            legend: [
              { label: Math.round((stats?.totalTrades || 0) * (stats?.winRate || 0) / 100), color: "text-emerald-500" },
              { label: 0, color: "text-blue-500" },
              { label: Math.round((stats?.totalTrades || 0) * (100 - (stats?.winRate || 0)) / 100), color: "text-rose-500" }
            ]
          },
          
          { 
            label: "Day win %", tooltip: "Percentage of trading days that ended in a net profit.", 
            value: 57.58, 
            suffix: "%",
            chartType: "half-donut",
            chartData: [
              { value: 57.58, color: "#10b981" },
              { value: 42.42, color: "#f43f5e" }
            ],
            legend: [
              { label: 19, color: "text-emerald-500" },
              { label: 2, color: "text-blue-500" },
              { label: 11, color: "text-rose-500" }
            ]
          },
          { 
            label: "Avg win/loss trade", tooltip: "Ratio of your average winning trade amount vs average losing trade amount.",
            value: avgWinLossRatio || 0,
            decimals: 2,
            suffix: "x",
            chart: null
          }
        ].map((stat: any, i) => (
          <motion.div key={i} variants={item}>
            <MagicCard className="p-4 bg-card flex flex-col justify-between h-full border border-border/50 rounded-xl relative group">
              <div className="flex justify-between items-start h-full">
                <div className="flex flex-col gap-2 h-full">
                  <div className="flex justify-between items-center w-full">
                      <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1 whitespace-nowrap">
                        {stat.label} <Tooltip content={stat.tooltip}><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={12} className="opacity-50 hover:opacity-100 transition-opacity" /></span></TooltipTrigger></Tooltip>
                      </span>
                      {stat.detail && (
                        <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground font-medium whitespace-nowrap ml-2">
                          {stat.detail}
                        </span>
                      )}
                    </div>
                  <div className={`text-2xl font-bold tracking-tight mt-auto ${stat.color || 'text-foreground'}`}>
                    {stat.currency && (currency === "USD" ? "$" : "\u20B9")}
                    <AnimatedCounter value={Number(stat.value)} decimals={stat.decimals || 0} />
                    {stat.suffix}
                  </div>
                </div>
                
                {stat.chartType === "half-donut" && (
                  <div className="w-[70px] flex flex-col items-center ml-2">
                    <div className="w-full h-[40px] relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stat.chartData}
                            cx="50%"
                            cy="100%"
                            startAngle={180}
                            endAngle={0}
                            innerRadius="75%"
                            outerRadius="100%"
                            dataKey="value"
                            stroke="none"
                            isAnimationActive={false}
                          >
                            {stat.chartData?.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {stat.legend && (
                      <div className="flex justify-between w-full mt-1 px-1">
                        {stat.legend.map((lg: any, idx: number) => (
                          <span key={idx} className={`text-[9px] font-bold ${lg.color}`}>{lg.label}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {stat.chartType === "full-donut" && (
                  <div className="w-[50px] h-[50px] ml-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stat.chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius="75%"
                          outerRadius="100%"
                          dataKey="value"
                          stroke="none"
                          isAnimationActive={false}
                        >
                          {stat.chartData?.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </MagicCard>
          </motion.div>
        ))}
      </div>

      
        {/* Additional Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Best Trade", tooltip: "The single most profitable trade in your journal.",
              value: bestTradeObj ? Number(bestTradeObj.realizedPnl) : 0,
              detail: bestTradeObj ? `${bestTradeObj.symbol} ${bestTradeObj.side}` : "-",
              link: bestTradeObj ? `/dashboard/journal?trade=${bestTradeObj.id}` : "#",
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Trade", tooltip: "The single largest loss recorded in your journal.",
              value: worstTradeObj ? Number(worstTradeObj.realizedPnl) : 0,
              detail: worstTradeObj ? `${worstTradeObj.symbol} ${worstTradeObj.side}` : "-",
              link: worstTradeObj ? `/dashboard/journal?trade=${worstTradeObj.id}` : "#",
              currency: true,
              color: "text-rose-500",
            },
            {
              label: "Best Day", tooltip: "The calendar day with the highest total net profit.",
              value: bestDayObj ? bestDayObj.pnl : 0,
              detail: bestDayObj ? bestDayObj.date : "-",
                link: bestDayObj ? `/dashboard/calendar?date=${bestDayObj.date}` : "/dashboard/calendar",
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Day", tooltip: "The calendar day with the largest total net loss.",
              value: worstDayObj ? worstDayObj.pnl : 0,
              detail: worstDayObj ? worstDayObj.date : "-",
                link: worstDayObj ? `/dashboard/calendar?date=${worstDayObj.date}` : "/dashboard/calendar",
              currency: true,
              color: "text-rose-500",
            }
          ].map((stat: any, i) => (
            <motion.div key={`additional-${i}`} variants={item}>
              <Link href={stat.link} className="block h-full">
                <MagicCard className="p-4 bg-card flex flex-col justify-between h-full border border-border/50 rounded-xl relative group hover:border-border transition-colors cursor-pointer">
                  <div className="flex justify-between items-start h-full">
                    <div className="flex flex-col gap-2 h-full w-full">
                      <div className="flex justify-between items-center w-full">
                        <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1 whitespace-nowrap">
                          {stat.label} <Tooltip content={stat.tooltip}><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={12} className="opacity-50 hover:opacity-100 transition-opacity" /></span></TooltipTrigger></Tooltip>
                        </span>
                        <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground font-medium max-w-[80px] truncate">
                          {stat.detail}
                        </span>
                      </div>
                      <div className={`text-2xl font-bold tracking-tight mt-auto flex items-center ${stat.color || 'text-foreground'}`}>
                        {stat.value < 0 ? "-" : (stat.value > 0 ? "+" : "")}
                        {stat.currency && (currency === "USD" ? "$" : "\u20B9")}
                        <span>{formatCompactNumber(Math.abs(stat.value), currency)}</span>
                        {stat.suffix}
                      </div>
                    </div>
                  </div>
                </MagicCard>
              </Link>
            </motion.div>
          ))}
        </div>
      {/* Main Charts Row: Restored Equity Chart and Trade Replay image */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={item} className="lg:col-span-2">
          <MagicCard className="p-6 h-[400px] flex flex-col bg-card border border-border/50 rounded-xl">
            <div className="flex items-center justify-between mb-6 z-20">
              <div>
                <h2 className="text-lg font-semibold text-foreground tracking-tight">
                  Cumulative Equity ({currency})
                </h2>
                <p className="text-xs text-muted-foreground mt-1 font-medium">
                  Realized returns strictly in {currency}
                </p>
              </div>
              <div className="flex bg-secondary p-1 rounded-lg border border-border relative">
                {["90D", "30D", "7D"].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf as any)}
                    className={`relative px-3 py-1 text-xs font-semibold rounded transition-colors ${timeframe === tf ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {timeframe === tf && (
                      <motion.div layoutId="dashboard-timeframe" className="absolute inset-0 bg-card rounded shadow-sm border border-border/50" transition={{ type: "spring", bounce: 0.2, duration: 0.6 }} />
                    )}
                    <span className="relative z-10">{tf}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72 w-full mt-4 relative z-10">
              <EquityChart timeframe={timeframe} trades={trades} currency={currency} />
            </div>
          </MagicCard>
        </motion.div>
        
                  <motion.div variants={item} className="lg:col-span-1">
            <MagicCard className="bg-card border border-border/50 rounded-xl h-[400px]">
              <div className="flex flex-col h-full p-6">
                <h3 className="text-sm font-semibold mb-2 text-foreground flex items-center gap-2">Profit Factor <Tooltip content="The ratio of your gross profit to your gross loss. A value > 1.0 means you are profitable."><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={14} className="text-muted-foreground hover:text-foreground transition-colors" /></span></TooltipTrigger></Tooltip></h3>
                <p className="text-xs text-muted-foreground mb-6">Gross Profit vs Gross Loss</p>
                
                <div className="flex-1 w-full flex flex-col justify-center items-center py-2 h-full relative z-10 overflow-hidden">
  <div className="w-[85%] relative flex items-center justify-center -mt-8 -mb-12">
    <Gauge 
  value={(Number(stats?.grossProfit || 0) / (Number(stats?.grossProfit || 0) + Math.abs(Number(stats?.grossLoss || 1)))) * 100} 
  centerValue={pfValue}
  defaultLabel="FACTOR"
  useGradient={false}
  activeFill="#10b981"
  inactiveFill="#f43f5e"
  inactiveFillOpacity={1}
  formatOptions={{ maximumFractionDigits: 2 }}
  totalNotches={100}
  spacing={0}
/>
  </div>
</div>
                
                <div className="flex justify-between w-full mt-6">
                   <div className="flex flex-col items-start">
                     <span className="text-[10px] text-muted-foreground font-semibold">Gross Profit</span>
                     <span className="text-base font-bold text-emerald-500">{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(Number(stats?.grossProfit || 0), currency)}</span>
                   </div>
                   <div className="flex flex-col items-end">
                     <span className="text-[10px] text-muted-foreground font-semibold">Gross Loss</span>
                     <span className="text-base font-bold text-rose-500">{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(Math.abs(Number(stats?.grossLoss || 0)), currency)}</span>
                   </div>
                </div>
              </div>
            </MagicCard>
          </motion.div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Behavioral Analysis Card (Last 10 Trades Diagnostics) */}
        <motion.div variants={item}>
          {(() => {
            const recent10Trades = [...trades]
              .sort((a, b) => new Date(b.closedAt || b.openedAt).getTime() - new Date(a.closedAt || a.openedAt).getTime())
              .slice(0, 10);

            const rCount = recent10Trades.length;
            const rWins = recent10Trades.filter((t) => Number(t.realizedPnl) > 0);
            const rLosses = recent10Trades.filter((t) => Number(t.realizedPnl) < 0);
            const rBrokePlan = recent10Trades.filter((t) => t.followedPlan === false);
            const rFollowedPlan = recent10Trades.filter((t) => t.followedPlan !== false);
            const rBrokePlanLosses = rLosses.filter((t) => t.followedPlan === false);

            const setupLosses: Record<string, number> = {};
            const emotionLosses: Record<string, number> = {};
            rLosses.forEach((t: any) => {
              const sName = t.setup?.name || t.setupLegacy || "Discretionary";
              setupLosses[sName] = (setupLosses[sName] || 0) + 1;
              if (t.emotion) emotionLosses[t.emotion] = (emotionLosses[t.emotion] || 0) + 1;
            });

            const dominantSetupLossEntry = Object.entries(setupLosses).sort((a: any, b: any) => b[1] - a[1])[0] as [string, number] | undefined;
            const dominantEmotionLossEntry = Object.entries(emotionLosses).sort((a: any, b: any) => b[1] - a[1])[0] as [string, number] | undefined;

            let bTitle = "Disciplined Baseline";
            let bDescription = "Clean rule execution across recent trades. No systemic behavioral leakage observed.";
            let bBadge = "Disciplined";
            let bMetricLabel = "Plan Adherence";
            let bMetricValue = rCount > 0 ? `${Math.round((rFollowedPlan.length / rCount) * 100)}% (${rFollowedPlan.length}/${rCount})` : "100%";
            let bSecondLabel = "Win Rate";
            let bSecondValue = rCount > 0 ? `${Math.round((rWins.length / rCount) * 100)}%` : "0%";

            if (rCount === 0) {
              bTitle = "Awaiting Session Trades";
              bDescription = "Log your recent trades to allow the behavioral engine to evaluate execution consistency and loss causes.";
              bBadge = "Standby";
              bMetricLabel = "Trades Logged";
              bMetricValue = "0 trades";
              bSecondLabel = "Status";
              bSecondValue = "Ready";
            } else if (rBrokePlanLosses.length >= 2) {
              const devLoss = rBrokePlanLosses.reduce((acc, t) => acc + Math.abs(Number(t.realizedPnl)), 0);
              bTitle = "Rule Deviation Drag";
              bDescription = `${rBrokePlanLosses.length} of your last ${rLosses.length} losses occurred when bypassing trading rules. Rule adherence is your primary curve driver.`;
              bBadge = "Discipline Leak";
              bMetricLabel = "Deviation Cost";
              bMetricValue = `-${currency === "USD" ? "$" : "\u20B9"}${formatNumberSystem(devLoss, currency)}`;
              bSecondLabel = "Bypassed Trades";
              bSecondValue = `${rBrokePlan.length}/${rCount} trades`;
            } else if (rLosses.length >= 2 && dominantEmotionLossEntry && dominantEmotionLossEntry[1] >= 2) {
              bTitle = `State Tilt: ${dominantEmotionLossEntry[0]}`;
              bDescription = `${dominantEmotionLossEntry[1]} recent losses clustered during '${dominantEmotionLossEntry[0]}' mindset. Emotional state is impairing trade judgment.`;
              bBadge = "Psychology Tilt";
              bMetricLabel = "Tilted Losses";
              bMetricValue = `${dominantEmotionLossEntry[1]} trades`;
              bSecondLabel = "Loss Impact";
              const tiltLoss = rLosses.filter((t) => t.emotion === dominantEmotionLossEntry[0]).reduce((acc, t) => acc + Math.abs(Number(t.realizedPnl)), 0);
              bSecondValue = `-${currency === "USD" ? "$" : "\u20B9"}${formatNumberSystem(tiltLoss, currency)}`;
            } else if (rLosses.length >= 2 && dominantSetupLossEntry && dominantSetupLossEntry[1] >= 2 && rBrokePlanLosses.length === 0) {
              bTitle = `Setup Degradation: ${dominantSetupLossEntry[0]}`;
              bDescription = `Rules were 100% followed, but ${dominantSetupLossEntry[1]} losses clustered on '${dominantSetupLossEntry[0]}'. Execution is disciplined; review entry criteria.`;
              bBadge = "Setup Decay";
              bMetricLabel = "Failed Attempts";
              bMetricValue = `${dominantSetupLossEntry[1]} losses`;
              bSecondLabel = "Adherence";
              bSecondValue = "100% Followed";
            } else if (rLosses.length > rWins.length) {
              bTitle = "Drawdown Pressure";
              bDescription = `${rLosses.length} of your last ${rCount} trades closed in red. Tighten risk parameters and verify entry confirmation before executing.`;
              bBadge = "Risk Advisory";
              bMetricLabel = "Recent Losses";
              bMetricValue = `${rLosses.length}/${rCount}`;
              bSecondLabel = "Win Rate";
              bSecondValue = `${Math.round((rWins.length / rCount) * 100)}%`;
            } else if (rWins.length >= 6) {
              bTitle = "High Execution Momentum";
              bDescription = `Operating with strong discipline: ${rWins.length} green trades in the last ${rCount}. Maintain position sizing patience and avoid overtrading.`;
              bBadge = "Edge Active";
              bMetricLabel = "Recent Win Rate";
              bMetricValue = `${Math.round((rWins.length / rCount) * 100)}%`;
              bSecondLabel = "Plan Adherence";
              bSecondValue = `${Math.round((rFollowedPlan.length / rCount) * 100)}%`;
            }

            return (
              <MagicCard className="p-6 h-[320px] flex flex-col bg-card border border-border/50 rounded-xl relative overflow-hidden group">
                <div className="flex items-center justify-between mb-3 z-10 w-full">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground tracking-tight">
                      Behavioral Analysis
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border">
                      Last {Math.min(10, rCount || 10)} Trades
                    </span>
                  </div>
                  
                  <span className="text-[10px] font-medium font-mono px-2 py-0.5 rounded-md bg-secondary text-foreground border border-border">
                    {bBadge}
                  </span>
                </div>

                <div className="flex-1 flex flex-col justify-between z-10 py-1">
                  {/* Core Diagnostic Finding */}
                  <div className="bg-secondary/40 border border-border/70 rounded-xl p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold text-foreground">
                      {bTitle}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {bDescription}
                    </p>
                  </div>

                  {/* Two Clean Quantitative Signals */}
                  <div className="grid grid-cols-2 gap-2 my-auto">
                    <div className="p-2.5 rounded-lg border border-border bg-card/70">
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-0.5">
                        {bMetricLabel}
                      </span>
                      <span className="text-xs font-mono font-bold text-foreground">
                        {bMetricValue}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg border border-border bg-card/70">
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block mb-0.5">
                        {bSecondLabel}
                      </span>
                      <span className="text-xs font-mono font-bold text-foreground">
                        {bSecondValue}
                      </span>
                    </div>
                  </div>

                  {/* Footer Link to Full Coach */}
                  <div className="pt-2 border-t border-border/50 flex justify-between items-center text-xs">
                    <span className="text-[10px] text-muted-foreground">Multi-sample pattern detection</span>
                    <Link 
                      href="/dashboard/ai-coach" 
                      className="text-[11px] font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
                    >
                      <span>Full Coach</span>
                      <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </MagicCard>
            );
          })()}
        </motion.div>

        {/* Net Daily P&L List */}
        <motion.div variants={item} className="lg:col-span-2">
          <MagicCard className="p-6 bg-card border border-border/50 rounded-xl h-[320px] flex flex-col group/card">
            <div className="flex items-center justify-between mb-4 border-b border-border/50 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">Net Daily P&L <Tooltip content="A summary of your daily net performance across all assets."><TooltipTrigger asChild><span className="cursor-help inline-flex"><Info size={14} className="text-muted-foreground hover:text-foreground transition-colors" /></span></TooltipTrigger></Tooltip></h3>
                <p className="text-xs text-muted-foreground mt-1">Your recent performance broken down by day</p>
              </div>
              <Link href="/dashboard/calendar" className="text-xs font-medium text-foreground bg-secondary hover:bg-secondary/80 border border-border px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors">View Calendar <CalendarIcon size={14} /></Link>
            </div>
            
            <div className="grid grid-cols-2 px-2 py-1 text-xs font-semibold text-muted-foreground border-b border-border/20 mb-2">
              <div>Date</div>
              <div className="text-right">Net Profit / Loss</div>
            </div>
            
                          <div className="flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar">
                {recentDailyPnl.length === 0 ? <div className="text-center text-sm text-muted-foreground py-12">No recent daily P&L data</div> :               <BlurGlideHover
                  className="flex flex-col gap-1"
                  itemClassName="relative rounded-lg"
                  items={recentDailyPnl.map((d: any, i: number) => ({...d, id: i}))}
                  renderItem={(day: any) => (
                    <Link href={`/dashboard/calendar?date=${day.date}`} className="block w-full h-full">
                      <div className="flex justify-between items-center p-3 rounded-lg border border-transparent transition-all duration-300 group sm:hover:bg-black/5 dark:sm:hover:bg-white/5">
                        <span className="text-sm text-muted-foreground sm:group-hover:text-foreground font-medium transition-colors">{day.date}</span>
                        <span className={`text-sm font-bold ${day.pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                          {day.pnl >= 0 ? "+" : ""}{currency === "USD" ? "$" : "\u20B9"}{formatNumberSystem(Math.abs(day.pnl), currency, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    </Link>
                  )}
                />}
              </div>
            </MagicCard>
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-6">
        <motion.div variants={item} className="h-[400px]">
          <MagicCard className="flex flex-col bg-card w-full h-full border border-border/50 rounded-xl">
            <div className="p-6 pb-4 border-b border-border/50 flex items-center justify-between z-20 bg-card">
              <div className="flex gap-4">
                <h3 className="text-sm font-semibold text-foreground border-b-2 border-emerald-500 pb-2">Recent trades</h3>
                <h3 className="text-sm font-semibold text-muted-foreground pb-2 hover:text-foreground cursor-pointer transition-colors">Open positions</h3>
              </div>
            </div>
            <div className="relative flex-1">
              <div className="grid grid-cols-4 px-6 py-2 border-b border-border/30 text-xs font-semibold text-muted-foreground">
                <div className="col-span-2">Symbol & Setup</div>
                <div>Close Date</div>
                <div className="text-right">Net P&L</div>
              </div>
              <ScrollArea className="w-full h-[300px]">
                <div className="px-6 py-2 flex flex-col">
                  {loading ? (
                    <div className="space-y-4 animate-pulse pt-2">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className="grid grid-cols-4 items-center py-3 border-b border-border/20">
                           <div className="col-span-2 flex items-center gap-3"><div className="w-8 h-8 bg-muted rounded-full"></div><div className="h-4 bg-muted w-24 rounded"></div></div>
                           <div className="h-4 bg-muted w-20 rounded"></div>
                           <div className="h-4 bg-muted w-16 rounded justify-self-end"></div>
                        </div>
                      ))}
                    </div>
                  ) : trades.length === 0 ? (
                    <div className="text-center text-sm text-muted-foreground py-8">No recent activity</div>
                  ) : (
                                        <BlurGlideHover
                      className="flex flex-col"
                      itemClassName="relative rounded-lg mb-1"
                      items={trades.slice(0, 10).map((t: any) => ({...t, id: t.id}))}
                      renderItem={(trade: any) => (
                        <Link href={`/dashboard/journal?trade=${trade.id}`} className="block w-full h-full">
                          <div className="grid grid-cols-4 items-center px-2 py-3 border border-transparent rounded-lg transition-all duration-300 group">
                            <div className="col-span-2 flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${trade.realizedPnl >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                                {trade.realizedPnl >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                              </div>
                              <div>
                                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                                  {trade.symbol}
                                  {trade.setup && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">{trade.setup}</span>}
                                </div>
                                <div className="text-xs text-muted-foreground mt-0.5 font-medium">{trade.side}</div>
                              </div>
                            </div>
                            <div className="text-xs text-muted-foreground font-medium">
                              {new Date(trade.closedAt || trade.openedAt).toLocaleDateString()}
                            </div>
                            <div className={`text-right text-sm font-bold ${trade.realizedPnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                              {trade.realizedPnl >= 0 ? "+" : "-"}
                              {currency === "USD" ? "$" : "\u20B9"}
                              {formatCompactNumber(Math.abs(trade.realizedPnl || 0), currency)}
                            </div>
                          </div>
                        </Link>
                      )}
                    />
                  )}
                </div>
              </ScrollArea>
            </div>
          </MagicCard>
        </motion.div>
      </div>
      </div>
    </motion.div>
  );
}








