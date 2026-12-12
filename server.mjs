import { createServer as httpServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDataService } from './backend/data.mjs';
import { createApi } from './backend/api.mjs';
import { acceptedEncodings } from './backend/static.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
// Optional local file. Runtime environment always takes precedence.
try { const contents=(await readFile(resolve(root,'.env'),'utf8')).replace(/^\uFEFF/,'');for(const line of contents.split(/\r?\n/)){const match=line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);if(match && process.env[match[1]]===undefined)process.env[match[1]]=match[2].replace(/^(['"])(.*)\1$/,'$2');} }catch(error){if(error.code!=='ENOENT')throw error;}
export const SECURITY_HEADERS={
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
};
const data=createDataService(),api=createApi(data,{trustProxy:process.env.TRUST_PROXY==='1'});
const production=process.env.NODE_ENV==='production',port=Number(process.env.PORT || (production?5180:5173)),host=process.env.HOST || '127.0.0.1';
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
function headers(res){for(const [key,value] of Object.entries(SECURITY_HEADERS))if(production||key!=='Content-Security-Policy')res.setHeader(key,value);}
const dist=resolve(root,'dist'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.bin':'application/octet-stream','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2'};
if(production){
 await stat(resolve(dist,'index.html'));
 const server=httpServer(async(req,res)=>{headers(res);try{if(await api(req,res))return;if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}const url=new URL(req.url,'http://localhost');let path;try{path=decodeURIComponent(url.pathname);}catch{res.writeHead(400);res.end();return;}if(path.includes('\0')||path.includes('\\')){res.writeHead(400);res.end();return;}const file=resolve(dist,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(dist+sep)){res.writeHead(403);res.end();return;}let info;try{info=await stat(file);}catch{res.writeHead(404);res.end('Not found');return;}if(!info.isFile()){res.writeHead(404);res.end();return;}let representation=file;res.setHeader('Vary','Accept-Encoding');for(const encoding of acceptedEncodings(req.headers['accept-encoding'])){try{const candidate=file+(encoding==='br'?'.br':'.gz'),candidateInfo=await stat(candidate);if(candidateInfo.isFile()){representation=candidate;info=candidateInfo;res.setHeader('Content-Encoding',encoding);break;}}catch{}}res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.setHeader('Content-Length',info.size);res.setHeader('Cache-Control',(path.startsWith('/assets/')||/^\/particles\/[^/]+-[a-f0-9]{12}\.pbin$/.test(path))?'public, max-age=31536000, immutable':path.startsWith('/particles/')?'public, max-age=3600':'no-cache');if(req.method==='HEAD'){res.end();return;}const stream=createReadStream(representation);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);}catch{if(!res.headersSent)res.writeHead(500);res.end('Server error');}});
 server.requestTimeout=30000;server.headersTimeout=15000;server.keepAliveTimeout=5000;
 server.listen(port,host,()=>console.log(`SOLLER production: http://${host}:${port} (CoinGecko ${data.mode})`));
 const close=()=>server.close(()=>process.exit(0));process.on('SIGTERM',close);process.on('SIGINT',close);
}else{
 const {createServer}=await import('vite');const vite=await createServer({server:{host,port,strictPort:true},plugins:[{name:'soller-api',configureServer(s){s.middlewares.use(async(req,res,next)=>{headers(res);if(!await api(req,res))next();});}}]});await vite.listen();vite.printUrls();
}
