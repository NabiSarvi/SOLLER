import test from 'node:test';
import assert from 'node:assert/strict';
import { AppError, Cache, aggregateTokens, validAddress, parseIds, perspectiveFor } from '../backend/core.mjs';
import { createDataService } from '../backend/data.mjs';
import { createApi } from '../backend/api.mjs';
import { createServer } from 'node:http';
const WALLET='11111111111111111111111111111111',USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const account=(raw)=>({account:{data:{parsed:{info:{mint:USDC,tokenAmount:{amount:raw,decimals:6}}}}}});
test('validates decoded address length, not just base58 characters',()=>{assert(validAddress(WALLET));assert(validAddress(USDC));assert(!validAddress('1'.repeat(44)));assert(!validAddress('0'.repeat(32)));assert(!validAddress('<script>'));});
test('combines duplicate token accounts before decimal conversion',()=>{const result=aggregateTokens(2e9,[{value:[account('1000001'),account('2000002')]},{value:[account('3000003')]}]);assert.equal(result.length,2);assert.equal(result[1].rawAmount,'6000006');assert.equal(result[1].amount,6.000006);assert.equal(result[0].amount,2);});
test('deduplicates requests and serves explicitly marked stale data only on failure',async()=>{const c=new Cache();let count=0;const load=async()=>{count++;await new Promise(r=>setTimeout(r,10));return 7;};const [a,b]=await Promise.all([c.get('x',1000,load),c.get('x',1000,load)]);assert.equal(count,1);assert.equal(a.value,b.value);const stale=await c.get('x',0,()=>{throw Error('offline');},1000);assert.equal(stale.stale,true);await assert.rejects(c.get('z',0,()=>{throw Error('offline');},1000));});
test('relative-positive copy keeps both market declines explicit',()=>{const p=perspectiveFor({solana:{usd_24h_change:-3},bitcoin:{usd_24h_change:-5}});assert.match(p.context,/SOL -3.00%/);assert.match(p.context,/BTC -5.00%/);assert(!p.text.toLowerCase().includes('up'));});
test('price inputs are bounded, encoded IDs rather than arbitrary upstream URLs',()=>{assert.deepEqual(parseIds('solana,bitcoin,solana'),['bitcoin','solana']);assert.throws(()=>parseIds('https://bad.test'));assert.throws(()=>parseIds(Array.from({length:101},(_,i)=>'coin-'+i).join(',')));});
test('wallet: RPC fallback, duplicate accounts, broad mint metadata and server-only key',async()=>{let rpcCalls=0;const secret='test-only-secret';const fetcher=async(url,options={})=>{url=String(url);assert(!url.includes(secret));if(url.startsWith('https://rpc-a')){rpcCalls++;return Response.json({}, {status:429});}if(url.startsWith('https://rpc-b')){rpcCalls++;const body=JSON.parse(options.body);if(body.method==='getBalance')return Response.json({result:{value:1e9}});return Response.json({result:{value:body.params[1].programId.startsWith('Tokenkeg')?[account('1000000'),account('2000000')]:[]}});}assert.equal(options.headers['x-cg-pro-api-key'],secret);if(url.includes('/coins/list'))return Response.json([{id:'usd-coin',symbol:'USDC',name:'USD Coin',platforms:{solana:USDC}}]);return Response.json({solana:{usd:100,usd_24h_change:1,last_updated_at:1700000000},'usd-coin':{usd:1,usd_24h_change:0}});};const service=createDataService({env:{COINGECKO_API_KEY:secret,SOLANA_RPC_URLS:'https://rpc-a.test,https://rpc-b.test'},fetcher});const result=await service.wallet(WALLET);assert.equal(result.assets.length,2);assert.equal(result.assets[1].amount,3);assert.equal(result.assets[1].price,1);assert.equal(result.assets[1].id,'usd-coin');assert(!JSON.stringify(result).includes(secret));assert.equal(rpcCalls,6);await service.wallet(WALLET);assert.equal(rpcCalls,6);});
test('price failure preserves balances and makes unpriced status explicit',async()=>{const service=createDataService({env:{SOLANA_RPC_URLS:'https://rpc.test'},fetcher:async(url,options)=>{if(String(url).startsWith('https://rpc.test')){const body=JSON.parse(options.body);return Response.json({result:body.method==='getBalance'?{value:1e9}:{value:[]}});}return Response.json({}, {status:429});}});const result=await service.wallet(WALLET);assert.equal(result.assets[0].amount,1);assert.equal(result.assets[0].price,null);assert(result.warnings.length);});
test('API methods, validation, IP limit and health do not leak configuration',async(t)=>{const api=createApi({mode:'pro',wallet:async()=>{throw new AppError(400,'Invalid address.','INVALID_ADDRESS');}},{rateLimit:2});const server=createServer(async(req,res)=>{if(!await api(req,res)){res.writeHead(404);res.end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));const base='http://127.0.0.1:'+server.address().port;const health=await fetch(base+'/api/health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok',app:'SOLLER',marketData:'pro'});assert.equal((await fetch(base+'/api/wallet',{method:'POST'})).status,405);assert.equal((await fetch(base+'/api/wallet?address=bad')).status,400);assert.equal((await fetch(base+'/api/none')).status,404);const limited=await fetch(base+'/api/none');assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'60');});

