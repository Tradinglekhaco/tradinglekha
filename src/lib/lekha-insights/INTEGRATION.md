# Lekha Insight Bar: integration guide

Rule-based behavioural insights for Trading Lekha. No AI, no tokens, no network calls.
All coaching text is hand-written in `messages.ts`; the engine only measures your trades and picks the matching message.

## Files
| File | Purpose |
|---|---|
| `types.ts` | `TradeInput`, `Insight`, `EngineConfig` (all thresholds live here) |
| `stats.ts` | Helpers + trade normalisation |
| `detectors.ts` | One function per behaviour (after-loss, revenge, overtrading, martingale, FOMO, impulse, overconfidence, emotional, disposition, risk sizing, daily-loss discipline, edge) |
| `messages.ts` | The expert-written headlines, explanations and "rule to try" lines |
| `engine.ts` | `analyzeTrades(trades, config?) -> Insight[]` |
| `InsightBar.tsx` + `insight-bar.css` | The top-of-dashboard bar (rotates, details panel, dismiss) |

## Usage
```tsx
import InsightBar from '@/lib/lekha-insights/InsightBar';

<InsightBar trades={trades.map(toTradeInput)} onViewTrades={(ids) => setTradeFilter(ids)} />
```
Place it as the first child of the dashboard content area, above the stat cards.

## Map your trade to `TradeInput`
Required: `id`, `symbol`, `openTime`, `pnl`. Everything else improves accuracy:
- `closeTime`, `entryPrice`, `exitPrice`, `quantity`, `side`: sequencing, size and chase detection
- `riskAmount`: best size signal for martingale / revenge / overconfidence
- `stopLoss`: lets the impulse detector flag trades with no stop
- `tags`: the user's journal emotions (`revenge`, `fomo`, `impulse`, `overconfident`, `fear`, `greedy`, `anxious`, `angry`, `bored`, `calm`, `focused`...). Lowercase is applied automatically.

## How each detection works
- After-loss: win rate of trades right after a loss. Under 50% = red, 50% or more = green.
- Revenge: re-entry within 15 min of a loss with 1.25x size, or same symbol within 5 min, or tagged.
- Overtrading: days with 1.75x the user's median trades (min 6) that perform worse than normal days.
- Martingale: size at 1.5x or more of the previous losing trade; flags chains.
- FOMO: same symbol and side re-entered at a worse price than the last exit within 30 min, or tagged.
- Impulse: no stop-loss, very short losing trades, or tagged.
- Overconfidence: size-up after 3+ wins, or win rate dropping after streaks.
- Emotional: worst/best performing emotion tag (needs 4+ trades per tag).
- Also: holding losers too long, one oversized loss, trading past 3 losses in a day, payoff ratio / profit factor.

Minimum sample sizes stop the bar from judging on noise. Under 10 trades it shows a "keep journaling" bar.

## Tuning
Pass `config={{ revengeWindowMin: 10, lossSpiral: 2, currencySymbol: '₹' }}`. Defaults are in `DEFAULT_CONFIG`.
Add new copy by adding variants to `MESSAGES`; add a new behaviour by writing a `Detector` and adding it to `ALL_DETECTORS`.
Run the engine on the server or client; it is pure and synchronous.

## Prompt to paste into Antigravity
> Add the folder `lekha-insights/` to the project (e.g. `src/lib/lekha-insights/`). Do not rewrite its logic. Then:
> 1. Write an adapter `toTradeInput(trade)` that maps our existing trade model (and the parsed broker-CSV trades) to `TradeInput`, preserving exact times and P&L values with no rounding. Map journal emotion tags to `tags`.
> 2. Render `<InsightBar trades={...} onViewTrades={...} />` at the very top of the desktop dashboard, full width, above the existing widgets. It must re-analyse whenever trades are added, edited or deleted.
> 3. Wire `onViewTrades` to filter our trades table to the given ids.
> 4. Style the bar by overriding the `--lk-*` CSS variables so it matches our theme in light and dark mode.
> 5. Do not call any AI/LLM API for insights. All text must come from `messages.ts`.
> 6. Add a few unit tests for `analyzeTrades` (after-loss win rate under and over 50%, martingale chain, fewer than 10 trades).
