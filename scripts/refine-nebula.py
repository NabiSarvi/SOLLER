from pathlib import Path
p=Path('src/main.js');s=p.read_text(encoding='utf-8')
s=s.replace('float amplitude=mix(.065,.045,uProgress)*uMotion;', 'float amplitude=mix(.19,.045,uProgress)*uMotion;')
s=s.replace('vec3 p=mix(aFrom,position,uProgress);vColor=mix(aFromColor,color,uProgress);', '''float progress=clamp((uProgress-seed*.16)/.84,0.,1.);progress=progress*progress*(3.-2.*progress);vec3 p=mix(aFrom,position,progress);vColor=mix(aFromColor,color,progress);
float journey=sin(progress*3.14159265);p.xy+=vec2(sin(seed*19.+progress*6.28),cos(seed*23.+progress*6.28))*journey*(.35+seed*.7);''')
a=s.index('// Thirty reusable');b=s.index('const pool=particleObject',a)
s=s[:a]+'''// Thirty visibly different outlines: six profiles, five asymmetric ledge/undercut treatments.
const ROCK_VARIANTS=Array.from({length:30},(_,i)=>({id:i,base:['SOL','JUP','JTO','USDC'][(i*7)%4],profile:i%6,treatment:Math.floor(i/6),stretch:[1.2,.85,1.06,.96,1.32,.92][i%6],height:[.86,1.28,1.05,1.14,.82,1.19][i%6],skew:((i*7)%9-4)*.045,ridge:((i*11)%7-3)*.025}));
function variantFor(a,index){let n=0;for(const c of a.mint||a.symbol)n=(n*31+c.charCodeAt(0))>>>0;let id=(n+index*7)%30;const used=new Set(islands.map(x=>x.variant.id));while(used.has(id))id=(id+1)%30;return ROCK_VARIANTS[id];}
function warpRock(x,y,v){const bottom=Math.max(0,-y),edge=Math.abs(x)*2;let xx=x,yy=y;
if(v.profile===0){xx*=1+.26*Math.sin(y*16);yy+=.045*Math.sin(x*17);}
if(v.profile===1){xx*=.86+.45*bottom;yy-=bottom*.36;}
if(v.profile===2){xx+=Math.sin(y*13)*.09;yy+=x*.20;}
if(v.profile===3){xx*=1-.25*edge;yy+=.10*Math.cos(x*8);}
if(v.profile===4){xx*=1+.32*Math.max(0,y);yy-=.12*Math.abs(x);}
if(v.profile===5){xx+=.12*Math.sin(x*9+y*8);yy+=.055*Math.sin(x*21);}
xx+=bottom*(v.treatment-2)*.16;yy+=Math.sin(x*(11+v.treatment*3)+v.id)*(.012+v.treatment*.009)*edge;
return [xx*v.stretch+yy*v.skew,yy*v.height];}
const POOL_COUNT=140000,idlePositions=[],idleColors=[];
// A spiral nebula, sampled with exactly the same teal/violet material as the rocks.
for(let i=0;i<POOL_COUNT;i++){const phase=i/POOL_COUNT*42.5,arm=i%3,rad=Math.pow(Math.random(),.60)*6.8,angle=phase+arm*Math.PI*2/3+rad*.48;const spread=(Math.random()-.5)*(.3+rad*.11);idlePositions.push(Math.cos(angle)*rad+spread,Math.sin(angle)*rad*.46+spread*.7,(Math.random()-.5)*.3);const source=referenceData[['SOL','JUP','JTO','USDC'][i%4]],j=(i%(source.length/6))*6;idleColors.push(source[j+3],source[j+4],source[j+5]);}
''' + s[b:]
s=s.replace("Dancing particles: Put your Solana address.","A living Solana-colored nebula. Enter a wallet to gather its particles into your holdings.")
s=s.replace('Shared prompt-to-holdings particle population','Shared nebula-to-holdings particle population')
s=s.replace("if(assets.length){formationPending=true;forming=false;pool.visible=false;", "if(assets.length){formationPending=true;forming=false;pool.visible=true;pool.material.uniforms.uProgress.value=0;")
s=s.replace("width/(displayName.length*.8)","width/(displayName.length*.8)")
s=s.replace("size:Math.min(.52,width/(displayName.length*.8)),depth:.065", "size:Math.min(width*.075*Math.pow(Math.max(.01,a.share)/.585,.18),width*.42/(displayName.length*.7)),depth:.045")
s=s.replace("title.position.set(0,width*.08,width*.13+.2);group.add(title);", """title.position.set(0,width*.105,.18);title.renderOrder=5;
const shadowMaterial=new THREE.MeshBasicMaterial({color:0x000009,transparent:true,opacity:0,depthWrite:false});const shadow=new THREE.Mesh(geometry.clone(),shadowMaterial);shadow.rotation.copy(title.rotation);shadow.position.copy(title.position).add(new THREE.Vector3(.026,-.038,-.025));shadow.scale.set(1.045,1.06,.18);shadow.renderOrder=4;group.add(shadow,title);""")
s=s.replace('return {group,title,label,a,width,variant,','return {group,title,shadow,label,a,width,variant,')
s=s.replace('const x=data[j]*item.width*v.stretch,y=data[j+1]*item.width*v.height;', 'const warped=warpRock(data[j],data[j+1],v),x=warped[0]*item.width,y=warped[1]*item.width;')
s=s.replace('pos[i*3]=x+y*v.skew+', 'pos[i*3]=x+')
s=s.replace('y+Math.sin(x*4)*v.ridge+item.baseY','y+item.baseY')
s=s.replace("pool.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));}", "pool.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));pool.geometry.setAttribute('aFromColor',new THREE.BufferAttribute(col.slice(),3));}")
s=s.replace('forming=false;pool.visible=false;if(entered)', 'forming=false;pool.visible=true;pool.material.uniforms.uProgress.value=0;if(entered)')
s=s.replace('(now-born)/2200','(now-born)/3200')
s=s.replace('const ease=1-Math.pow(1-formationProgress,3);','const ease=formationProgress;')
s=s.replace('i.title.material.forEach(m=>m.opacity=opacity);','i.title.material.forEach(m=>m.opacity=opacity);i.shadow.material.opacity=opacity*.82;')
p.write_text(s,encoding='utf-8')
