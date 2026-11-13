'use client';

import { useState, useRef, useCallback } from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  BarChart3, 
  Target, 
  Camera, 
  Plus, 
  Image as ImageIcon 
} from 'lucide-react';

export function BeforeAfterSlider() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sliderPos, setSliderPos] = useState(52); // percentage 0 to 100
  const isDragging = useRef(false);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pos = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(5, Math.min(95, pos)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    updatePosition(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    updatePosition(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDragging.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}
  };

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-12 md:py-28 flex flex-col items-center relative z-20">
      <div className="text-center mb-8 sm:mb-14 max-w-2xl">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 sm:mb-4 text-foreground">
          The ultimate <span className="text-emerald-500">upgrade.</span>
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">
          Drag the slider to compare broken spreadsheet formulas with Tradinglekha's automated, high-fidelity trader journal.
        </p>
      </div>

      <div className="w-full bg-black/[0.03] dark:bg-white/[0.02] rounded-2xl sm:rounded-[2.5rem] border border-black/10 dark:border-white/10 p-1.5 sm:p-2 md:p-3 shadow-xl">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-[440px] sm:h-[520px] md:h-[640px] relative rounded-xl sm:rounded-[2rem] overflow-hidden border border-black/10 dark:border-white/10 bg-card shadow-inner select-none"
          style={{ touchAction: 'pan-y' }}
        >
          {/* ================= BEFORE (Messy Excel Spreadsheet) ================= */}
          <div className="absolute inset-0 bg-[#f9fafb] text-gray-800 p-3 sm:p-4 md:p-8 overflow-hidden select-none">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] sm:text-xs font-bold">
                  .XLSX
                </span>
                <h3 className="text-xs sm:text-sm md:text-base font-bold text-gray-600 font-mono tracking-tight truncate max-w-[180px] sm:max-w-none">
                  Q4_F&O_JOURNAL_V3_FINAL.xlsx
                </h3>
              </div>
              <span className="text-[10px] sm:text-[11px] text-rose-500 font-mono bg-rose-50 px-2 py-1 rounded border border-rose-200 shrink-0">
                #REF! Cell G14
              </span>
            </div>

            <div className="w-full h-full border border-gray-200 bg-white flex flex-col shadow-sm rounded-xl overflow-hidden font-mono text-[11px]">
              {/* Spreadsheet Column Headers */}
              <div className="flex bg-gray-100 border-b border-gray-200 font-bold text-[10px] text-gray-500 uppercase h-8 items-center shrink-0">
                <div className="w-8 sm:w-10 border-r border-gray-200 h-full flex items-center justify-center bg-gray-200 text-gray-600 shrink-0">
                  #
                </div>
                <div className="w-20 sm:w-24 border-r border-gray-200 h-full flex items-center px-2 shrink-0">DATE</div>
                <div className="w-24 sm:w-28 border-r border-gray-200 h-full flex items-center px-2 shrink-0">SYMBOL</div>
                <div className="w-16 sm:w-20 border-r border-gray-200 h-full flex items-center px-2 shrink-0">TYPE</div>
                <div className="w-16 sm:w-20 border-r border-gray-200 h-full flex items-center px-2 shrink-0">ENTRY</div>
                <div className="w-16 sm:w-20 border-r border-gray-200 h-full flex items-center px-2 shrink-0">EXIT</div>
                <div className="w-24 sm:w-28 border-r border-gray-200 h-full flex items-center px-2 shrink-0">GROSS P&L</div>
                <div className="w-24 sm:w-28 border-r border-gray-200 h-full flex items-center px-2 text-rose-600 shrink-0">
                  FEES / STT?
                </div>
                <div className="flex-1 px-2 flex items-center min-w-[120px]">MANUAL NOTES</div>
              </div>

              {/* Rows */}
              {[
                { date: '2026-10-24', sym: 'NIFTY50', type: 'LONG', in: '24,850', out: '24,970', pnl: '+18,000.00', tax: '??', win: true, note: 'Breakout clean, but forgot to log brokerage charges' },
                { date: '2026-10-25', sym: 'BANKNIFTY', type: 'SHORT', in: '51,200', out: '51,050', pnl: '+9,000.00', tax: '??', win: true, note: 'Exited early out of fear, missed 200 pts move' },
                { date: '2026-10-26', sym: 'RELIANCE', type: 'LONG', in: '2,980', out: '3,015', pnl: '+3,500.00', tax: '??', win: true, note: 'Target 1 hit at resistance line' },
                { date: '2026-10-27', sym: 'TCS', type: 'SHORT', in: '4,210', out: '4,235', pnl: '-1,250.00', tax: '??', win: false, note: 'Strict stop loss honored. Need to review entry' },
                { date: '2026-10-28', sym: 'BANKNIFTY', type: 'LONG', in: '51,480', out: '51,100', pnl: '-9,500.00', tax: '??', win: false, note: '#VALUE! Revenge trade after 2:00 PM' },
                { date: '2026-10-29', sym: 'HDFCBANK', type: 'LONG', in: '1,675', out: '1,698', pnl: '+1,840.00', tax: '??', win: true, note: 'Gap fill completed, clean risk management' },
                { date: '2026-10-30', sym: 'NIFTY50', type: 'SHORT', in: '24,940', out: '24,880', pnl: '+4,500.00', tax: '??', win: true, note: 'Reversal setup at morning high VWAP' },
                { date: '2026-10-30', sym: 'TATAMOTORS', type: 'LONG', in: '965', out: '978', pnl: '+2,600.00', tax: '??', win: true, note: 'Daily EMA bounce continuation' },
              ].map((row, i) => (
                <div
                  key={i}
                  className="flex border-b border-gray-100 h-9 w-full items-center text-[10px] sm:text-[11px] text-gray-700 hover:bg-gray-50 shrink-0"
                >
                  <div className="w-8 sm:w-10 border-r border-gray-200 bg-gray-50 h-full flex items-center justify-center text-gray-400 font-bold shrink-0">
                    {i + 1}
                  </div>
                  <div className="w-20 sm:w-24 border-r border-gray-100 h-full flex items-center px-2 text-gray-500 shrink-0">
                    {row.date}
                  </div>
                  <div className="w-24 sm:w-28 border-r border-gray-100 h-full flex items-center px-2 font-bold text-gray-900 shrink-0">
                    {row.sym}
                  </div>
                  <div
                    className={`w-16 sm:w-20 border-r border-gray-100 h-full flex items-center px-2 font-bold shrink-0 ${
                      row.type === 'LONG' ? 'text-blue-600' : 'text-purple-600'
                    }`}
                  >
                    {row.type}
                  </div>
                  <div className="w-16 sm:w-20 border-r border-gray-100 h-full flex items-center px-2 text-gray-600 shrink-0">
                    {row.in}
                  </div>
                  <div className="w-16 sm:w-20 border-r border-gray-100 h-full flex items-center px-2 text-gray-600 shrink-0">
                    {row.out}
                  </div>
                  <div
                    className={`w-24 sm:w-28 border-r border-gray-100 h-full flex items-center px-2 font-black shrink-0 ${
                      row.win ? 'text-emerald-600' : 'text-rose-600 bg-rose-50'
                    }`}
                  >
                    {row.pnl}
                  </div>
                  <div className="w-24 sm:w-28 border-r border-gray-100 h-full flex items-center px-2 text-gray-400 italic shrink-0">
                    {row.tax}
                  </div>
                  <div className="flex-1 px-2 flex items-center truncate text-gray-500 min-w-[120px]">
                    {row.note}
                  </div>
                </div>
              ))}

              <div className="mt-auto bg-amber-50 border-t border-amber-200 p-2.5 sm:p-3 text-amber-800 text-[10px] sm:text-[11px] flex items-center justify-between shrink-0">
                <span>⚠️ Note: Missing brokerage, STT & slippage. Net profits overestimated by ~34%.</span>
                <span className="font-bold underline cursor-pointer hidden sm:inline">Re-calculate</span>
              </div>
            </div>
          </div>

          {/* ================= AFTER (Real TradingLekha Dashboard) with GPU clip-path ================= */}
          <div
            className="absolute inset-0 bg-[#FDFCF8] dark:bg-[#09090B] overflow-hidden z-10 border-r-2 sm:border-r-4 border-emerald-500 shadow-[10px_0_35px_rgba(0,0,0,0.25)] select-none pointer-events-none"
            style={{
              clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
              willChange: 'clip-path',
            }}
          >
            <div className="w-full h-full flex">
              
              {/* --- Dashboard Left Sidebar --- */}
              <div className="w-[120px] sm:w-[160px] md:w-[210px] h-full border-r border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl flex flex-col pt-4 sm:pt-5 pb-4 shrink-0">
                <div className="px-3 sm:px-4 mb-4 sm:mb-6 flex items-center gap-2">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-black text-xs shadow-md">
                    TL
                  </div>
                  <span className="font-bold text-xs sm:text-sm tracking-tight text-foreground truncate">
                    Tradinglekha
                  </span>
                </div>

                <div className="flex flex-col gap-1 px-2">
                  {[
                    { label: 'Overview', icon: LayoutDashboard, active: true },
                    { label: 'Journal', icon: BookOpen, active: false },
                    { label: 'Analytics', icon: BarChart3, active: false },
                    { label: 'Discipline', icon: Target, active: false },
                    { label: 'Screenshots', icon: Camera, active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-xl flex items-center gap-2 sm:gap-2.5 text-xs font-bold transition-all ${
                          item.active
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Icon size={14} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto px-2.5 pt-3 border-t border-black/5 dark:border-white/5">
                  <div className="p-1.5 sm:p-2 rounded-xl bg-black/5 dark:bg-white/5 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <div className="truncate text-[10px]">
                      <span className="font-bold text-foreground block truncate">Main Account</span>
                      <span className="text-muted-foreground truncate block">F&O Trading</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* --- Dashboard Main Content Area --- */}
              <div className="flex-1 flex flex-col bg-[#FDFCF8] dark:bg-[#09090B] overflow-hidden">
                
                {/* Topbar Header */}
                <div className="h-10 sm:h-12 border-b border-black/5 dark:border-white/10 flex items-center justify-between px-3 sm:px-6 bg-white/40 dark:bg-zinc-950/40 backdrop-blur-md shrink-0">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="text-xs font-bold text-foreground">Dashboard</span>
                    <span className="text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Live Sync
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="hidden sm:flex items-center bg-black/5 dark:bg-white/5 p-0.5 rounded-lg text-[10px] font-bold">
                      <span className="px-2 py-0.5 rounded bg-emerald-500 text-white">30D</span>
                    </div>
                    <div className="px-2.5 py-1 bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs">
                      <Plus size={11} />
                      <span className="hidden sm:inline">Log Trade</span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Body */}
                <div className="p-2.5 sm:p-4 md:p-5 flex-1 flex flex-col gap-2.5 sm:gap-3.5 overflow-hidden">
                  
                  {/* Real Metric Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <div className="bg-card border border-black/5 dark:border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xs">
                      <span className="text-[9px] sm:text-[10px] uppercase text-muted-foreground font-bold tracking-wider block">
                        Net P&L
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-sm sm:text-base md:text-lg font-black text-emerald-500">
                          +₹1,42,850
                        </span>
                      </div>
                    </div>

                    <div className="bg-card border border-black/5 dark:border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xs">
                      <span className="text-[9px] sm:text-[10px] uppercase text-muted-foreground font-bold tracking-wider block">
                        Win Rate
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-sm sm:text-base md:text-lg font-black text-foreground">
                          68.4%
                        </span>
                      </div>
                    </div>

                    <div className="bg-card border border-black/5 dark:border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xs hidden sm:block">
                      <span className="text-[9px] sm:text-[10px] uppercase text-muted-foreground font-bold tracking-wider block">
                        Profit Factor
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-sm sm:text-base md:text-lg font-black text-foreground">
                          2.48
                        </span>
                      </div>
                    </div>

                    <div className="bg-card border border-black/5 dark:border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 shadow-xs">
                      <span className="text-[9px] sm:text-[10px] uppercase text-muted-foreground font-bold tracking-wider block">
                        Discipline
                      </span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-sm sm:text-base md:text-lg font-black text-emerald-500">
                          92%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Real Trades Table */}
                  <div className="bg-card border border-black/5 dark:border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 flex-1 flex flex-col overflow-hidden shadow-xs">
                    <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-black/5 dark:border-white/5">
                      <span className="text-[11px] sm:text-xs font-bold text-foreground">Verified Journal Trades</span>
                      <span className="text-[9px] text-muted-foreground">Auto STT & charges</span>
                    </div>

                    <div className="flex-1 flex flex-col gap-1 overflow-hidden font-sans">
                      {[
                        { sym: 'NIFTY50', setup: 'Breakout Retest', side: 'BUY', qty: 150, pnl: '+₹18,000.00', win: true },
                        { sym: 'BANKNIFTY', setup: 'Double Top Short', side: 'SELL', qty: 60, pnl: '+₹9,000.00', win: true },
                        { sym: 'RELIANCE', setup: 'VWAP Reclaim', side: 'BUY', qty: 100, pnl: '+₹3,500.00', win: true },
                        { sym: 'TCS', setup: 'Stop Loss Hit', side: 'SELL', qty: 50, pnl: '-₹1,250.00', win: false },
                        { sym: 'HDFCBANK', setup: 'Gap Fill Entry', side: 'BUY', qty: 80, pnl: '+₹1,840.00', win: true },
                        { sym: 'TATAMOTORS', setup: 'Daily EMA Bounce', side: 'BUY', qty: 120, pnl: '+₹2,600.00', win: true },
                      ].map((t, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between py-1 px-1.5 rounded-lg hover:bg-black/[0.02] dark:hover:bg-white/[0.03] text-[11px] transition-colors"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                t.side === 'BUY' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            <span className="font-bold text-foreground">{t.sym}</span>
                            <span className="text-[9px] text-muted-foreground bg-black/5 dark:bg-white/5 px-1 py-0.2 rounded hidden sm:inline">
                              {typeof t.setup === "object" && t.setup !== null ? (t.setup as any).name : t.setup}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`font-black font-mono text-[11px] ${
                                t.win ? 'text-emerald-500' : 'text-rose-500'
                              }`}
                            >
                              {t.pnl}
                            </span>
                            <ImageIcon size={11} className="text-zinc-400 hidden sm:inline" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>

          {/* ================= Draggable Center Handle (Zero layout jitter) ================= */}
          <div
            className="absolute top-0 bottom-0 w-10 -ml-5 z-20 flex items-center justify-center cursor-ew-resize select-none pointer-events-auto"
            style={{ 
              left: `${sliderPos}%`,
              touchAction: 'none'
            }}
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white dark:bg-zinc-900 border-2 sm:border-4 border-emerald-500 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center transition-transform hover:scale-110 active:scale-95">
              <div className="flex gap-1">
                <div className="w-0.5 sm:w-1 h-3 sm:h-3.5 bg-emerald-500 rounded-full" />
                <div className="w-0.5 sm:w-1 h-3 sm:h-3.5 bg-emerald-500 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
