import { Camera, CandlestickChart, CircleHelp, Expand, Maximize2, Minimize2, PanelsTopLeft, Play, Shuffle, X } from 'lucide-react';
import type { DataSource, DataSourceOption, Timeframe } from '../types/market';
import { SYMBOLS, TIME_FRAMES, timeframeLabel } from '../types/market';
import { formatCurrency, formatPct } from '../utils/tradingCalculations';
import { Tooltip } from './ui';

interface HeaderProps {
  symbol: string;
  timeframe: Timeframe;
  onSymbolChange: (s: string) => void;
  onTimeframeChange: (t: Timeframe) => void;
  balance: number;
  startingBalance: number;
  totalPnl: number;
  currentPrice: number;
  decimals: number;
  source: DataSource | null;
  replayActive: boolean;
  onStartReplay: () => void;
  onRandomReplay: () => void;
  canRandomReplay: boolean;
  onExitReplay: () => void;
  canStartReplay: boolean;
  sourceOption: DataSourceOption;
  availableSources: DataSourceOption[];
  onSourceChange: (s: DataSourceOption) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  chartExpanded: boolean;
  onToggleChartExpanded: () => void;
  onShowHelp: () => void;
  onTakeScreenshot: () => void;
}

export function Header({
  symbol,
  timeframe,
  onSymbolChange,
  onTimeframeChange,
  balance,
  startingBalance,
  totalPnl,
  currentPrice,
  decimals,
  source,
  replayActive,
  onStartReplay,
  onRandomReplay,
  canRandomReplay,
  onExitReplay,
  canStartReplay,
  sourceOption,
  availableSources,
  onSourceChange,
  fullscreen,
  onToggleFullscreen,
  chartExpanded,
  onToggleChartExpanded,
  onShowHelp,
  onTakeScreenshot,
}: HeaderProps) {
  const pnlPositive = totalPnl >= 0;

  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-bg-border bg-bg-panel px-3 py-2">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-accent shadow-neo-sm">
          <CandlestickChart size={18} className="text-white" />
        </div>
        <div className="leading-tight">
          <div className="text-[14px] font-bold tracking-tight text-text-primary">ReplayTrade</div>
          <div className="text-[9px] font-medium uppercase tracking-widest text-text-muted">
            K线回放 · 模拟交易
          </div>
        </div>
        {source === 'demo' && (
          <span className="ml-1 rounded-sm border border-yellow-500/50 bg-yellow-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-yellow-400">
            模拟数据
          </span>
        )}
        {source === 'binance' && (
          <span className="ml-1 rounded-sm border border-up/50 bg-up-dim px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-up">
            真实行情
          </span>
        )}
        {source === 'oanda' && (
          <span className="ml-1 rounded-sm border border-accent/60 bg-accent-dim px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
            OANDA
          </span>
        )}
          {source === 'alpaca' && (
          <span className="ml-1 rounded-sm border border-accent/60 bg-accent-dim px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
            Alpaca · 延迟历史行情
          </span>
        )}
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-1.5">
          <label htmlFor="hdr-symbol" className="sr-only">
            交易品种
          </label>
          <select
            id="hdr-symbol"
            value={symbol}
            onChange={(e) => onSymbolChange(e.target.value)}
            disabled={replayActive}
            className="h-8 cursor-pointer rounded-sm border border-bg-border bg-bg-elevated px-2 font-mono text-[12px] font-semibold text-text-primary outline-none transition-colors hover:border-accent focus:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {SYMBOLS.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.symbol}
              </option>
            ))}
          </select>
          <label htmlFor="hdr-tf" className="sr-only">
            K线周期
          </label>
          <select
            id="hdr-tf"
            value={timeframe}
            onChange={(e) => onTimeframeChange(e.target.value as Timeframe)}
            disabled={replayActive}
            className="h-8 cursor-pointer rounded-sm border border-bg-border bg-bg-elevated px-2 font-mono text-[12px] font-semibold text-text-primary outline-none transition-colors hover:border-accent focus:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {TIME_FRAMES.map((t) => (
              <option key={t} value={t}>
                {timeframeLabel(t)}
              </option>
            ))}
          </select>
          {availableSources.length > 1 && (
            <>
              <label htmlFor="hdr-source" className="sr-only">
                数据来源
              </label>
              <select
                id="hdr-source"
                value={sourceOption}
                onChange={(e) => onSourceChange(e.target.value as DataSourceOption)}
                disabled={replayActive}
                title={sourceOption === 'oanda' ? 'OANDA v20（需要 API 密钥）' : '币安公开行情数据'}
                className="h-8 cursor-pointer rounded-sm border border-bg-border bg-bg-elevated px-2 font-mono text-[12px] font-semibold text-text-primary outline-none transition-colors hover:border-accent focus:border-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                {availableSources.map((s) => (
                  <option key={s} value={s}>
                    {s === 'oanda' ? 'OANDA' : '币安'}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <button
          onClick={replayActive ? onExitReplay : onStartReplay}
          disabled={!replayActive && !canStartReplay}
          className={`flex h-8 items-center gap-1.5 rounded-sm border px-3 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            replayActive
              ? 'border-down/60 bg-down-dim text-down hover:bg-down'
              : 'border-accent bg-accent text-white hover:bg-accent-hover'
          }`}
        >
          {replayActive ? <X size={14} /> : <Play size={14} />}
          {replayActive ? '退出回放' : '开始回放'}
        </button>

        {!replayActive && (
          <button
            onClick={onRandomReplay}
            disabled={!canRandomReplay}
            title="从随机历史K线开始回放"
            className="flex items-center justify-center gap-1.5 rounded-sm border border-accent/60 bg-accent-dim px-3 py-2 text-[12px] font-bold text-accent transition-colors hover:bg-bg-hover disabled:cursor-not-allowed disabled:opacity-40 h-8 shrink-0"
          >
            <Shuffle size={14} /> 随机回放
          </button>
        )}

        <Tooltip content={fullscreen ? '退出全屏（F）' : '全屏（F）'}>
          <button
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? '退出全屏' : '进入全屏'}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-bg-border bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-text-primary"
          >
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </Tooltip>

        <Tooltip content={chartExpanded ? '退出图表专注模式（Esc）' : '专注图表（隐藏侧栏）'}>
          <button
            onClick={onToggleChartExpanded}
            aria-label={chartExpanded ? '退出图表专注模式' : '专注图表'}
            className={`flex h-8 w-8 items-center justify-center rounded-sm border transition-colors hover:border-accent hover:text-text-primary ${
              chartExpanded
                ? 'border-accent bg-accent-dim text-accent'
                : 'border-bg-border bg-bg-elevated text-text-secondary'
            }`}
          >
            {chartExpanded ? <PanelsTopLeft size={14} /> : <Expand size={14} />}
          </button>
        </Tooltip>

        <Tooltip content="快捷键（Alt+H）">
          <button
            onClick={onShowHelp}
            aria-label="快捷键"
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-bg-border bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-text-primary"
          >
            <CircleHelp size={14} />
          </button>
        </Tooltip>

        <Tooltip content="保存图表图片（PNG）">
          <button
            onClick={onTakeScreenshot}
            aria-label="保存图表图片"
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-bg-border bg-bg-elevated text-text-secondary transition-colors hover:border-accent hover:text-text-primary"
          >
            <Camera size={14} />
          </button>
        </Tooltip>

        {replayActive && currentPrice > 0 && (
          <div className="hidden text-right font-mono leading-tight md:block">
            <div className="text-[9px] uppercase tracking-wider text-text-muted">{symbol}</div>
            <div className="text-[13px] font-bold text-text-primary">
              {currentPrice.toLocaleString('en-US', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
              })}
            </div>
          </div>
        )}

        <div className="text-right font-mono leading-tight">
          <div className="text-[9px] uppercase tracking-wider text-text-muted">账户余额</div>
          <div className="text-[13px] font-bold text-text-primary">{formatCurrency(balance)}</div>
        </div>

        <div className="text-right font-mono leading-tight">
          <div className="text-[9px] uppercase tracking-wider text-text-muted">盈亏</div>
          <div className={`text-[13px] font-bold ${pnlPositive ? 'text-up' : 'text-down'}`}>
            {formatCurrency(totalPnl)}{' '}
            <span className="text-[10px]">
              ({startingBalance > 0 ? formatPct((totalPnl / startingBalance) * 100) : '0.00%'})
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