import { compareBasket } from '../src/benchmark.js';
test('snapshot compares original quantities even after withdrawals and new deposits',()=>{const result=compareBasket([{id:'solana',symbol:'SOL',amount:10,price:100}],[{id:'solana',symbol:'SOL',amount:2,price:120}]);assert.equal(result.current,1200);assert.equal(result.delta,200);assert.equal(result.percent,20);});
test('saved asset absent from the wallet is repriced independently by coin ID',()=>{const result=compareBasket([{id:'solana',symbol:'SOL',amount:10,price:100}],[],{solana:{usd:90}});assert.equal(result.missing,0);assert.equal(result.current,900);assert.equal(result.delta,-100);});
test('missing saved prices stay unavailable; unpriced-at-capture tokens are explicit',()=>{const result=compareBasket([{id:'solana',symbol:'SOL',amount:10,price:100},{symbol:'UNKNOWN',amount:2,price:null}],[],{});assert.equal(result.missing,1);assert.equal(result.unpriced,1);});

import { groupHoldings } from '../src/holdings.js';
test('groups unnamed and strictly below-half-percent assets without losing balances',()=>{
 const assets=[{symbol:'SOL',nameKnown:true,amount:1,price:990},{symbol:'EDGE',nameKnown:true,amount:1,price:5},{symbol:'DUST',nameKnown:true,amount:1,price:4},{symbol:'abcd...efgh',nameKnown:false,amount:1,price:1},{symbol:'UNKNOWN',nameKnown:false,amount:30,price:null}];
 const r=groupHoldings(assets);assert.equal(r.total,1000);assert.deepEqual(r.display.map(a=>a.symbol),['SOL','EDGE','Others']);assert.equal(r.display[2].price,5);assert.equal(r.display[2].unpricedCount,1);assert.equal(r.display[2].members.length,3);assert.equal(r.display[1].share,.005);
 const unknown=groupHoldings([{symbol:'mint',nameKnown:false,amount:1,price:100}]);assert.equal(unknown.display[0].symbol,'Others');assert.equal(unknown.display[0].share,1);
 assert.equal(groupHoldings([{symbol:'mint',nameKnown:false,amount:1,price:null}]).display[0].price,null);
});
test('DEX metadata resolves exact unlisted mint, sanitizes symbol, and uses returned CoinGecko ID',async()=>{
 const mint='11111111111111111111111111111112';let calls=0;
 const service=createDataService({env:{COINGECKO_API_KEY:'test-secret',SOLANA_RPC_URLS:'https://rpc.test'},fetcher:async(url,options)=>{
  url=String(url);if(url.startsWith('https://rpc.test')){const b=JSON.parse(options.body);return Response.json({result:b.method==='getBalance'?{value:1e9}:{value:b.params[1].programId.startsWith('Tokenkeg')?[{account:{data:{parsed:{info:{mint,tokenAmount:{amount:'2000000',decimals:6}}}}}}]:[]}});}
  if(url.includes('/coins/list'))return Response.json([]);
  if(url.includes('/onchain/')){calls++;assert(url.includes(mint));assert.equal(options.headers['x-cg-pro-api-key'],'test-secret');return Response.json({data:[{attributes:{address:mint,name:'Test Token',symbol:'<NEW>',coingecko_coin_id:'new-token'}},{attributes:{address:USDC,name:'Wrong mint',symbol:'BAD'}}]});}
  return Response.json({solana:{usd:100},'new-token':{usd:2}});
 }});
 const r=await service.wallet(WALLET),token=r.assets.find(a=>a.mint===mint);assert.equal(token.symbol,'NEW');assert.equal(token.nameKnown,true);assert.equal(token.price,2);assert.equal(token.metadataSource,'CoinGecko Onchain');assert.equal(calls,1);
});
test('DEX failure leaves raw balances available and unresolved mint grouped',async()=>{
 const mint='11111111111111111111111111111112';
 const service=createDataService({env:{SOLANA_RPC_URLS:'https://rpc.test'},fetcher:async(url,options)=>{
  url=String(url);if(url.startsWith('https://rpc.test')){const b=JSON.parse(options.body);return Response.json({result:b.method==='getBalance'?{value:1e9}:{value:b.params[1].programId.startsWith('Tokenkeg')?[{account:{data:{parsed:{info:{mint,tokenAmount:{amount:'1000000',decimals:6}}}}}}]:[]}});}
  if(url.includes('/coins/list'))return Response.json([]);if(url.includes('/onchain/'))return Response.json({}, {status:403});return Response.json({solana:{usd:100}});
 }});const r=await service.wallet(WALLET);assert.equal(r.assets[1].amount,1);assert.equal(r.assets[1].nameKnown,false);assert.equal(groupHoldings(r.assets).display.at(-1).symbol,'Others');assert(r.warnings.some(w=>w.includes('DEX')));
});

