from pathlib import Path
p=Path('src/main.js');s=p.read_text(encoding='utf-8');s=s.replace("import { OrbitControls } from 'three/addons/controls/OrbitControls.js';", "import { FontLoader } from 'three/addons/loaders/FontLoader.js';\nimport { TextGeometry } from 'three/addons/geometries/TextGeometry.js';\nimport fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';")
s=s.replace("let assets=demo,address='demo',isDemo=true,selected=null;", "let assets=[],address='',isDemo=false,selected=null;\nlet remembered;try{remembered=JSON.parse(localStorage.getItem('soller-wallet'));if(remembered?.address&&Array.isArray(remembered.assets)){assets=remembered.assets;address=remembered.address;}}catch{}")
s=s.replace('Sample wallet · <button type="button" id="demo">Replay</button>', 'Enter your public Solana address. <button type="button" id="demo">Try sample wallet</button>')
s=s.replace('♧ Drag to explore','Move your cursor through the particles').replace('Reset view ⟲','Replay formation')
a=s.index('let controls;if(!hero)');b=s.index('const resize=',a);s=s[:a]+s[b:];s=s.replace('return {s,cam,renderer,controls};','return {s,cam,renderer};')
a=s.index('function sculpture(');b=s.index('function showAsset',a)
s=s[:a]+'''
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const trail=[];let lastPointer=null;
window.addEventListener('pointermove',e=>{const now=performance.now();if(e.pointerType==='touch')return;if(lastPointer){const distance=Math.hypot(e.clientX-lastPointer.x,e.clientY-lastPointer.y);if(distance>.4){trail.unshift({x:e.clientX,y:e.clientY,time:now,power:Math.min(1,Math.max(.15,distance/Math.max(8,now-lastPointer.time)*1.4))});trail.length=Math.min(8,trail.length);}}lastPointer={x:e.clientX,y:e.clientY,time:now};},{passive:true});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget)lastPointer=null;});
function particleMaterial(){return new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,uniforms:{uSize:{value:1.55*Math.min(devicePixelRatio,1.7)},uTime:{value:0},uMotion:{value:reduced?0:1},uProgress:{value:1},uViewport:{value:new THREE.Vector2(1,1)},uTrail:{value:Array.from({length:8},()=>new THREE.Vector4())}},vertexShader:`
attribute vec3 aFrom;attribute vec3 aFromColor;varying vec3 vColor;
uniform float uSize,uTime,uMotion,uProgress;uniform vec2 uViewport;uniform vec4 uTrail[8];
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){float seed=hash(position);vec3 p=mix(aFrom,position,uProgress);vColor=mix(aFromColor,color,uProgress);
float amplitude=mix(.19,.025,uProgress)*uMotion;
p.x+=sin(uTime*(.7+seed)+seed*67.)*amplitude;p.y+=cos(uTime*(.65+seed*.5)+seed*53.)*amplitude;
vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);vec2 pixel=(clip.xy/clip.w*.5+.5)*uViewport;
float wake=0.;for(int j=0;j<8;j++){float d=length(pixel-uTrail[j].xy);wake=max(wake,exp(-d*d/1800.)*uTrail[j].z);}
vec2 scatter=vec2(sin(seed*173.),cos(seed*137.));clip.xy+=scatter*wake*48.*2./uViewport*clip.w*uMotion;
gl_Position=clip;gl_PointSize=uSize;
}`,fragmentShader:`varying vec3 vColor;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(min(vColor*1.35,vec3(1.)),smoothstep(.5,.18,r)*.95);}`,blending:THREE.NormalBlending});}
function particleObject(pos,col){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setAttribute('aFrom',new THREE.Float32BufferAttribute(pos.slice(),3));geo.setAttribute('aFromColor',new THREE.Float32BufferAttribute(col.slice(),3));const object=new THREE.Points(geo,particleMaterial());object.frustumCulled=false;return object;}
function sculpture(name,width){const data=referenceData[name],pos=[],col=[];for(let n=0;n<data.length;n+=6){pos.push(data[n]*width,data[n+1]*width,data[n+2]*width);col.push(data[n+3],data[n+4],data[n+5]);}return particleObject(pos,col);}
const logo=new THREE.Group(),logoCloud=sculpture('hero',7.8);logo.add(logoCloud);hero.s.add(logo);
world.s.add(new THREE.AmbientLight(0xffffff,2));const keyLight=new THREE.DirectionalLight(0xffffff,4);keyLight.position.set(-3,7,10);world.s.add(keyLight);
const font=new FontLoader().parse(fontData);
// Thirty reusable variations of the four approved reference silhouettes, without baked-in labels.
const ROCK_VARIANTS=Array.from({length:30},(_,i)=>({id:i,base:['SOL','JUP','JTO','USDC'][i%4],stretch: .90+(i%5)*.045,height:.92+Math.floor(i/5)*.028,skew:((i*7)%9-4)*.012,ridge:((i*11)%7-3)*.008}));
function variantFor(a,index){let n=0;for(const c of a.mint||a.symbol)n=(n*31+c.charCodeAt(0))>>>0;return ROCK_VARIANTS[(n+index)%30];}
const POOL_COUNT=140000;const idlePositions=[],idleColors=[];
const textCanvas=document.createElement('canvas');textCanvas.width=1600;textCanvas.height=320;const textContext=textCanvas.getContext('2d');textContext.fillStyle='white';textContext.font='bold 94px Courier New';textContext.textAlign='center';textContext.fillText('Put your Solana address',800,160);textContext.font='70px Courier New';textContext.fillText('↑',800,280);const pixels=textContext.getImageData(0,0,1600,320).data,glyph=[];for(let y=0;y<320;y+=2)for(let x=0;x<1600;x+=2)if(pixels[(y*1600+x)*4+3]>100)glyph.push([(x-800)/110,(170-y)/110]);
for(let i=0;i<POOL_COUNT;i++){if(i<POOL_COUNT*.72){const p=glyph[i%glyph.length];idlePositions.push(p[0]+(Math.random()-.5)*.025,p[1]+(Math.random()-.5)*.025,(Math.random()-.5)*.05);}else{const t=Math.random()*Math.PI*2,r=3+Math.random()*3.7;idlePositions.push(Math.cos(t)*r,Math.sin(t)*r*.42,(Math.random()-.5)*.1);}const k=i%3;idleColors.push(k===0?.12:.6,k===1?.22:.95,k===2?1:.8);}
const pool=particleObject(idlePositions,idleColors);world.s.add(pool);pool.material.uniforms.uProgress.value=0;
let islands=[],viewAssets=[],born=Infinity,entered=false,formationPending=false,forming=false,formationProgress=0;
const observer=new IntersectionObserver(entries=>{const entry=entries[0];if(entry.isIntersecting){entered=true;if(formationPending)startFormation();}else{entered=false;if(assets.length){formationPending=true;forming=false;pool.visible=false;for(const item of islands){item.label.style.opacity='0';item.group.visible=false;}}}},{threshold:.18});observer.observe($('.universe'));
function disposeGroup(g){g.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});world.s.remove(g);}
function makeIsland(a,index,count){const group=new THREE.Group(),width=2.2+Math.sqrt(a.share)*7.8,variant=variantFor(a,index);
const layout=[[-2.1,1.9],[4,-.3],[-3.6,-2.6],[4.5,-3.4]];if(count<=4){const [x,y]=layout[index]||[0,0];group.position.set(x,y,0);}else{const t=index/count*Math.PI*2;group.position.set(Math.cos(t)*4.7,Math.sin(t)*3.7,0);}
const displayName=a.symbol.length>12?a.symbol.slice(0,9)+'...':a.symbol;const geometry=new TextGeometry(displayName,{font,size:Math.min(.52,width/(displayName.length*.8)),depth:.065,curveSegments:4,bevelEnabled:true,bevelThickness:.012,bevelSize:.009,bevelSegments:2});geometry.computeBoundingBox();geometry.translate(-(geometry.boundingBox.max.x-geometry.boundingBox.min.x)/2,0,0);const material=[new THREE.MeshStandardMaterial({color:0xffffff,roughness:.24,metalness:.25,transparent:true,opacity:0}),new THREE.MeshStandardMaterial({color:0x9da5bb,roughness:.3,metalness:.4,transparent:true,opacity:0})];const title=new THREE.Mesh(geometry,material);title.rotation.set(-.48,-.08,-.10);title.position.set(0,width*.08,width*.13+.2);group.add(title);world.s.add(group);group.visible=false;
const label=document.createElement('button');label.className='asset-label';label.innerHTML=`<b>${a.symbol} &middot; ${(a.share*100).toFixed(0)}%</b><small>${a.price===null?'Price unavailable':money(a.amount*a.price)}</small><em class="${a.change<0?'red':''}">24h ${a.change==null?'Unavailable':`${a.change>=0?'+':''}${a.change.toFixed(1)}%`}</em>`;label.onclick=()=>showAsset(a);label.style.opacity='0';$('#labels').append(label);return {group,title,label,a,width,variant,baseY:group.position.y,radius:width/2};}
function setPoolTargets(){if(!islands.length)return;const pos=new Float32Array(POOL_COUNT*3),col=new Float32Array(POOL_COUNT*3);for(let i=0;i<POOL_COUNT;i++){const item=islands[Math.floor(i/POOL_COUNT*islands.length)],data=referenceData[item.variant.base],j=(i%(data.length/6))*6,v=item.variant;const x=data[j]*item.width*v.stretch,y=data[j+1]*item.width*v.height;pos[i*3]=x+y*v.skew+item.group.position.x;pos[i*3+1]=y+Math.sin(x*4)*v.ridge+item.baseY;pos[i*3+2]=data[j+2]*item.width;col[i*3]=data[j+3];col[i*3+1]=data[j+4];col[i*3+2]=data[j+5];}pool.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));pool.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));}
function startFormation(){if(!assets.length||!islands.length)return;formationPending=false;forming=true;born=performance.now();formationProgress=0;pool.visible=true;pool.material.uniforms.uProgress.value=0;for(const item of islands)item.group.visible=true;}
function idleState(){pool.geometry.setAttribute('position',new THREE.Float32BufferAttribute(idlePositions,3));pool.geometry.setAttribute('color',new THREE.Float32BufferAttribute(idleColors,3));pool.material.uniforms.uProgress.value=0;pool.visible=true;$('#total').textContent='—';$('#count').textContent='—';$('#allocation-list').textContent='';$('#data-label').textContent='Enter an address to see your holdings';$('#moment').disabled=true;$('#benchmark').textContent='';$('#benchmark-note').textContent='';$('#scene-label').textContent='';}
''' + s[b:]
s=s.replace("born=performance.now();$('#total')", "setPoolTargets();formationPending=true;forming=false;pool.visible=false;if(entered)startFormation();$('#moment').disabled=!assets.length;$('#total')")
s=s.replace('renderAssets();\n', "if(assets.length){renderAssets();$('#wallet').value=address;$('#wallet-status').firstChild.textContent='Saved wallet · cached balances. Refresh to update. ';}else idleState();\n",1)
a=s.index('const raycaster=');b=s.index("$('#wallet-form').onsubmit=",a)
s=s[:a]+'''
function updateUniforms(object,scene,t,now){const u=object.material.uniforms,r=scene.renderer.domElement.getBoundingClientRect();u.uTime.value=t;u.uViewport.value.set(r.width,r.height);for(let i=0;i<8;i++){const point=trail[i];if(point&&!reduced)u.uTrail.value[i].set(point.x-r.left,r.height-(point.y-r.top),point.power*Math.exp(-Math.max(0,now-point.time)/330),0);else u.uTrail.value[i].set(0,0,0,0);}}
function animate(now){requestAnimationFrame(animate);const t=now*.001;logo.rotation.set(0,0,0);logo.position.y=reduced?0:Math.sin(t*.6)*.035;updateUniforms(logoCloud,hero,t,now);hero.renderer.render(hero.s,hero.cam);updateUniforms(pool,world,t,now);
if(forming){formationProgress=reduced?1:Math.min(1,(now-born)/2200);const ease=1-Math.pow(1-formationProgress,3);pool.material.uniforms.uProgress.value=ease;for(const i of islands){i.group.visible=true;const opacity=Math.max(0,(formationProgress-.65)/.35);i.title.material.forEach(m=>m.opacity=opacity);i.label.style.opacity=String(opacity);}if(formationProgress===1)forming=false;}
for(const i of islands){const idx=islands.indexOf(i),v=new THREE.Vector3(idx%2===0?-i.radius*.7:i.radius*.65,i.radius*.48,0);i.group.localToWorld(v);v.project(world.cam);const el=$('#holdings-canvas');i.label.style.left=`${(v.x*.5+.5)*el.clientWidth}px`;i.label.style.top=`${(-v.y*.5+.5)*el.clientHeight}px`;}
world.renderer.domElement.dataset.state=assets.length?(formationPending?'waiting':forming?'forming':'formed'):'awaiting-address';world.renderer.domElement.dataset.rockVariants=String(ROCK_VARIANTS.length);hero.renderer.domElement.dataset.pointerWake=String(trail[0]?Math.exp(-(now-trail[0].time)/330):0);world.renderer.render(world.s,world.cam);}
requestAnimationFrame(animate);
$('#reset').onclick=()=>{if(assets.length)startFormation();else $('#wallet').focus();};
$('#demo').onclick=()=>{assets=demo;address='demo';isDemo=true;renderAssets();$('#wallet-status').firstChild.textContent='Illustrative sample wallet. ';};
''' + s[b:]
s=s.replace("assets=d.assets;address=input;isDemo=false;renderAssets();", "assets=d.assets;address=input;isDemo=false;try{localStorage.setItem('soller-wallet',JSON.stringify({address,assets,updated:Date.now()}));}catch{}renderAssets();")
s=s.replace("$('#loading').hidden=false;", "$('#loading').hidden=false;$('#loading').classList.add('reading');")
s=s.replace("$('#loading').hidden=true;button.disabled=false;", "$('#loading').hidden=true;button.disabled=false;")
p.write_text(s,encoding='utf-8')
