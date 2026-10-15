import { motion } from "framer-motion";
import { ExternalLink, Image as ImageIcon } from "lucide-react";

export function ExpandedTradeDetails({ trade }: { trade: any }) {
  const binaryMeta = trade.tradeMetadata || {};
  const isBinary = trade.assetClass === 'Binary Options';
  
  return (
    <div className="rounded-xl border border-border bg-secondary/50 p-5 shadow-inner mt-4">
      {/* Core Summary Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="px-3 h-8 rounded-lg bg-card border border-border flex items-center justify-center font-bold text-xs text-foreground shadow-sm">
          {trade.symbol}
        </div>
        <span className="px-2.5 py-1 rounded-md bg-card text-foreground text-xs font-bold border border-border">
          {trade.status}
        </span>
        <span className="px-2.5 py-1 rounded-md bg-card text-muted-foreground text-xs font-bold border border-border">
          {trade.assetClass}
        </span>
        {trade.setup && (
          <span className="px-2.5 py-1 rounded-md bg-card text-indigo-500 text-xs font-bold border border-border">
            {trade.setup}
          </span>
        )}
        <div className="ml-auto text-xs font-medium text-muted-foreground">
          Opened: {new Date(trade.openedAt).toLocaleString()}
          {trade.closedAt && ` • Closed: ${new Date(trade.closedAt).toLocaleString()}`}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* Section 1: Financials */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">Execution</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Entry Price</span>
              <span className="font-medium text-sm text-foreground">{trade.entryPrice ? `$${trade.entryPrice}` : '-'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Exit Price</span>
              <span className="font-medium text-sm text-foreground">{trade.exitPrice ? `$${trade.exitPrice}` : 'Open'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Size / Qty</span>
              <span className="font-medium text-sm text-foreground">{trade.size || '-'} {trade.multiplier && trade.multiplier !== 1 ? `(x${trade.multiplier})` : ''}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Fees</span>
              <span className="font-medium text-sm text-foreground">{trade.fees ? `$${trade.fees}` : '-'}</span>
            </div>
          </div>
        </div>

        {/* Section 2: Risk & Limits */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">Risk Management</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Stop Loss</span>
              <span className="font-medium text-sm text-foreground">{trade.stopLoss ? `$${trade.stopLoss}` : '-'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Target</span>
              <span className="font-medium text-sm text-foreground">{trade.target ? `$${trade.target}` : '-'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">Risk Amount</span>
              <span className="font-medium text-sm text-foreground">{trade.riskAmount ? `$${trade.riskAmount}` : '-'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted-foreground">R:R Ratio</span>
              <span className="font-medium text-sm text-foreground">{trade.riskReward ? `1:${trade.riskReward}` : '-'}</span>
            </div>
          </div>
        </div>

        {/* Section 3: Binary specific or Mistake tags */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">
            {isBinary ? 'Binary Options Data' : 'Tags & Mistakes'}
          </h4>
          
          {isBinary ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Expiration</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.expirationTime || '-'}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Payout %</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.payoutPercentage ? `${binaryMeta.payoutPercentage}%` : '-'}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Option Type</span>
                <span className="font-medium text-sm text-foreground">{binaryMeta.optionType || trade.side}</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {trade.mistakes && trade.mistakes.length > 0 ? (
                trade.mistakes.map((m: string, i: number) => (
                  <span key={i} className="px-2 py-1 text-[10px] font-bold rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20">
                    {m}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground italic">No mistakes logged</span>
              )}
            </div>
          )}
        </div>
      </div>

            {/* Section X: Psychology */}
      {(trade.emotion || trade.followedPlan !== null) && (
        <div className="mt-8 space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">Psychology & Plan</h4>
          <div className="flex flex-wrap gap-6">
            {trade.emotion && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Emotion</span>
                <span className="font-medium text-sm text-foreground">{trade.emotion}</span>
              </div>
            )}
            {trade.followedPlan !== null && trade.followedPlan !== undefined && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Followed Plan?</span>
                <span className={`font-medium text-sm ${trade.followedPlan ? 'text-emerald-500' : 'text-rose-500'}`}>{trade.followedPlan ? 'Yes' : 'No'}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 4: Journaling text (Full width) */}
      {(trade.entryReason || trade.exitReason || trade.lessonLearned) && (
        <div className="mt-8 space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2">Journal Notes</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {trade.entryReason && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Entry Reason</span>
                <p className="text-sm text-foreground leading-relaxed">{trade.entryReason}</p>
              </div>
            )}
            {trade.exitReason && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Exit Reason</span>
                <p className="text-sm text-foreground leading-relaxed">{trade.exitReason}</p>
              </div>
            )}
            {trade.lessonLearned && (
              <div className="bg-card p-3 rounded-lg border border-border shadow-sm border-l-2 border-l-emerald-500">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Lesson Learned</span>
                <p className="text-sm text-foreground leading-relaxed">{trade.lessonLearned}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 5: Screenshot if exists */}
      {trade.screenshotUrl && (
        <div className="mt-8 space-y-2">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50 pb-2 flex items-center gap-2">
            <ImageIcon size={14} /> Trade Screenshot
          </h4>
          <a href={trade.screenshotUrl} target="_blank" rel="noreferrer" className="block w-full max-w-xl group relative rounded-xl overflow-hidden border border-border shadow-sm transition-all hover:ring-2 hover:ring-primary">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={trade.screenshotUrl} 
              alt="Trade chart screenshot" 
              className="w-full object-cover rounded-xl transition-all group-hover:opacity-90"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
              <span className="flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded-full font-medium backdrop-blur-md">
                <ExternalLink size={16} /> Open Full Size
              </span>
            </div>
          </a>
        </div>
      )}
    </div>
  );
}
