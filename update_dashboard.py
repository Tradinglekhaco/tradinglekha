import sys

file_path = "c:/Users/Vivek/Downloads/VIvek's Work/client/Tradinglekha/tradinglekha/src/app/dashboard/page.tsx"

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update the calculations
calc_old = """
  const bestTrade = trades.length ? Math.max(...trades.map((t: any) => Number(t.realizedPnl))) : 0;
  const worstTrade = trades.length ? Math.min(...trades.map((t: any) => Number(t.realizedPnl))) : 0;
  
  const bestDayValue = dailyPnlData.length ? Math.max(...dailyPnlData.map((d: any) => d.pnl)) : 0;
  const worstDayValue = dailyPnlData.length ? Math.min(...dailyPnlData.map((d: any) => d.pnl)) : 0;
"""
calc_new = """
  const bestTradeObj = trades.length ? trades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) > Number(current.realizedPnl)) ? prev : current, trades[0]) : null;
  const worstTradeObj = trades.length ? trades.reduce((prev: any, current: any) => (Number(prev.realizedPnl) < Number(current.realizedPnl)) ? prev : current, trades[0]) : null;
  
  const bestDayObj = dailyPnlData.length ? dailyPnlData.reduce((prev: any, current: any) => (prev.pnl > current.pnl) ? prev : current, dailyPnlData[0]) : null;
  const worstDayObj = dailyPnlData.length ? dailyPnlData.reduce((prev: any, current: any) => (prev.pnl < current.pnl) ? prev : current, dailyPnlData[0]) : null;

  const formatCompact = (num: number) => Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short", maximumFractionDigits: 1 }).format(Math.abs(num));
"""
content = content.replace(calc_old.strip(), calc_new.strip())

# 2. Update the row array
row_old = """
        {/* Additional Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Best Trade",
              value: bestTrade,
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Trade",
              value: worstTrade,
              currency: true,
              color: "text-rose-500",
            },
            {
              label: "Best Day",
              value: bestDayValue,
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Day",
              value: worstDayValue,
              currency: true,
              color: "text-rose-500",
            }
          ].map((stat: any, i) => (
            <motion.div key={`additional-${i}`} variants={item}>
              <MagicCard className="p-4 bg-card flex flex-col justify-between h-full border border-border/50 rounded-xl relative group">
                <div className="flex justify-between items-start h-full">
                  <div className="flex flex-col gap-2 h-full">
                    <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1 whitespace-nowrap">
                      {stat.label} <Info size={12} className="opacity-50" />
                    </span>
                    <div className={`text-2xl font-bold tracking-tight mt-auto ${stat.color || 'text-foreground'}`}>
                      {stat.value < 0 ? "-" : (stat.value > 0 ? "+" : "")}
                      {stat.currency && (currency === "USD" ? "$" : "₹")}
                      <AnimatedCounter value={Math.abs(Number(stat.value))} decimals={stat.decimals || 0} />
                      {stat.suffix}
                    </div>
                  </div>
                </div>
              </MagicCard>
            </motion.div>
          ))}
        </div>
"""
row_new = """
        {/* Additional Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Best Trade",
              value: bestTradeObj ? Number(bestTradeObj.realizedPnl) : 0,
              detail: bestTradeObj ? `${bestTradeObj.symbol} ${bestTradeObj.side}` : "-",
              link: bestTradeObj ? `/dashboard/journal?trade=${bestTradeObj.id}` : "#",
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Trade",
              value: worstTradeObj ? Number(worstTradeObj.realizedPnl) : 0,
              detail: worstTradeObj ? `${worstTradeObj.symbol} ${worstTradeObj.side}` : "-",
              link: worstTradeObj ? `/dashboard/journal?trade=${worstTradeObj.id}` : "#",
              currency: true,
              color: "text-rose-500",
            },
            {
              label: "Best Day",
              value: bestDayObj ? bestDayObj.pnl : 0,
              detail: bestDayObj ? bestDayObj.date : "-",
              link: "/dashboard/calendar",
              currency: true,
              color: "text-emerald-500",
            },
            {
              label: "Worst Day",
              value: worstDayObj ? worstDayObj.pnl : 0,
              detail: worstDayObj ? worstDayObj.date : "-",
              link: "/dashboard/calendar",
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
                          {stat.label} <Info size={12} className="opacity-50" />
                        </span>
                        <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground font-medium max-w-[80px] truncate">
                          {stat.detail}
                        </span>
                      </div>
                      <div className={`text-2xl font-bold tracking-tight mt-auto flex items-center ${stat.color || 'text-foreground'}`}>
                        {stat.value < 0 ? "-" : (stat.value > 0 ? "+" : "")}
                        {stat.currency && (currency === "USD" ? "$" : "₹")}
                        <span>{formatCompact(stat.value)}</span>
                        {stat.suffix}
                      </div>
                    </div>
                  </div>
                </MagicCard>
              </Link>
            </motion.div>
          ))}
        </div>
"""
content = content.replace(row_old.strip(), row_new.strip())

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('Done!')
