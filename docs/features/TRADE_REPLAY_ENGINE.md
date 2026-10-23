# Trade Replay Engine

## 1. Overview
The Trade Replay Engine provides tick-by-tick and candle-by-candle simulation of past executions. It allows traders to step through market movements before entry, during holding, and through exit to analyze execution composure and exit timing.

---

## 2. Capabilities & Controls
- **Scrubber & Timeline**: Jump to any minute or candlestick during the trade lifecycle.
- **Playback Speeds**: 1x, 2x, 5x, 10x simulation speeds with play/pause and step forward/backward buttons.
- **Execution Annotations**: Visual overlays of exact Entry Price, Exit Price, Stop Loss, and Target levels.
- **Emotion & Note Overlays**: Shows the psychological state recorded at entry and notes made during the session.

---

## 3. Navigation Placement
Per architectural guidelines, Trade Replay is positioned directly below the **Discipline Board** in the primary navigation sidebar:
1. Dashboard
2. Journal / Trades
3. Analytics (with AI Coach)
4. Playbooks
5. **Discipline Board**
6. **Trade Replay** (`/dashboard/replay`)
7. Settings & Support

---

## 4. Key Files
- **Replay Page**: [`src/app/dashboard/replay/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/replay/page.tsx)
- **Replay Simulator Engine**: [`src/lib/replay/`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/lib/replay/)
- **Sidebar Navigation**: [`src/components/layout/sidebar.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/components/layout/sidebar.tsx)
