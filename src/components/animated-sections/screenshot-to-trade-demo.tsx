'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';

export function ScreenshotToTradeDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    
    const timers = [
      setTimeout(() => setStep(1), 1000), 
      setTimeout(() => setStep(2), 2500), 
      setTimeout(() => setStep(3), 4000), 
      setTimeout(() => setStep(4), 5500), 
    ];
    
    return () => timers.forEach(clearTimeout);
  }, [isInView]);

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-32 flex flex-col items-center">
      <div className="text-center max-w-2xl mb-8 sm:mb-16">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3 sm:mb-4 text-foreground">From screenshot <span className="text-emerald-500">to insights.</span></h2>
        <p className="text-sm sm:text-base md:text-lg text-muted-foreground">No broker API? No problem. Just drop a screenshot of your execution platform and watch our AI instantly log your trade and update your edge profile.</p>
      </div>
      
      <div className="w-full max-w-5xl bg-secondary rounded-2xl sm:rounded-[24px] border border-border p-1.5 sm:p-2 shadow-sm">
        <div ref={containerRef} className="w-full h-auto min-h-[500px] md:h-[600px] bg-card border border-border rounded-xl sm:rounded-[20px] p-4 sm:p-6 flex flex-col md:flex-row gap-6 md:gap-8 shadow-sm overflow-hidden relative">
          
          {/* Left Side: The Chart Image */}
          <div className="w-full md:w-1/2 h-[260px] sm:h-[300px] md:h-full bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl relative overflow-hidden border border-border flex items-center justify-center p-4 sm:p-8">
            <motion.div 
              initial={{ y: -50, opacity: 0 }}
              animate={step >= 1 ? { y: 0, opacity: 1 } : { y: -50, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="w-full h-full bg-white dark:bg-[#0a0a0a] rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-border p-4 flex flex-col gap-3 relative"
            >
               <div className="flex justify-between items-center border-b border-border pb-3">
                  <div className="flex gap-2 items-center">
                    <div className="w-6 h-6 rounded bg-emerald-500 flex items-center justify-center"><span className="text-[10px] text-white font-bold">N</span></div>
                    <span className="font-bold text-sm">NIFTY50</span>
                    <span className="text-xs text-muted-foreground">15m</span>
                  </div>
               </div>
               
               <div className="flex-1 w-full relative pt-8">
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
                  <svg className="w-full h-full absolute inset-0 z-10" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <rect x="10" y="50" width="4" height="20" rx="1" fill="#ef4444" opacity="0.9" />
                    <rect x="11.5" y="45" width="1" height="30" fill="#ef4444" opacity="0.9" />
                    <rect x="25" y="40" width="4" height="15" rx="1" fill="#10b981" opacity="0.9" />
                    <rect x="26.5" y="35" width="1" height="25" fill="#10b981" opacity="0.9" />
                    <rect x="40" y="20" width="4" height="25" rx="1" fill="#10b981" opacity="0.9" />
                    <rect x="41.5" y="10" width="1" height="40" fill="#10b981" opacity="0.9" />
                    <rect x="55" y="15" width="4" height="10" rx="1" fill="#ef4444" opacity="0.9" />
                    <rect x="56.5" y="10" width="1" height="20" fill="#ef4444" opacity="0.9" />
                    <rect x="70" y="25" width="4" height="35" rx="1" fill="#ef4444" opacity="0.9" />
                    <rect x="71.5" y="20" width="1" height="45" fill="#ef4444" opacity="0.9" />
                  </svg>
                  <motion.div 
                     initial={{ opacity: 0 }}
                     animate={step >= 1 ? { opacity: 1 } : { opacity: 0 }}
                     transition={{ delay: 0.5 }}
                     className="absolute left-[38%] top-[10%] w-[35%] h-[50%] z-20"
                  >
                     <div className="w-full h-1/3 bg-emerald-500/20 border-b border-emerald-500 border-dashed relative">
                        <span className="absolute -left-12 top-1 text-[8px] text-emerald-500 font-mono">1.50 R</span>
                     </div>
                     <div className="w-full h-2/3 bg-rose-500/20 relative">
                        <span className="absolute -left-12 bottom-1 text-[8px] text-rose-500 font-mono">SL</span>
                     </div>
                  </motion.div>
               </div>
            </motion.div>

            <motion.div
              initial={{ top: '-10%', opacity: 0 }}
              animate={step === 2 ? { top: '110%', opacity: [0, 1, 1, 0] } : { top: '-10%', opacity: 0 }}
              transition={{ duration: 1.5, ease: 'linear' }}
              className="absolute left-0 w-full h-[100px] z-30 pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, rgba(16,185,129,0.05) 50%, rgba(16,185,129,0.5) 100%)',
                borderBottom: '2px solid #10b981',
                boxShadow: '0 5px 20px rgba(16,185,129,0.4)'
              }}
            />
          </div>

          {/* Right Side: The Form */}
          <div className="w-full md:w-1/2 h-full flex flex-col justify-center px-4 md:px-8 relative">
             
             <h3 className="text-xl font-bold mb-8 flex items-center gap-2 text-foreground">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               Log New Trade
             </h3>

             <div className="flex flex-col gap-5">
               {[
                 { label: 'Symbol', value: 'NIFTY50' },
                 { label: 'Side', value: 'LONG' },
                 { label: 'Entry Price', value: '22,450.00' },
                 { label: 'Exit Price', value: '22,500.00' },
               ].map((field, i) => (
                 <div key={i} className="flex flex-col gap-1.5">
                   <span className="text-sm font-medium text-foreground">{field.label}</span>
                   <div className="h-12 w-full bg-background border border-input rounded-md px-3 flex items-center relative overflow-hidden shadow-sm">
                     <motion.span
                       initial={{ opacity: 0, y: 10 }}
                       animate={step >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                       transition={{ delay: i * 0.15, type: 'spring' }}
                       className="text-sm font-medium text-foreground"
                     >
                       {field.value}
                     </motion.span>
                   </div>
                 </div>
               ))}
             </div>

             <div className="flex gap-3 mt-8">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={step >= 4 ? { scale: 1, opacity: 1 } : { scale: 0.8, opacity: 0 }}
                  transition={{ type: 'spring' }}
                  className="w-full"
                >
                  <button className="w-full h-11 bg-emerald-500 text-white rounded-md font-bold text-sm hover:bg-emerald-600 transition-colors shadow-sm">
                    Save Trade
                  </button>
                </motion.div>
             </div>
             
            {step >= 4 && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setStep(0)}
                className="absolute top-0 right-4 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                Replay
              </motion.button>
            )}
          </div>
          
        </div>
      </div>
    </section>
  );
}
