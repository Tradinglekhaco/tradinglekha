import Link from 'next/link';
import { ShieldCheck, CreditCard, ArrowLeft, Lock } from 'lucide-react';

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-zinc-950 relative overflow-hidden flex items-center justify-center p-4">
      {/* Liquid glass ambient background glows */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-emerald-500/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-teal-500/15 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 bg-zinc-900/80 backdrop-blur-2xl p-8 rounded-3xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
        <div className="flex items-center justify-between mb-6">
          <Link href="/pricing" className="text-zinc-400 hover:text-white flex items-center gap-1.5 text-xs font-semibold transition-colors">
            <ArrowLeft size={16} /> Back to Pricing
          </Link>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
            <Lock size={12} /> 256-Bit SSL Encrypted
          </div>
        </div>

        <h1 className="text-2xl font-bold text-white mb-2 tracking-tight">Checkout</h1>
        <p className="text-xs text-zinc-400 mb-6">Upgrade to Tradinglekha Pro with liquid-smooth instant activation.</p>

        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-500/10 to-teal-500/5 p-4 rounded-2xl border border-emerald-500/20 mb-6">
          <div className="flex justify-between items-center font-bold text-white mb-1">
            <span className="text-base">Tradinglekha Pro</span>
            <span className="text-xl font-mono text-emerald-400">₹199 / mo</span>
          </div>
          <p className="text-xs text-zinc-400">Billed monthly • Instant access to 2 Trading Profiles, Discipline Board &amp; CSV Export</p>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <CreditCard size={14} className="text-emerald-400" /> Card Details / UPI
            </label>
            <input 
              type="text" 
              placeholder="0000 0000 0000 0000" 
              className="w-full px-4 py-3 bg-zinc-950/70 text-white placeholder-zinc-500 border border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all font-mono text-sm" 
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input 
              type="text" 
              placeholder="MM / YY" 
              className="w-full px-4 py-3 bg-zinc-950/70 text-white placeholder-zinc-500 border border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all font-mono text-sm" 
            />
            <input 
              type="text" 
              placeholder="CVV" 
              className="w-full px-4 py-3 bg-zinc-950/70 text-white placeholder-zinc-500 border border-zinc-800 rounded-xl focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all font-mono text-sm" 
            />
          </div>

          <button className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/25 transition-all mt-4 flex items-center justify-center gap-2">
            <ShieldCheck size={18} /> Pay ₹199 Securely
          </button>
        </div>

        <p className="text-[11px] text-center text-zinc-500 mt-5">
          Guaranteed 30-day money-back guarantee. Cancel anytime with one click.
        </p>
      </div>
    </div>
  );
}
