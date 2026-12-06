'use client';

import { Suspense, useMemo } from 'react';
import { CalendarClient } from '@/app/dashboard/calendar/calendar-client';

function buildCurrentMonthDemoTrades() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const samples: Array<{
    dayOffset: number;
    time: string;
    symbol: string;
    side: 'LONG' | 'SHORT';
    pnl: number;
  }> = [
    { dayOffset: 1, time: '09:40', symbol: 'NQ1!', side: 'LONG', pnl: 640 },
    { dayOffset: 1, time: '11:15', symbol: 'XAUUSD', side: 'LONG', pnl: 280 },
    { dayOffset: 2, time: '09:35', symbol: 'NIFTY', side: 'LONG', pnl: 420 },
    { dayOffset: 3, time: '10:10', symbol: 'NQ1!', side: 'SHORT', pnl: -185 },
    { dayOffset: 4, time: '09:50', symbol: 'XAUUSD', side: 'LONG', pnl: 890 },
    { dayOffset: 6, time: '09:38', symbol: 'ES1!', side: 'LONG', pnl: 510 },
    { dayOffset: 7, time: '09:32', symbol: 'NQ1!', side: 'LONG', pnl: 680 },
    { dayOffset: 7, time: '11:04', symbol: 'XAUUSD', side: 'LONG', pnl: 440 },
    { dayOffset: 8, time: '10:25', symbol: 'NIFTY', side: 'LONG', pnl: 340 },
    { dayOffset: 9, time: '09:48', symbol: 'NQ1!', side: 'LONG', pnl: -240 },
    { dayOffset: 10, time: '09:40', symbol: 'XAUUSD', side: 'LONG', pnl: 760 },
    { dayOffset: 13, time: '10:12', symbol: 'EURUSD', side: 'SHORT', pnl: 480 },
    { dayOffset: 14, time: '11:30', symbol: 'NQ1!', side: 'LONG', pnl: -150 },
    { dayOffset: 15, time: '09:35', symbol: 'NQ1!', side: 'LONG', pnl: 930 },
    { dayOffset: 16, time: '09:55', symbol: 'ES1!', side: 'LONG', pnl: 615 },
    { dayOffset: 17, time: '10:40', symbol: 'NIFTY', side: 'LONG', pnl: 440 },
    { dayOffset: 20, time: '09:33', symbol: 'NQ1!', side: 'LONG', pnl: 720 },
    { dayOffset: 21, time: '10:08', symbol: 'ES1!', side: 'LONG', pnl: 390 },
    { dayOffset: 22, time: '11:20', symbol: 'NQ1!', side: 'SHORT', pnl: -190 },
    { dayOffset: 23, time: '09:45', symbol: 'XAUUSD', side: 'LONG', pnl: 540 },
  ];

  const daysInMonth = new Date(y, m + 1, 0).getDate();
  return samples
    .filter((s) => s.dayOffset <= daysInMonth)
    .map((s, idx) => {
      const [hh, mm] = s.time.split(':').map(Number);
      const dt = new Date(y, m, s.dayOffset, hh, mm, 0);
      const iso = dt.toISOString();
      return {
        id: `demo-cal-${idx}`,
        symbol: s.symbol,
        side: s.side,
        realizedPnl: s.pnl,
        originalPnl: s.pnl,
        currency: 'USD',
        originalCurrency: 'USD',
        openedAt: iso,
        closedAt: iso,
        entryTime: iso,
        status: 'CLOSED',
        accountId: 'profile_1',
        accountCategory: 'profile_1',
        accountName: '50K Funded Prop',
        followedPlan: s.pnl > 0,
      };
    });
}

export function CalendarHeatmapReveal() {
  const demoTrades = useMemo(() => buildCurrentMonthDemoTrades(), []);

  return (
    <section className="w-full max-w-[1280px] mx-auto px-3 sm:px-6 py-12 md:py-24">
      <div className="flex flex-col items-center">
        <div className="text-center mb-6 sm:mb-10">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 sm:mb-4 text-foreground">
            Consistency <span className="text-emerald-500">Visualized.</span>
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-xl mx-auto">
            Hover or click any session on the live Trading Calendar to inspect daily P&amp;L, intraday equity curve, and individual trades.
          </p>
        </div>

        <div className="w-full">
          <Suspense
            fallback={
              <div className="w-full h-[460px] rounded-2xl border border-border bg-card animate-pulse" />
            }
          >
            <CalendarClient
              demoMode={true}
              trades={demoTrades}
              initialAccounts={[{ id: 'profile_1', name: '50K Funded Prop' }]}
            />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
