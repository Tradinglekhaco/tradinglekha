'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, ArrowUpRight, ShieldCheck, Zap } from 'lucide-react';

const mockCurveData = {
  '7D': [
    { date: 'Oct 24', equity: 132400, pnl: 4200, label: 'Breakout setup' },
    { date: 'Oct 25', equity: 135800, pnl: 3400, label: 'Trend follower' },
    { date: 'Oct 26', equity: 134900, pnl: -900, label: 'Controlled loss' },
    { date: 'Oct 27', equity: 139200, pnl: 4300, label: 'VWAP reclaim' },
    { date: 'Oct 28', equity: 142100, pnl: 2900, label: 'Target hit' },
    { date: 'Oct 29', equity: 145000, pnl: 2900, label: 'Breakout long' },
    { date: 'Oct 30', equity: 148250, pnl: 3250, label: 'Expiry play' },
  ],
  '30D': [
    { date: 'Oct 01', equity: 84000, pnl: 2100 },
    { date: 'Oct 04', equity: 89500, pnl: 5500 },
    { date: 'Oct 07', equity: 94200, pnl: 4700 },
    { date: 'Oct 10', equity: 92800, pnl: -1400 },
    { date: 'Oct 13', equity: 98600, pnl: 5800 },
    { date: 'Oct 16', equity: 106400, pnl: 7800 },
    { date: 'Oct 19', equity: 112100, pnl: 5700 },
    { date: 'Oct 22', equity: 119500, pnl: 7400 },
    { date: 'Oct 25', equity: 128300, pnl: 8800 },
    { date: 'Oct 28', equity: 139100, pnl: 10800 },
    { date: 'Oct 30', equity: 148250, pnl: 9150 },
  ],
  '90D': [
    { date: 'Aug 01', equity: 42000, pnl: 3200 },
    { date: 'Aug 15', equity: 56000, pnl: 14000 },
    { date: 'Sep 01', equity: 71500, pnl: 15500 },
    { date: 'Sep 15', equity: 88000, pnl: 16500 },
    { date: 'Oct 01', equity: 104500, pnl: 16500 },
    { date: 'Oct 15', equity: 126000, pnl: 21500 },
    { date: 'Oct 30', equity: 148250, pnl: 22250 },
  ],
};

export function EquityCurveDraw() {
  const [mounted, setMounted] = useState(false);
  const [timeframe, setTimeframe] = useState<'7D' | '30D' | '90D'>('30D');
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-80px' });

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeData = useMemo(() => mockCurveData[timeframe], [timeframe]);
  const currentPnl = activeData[activeData.length - 1]?.equity ?? 148250;

  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString('en-IN')}`;
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-28 relative z-20">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 items-center">
        {/* Left Column: Context & Value Proposition */}
        <div className="w-full lg:w-5/12 flex flex-col gap-6">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.15]">
            Your edge, <span className="text-emerald-500">quantified.</span>
          </h2>

          <p className="text-muted-foreground text-sm sm:text-base md:text-lg leading-relaxed">
            Watch your actual cumulative equity curve expand as our discipline engine eliminates emotional revenge trades and keeps you focused strictly on high-probability setups.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block mb-1">
                Profit Factor
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-foreground">2.42</span>
                <span className="text-xs text-emerald-500 font-bold flex items-center">
                  <ArrowUpRight className="w-3 h-3" /> Top 5%
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
              <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider block mb-1">
                Max Drawdown
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-foreground">-3.8%</span>
                <span className="text-xs text-emerald-500 font-bold">Protected</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Calculates true net PnL after Indian STT, exchange fees & brokerages.</span>
          </div>
        </div>

        {/* Right Column: Actual Cumulative Equity Chart Card */}
        <div className="w-full lg:w-7/12" ref={containerRef}>
          <div className="rounded-[2rem] border border-black/10 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl p-4 md:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] flex flex-col gap-6">
            
            {/* Header: Stat + Timeframe Pills */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/5 dark:border-white/5 pb-5">
              <div>
                <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <span>Cumulative Net Equity</span>
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl md:text-4xl font-black text-emerald-500 tracking-tight">
                    {formatCurrency(currentPnl)}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    +18.4% Net ROI
                  </span>
                </div>
              </div>

              {/* Timeframe Selector */}
              <div className="flex items-center bg-black/5 dark:bg-white/5 p-1 rounded-xl border border-black/5 dark:border-white/5 text-xs font-bold">
                {(['7D', '30D', '90D'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      timeframe === tf
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="w-full h-[280px] md:h-[340px] min-w-0 relative">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={activeData} margin={{ top: 12, right: 12, left: -5, bottom: 24 }}>
                    <defs>
                      <linearGradient id="equityGradientLanding" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.06} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: '#888888' }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                      minTickGap={16}
                      height={24}
                      dy={4}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#888888' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(18, 18, 23, 0.95)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#ffffff',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                      }}
                      labelStyle={{ color: '#9ca3af', fontWeight: 600, marginBottom: 4 }}
                      formatter={(value: any) => [
                        `₹${Number(value).toLocaleString('en-IN')}`,
                        'Cumulative Equity',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="equity"
                      stroke="#10b981"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#equityGradientLanding)"
                      isAnimationActive={true}
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full" />
              )}
            </div>

            {/* Bottom Insight Footer */}
            <div className="flex flex-wrap items-center justify-between text-xs text-muted-foreground border-t border-black/5 dark:border-white/5 pt-4 gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Steady upward slope reflects disciplined R-multiple execution</span>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">Zero formula errors • Real-time update</span>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
