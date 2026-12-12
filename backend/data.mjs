import { AppError, Cache, aggregateTokens, validAddress, parseIds, perspectiveFor } from './core.mjs';
const TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const KNOWN = new Map([
  ['So11111111111111111111111111111111111111112', { id:'solana', symbol:'wSOL', name:'Wrapped SOL' }],
  ['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', { id:'usd-coin', symbol:'USDC', name:'USD Coin' }],
  ['JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', { id:'jupiter-exchange-solana', symbol:'JUP', name:'Jupiter' }]
]);
export function createDataService({ env = process.env, fetcher = fetch } = {}) {
  const cache = new Cache(500), indexCache = new Cache(2), dexCache = new Cache(200);
  const key = env.COINGECKO_API_KEY?.trim();
  const base = key ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
  const endpoints = (env.SOLANA_RPC_URLS || 'https://api.mainnet-beta.solana.com,https://solana-rpc.publicnode.com').split(',').map(x => x.trim()).filter(Boolean);
  for (const endpoint of endpoints) if (!/^https:\/\//.test(endpoint)) throw new Error('SOLANA_RPC_URLS must use HTTPS.');
  let cgCooldown = 0, active = 0; const waiting = [];
  async function gated(fn) {
    if (active >= 3) { if (waiting.length >= 20) throw new AppError(503, 'Server is busy. Please try again shortly.', 'BUSY'); await new Promise(resolve => waiting.push(resolve)); }
    active++;
    try { return await fn(); } finally { active--; waiting.shift()?.(); }
  }
  async function cg(path, params) {
    if (Date.now() < cgCooldown) throw new AppError(503, 'CoinGecko is cooling down. Please try again shortly.', 'PRICE_RATE_LIMIT');
    return gated(async () => {
      let response;
      try { response = await fetcher(`${base}${path}?${new URLSearchParams(params)}`, { headers: key ? { 'x-cg-pro-api-key':key } : {}, signal: AbortSignal.timeout(15000) }); }
      catch { throw new AppError(503, 'CoinGecko is temporarily unreachable.', 'PRICE_UNAVAILABLE'); }
      if (response.status === 429) { cgCooldown = Date.now() + 60000; throw new AppError(503, 'CoinGecko request limit reached. Please try again in a minute.', 'PRICE_RATE_LIMIT'); }
      if (response.status === 401 || response.status === 403) throw new AppError(503, 'Market-data access needs attention. Please try again later.', 'PRICE_ACCESS');
      if (!response.ok) throw new AppError(503, 'CoinGecko prices are temporarily unavailable.', 'PRICE_UNAVAILABLE');
      return response.json();
    });
  }
  async function index() {
    const result = await indexCache.get('solana', 86400000, async () => {
      const coins = await cg('/coins/list', { include_platform:'true' });
      if (!Array.isArray(coins)) throw new AppError(502, 'Invalid token metadata response.', 'BAD_PRICE_DATA');
      const map = new Map(KNOWN);
      for (const coin of coins) if (validAddress(coin.platforms?.solana) && /^[a-z0-9][a-z0-9._-]{0,119}$/.test(coin.id || '')) map.set(coin.platforms.solana, { id:coin.id, symbol: String(coin.symbol || '').replace(/[<>&\"']/g,'').slice(0,24).toUpperCase(), name:String(coin.name || '').slice(0,100) });
      map.set('So11111111111111111111111111111111111111112', KNOWN.get('So11111111111111111111111111111111111111112'));
      return map;
    }, 86400000 * 7);
    return result.value;
  }
  async function dexNames(mints) {
    const found = new Map(), batches = [];
    // Bound work on wallets containing thousands of dust/spam mints.
    const selected = [...new Set(mints)].slice(0,100).sort();
    for(let i=0;i<selected.length;i+=50)batches.push(selected.slice(i,i+50));
    await Promise.all(batches.map(async batch=>{
      const result=await dexCache.get('names:'+batch.join(','),3600000,async()=>{
        const response=await cg('/onchain/networks/solana/tokens/multi/'+batch.join(','),{});
        if(!Array.isArray(response.data))throw new AppError(502,'Invalid DEX metadata response.','BAD_METADATA');
        const allowed=new Set(batch), entries=[];
        for(const token of response.data){const a=token.attributes;
          if(!a||!allowed.has(a.address))continue;
          const clean=value=>String(value||'').replace(/[<>&"']/g,'').trim();
          const name=clean(a.name).slice(0,100),symbol=clean(a.symbol).slice(0,24);
          if(!name||!symbol)continue;
          const id=/^[a-z0-9][a-z0-9._-]{0,119}$/.test(a.coingecko_coin_id||'')?a.coingecko_coin_id:undefined;
          entries.push([a.address,{name,symbol,...(id?{id}:{}),metadataSource:'CoinGecko Onchain'}]);
        }
        return entries;
      },86400000);
      for(const [mint,metadata] of result.value)found.set(mint,metadata);
    }));
    return found;
  }
  async function prices(ids) {
    const clean = parseIds(ids.join(','));
    const result = await cache.get('prices:' + clean.join(','), 60000, () => cg('/simple/price', { ids:clean.join(','), vs_currencies:'usd', include_24hr_change:'true', include_last_updated_at:'true', include_market_cap:'true', include_24hr_vol:'true' }), 300000);
    return { prices:result.value, fetchedAt:result.time, stale:result.stale, source:'CoinGecko' };
  }
  async function rpc(method, params) {
    return gated(async () => {
      for (const endpoint of endpoints) {
        try {
          const response = await fetcher(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}), signal:AbortSignal.timeout(10000) });
          if (!response.ok) continue; const json = await response.json(); if (json.error || !json.result) continue; return json.result;
        } catch { /* Try the next configured read-only RPC. */ }
      }
      throw new AppError(503, 'Free Solana RPC services are busy. Your assets are safe; try again shortly.', 'RPC_UNAVAILABLE');
    });
  }
  async function wallet(address) {
    if (!validAddress(address)) throw new AppError(400, 'Enter a valid Solana public address.', 'INVALID_ADDRESS');
    const result = await cache.get('wallet:' + address, 60000, async () => {
      const [balance, ...accounts] = await Promise.all([rpc('getBalance',[address,{commitment:'confirmed'}]), ...TOKEN_PROGRAMS.map(programId => rpc('getTokenAccountsByOwner',[address,{programId},{encoding:'jsonParsed',commitment:'confirmed'}]))]);
      if (!Number.isFinite(balance.value) || balance.value < 0) throw new AppError(502, 'Invalid balance response.', 'BAD_RPC_DATA');
      const balances = aggregateTokens(balance.value, accounts), warnings = [];
      let metadata; try { metadata = await index(); } catch { metadata = KNOWN; warnings.push('Some token names could not be refreshed.'); }
      const unknown=balances.filter(a=>a.mint&&!metadata.get(a.mint)?.name);
      let dex=new Map();
      if(unknown.length){try{dex=await dexNames(unknown.map(a=>a.mint));}catch{warnings.push('DEX token names could not be refreshed; unidentified assets are grouped under Others.');}}
      if(unknown.length>100)warnings.push('Some token names remain unavailable and are grouped under Others.');
      let assets = balances.map(a => {const info=metadata.get(a.mint)||dex.get(a.mint)||{};return {...a,...info,nameKnown:Boolean(a.name||info.name),symbol:a.symbol||info.symbol||a.mint.slice(0,4)+'...'+a.mint.slice(-4)};});
      const ids = [...new Set(assets.map(a => a.id).filter(Boolean))]; let quote = { prices:{}, fetchedAt:null, stale:false };
      try {
        for (let i=0;i<ids.length;i+=100) { const part = await prices(ids.slice(i,i+100)); Object.assign(quote.prices,part.prices); quote.fetchedAt=part.fetchedAt; quote.stale ||= part.stale; }
      } catch { warnings.push('Prices are unavailable for some or all assets. Balances remain on-chain values.'); }
      assets = assets.map(a => { const p=quote.prices[a.id], price=Number.isFinite(p?.usd)&&p.usd>=0?p.usd:null; return {...a,price,change:Number.isFinite(p?.usd_24h_change)?p.usd_24h_change:null,priceUpdatedAt:p?.last_updated_at? p.last_updated_at*1000:null}; });
      return { address, assets, updated:Date.now(), priceFetchedAt:quote.fetchedAt, stalePrices:quote.stale, warnings, source:{balances:'Solana mainnet',prices:'CoinGecko'} };
    });
    return {...result.value,cached:Date.now()-result.time>1000};
  }
  async function market() { const quote=await prices(['solana','bitcoin']);return {...quote,perspective:perspectiveFor(quote.prices)}; }
  async function history(id) {
    if (!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(id || '')) throw new AppError(400,'Invalid coin ID.');
    const result=await cache.get('history:'+id,3600000,async()=>{
      const data=await cg('/coins/'+id+'/market_chart',{vs_currency:'usd',days:'91',interval:'daily'});
      return (data.prices || []).filter(([t,p])=>Number.isFinite(t)&&Number.isFinite(p)&&p>=0).sort((a,b)=>a[0]-b[0]);
    });
    return {prices:result.value};
  }
  async function overview(id) {
    if(!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(id||''))throw new AppError(400,'Invalid coin ID.');
    return (await cache.get('overview:'+id,300000,async()=>{
      const rows=await cg('/coins/markets',{vs_currency:'usd',ids:id,price_change_percentage:'7d,30d'});
      return rows.find(r=>r.id===id)||{};
    })).value;
  }
  async function tokenDetails(mint) {
    if (!validAddress(mint)) throw new AppError(400,'Invalid token address.');
    const result=await cache.get('details:'+mint,300000,async()=>{
      const path='/onchain/networks/solana/tokens/'+mint;
      const [info,pools]=await Promise.allSettled([cg(path+'/info',{}),cg(path+'/pools',{})]);
      if(info.status==='rejected'&&pools.status==='rejected')throw info.reason;
      const a=info.value?.data?.attributes;
      const pool=pools.value?.data?.[0]?.attributes;
      const extra=pool?.address?await cg('/onchain/networks/solana/pools/'+encodeURIComponent(pool.address),{}).catch(()=>null):null;
      const pair=extra?.data?.attributes||pool;

      return {lockedLiquidity:pair?.locked_liquidity_percentage,transactions:pair?.transactions?.h24,
        distribution:a?.holders?.distribution_percentage,created:a?.gt_created_at,score:a?.gt_score,
        poolCreated:pool?.pool_created_at,address:pool?.address,name:a?.name,description:a?.description?.slice(0,2000),holders:a?.holders?.count,
        top10:a?.holders?.distribution_percentage?.top_10,mintAuthority:a?.mint_authority,
        freezeAuthority:a?.freeze_authority,pool:pool?.name,liquidity:pool?.reserve_in_usd,volume:pool?.volume_usd?.h24};
    });
    return result.value;
  }
  return { wallet, prices, market, history, overview, tokenDetails, configured:Boolean(key), mode:key?'pro':'public' };
}
