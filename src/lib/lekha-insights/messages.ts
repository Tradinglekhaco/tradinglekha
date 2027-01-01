/**
 * Hand-written coaching copy. No AI at runtime.
 * Voice: a calm risk coach. States the data, names the behaviour, gives one rule.
 * Placeholders like {wr} are filled by detectors. Several variants per key so the bar
 * doesn't read the same every time; the variant is picked deterministically from the data.
 */
export interface Msg { headline: string; body: string; action?: string }

export const MESSAGES: Record<string, Msg[]> = {
  'after-loss.bad': [
    {
      headline: 'After a loss, your win rate drops to {wr}%',
      body: 'Of {n} trades taken straight after a loss, only {wins} worked out. That is {cmp} your overall {base}%. The market did not change after your loss; your decision-making did. Trades taken to get even are rarely taken on a clean setup.',
      action: 'Rule to try: after any loss, step away for 15 minutes and re-read your setup checklist before the next entry.',
    },
    {
      headline: 'Losses are bleeding into your next trade',
      body: '{wr}% win rate across {n} trades that followed a loss, against {base}% overall. Professionals treat a loss as a business expense and qualify the next setup from scratch. Your numbers suggest the last result is steering the next entry.',
      action: 'Rule to try: write down setup, stop and target before every trade that follows a loss. No written plan, no trade.',
    },
  ],
  'after-loss.good': [
    {
      headline: 'You stay composed after losses: {wr}% win rate',
      body: '{wins} of {n} trades after a loss were winners, {cmp} your overall {base}%. Treating every trade as independent is exactly what stops one bad trade from becoming a bad week.',
      action: 'Keep doing: whatever you do between a loss and the next entry is working. Write it down so it survives a rough patch.',
    },
    {
      headline: 'A loss does not shake you: {wr}% on the next trade',
      body: 'Across {n} trades after a loss you won {wr}%, {cmp} your overall {base}%. That is the mark of a process-driven trader. Edge is built on how you behave right after the red candle.',
      action: 'Keep doing: stay with your checklist, and do not raise size just because things feel good.',
    },
  ],

  'revenge.bad': [
    {
      headline: 'Revenge trading is costing you {pnl}',
      body: '{n} trades were opened within {window} minutes of a loss, bigger or on the same instrument. They won {wr}% and netted {pnl}. The urge to win it back immediately is the most expensive habit in trading, because it replaces analysis with emotion.',
      action: 'Rule to try: a loss triggers a mandatory cooling-off period. Set a timer, leave the screen, and only return once you can state the next setup without mentioning the loss.',
    },
    {
      headline: 'You are chasing losses back',
      body: 'Quick re-entries after a loss show up {n} times, with a {wr}% win rate and {pnl} result. When size goes up or you jump straight back in, you are trading your P&L, not the chart.',
      action: 'Rule to try: after a loss, next position size can only stay the same or go down, never up.',
    },
  ],
  'revenge.good': [
    {
      headline: 'You pause after losses instead of chasing',
      body: 'Across {losses} losing trades you rarely jumped straight back in with bigger size. That patience is a rare skill and it protects your account when the market is not cooperating.',
      action: 'Keep doing: your cooling-off habit. It is worth more than any indicator.',
    },
  ],

  'overtrading.bad': [
    {
      headline: 'Overtrading: heavy days are hurting results',
      body: 'On {heavyDays} days you took {limit}+ trades, well above your usual {med}. Those days averaged {havg} per trade with a {hwr}% win rate, versus {navg} and {nwr}% on normal days. More trades usually means lower quality, higher costs and more fatigue.',
      action: 'Rule to try: set a hard daily trade cap near your normal count. When you hit it, you are done.',
    },
    {
      headline: 'More trades, worse trades',
      body: 'Your busiest days ({limit}+ trades) show a {hwr}% win rate against {nwr}% on regular days. Activity feels like progress, but your edge is in selectivity.',
      action: 'Rule to try: only take A-grade setups. If you would not screenshot it for your journal, skip it.',
    },
  ],
  'overtrading.good': [
    {
      headline: 'Your trade count is disciplined',
      body: 'Over {days} trading days you never went above {max} trades in a day. Consistent activity is a sign you are waiting for setups instead of forcing them.',
      action: 'Keep doing: quality over quantity.',
    },
  ],

  'martingale.bad': [
    {
      headline: 'Martingale pattern: doubling down after losses',
      body: 'You raised size after a loss {events} times, up to {mult}x, with a worst run of {steps} losses in a row. Those trades netted {pnl}. Adding size to a losing sequence feels like recovery but it is how small drawdowns become account-ending ones.',
      action: 'Rule to try: fix risk per trade at a set percentage of capital (1% is common) and never change it because of the last result.',
    },
    {
      headline: 'Sizing up into losses is a one-way risk',
      body: '{events} trades were sized up after a loss. A martingale approach needs unlimited capital and no limits to survive; you have neither. One long losing run decides the whole account.',
      action: 'Rule to try: after two losses in a row, cut size by half until you win back one trade at normal size.',
    },
  ],
  'martingale.good': [
    {
      headline: 'You keep size steady after losses',
      body: 'Across {losses} losing trades you did not escalate size to recover. Constant risk is what lets a normal losing streak stay a normal losing streak.',
      action: 'Keep doing: fixed risk per trade, whatever the last trade did.',
    },
  ],

  'fomo.bad': [
    {
      headline: 'FOMO entries are working against you',
      body: '{n} trades were chasing: re-entering the same direction at a worse price than your last exit, or tagged FOMO. They won {wr}% and netted {pnl}. Entering after the move has already happened means worse risk-reward and a stop that sits too far away.',
      action: 'Rule to try: if price has moved away from your level, wait for a pullback or skip it. Another setup always comes.',
    },
    {
      headline: 'Chasing price is a pattern',
      body: '{n} entries came after price had already run. The result: {wr}% wins, {pnl} net. The best entries feel slightly uncomfortable, the chased ones feel urgent.',
      action: 'Rule to try: write the entry level before the move starts. No pre-written level, no entry.',
    },
  ],

  'impulse.bad': [
    {
      headline: 'Impulse trades: {share}% of your trades',
      body: '{n} of {total} trades look unplanned: no stop-loss, extremely quick exits, or tagged impulse. They won {wr}% and netted {pnl}. A trade without a plan is a bet, and bets do not compound.',
      action: 'Rule to try: before clicking buy or sell, fill in entry, stop and target. If you cannot, close the platform.',
    },
    {
      headline: 'Plan first, click second',
      body: '{share}% of your trades had the marks of impulse, with a {wr}% win rate and {pnl} result. Good traders feel bored a lot of the time; that is a feature.',
      action: 'Rule to try: a mandatory 60-second pause between spotting a setup and placing the order.',
    },
  ],

  'overconfidence.bad': [
    {
      headline: 'Overconfidence after wins is showing',
      body: 'After winning streaks you increased size {events} times (up to {mult}x). Those trades won {wr}% and netted {pnl}. A winning streak raises confidence faster than it raises your edge, and larger size gives back the gains quickly.',
      action: 'Rule to try: size is set by your plan, not your mood. Keep risk per trade identical during a hot streak.',
    },
  ],
  'overconfidence.streak': [
    {
      headline: 'Win streaks are followed by a drop: {wr}%',
      body: 'After {streak}+ wins in a row, your next {n} trades won only {wr}% (overall {base}%). Success tends to loosen rules: bigger risk, lower standards, less checking.',
      action: 'Rule to try: after a win streak, review your checklist out loud before the next trade.',
    },
  ],

  'emotional.bad': [
    {
      headline: 'Trading while "{tag}" is expensive',
      body: 'Trades you tagged {tag} ({n} of them) won {wr}% and netted {pnl}. Naming an emotion is the first step to controlling it. Your journal is telling you when not to trade.',
      action: 'Rule to try: if you notice "{tag}" before an entry, skip that trade or halve the size.',
    },
    {
      headline: 'Your "{tag}" trades are a leak',
      body: '{n} trades logged as {tag}, {wr}% win rate, {pnl} total. This is not about willpower; it is about only trading in a state where your rules are easy to follow.',
      action: 'Rule to try: add a pre-trade check-in: how do I feel, 1 to 5? Below 3, no new trades.',
    },
  ],
  'emotional.good': [
    {
      headline: 'Your best trades come when you are {tag}',
      body: 'Trades tagged {tag} ({n}) won {wr}% and netted {pnl}. That is your ideal trading state. Protect it with sleep, a routine and a clear plan before the session.',
      action: 'Keep doing: trade when you feel {tag}, and step back when you do not.',
    },
  ],

  'disposition.bad': [
    {
      headline: 'You hold losers {ratio}x longer than winners',
      body: 'Winners are held about {winHold}, losers about {lossHold}. This is the classic disposition effect: cutting winners early to lock in a gain while hoping losers come back. It is the easiest way to have a good win rate and still lose money.',
      action: 'Rule to try: set the stop before entry and never move it further away. Let the stop do the exiting.',
    },
  ],

  'risk-sizing.bad': [
    {
      headline: 'One oversized loss: {mult}x your typical loss',
      body: 'Your largest loss ({loss}) is {mult}x your median loss and makes up {share}% of all losses. A single trade that breaks your risk rules can erase many good ones.',
      action: 'Rule to try: set a maximum loss per trade in currency terms before entry. If the stop would exceed it, reduce size.',
    },
  ],
  'risk-sizing.good': [
    {
      headline: 'Your losses are well controlled',
      body: 'Your largest loss is only {mult}x your typical loss across {losses} losing trades. Contained losses are what keep you in the game long enough for your edge to play out.',
      action: 'Keep doing: honour your stops every time.',
    },
  ],

  'discipline.bad': [
    {
      headline: 'You keep trading after a bad session turns',
      body: 'On {days} days you hit {limit} losses and kept going. Those {n} later trades netted {pnl}. When a session goes against you, judgement is the first thing to go.',
      action: 'Rule to try: {limit} losses in a day, you are done. Close the platform and review tomorrow.',
    },
  ],
  'discipline.good': [
    {
      headline: 'You know when to stop for the day',
      body: 'On {stopped} of {days} days you hit {limit} losses, you stopped trading. A daily loss limit is one of the most important habits professional traders keep.',
      action: 'Keep doing: your stop-for-the-day rule.',
    },
  ],

  'edge.good': [
    {
      headline: 'Healthy edge: profit factor {pf}',
      body: 'Your winners are {payoff}x the size of your losers at a {wr}% win rate. That combination is sustainable. Protect it by keeping risk steady and not over-optimising.',
      action: 'Keep doing: let winners reach target and keep losses small.',
    },
  ],
  'edge.bad': [
    {
      headline: 'Average loss is bigger than average win',
      body: 'Winners are {payoff}x your losers. At that ratio you need about {breakeven}% wins to break even; you are at {wr}%. Either cut losses faster or let winners run further.',
      action: 'Rule to try: do not take a trade where the target is smaller than the stop distance.',
    },
  ],

  'getting-started.info': [
    {
      headline: 'Insights unlock at {need} trades',
      body: 'You have logged {n}. Keep journaling, tag how you felt on each trade, and this bar will start flagging patterns like revenge trading, overtrading and size changes after losses.',
    },
  ],
};

const formatVar = (val: string | number): string => {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return '0';
    return Number.isInteger(val) ? String(val) : Number(val.toFixed(2)).toString();
  }
  return String(val);
};

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => (k in v ? formatVar(v[k]) : `{${k}}`));

export function render(key: string, vars: Record<string, string | number>, seed: number): Msg {
  const list = MESSAGES[key];
  const m = list[Math.abs(Math.floor(seed)) % list.length];
  return {
    headline: fill(m.headline, vars),
    body: fill(m.body, vars),
    action: m.action ? fill(m.action, vars) : undefined,
  };
}
