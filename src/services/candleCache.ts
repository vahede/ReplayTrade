import type { Candle } from '../types/market';

export const CACHE_LIMIT_BYTES = 32 * 1024 * 1024;
const TTL = 14 * 86400_000;
const DB = 'replaytrade-candle-cache-v1';
const META = 'metadata', DATA = 'data';
type Meta = { key: string; bytes: number; used: number; from: number; to: number; fullAt: number; compressed: boolean };
type Cached = { candles: Candle[]; from: number; to: number; fullAt: number };
function request<T>(r: IDBRequest<T>): Promise<T> { return new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); }
function done(t: IDBTransaction): Promise<void> { return new Promise((resolve, reject) => { t.oncomplete = () => resolve(); t.onabort = t.onerror = () => reject(t.error); }); }
async function open(): Promise<IDBDatabase> {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(META, { keyPath: 'key' }); r.result.createObjectStore(DATA); };
  return request(r);
}
export function packCandles(candles: Candle[]): ArrayBuffer {
  const data = new Float64Array(candles.length * 6);
  candles.forEach((c, i) => data.set([c.time, c.open, c.high, c.low, c.close, c.volume], i * 6));
  return data.buffer;
}
export function unpackCandles(buf: ArrayBuffer): Candle[] {
  if (buf.byteLength % 48 !== 0) throw new Error('invalid cache');
  const a = new Float64Array(buf); const out: Candle[] = [];
  for (let i = 0; i < a.length; i += 6) out.push({ time: a[i]!, open: a[i+1]!, high: a[i+2]!, low: a[i+3]!, close: a[i+4]!, volume: a[i+5]! });
  return out;
}
export async function loadCachedCandles(key: string): Promise<Cached | null> {
  let db: IDBDatabase | undefined;
  try {
    db = await open(); const tx = db.transaction([META, DATA], 'readwrite'); const complete = done(tx);
    const store = tx.objectStore(META);
    const meta = await request(store.get(key)) as Meta | undefined;
    let buffer: ArrayBuffer | undefined;
    if (meta && Date.now() - meta.used <= TTL) {
      buffer = await request(tx.objectStore(DATA).get(key)) as ArrayBuffer | undefined;
      store.put({ ...meta, used: Date.now() });
    } else if (meta) { store.delete(key); tx.objectStore(DATA).delete(key); }
    await complete;
    if (!meta || !buffer) return null;
    if (meta.compressed) buffer = await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return { candles: unpackCandles(buffer), from: meta.from, to: meta.to, fullAt: meta.fullAt };
  } catch { return null; } finally { db?.close(); }
}
export async function saveCachedCandles(key: string, candles: Candle[], from: number, to: number, fullAt: number): Promise<void> {
  let db: IDBDatabase | undefined;
  try {
    let buffer = packCandles(candles); let compressed = false;
    if (typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined') {
      const gz = await new Response(new Blob([buffer]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      if (gz.byteLength < buffer.byteLength) { buffer = gz; compressed = true; }
    }
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    const limit = Math.min(CACHE_LIMIT_BYTES, estimate?.quota ? Math.floor(estimate.quota * 0.01) : CACHE_LIMIT_BYTES);
    if (buffer.byteLength > limit) return;
    db = await open(); const tx = db.transaction([META, DATA], 'readwrite'); const complete = done(tx);
    const metas = tx.objectStore(META), data = tx.objectStore(DATA);
    const records = await request(metas.getAll()) as Meta[];
    const newer = records.find((m) => m.key === key && m.to > to);
    if (newer) { await complete; return; }
    const now = Date.now(); let size = buffer.byteLength;
    const live = records.filter((m) => m.key !== key && now - m.used <= TTL).sort((a,b) => b.used - a.used);
    for (const m of records) if (m.key === key || now - m.used > TTL) { metas.delete(m.key); data.delete(m.key); }
    for (const m of live) { if (size + m.bytes <= limit) size += m.bytes; else { metas.delete(m.key); data.delete(m.key); } }
    metas.put({ key, bytes: buffer.byteLength, from, to, fullAt, used: now, compressed } satisfies Meta);
    data.put(buffer, key); await complete;
  } catch { /* Cache is best-effort; network data remains usable. */ } finally { db?.close(); }
}
export async function cacheStats(): Promise<{ bytes: number; count: number } | null> {
  let db: IDBDatabase | undefined;
  try { db = await open(); const rows = await request(db.transaction(META).objectStore(META).getAll()) as Meta[]; return { bytes: rows.reduce((n,m) => n + m.bytes, 0), count: rows.length }; }
  catch { return null; } finally { db?.close(); }
}
export async function clearCandleCache(): Promise<void> {
  let db: IDBDatabase | undefined;
  try { db = await open(); const tx = db.transaction([META, DATA], 'readwrite'); const complete = done(tx); tx.objectStore(META).clear(); tx.objectStore(DATA).clear(); await complete; }
  catch { /* unavailable storage */ } finally { db?.close(); }
}
