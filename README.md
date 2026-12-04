# ReplayTrade

A TradingView-style **bar-replay paper-trading terminal** for the browser. Study historical
market data bar-by-bar, place simulated orders with stop-loss and take-profit, and build a full
paper-trading record — no real money involved.

Built with React 18, TypeScript, Vite, Tailwind CSS, and lightweight-charts v5.

## Features

- **Bar replay** — pick a starting candle, then step forward (or autoplay) one bar at a time.
  Only already-revealed candles are shown, so you never see the future.
- **Paper trading** — place buy/sell orders with SL/TP during a replay. Positions are evaluated
  deterministically on each new candle (stop-loss is assumed to hit first on a same-candle SL/TP
  overlap). Open positions auto-close at replay end.
- **Risk tooling** — R-multiple tracking, quick sizing tools (SL 1%, TP 2/3%, 1:2, 1:3, quantity
  by 1% risk), live order preview, and validation on every field.
- **Real market data** — loads ~6 months of history from public Binance klines (no API key), with
  optional OANDA v20 for XAU/USD spot (personal token, stored only in your browser) and a local
  deterministic **demo** mode when the network is unavailable.
- **TradingView-parity chart** — candlesticks + volume, SMA20/EMA50 overlays, dashed crosshair
  with OHLC legend, manual price-scale pan/zoom, TradingView tick-mark labels, current-price line,
  Entry/SL/TP price lines for open positions, and entry/exit markers.
- **Drawing tools** — trendline, ray, horizontal/vertical lines, rectangle, Fibonacci retracement
  with OHLC magnet snapping, draggable handles, Ctrl+Z undo, persisted per symbol + timeframe.
- **Statistics** — equity curve, win rate, profit factor, average R, total R, max drawdown, and
  more, plus a completion modal at the end of each replay.
- **Keyboard-first** — full shortcut set, onboarding tour on first run, and inline help.
- **Responsive** — 3-pane desktop layout, bottom-sheet trade ticket on mobile, safe-area aware.

## Getting Started

Requires Node.js 18+.

```bash
npm install
npm run dev       # start the Vite dev server
npm run build     # type-check + production build (tsc -b && vite build)
npm run preview   # preview the production build
```

Open the printed local URL. On first launch a quick tour explains replay trading and the trade
panel.

## Markets & Data Sources

| Market | Binance | OANDA | Decimals |
| ------ | ------- | ----- | -------- |
| XAU/USD | PAXGUSDT (gold token) | XAU_USD (gold spot) | 2 |
| BTC/USDT | BTCUSDT | — | 1 |
| ETH/USDT | ETHUSDT | — | 2 |
| SOL/USDT | SOLUSDT | — | 3 |

- The per-symbol source choice is remembered across reloads.
- For XAU/USD via OANDA, paste your v20 access token under **Session → OANDA API key**. The token
  is stored in `localStorage` only.
- If the data service is unreachable, use **Use Demo Data** — generated locally and clearly
  labelled, not real market prices.

## Keyboard Shortcuts

| Keys | Action |
| ---- | ------ |
| `Space` | Play / pause |
| `←` / `→` | Previous / next candle |
| `Shift + ←` / `Shift + →` | Skip back / forward 5 candles |
| `+` / `-` | Increase / decrease replay speed |
| `1 – 7` | Switch timeframe |
| `F` | Toggle fullscreen |
| `Alt + H` | Open shortcuts help |
| `Ctrl + Z` | Undo last drawing |
| `Esc` | Cancel selection / exit replay |

Shortcuts are ignored while typing in an input field.

## Project Structure

```
src/
  components/       UI: Header, TradingChart, TradePanel, PositionsPanel, TradeHistory,
                    StatisticsPanel, ReplayToolbar, ReplayStartSelector, ReplayCompleteModal,
                    MarketSelector, OnboardingOverlay, ShortcutsHelp, DrawingToolbar, ui
  hooks/            usePaperTrading, useChartReplay, useMarketData
  services/         marketDataService (Binance + OANDA fetchers)
  types/            market, trading, replay, drawings
  utils/            replayEngine, tradingCalculations, drawingManager, indicators,
                    candleUtils, demoDataGenerator
docs/               engineering prompts used to build/audit the app
```

## Disclaimer

Simulated trading environment for educational use. Market data may be delayed or unavailable, and
the paper-trading engine does **not** guarantee realistic slippage or execution. Not financial
advice.


## 美股与本地行情缓存

- 美股：QQQ、VOO、AAPL、MSFT、NVDA、GOOGL、AMZN、META、TSLA，使用 Alpaca SIP 历史行情（至少延迟15分钟），支持原有七种周期。价格为原始未复权行情，包含数据源提供的盘前盘后时段；可能出现拆股价格跳变。请在回放设置输入个人 Alpaca 模拟账户 API Key ID 和 Secret Key。凭据仅在页面内存保存，经同源 `/api/stock-bars` 代理转发至 Alpaca，不写入缓存、代码或环境变量。无需配置共享服务端密钥。免费订阅权限及地区可用性以 Alpaca 为准。个人研究用途，不应将行情作为公开数据服务转售。
- 在 Vercel 使用 Node Function 代理 Alpaca，仅允许上述九个标的和固定周期、180天左右日期范围，不提供交易接口。普通 `npm run dev` 仍支持币安、OANDA 和模拟行情；美股真实行情本地开发需使用 `vercel dev` 或同源代理。
- 缓存：IndexedDB，Float64 二进制编码（48 bytes/根）+ 浏览器原生 gzip（可用时），总缓存数据载荷上限 32 MiB，且不超过浏览器配额的 1%。按最近使用时间淘汰，14天未使用时过期，7天重新获取完整历史以校正数据；常规加载仅增量更新。未配置美股密钥时可复用14天以内的缓存，设置中显示离线状态。缓存失败不阻止网络行情加载，支持在回放设置清除缓存。浏览器实际磁盘用量可能包括数据库开销。
