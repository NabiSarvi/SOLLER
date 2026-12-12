// Lossless column dictionary encoding: float32 bit patterns are preserved exactly.
export function encodeParticles(source){
 const bytes=new Uint8Array(source),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length%24)throw Error('Invalid particle buffer');const n=bytes.length/24,parts=[];
 const header=new Uint8Array(8);header.set([83,76,80,49]);new DataView(header.buffer).setUint32(4,n,true);parts.push(header);
 for(let c=0;c<6;c++){
  const values=new Uint32Array(n),dictionary=new Map();for(let i=0;i<n;i++){const v=view.getUint32(i*24+c*4,true);values[i]=v;if(dictionary.size<=65536&&!dictionary.has(v))dictionary.set(v,dictionary.size);}
  const size=dictionary.size<=65536&&dictionary.size*4+n*(dictionary.size<=256?1:2)<n*4?dictionary.size:0,width=size?(size<=256?1:2):4,length=4+size*4+n*width,part=new Uint8Array((length+3)&~3),p=new DataView(part.buffer);p.setUint32(0,size,true);
  if(size)for(const [value,index] of dictionary)p.setUint32(4+index*4,value,true);
  const offset=4+size*4;for(let i=0;i<n;i++){const v=size?dictionary.get(values[i]):values[i];if(width===1)p.setUint8(offset+i,v);else if(width===2)p.setUint16(offset+i*2,v,true);else p.setUint32(offset+i*4,v,true);}
  parts.push(part);
 }
 const result=new Uint8Array(parts.reduce((sum,p)=>sum+p.length,0));let offset=0;for(const p of parts){result.set(p,offset);offset+=p.length;}return result;
}
export function decodeParticles(buffer){
 const view=new DataView(buffer);if(view.byteLength<8||view.getUint32(0,true)!==0x31504c53)throw Error('Invalid particle format');
 const n=view.getUint32(4,true);if(n>1000000)throw Error('Particle buffer exceeds limit');const out=new Uint32Array(n*6);let offset=8;
 for(let c=0;c<6;c++){const size=view.getUint32(offset,true);if(size>65536)throw Error('Invalid particle palette');const width=size?(size<=256?1:2):4,palette=offset+4,start=palette+size*4,end=start+n*width;if(end>view.byteLength)throw Error('Incomplete particle buffer');
 for(let i=0;i<n;i++){const code=width===1?view.getUint8(start+i):width===2?view.getUint16(start+i*2,true):view.getUint32(start+i*4,true);if(size&&code>=size)throw Error('Invalid palette index');out[i*6+c]=size?view.getUint32(palette+code*4,true):code;}offset=(end+3)&~3;
 }if(offset!==view.byteLength)throw Error('Unexpected particle data');return new Float32Array(out.buffer);
}
