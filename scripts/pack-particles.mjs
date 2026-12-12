import {readFile,writeFile,mkdir,readdir,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';import {brotliCompressSync,gzipSync,constants} from 'node:zlib';
import {encodeParticles,decodeParticles} from '../src/particle-codec.js';
for(const file of await readdir('public/particles'))if(/^(hero|SOL|JUP|JTO|USDC|nebula|connection)-[a-f0-9]{12}\.pbin(?:\.br|\.gz)?$/.test(file))await unlink('public/particles/'+file);
const manifest={},report=[];await mkdir('src/generated',{recursive:true});
for(const name of ['hero','SOL','JUP','JTO','USDC','nebula','connection']){
 const original=await readFile('public/particles/'+name+'.bin'),packed=encodeParticles(original),decoded=decodeParticles(packed.buffer);
 if(!original.equals(Buffer.from(decoded.buffer)))throw Error('Lossless verification failed: '+name);
 const hash=createHash('sha256').update(packed).digest('hex').slice(0,12),path='public/particles/'+name+'-'+hash+'.pbin';
 const br=brotliCompressSync(packed,{params:{[constants.BROTLI_PARAM_QUALITY]:9}}),gz=gzipSync(packed,{level:9});
 await Promise.all([writeFile(path,packed),writeFile(path+'.br',br),writeFile(path+'.gz',gz)]);manifest[name]=path.replace('public','');report.push({name,original:original.length,packed:packed.length,br:br.length,gzip:gz.length});
}
await writeFile('src/generated/particles.json',JSON.stringify(manifest));await mkdir('.local',{recursive:true});await writeFile('.local/particle-sizes.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
