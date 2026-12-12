import {readdir,readFile,writeFile}from'node:fs/promises';import{brotliCompressSync,gzipSync,constants}from'node:zlib';
for(const name of await readdir('dist/particles'))if(/-[a-f0-9]{12}\.pbin$/.test(name)){const p='dist/particles/'+name,b=await readFile(p);await writeFile(p+'.br',brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:9}}));await writeFile(p+'.gz',gzipSync(b,{level:9}));}
console.log('Particle transport representations prepared.');
