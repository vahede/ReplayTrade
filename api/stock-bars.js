const SYMBOLS = new Set(['QQQ','VOO','AAPL','MSFT','NVDA','GOOGL','AMZN','META','TSLA']);
const INTERVALS = new Set(['1Min','5Min','15Min','30Min','1Hour','4Hour','1Day']);
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  const { symbol, timeframe, start, end, page_token } = req.query;
  const a = Date.parse(start), b = Date.parse(end);
  if (!SYMBOLS.has(symbol) || !INTERVALS.has(timeframe) || !Number.isFinite(a) || !Number.isFinite(b) || b <= a || b - a > 181 * 86400000 || b > Date.now() - 15 * 60000 || (page_token !== undefined && (typeof page_token !== 'string' || page_token.length > 2048))) return res.status(400).json({ error: 'invalid_parameters' });
  const key = req.headers['x-alpaca-key'], secret = req.headers['x-alpaca-secret'];
  if (typeof key !== 'string' || typeof secret !== 'string' || !key || !secret || key.length > 256 || secret.length > 256) return res.status(401).json({ error: 'credentials_required' });
  const params = new URLSearchParams({ timeframe, start: new Date(a).toISOString(), end: new Date(b).toISOString(), feed: 'sip', adjustment: 'raw', limit: '10000', sort: 'asc' });
  if (page_token) params.set('page_token', page_token);
  try {
    const upstream = await fetch('https://data.alpaca.markets/v2/stocks/' + symbol + '/bars?' + params, { headers: { 'APCA-API-KEY-ID': key, 'APCA-API-SECRET-KEY': secret }, signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!upstream.ok) return res.status(upstream.status >= 500 ? 502 : upstream.status).json({ error: 'upstream_error' });
    return res.status(200).json(await upstream.json());
  } catch { return res.status(502).json({ error: 'upstream_unavailable' }); }
}
