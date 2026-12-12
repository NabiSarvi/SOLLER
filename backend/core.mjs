export class AppError extends Error {
  constructor(status, message, code = 'REQUEST_FAILED') { super(message); this.status = status; this.code = code; }
}
export function validAddress(value) {
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = 0n; for (const char of value) n = n * 58n + BigInt(alphabet.indexOf(char));
  let bytes = 0; while (n) { bytes++; n >>= 8n; }
  return bytes + (value.match(/^1*/)?.[0].length || 0) === 32;
}
export function parseIds(text = '') {
  const ids = [...new Set(text.split(',').filter(Boolean))];
  if (!ids.length || ids.length > 100 || ids.some(id => !/^[a-z0-9][a-z0-9._-]{0,119}$/.test(id))) throw new AppError(400, 'Provide between 1 and 100 valid CoinGecko IDs.', 'INVALID_IDS');
  return ids.sort();
}
export class Cache {
  constructor(max = 500) { this.max = max; this.values = new Map(); this.pending = new Map(); }
  async get(key, ttl, factory, staleMs = 0) {
    const old = this.values.get(key), age = old ? Date.now() - old.time : Infinity;
    if (age < ttl) return { ...old, stale: false };
    if (this.pending.has(key)) return this.pending.get(key);
    const pending = (async () => {
      try {
        const item = { value: await factory(), time: Date.now(), stale: false };
        this.values.delete(key); this.values.set(key, item);
        while (this.values.size > this.max) this.values.delete(this.values.keys().next().value);
        return item;
      } catch (error) {
        if (old && age < ttl + staleMs) return { ...old, stale: true };
        throw error;
      } finally { this.pending.delete(key); }
    })();
    this.pending.set(key, pending); return pending;
  }
}
export function aggregateTokens(nativeLamports, accountResults) {
  const byMint = new Map();
  for (const result of accountResults) for (const account of result?.value || []) {
    const info = account?.account?.data?.parsed?.info, balance = info?.tokenAmount;
    if (!validAddress(info?.mint) || !/^\d+$/.test(balance?.amount || '') || !Number.isInteger(balance.decimals) || balance.decimals < 0 || balance.decimals > 30) continue;
    const amount = BigInt(balance.amount); if (amount === 0n) continue;
    const existing = byMint.get(info.mint);
    if (existing && existing.decimals !== balance.decimals) throw new AppError(502, 'Inconsistent token balance data.', 'BAD_RPC_DATA');
    byMint.set(info.mint, { mint: info.mint, raw: (existing?.raw || 0n) + amount, decimals: balance.decimals });
  }
  return [{ id: 'solana', symbol: 'SOL', name: 'Solana', amount: nativeLamports / 1e9 }, ...Array.from(byMint.values(), x => ({ mint: x.mint, amount: Number(x.raw) / 10 ** x.decimals, rawAmount: String(x.raw), decimals: x.decimals }))];
}
export function perspectiveFor(prices) {
  const sol = prices.solana, btc = prices.bitcoin, change = sol?.usd_24h_change;
  const signed = n => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
  if (Number.isFinite(change) && change > 0) return { text: 'A little green. A little perspective.', context: `SOL ${signed(change)} over the last 24 hours.`, kind: 'market', source: 'https://www.coingecko.com/en/coins/solana' };
  if (Number.isFinite(change) && Number.isFinite(btc?.usd_24h_change) && change < 0 && btc.usd_24h_change < change) return { text: 'Red day. A wider lens.', context: `24h: SOL ${signed(change)}, BTC ${signed(btc.usd_24h_change)}. SOL declined less in this window.`, kind: 'market', source: 'https://www.coingecko.com/en/coins/solana' };
  return { text: 'One candle. Not the whole story.', context: Number.isFinite(change) ? `SOL ${signed(change)} over the last 24 hours. Keep the numbers in context.` : 'Market changes are temporarily unavailable.', kind: 'perspective', source: 'https://www.coingecko.com/en/coins/solana' };
}
