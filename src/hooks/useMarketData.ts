import { useCallback, useEffect, useRef, useState } from 'react';
import type { Candle, DataSource, DataSourceOption, Timeframe } from '../types/market';
import { SIX_MONTHS_MS, TIME_FRAME_MS, binanceSymbolFor, marketSourceFor, oandaInstrumentFor } from '../types/market';
import { fetchHistoricalCandles, fetchOandaCandles } from '../services/marketDataService';
import type { LoadProgress } from '../services/marketDataService';
import { generateDemoData } from '../utils/demoDataGenerator';
import { getOandaEnv } from '../services/marketDataService';
import { fetchStockCandles, hasAlpacaCredentials } from '../services/stockDataService';
import { loadCachedCandles, saveCachedCandles } from '../services/candleCache';
import { normalizeCandles } from '../utils/candleUtils';

export interface DataRange {
  from: number;
  to: number;
}

interface UseMarketDataResult {
  candles: Candle[];
  source: DataSource | null;
  loading: boolean;
  progress: LoadProgress | null;
  error: string | null;
  range: DataRange | null;
  totalBatches: number;
  cacheStatus: 'network' | 'fresh' | 'offline' | null;
  load: (symbol: string, timeframe: Timeframe, opts?: { demo?: boolean; source?: DataSourceOption }) => Promise<void>;
  useDemoData: (symbol: string, timeframe: Timeframe) => void;
  clearError: () => void;
}

/** Number of candles needed to cover ~6 months at the given timeframe. */
export function candlesNeededForSixMonths(timeframe: Timeframe): number {
  return Math.ceil(SIX_MONTHS_MS / TIME_FRAME_MS[timeframe]);
}

export function sixMonthRange(): DataRange {
  const endTime = Date.now();
  const startTime = endTime - SIX_MONTHS_MS;
  return { from: startTime, to: endTime };
}

export function useMarketData(): UseMarketDataResult {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<DataSource | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<LoadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<DataRange | null>(null);
  const [totalBatches, setTotalBatches] = useState(0);
  const [cacheStatus, setCacheStatus] = useState<'network' | 'fresh' | 'offline' | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const load = useCallback(
    async (symbol: string, timeframe: Timeframe, opts?: { demo?: boolean; source?: DataSourceOption }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setProgress(null);
      setTotalBatches(0);
      setCacheStatus(null);
      setRange(null);

      const { from, to } = sixMonthRange();

      if (opts?.demo) {
        const needed = candlesNeededForSixMonths(timeframe);
        const { candles: demoCandles } = generateDemoData(symbol, timeframe, needed);
        if (!controller.signal.aborted) {
          setCandles(demoCandles);
          setSource('demo');
          setRange({
            from: demoCandles[0]?.time ?? from / 1000,
            to: demoCandles[demoCandles.length - 1]?.time ?? to / 1000,
          });
          setLoading(false);
        }
        return;
      }

      try {
        let lastBatches = 0;
        const onProgress = (p: LoadProgress) => {
          lastBatches = p.totalBatches;
          if (!controller.signal.aborted) {
            setProgress(p);
            setTotalBatches(p.totalBatches);
          }
        };
        const source = opts?.source ?? marketSourceFor(symbol);
        const cacheKey = `${source}:${source === 'oanda' ? getOandaEnv() + ':' : ''}${symbol}:${timeframe}`;
        const end = source === 'alpaca' ? to - 16 * 60_000 : to;
        const cached = await loadCachedCandles(cacheKey);
        if (controller.signal.aborted) return;
        const interval = TIME_FRAME_MS[timeframe];
        const fresh = cached && cached.from <= from && cached.to >= end - Math.max(15 * 60_000, interval) && cached.to <= end && Date.now() - cached.fullAt < 7 * 86400_000;
        const incremental = cached && cached.from <= from && cached.to < end && cached.to >= from && Date.now() - cached.fullAt < 7 * 86400_000;
        const start = incremental ? Math.max(from, cached.to - 2 * interval) : from;
        const fetchRange = async (): Promise<Candle[]> => source === 'alpaca' ? fetchStockCandles(symbol, timeframe, start, end, controller.signal, onProgress) : source === 'oanda'
            ? await fetchOandaCandles({
                instrument: oandaInstrumentFor(symbol),
                timeframe,
                startTime: start,
                endTime: end,
                signal: controller.signal,
                onProgress,
              })
            : await fetchHistoricalCandles({
                symbol: binanceSymbolFor(symbol),
                interval: timeframe,
                startTime: start,
                endTime: end,
                signal: controller.signal,
                onProgress,
              });
        let result: Candle[];
        let status: 'network' | 'fresh' | 'offline' = 'network';
        if (cached && (fresh || (source === 'alpaca' && !hasAlpacaCredentials() && Date.now() - cached.fullAt < 14 * 86400_000))) {
          result = cached.candles.filter((c) => c.time * 1000 >= from && c.time * 1000 <= end);
          status = fresh ? 'fresh' : 'offline';
        } else {
          const fetched = await fetchRange();
          // Update duplicate timestamps with the new bar, while keeping cached bars
          // in a session/weekend gap or on a non-aligned API range boundary.
          const merged = new Map<number, Candle>();
          if (incremental && cached) for (const c of cached.candles) merged.set(c.time, c);
          for (const c of fetched) merged.set(c.time, c);
          result = normalizeCandles([...merged.values()]).filter((c) => c.time * 1000 >= from && c.time * 1000 <= end);
          if (result.length && !controller.signal.aborted) await saveCachedCandles(cacheKey, result, from, end, incremental && cached ? cached.fullAt : Date.now());
        }
        if (controller.signal.aborted) return;
        if (result.length === 0) {
          setError('行情服务未返回该时间范围内的K线数据。');
          setCandles([]);
          setSource(null);
          return;
        }
        const first = result[0];
        const last = result[result.length - 1];
        if (!first || !last) {
          setError('行情服务未返回该时间范围内的K线数据。');
          setCandles([]);
          setSource(null);
          return;
        }
        setCandles(result);
        setCacheStatus(status);
        setSource(source);
        setRange({ from: first.time, to: last.time });
        setProgress({ loadedBatches: lastBatches, totalBatches: lastBatches, pct: 100 });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : '行情加载失败。';
        setError(message);
        setSource(null);
        setCandles([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [],
  );

  const useDemoData = useCallback((symbol: string, timeframe: Timeframe) => {
    void load(symbol, timeframe, { demo: true });
  }, [load]);

  const clearError = useCallback(() => setError(null), []);

  return {
    candles,
    source,
    loading,
    progress,
    error,
    range,
    totalBatches,
    cacheStatus,
    load,
    useDemoData,
    clearError,
  };
}