import { composeHoldings } from '../src/composition.js';
test('composition frames skewed size distributions and keeps islands inside the canvas',()=>{
 for(const shares of [[1],[.8,.18,.02,0],[.64,.16,.15,.02,.01,.01,.01],[.12,.12,.12,.12,.12,.12,.12,.12,.04]]){
  const shapes=shares.map((share,i)=>{const w=2.2+Math.sqrt(share)*7.8;return {share,left:-w*.45,right:w*.45,top:w*.17,bottom:-w*.32};});
  const {positions,height}=composeHoldings(shapes);assert.equal(positions.length,shares.length);
  positions.forEach(([x,y],i)=>{assert(Number.isFinite(x)&&Number.isFinite(y));assert(y+shapes[i].top<height/2);assert(y+shapes[i].bottom>-height/2);assert(x+shapes[i].left>=-7);assert(x+shapes[i].right<=7);});
  if(positions.length>1)assert.notEqual(positions[0][1],positions[1][1]);
 }
});

import { encodeParticles,decodeParticles } from '../src/particle-codec.js';
import { acceptedEncodings } from '../backend/static.mjs';
test('lossless particle codec preserves every float bit including signed zero and NaN payloads',()=>{
 const bits=new Uint32Array(6000);for(let i=0;i<bits.length;i++)bits[i]=i%6<3?(Math.imul(i+1,2654435761)>>>0):[0,0x80000000,0x7fc00123,0x3f800000][i%4];
 const packed=encodeParticles(new Uint8Array(bits.buffer));assert.deepEqual(new Uint32Array(decodeParticles(packed.buffer).buffer),bits);assert.throws(()=>decodeParticles(packed.buffer.slice(0,-1)));
});
test('static encoding negotiation respects q=0 and chooses Brotli only when supported',()=>{assert.deepEqual(acceptedEncodings('gzip, br'),['br','gzip']);assert.deepEqual(acceptedEncodings('br;q=0,gzip;q=0.8'),['gzip']);assert.deepEqual(acceptedEncodings('identity'),[]);assert.deepEqual(acceptedEncodings('gzip;q=1,br;q=0.5'),['gzip','br']);});
