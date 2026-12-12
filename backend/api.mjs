import { AppError, parseIds } from './core.mjs';
export function createApi(data, { trustProxy = false, rateLimit = 40 } = {}) {
  const clients = new Map();
  return async function api(req, res) {
    const url = new URL(req.url,'http://localhost');
    if (!url.pathname.startsWith('/api/')) return false;
    res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
    const reply = (status,body) => { res.statusCode=status;res.end(JSON.stringify(body)); };
    if (req.method !== 'GET') { res.setHeader('Allow','GET');reply(405,{error:'Only GET requests are supported.',code:'METHOD_NOT_ALLOWED'});return true; }
    if (url.pathname === '/api/health') { reply(200,{status:'ok',app:'SOLLER',marketData:data.mode});return true; }
    const address=req.socket.remoteAddress || 'unknown';
    const ip=trustProxy && /^127\.|^::ffff:127\.|^::1$/.test(address)? String(req.headers['x-real-ip'] || address):address;
    const now=Date.now();let bucket=clients.get(ip);if(!bucket || now-bucket.time>60000){bucket={time:now,count:0};clients.delete(ip);clients.set(ip,bucket);}bucket.count++;
    while(clients.size>10000)clients.delete(clients.keys().next().value);
    if(bucket.count>rateLimit){res.setHeader('Retry-After','60');reply(429,{error:'Too many requests. Please wait a minute.',code:'RATE_LIMIT'});return true;}
    try {
      if(url.pathname==='/api/wallet') reply(200,await data.wallet(url.searchParams.get('address')));
      else if(url.pathname==='/api/prices')reply(200,await data.prices(parseIds(url.searchParams.get('ids') || '')));
      else if(url.pathname==='/api/history')reply(200,await data.history(url.searchParams.get('id')));
      else if(url.pathname==='/api/overview')reply(200,await data.overview(url.searchParams.get('id')));
      else if(url.pathname==='/api/token-details')reply(200,await data.tokenDetails(url.searchParams.get('mint')));
      else if(url.pathname==='/api/market')reply(200,await data.market());
      else reply(404,{error:'API route not found.',code:'NOT_FOUND'});
    } catch(error) { const safe=error instanceof AppError;reply(safe?error.status:503,{error:safe?error.message:'Data is temporarily unavailable. Please try again.',code:safe?error.code:'UNAVAILABLE'}); }
    return true;
  };
}
