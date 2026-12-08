"use client";

import { useMemo, useState, useEffect } from 'react';
import { formatNumberSystem, formatCompactNumber } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { ClientOnly } from '@/components/ui/client-only';

export type EquityTimeframe = "7D" | "30D" | "90D" | "1Y" | "2Y" | "ALL";

export function EquityChart({ timeframe = '90D', trades = [], currency = 'USD' }: { timeframe?: EquityTimeframe, trades?: any[], currency?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const chartData = useMemo(() => {
    if (!trades || trades.length === 0) return [];

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const msPerDay = 1000 * 60 * 60 * 24;

    // Ensure end date covers any trade with today's timestamp or timezone-shifted future date
    let endDate = new Date(now.getTime());
    trades.forEach((t) => {
      const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt || now);
      if (!isNaN(d.getTime())) {
        const dayOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        if (dayOnly > endDate) {
          endDate = dayOnly;
        }
      }
    });
    
    let daysLimit: number | null = 90;
    if (timeframe === "7D") daysLimit = 7;
    else if (timeframe === "30D") daysLimit = 30;
    else if (timeframe === "90D") daysLimit = 90;
    else if (timeframe === "1Y") daysLimit = 365;
    else if (timeframe === "2Y") daysLimit = 730;
    else if (timeframe === "ALL") daysLimit = null;

    let cutoffDate: Date;
    if (daysLimit !== null) {
      cutoffDate = new Date(endDate.getTime() - (daysLimit - 1) * msPerDay);
    } else {
      // Find earliest trade date
      let earliest = endDate.getTime();
      trades.forEach((t) => {
        const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt || endDate);
        if (!isNaN(d.getTime()) && d.getTime() < earliest) {
          earliest = d.getTime();
        }
      });
      cutoffDate = new Date(earliest);
      cutoffDate.setHours(0, 0, 0, 0);
      daysLimit = Math.max(7, Math.ceil((endDate.getTime() - cutoffDate.getTime()) / msPerDay) + 1);
    }

    const tradesInRange = trades.filter((t) => {
      const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt);
      return !isNaN(d.getTime()) && d >= cutoffDate;
    });

    const dailyPnL: Record<string, number> = {};
    tradesInRange.forEach((t) => {
      const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!dailyPnL[key]) dailyPnL[key] = 0;
      dailyPnL[key] += Number(t.realizedPnl ?? t.netPnl ?? t.pnl ?? 0);
    });

    // Determine sampling step to prevent oversized chart payloads
    let step = 1;
    if (daysLimit > 365) step = 7;
    else if (daysLimit > 180) step = 4;
    else if (daysLimit > 90) step = 2;

    let cumulative = 0;
    const result: { date: string; equity: number }[] = [];

    // Prior baseline equity from older trades before cutoff
    let preCutoffCumulative = 0;
    if (timeframe !== "ALL") {
      trades.forEach((t) => {
        const d = new Date(t.closedAt || t.openedAt || t.entryTime || t.createdAt);
        if (!isNaN(d.getTime()) && d < cutoffDate) {
          preCutoffCumulative += Number(t.realizedPnl ?? t.netPnl ?? t.pnl ?? 0);
        }
      });
    }

    cumulative = preCutoffCumulative;

    for (let i = daysLimit - 1; i >= 0; i--) {
      const d = new Date(endDate.getTime() - i * msPerDay);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const pnl = dailyPnL[key] || 0;
      cumulative += pnl;

      if (i % step === 0 || i === 0) {
        const displayDate = daysLimit > 365
          ? d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
          : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

        result.push({
          date: displayDate,
          equity: Math.round(cumulative * 100) / 100,
        });
      }
    }

    return result;
  }, [timeframe, trades]);

  if (!mounted) {
    return <div className="w-full h-full min-h-[200px]" />;
  }

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-full min-h-[200px] w-full text-sm text-muted-foreground font-medium border border-dashed border-border rounded-xl">Not enough trade data to display chart</div>;
  }

  const formatDollar = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : '$';
    const sign = val < 0 ? '-' : '';
    return `${sign}${symbol}${formatCompactNumber(Math.abs(val), currency)}`;
  };

  const lastEquity = chartData[chartData.length - 1]?.equity ?? 0;
  const lineColor = lastEquity >= 0 ? "#10b981" : "#f43f5e";
  const gradientId = "equityGradient";

  return (
    <div className="w-full h-full min-w-0">
      <ClientOnly fallback={<div className="w-full h-full" />}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
        <AreaChart
          data={chartData}
          margin={{ top: 12, right: 12, left: 2, bottom: 26 }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={lineColor} stopOpacity={0.2} />
              <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.06} />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 10, fill: '#888888' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={20}
            height={26}
            dy={6}
          />
          <YAxis 
            tick={{ fontSize: 10, fill: '#888888' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatDollar}
            width={56}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: '13px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
            labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600, marginBottom: 4 }}
            formatter={(value: any) => {
              const sign = value < 0 ? '-' : '';
              const symbol = currency === 'INR' ? '₹' : '$';
              return [`${sign}${symbol}${formatNumberSystem(Math.abs(value), currency)}`, 'Cumulative P&L'];
            }}
          />
          <Area 
            type="monotone" 
            dataKey="equity" 
            stroke={lineColor} 
            strokeWidth={2} 
            fill={`url(#${gradientId})`}
            isAnimationActive={true}
            animationDuration={650}
            animationEasing="ease-out"
            dot={(props: any) => {
              const { cx, cy, index } = props;
              if (typeof cx !== "number" || typeof cy !== "number" || chartData.length === 0) return null;
              if (index !== chartData.length - 1) return null;
              return (
                <g key={`last-point-${index}`}>
                  <circle cx={cx} cy={cy} r={6} fill={lineColor} opacity={0.35}>
                    <animate attributeName="r" values="4;12;4" dur="1.8s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.65;0;0.65" dur="1.8s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={cx} cy={cy} r={4} fill={lineColor} stroke="hsl(var(--card))" strokeWidth={2} />
                </g>
              );
            }}
            activeDot={{ r: 4, strokeWidth: 2, fill: 'hsl(var(--card))' }}
          />
        </AreaChart>
      </ResponsiveContainer>
      </ClientOnly>
    </div>
  );
}

