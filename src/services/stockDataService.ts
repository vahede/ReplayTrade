import type { Candle, Timeframe } from '../types/market';
import { isValidCandle } from './marketDataService';
import type { LoadProgress } from './marketDataService';

let credentials = { key: '', secret: '' };
export function setAlpacaCredentials(key: string, secret: string): void { credentials = { key, secret }; }
export function hasAlpacaCredentials(): boolean { return Boolean(credentials.key && credentials.secret); }
const INTERVAL: Record<Timeframe, string> = { '1m': '1Min', '5m': '5Min', '15m': '15Min', '30m': '30Min', '1h': '1Hour', '4h': '4Hour', '1d': '1Day' };
type Bar = { t: string; o: number; h: number; l: number; c: number; v: number };
export async function fetchStockCandles(symbol: string, tf: Timeframe, start: number, end: number, signal: AbortSignal, onProgress?: (p: LoadProgress) => void): Promise<Candle[]> {
  if (!hasAlpacaCredentials()) throw new Error('请在回放设置中配置 Alpaca 模拟账户 API 密钥，或选择模拟数据。');
  const { key, secret } = credentials;
  const candles: Candle[] = [];
  let token = '';
  let pages = 0;
  do {
    const params = new URLSearchParams({ symbol, timeframe: INTERVAL[tf], start: new Date(start).toISOString(), end: new Date(end).toISOString() });
    if (token) params.set('page_token', token);
    const res = await fetch('/api/stock-bars?' + params, { headers: { 'X-Alpaca-Key': key, 'X-Alpaca-Secret': secret }, signal, cache: 'no-store' });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error('Alpaca 密钥无效或无历史行情权限。');
      if (res.status === 429) throw new Error('Alpaca 行情请求频率超限，请稍后重试。');
      throw new Error('美股行情加载失败（HTTP ' + res.status + '）。');
    }
    const body = await res.json() as { bars?: Bar[]; next_page_token?: string | null };
    for (const b of body.bars ?? []) {
      const c = { time: Math.floor(Date.parse(b.t) / 1000), open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v };
      if (Number.isFinite(c.time) && isValidCandle(c)) candles.push(c);
    }
    const next = body.next_page_token ?? '';
    if (next && next === token) throw new Error('美股行情分页异常。');
    token = next;
    pages++;
    onProgress?.({ loadedBatches: pages, totalBatches: token ? pages + 1 : pages, pct: token ? Math.min(95, pages * 10) : 100 });
    if (pages >= 100 && token) throw new Error('美股历史行情超出单次加载限制。');
  } while (token);
  return candles;
}
