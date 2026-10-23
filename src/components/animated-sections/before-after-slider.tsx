'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue } from 'framer-motion';
import { LayoutDashboard, Target, BookOpen, BarChart3, BrainCircuit, Plus } from 'lucide-react';

export function BeforeAfterSlider() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const x = useMotionValue(0);

  useEffect(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
      x.set(containerRef.current.offsetWidth / 2);
    }
    const handleResize = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [x]);

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-32 flex flex-col items-center">
      <div className="text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 text-foreground">The ultimate <span className="text-emerald-500">upgrade.</span></h2>
        <p className="text-lg text-muted-foreground">Stop fighting with broken formulas and scattered screenshots.</p>
      </div>
      
      <div className="w-full max-w-5xl bg-secondary rounded-[24px] border border-border p-2 shadow-sm">
        <div 
          ref={containerRef} 
          className="w-full h-[400px] md:h-[600px] relative rounded-[20px] overflow-hidden cursor-ew-resize border border-border bg-card shadow-sm"
        >
          {/* BEFORE (Messy Spreadsheet) */}
          <div className="absolute inset-0 bg-[#f9fafb] p-8 overflow-hidden select-none">
            <h3 className="text-xl font-bold text-gray-400 mb-6 font-mono tracking-tight">Q3_TRADING_LOG_FINAL_v2.xlsx</h3>
            <div className="w-full h-full border border-gray-200 bg-white flex flex-col shadow-sm rounded-lg overflow-hidden">
              {/* Spreadsheet Header */}
              <div className="flex bg-gray-100 border-b border-gray-200 font-bold text-[10px] text-gray-500 uppercase h-8 items-center">
                 <div className="w-12 border-r border-gray-200 h-full flex items-center justify-center">#</div>
                 <div className="w-24 border-r border-gray-200 h-full flex items-center px-2">DATE</div>
                 <div className="w-24 border-r border-gray-200 h-full flex items-center px-2">ASSET</div>
                 <div className="w-24 border-r border-gray-200 h-full flex items-center px-2">DIR</div>
                 <div className="w-24 border-r border-gray-200 h-full flex items-center px-2">ENTRY</div>
                 <div className="w-32 border-r border-gray-200 h-full flex items-center px-2">P&L</div>
                 <div className="flex-1 px-2 flex items-center">NOTES</div>
              </div>
              {/* Fake spreadsheet rows with diverse, realistic data */}
              {[
                { date: "2026-10-01", asset: "BANKNIFTY", dir: "LONG", entry: "51240", pnl: "+1,420.00", win: true, note: "Clean breakout retest, followed plan" },
                { date: "2026-10-02", asset: "NIFTY50", dir: "SHORT", entry: "24850", pnl: "-680.00", win: false, note: "Early exit, got scared by 5m wick" },
                { date: "2026-10-03", asset: "RELIANCE", dir: "LONG", entry: "2980", pnl: "+2,150.00", win: true, note: "Target 1 hit at resistance" },
                { date: "2026-10-06", asset: "TCS", dir: "LONG", entry: "4210", pnl: "-320.00", win: false, note: "SL hit, strict discipline maintained" },
                { date: "2026-10-07", asset: "HDFCBANK", dir: "SHORT", entry: "1675", pnl: "+1,890.00", win: true, note: "Gap down continuation setup" },
                { date: "2026-10-08", asset: "BANKNIFTY", dir: "LONG", entry: "51480", pnl: "-1,100.00", win: false, note: "FOMO chased the candle, mistake" },
                { date: "2026-10-09", asset: "INFY", dir: "SHORT", entry: "1890", pnl: "+3,240.00", win: true, note: "Post-earnings breakdown short" },
                { date: "2026-10-10", asset: "TATAMOTORS", dir: "LONG", entry: "965", pnl: "+850.00", win: true, note: "Daily EMA bounce, partial profit" },
                { date: "2026-10-13", asset: "NIFTY50", dir: "LONG", entry: "24920", pnl: "+1,760.00", win: true, note: "VWAP reclaim trade" },
                { date: "2026-10-14", asset: "ICICIBANK", dir: "SHORT", entry: "1245", pnl: "-450.00", win: false, note: "Choppy session, cut loss fast" },
                { date: "2026-10-15", asset: "SBIN", dir: "LONG", entry: "815", pnl: "+1,120.00", win: true, note: "Morning pullback entry confirmed" },
                { date: "2026-10-15", asset: "BANKNIFTY", dir: "SHORT", entry: "51120", pnl: "+2,480.00", win: true, note: "Double top breakdown executed" }
              ].map((row, i) => (
                <div key={i} className="flex border-b border-gray-100 h-10 w-[150%] md:w-full items-center text-xs font-mono text-gray-600">
                  <div className="w-12 border-r border-gray-100 bg-gray-50 h-full flex items-center justify-center text-gray-400">{i + 1}</div>
                  <div className="w-24 border-r border-gray-100 h-full flex items-center px-2">{row.date}</div>
                  <div className="w-24 border-r border-gray-100 h-full flex items-center px-2 font-bold text-gray-800">{row.asset}</div>
                  <div className={`w-24 border-r border-gray-100 h-full flex items-center px-2 font-semibold ${row.dir === 'LONG' ? 'text-blue-600' : 'text-purple-600'}`}>{row.dir}</div>
                  <div className="w-24 border-r border-gray-100 h-full flex items-center px-2">{row.entry}</div>
                  <div className={`w-32 border-r border-gray-100 h-full flex items-center px-2 font-bold ${row.win ? 'text-emerald-600' : 'text-red-500'}`}>{row.pnl}</div>
                  <div className="flex-1 px-2 flex items-center truncate opacity-70">{row.note}</div>
                </div>
              ))}
            </div>
          </div>
          
          {/* AFTER (Tradinglekha Dashboard Replica) */}
          <motion.div 
            className="absolute inset-0 bg-background overflow-hidden border-r-4 border-emerald-500 z-10 shadow-[8px_0_30px_rgba(0,0,0,0.15)]"
            style={{ width: x }}
          >
            <div style={{ width: containerWidth }} className="h-full absolute left-0 top-0 select-none flex">
                
                {/* Mini Sidebar */}
                <div className="w-[120px] md:w-[180px] h-full border-r border-border/50 bg-secondary/20 flex flex-col pt-6 pb-4">
                   <div className="flex items-center gap-2 px-4 mb-8">
                     <div className="w-6 h-6 bg-emerald-500 rounded-md flex shrink-0 items-center justify-center shadow-lg"><div className="w-3 h-3 bg-white rounded-sm" /></div>
                     <h3 className="hidden md:block font-bold text-foreground tracking-tight">Tradinglekha</h3>
                   </div>
                   <div className="flex flex-col gap-1 px-2">
                     <div className="w-full py-2 px-2 bg-emerald-500/10 text-emerald-600 rounded-md flex gap-2 items-center text-xs font-bold"><LayoutDashboard size={14} className="shrink-0"/> <span>Dashboard</span></div>
                     <div className="w-full py-2 px-2 text-muted-foreground rounded-md flex gap-2 items-center text-xs font-bold"><BookOpen size={14} className="shrink-0"/> <span>Journal</span></div>
                     <div className="w-full py-2 px-2 text-muted-foreground rounded-md flex gap-2 items-center text-xs font-bold"><BarChart3 size={14} className="shrink-0"/> <span>Analytics</span></div>
                     <div className="w-full py-2 px-2 text-muted-foreground rounded-md flex gap-2 items-center text-xs font-bold"><Target size={14} className="shrink-0"/> <span>Discipline</span></div>
                   </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col bg-background">
                    {/* Mini Header */}
                    <div className="h-12 border-b border-border/50 flex justify-between items-center px-4 md:px-6">
                        <div className="text-xs font-bold text-muted-foreground hidden sm:block">Dashboard Overview</div>
                        <div className="flex items-center gap-3 ml-auto">
                           <div className="w-6 h-6 bg-emerald-500 text-white rounded flex items-center justify-center"><Plus size={12}/></div>
                           <div className="w-6 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
                        </div>
                    </div>
                    {/* Content */}
                    <div className="p-4 md:p-6 flex-1 flex flex-col gap-4 overflow-hidden">
                         {/* Stats Row */}
                         <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                             <div className="bg-card border border-border/50 rounded-lg p-3 shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Net P&L</span>
                                <span className="text-lg font-black text-emerald-500">₹84,250</span>
                             </div>
                             <div className="bg-card border border-border/50 rounded-lg p-3 shadow-sm flex flex-col gap-1">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Win Rate</span>
                                <span className="text-lg font-black text-foreground">68.4%</span>
                             </div>
                             <div className="bg-card border border-border/50 rounded-lg p-3 shadow-sm flex flex-col gap-1 hidden md:flex">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Profit Factor</span>
                                <span className="text-lg font-black text-foreground">2.41</span>
                             </div>
                             <div className="bg-card border border-border/50 rounded-lg p-3 shadow-sm flex flex-col gap-1 hidden sm:flex">
                                <span className="text-[10px] uppercase text-muted-foreground font-bold">Avg Win/Loss</span>
                                <span className="text-lg font-black text-emerald-500">1.82</span>
                             </div>
                         </div>
                         
                         {/* Chart and Recent Trades */}
                         <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 min-h-0">
                             <div className="md:col-span-2 bg-card border border-border/50 rounded-lg p-4 shadow-sm flex flex-col relative overflow-hidden hidden sm:flex">
                                <div className="text-xs font-bold mb-4">Cumulative P&L</div>
                                {/* Simple SVG Chart representation */}
                                <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="w-full h-full text-emerald-500 opacity-20">
                                   <path d="M0 40 L 10 35 L 20 38 L 30 25 L 40 28 L 50 15 L 60 10 L 70 12 L 80 5 L 90 2 L 100 0 L 100 40 Z" fill="currentColor"/>
                                </svg>
                                <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute bottom-4 left-4 right-4 w-[calc(100%-2rem)] h-[calc(100%-3rem)] text-emerald-500">
                                   <polyline points="0,40 10,35 20,38 30,25 40,28 50,15 60,10 70,12 80,5 90,2 100,0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                             </div>
                             
                             <div className="bg-card border border-border/50 rounded-lg p-3 shadow-sm flex flex-col gap-2 overflow-hidden">
                                <div className="text-xs font-bold mb-1">Recent Trades</div>
                                {[
                                   { sym: 'NIFTY50', side: 'LONG', pnl: '+₹4,250' },
                                   { sym: 'BANKNIFTY', side: 'SHORT', pnl: '-₹1,120' },
                                   { sym: 'RELIANCE', side: 'LONG', pnl: '+₹3,890' },
                                   { sym: 'HDFCBANK', side: 'SHORT', pnl: '+₹1,450' }
                                ].map((trade, idx) => (
                                   <div key={idx} className="flex justify-between items-center text-[10px] md:text-xs py-1.5 border-b border-border/30 last:border-0">
                                      <div className="flex items-center gap-1.5">
                                         <span className={"w-1.5 h-1.5 rounded-full " + (trade.side === 'LONG' ? 'bg-emerald-500' : 'bg-rose-500')}/>
                                         <span className="font-bold">{trade.sym}</span>
                                      </div>
                                      <span className={"font-bold " + (trade.pnl.startsWith('+') ? 'text-emerald-500' : 'text-rose-500')}>{trade.pnl}</span>
                                   </div>
                                ))}
                             </div>
                         </div>
                    </div>
                </div>
            </div>
          </motion.div>
          
          {/* Draggable Handle */}{/* Draggable Handle */}
          <motion.div 
            className="absolute top-0 bottom-0 w-12 -ml-6 z-20 flex items-center justify-center cursor-grab active:cursor-grabbing"
            style={{ x }}
            drag="x"
            dragConstraints={containerRef}
            dragElastic={0}
            dragMomentum={false}
          >
            <div className="w-12 h-12 bg-white border-4 border-emerald-500 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center">
              <div className="flex gap-1">
                <div className="w-1 h-4 bg-emerald-500 rounded-full" />
                <div className="w-1 h-4 bg-emerald-500 rounded-full" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
