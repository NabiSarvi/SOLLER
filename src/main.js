import {enterRock} from './dive.js';
import * as THREE from 'three';

import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';

import './style.css';
import { compareBasket } from './benchmark.js';
import { groupHoldings } from './holdings.js';
import { composeHoldings } from './composition.js';
import particleManifest from './generated/particles.json';
import { decodeParticles } from './particle-codec.js';

async function main(){

const referenceData={};
async function loadSculpture(name,priority='low'){const response=await fetch(particleManifest[name],{priority});if(!response.ok)throw Error('Particle sculpture could not load');return [name,decodeParticles(await response.arrayBuffer())];}
const $=s=>document.querySelector(s);

const safeTicker=value=>String(value || 'Unknown').replace(/[<>&\"']/g,'').slice(0,24);
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);

const demo=[{symbol:'SOL',amount:82.4,price:175,change:-3.2},{symbol:'JUP',amount:5200,price:1.05,change:2.4},{symbol:'JTO',amount:800,price:3.6,change:-1.2},{symbol:'USDC',amount:1900,price:1,change:0}];

let assets=[],address='',isDemo=false;
let remembered;try{remembered=JSON.parse(localStorage.getItem('soller-wallet'));if(remembered?.address){address=remembered.address;}}catch{}

let benchmarkPrices=null;
let snapshot;try{snapshot=JSON.parse(localStorage.getItem('soller-snapshot'));}catch{}

$('#app').innerHTML=`<header><a class="brand" href="#"><span class="brand-mark"><i></i><i></i><i></i></span>SOLLER</a></header><main><section class="hero"><div class="hero-copy"><p class="kicker">Today’s perspective</p><h1>A little perspective.<br>Backed by real data.<span class="cursor">|</span></h1><p class="hero-sub">Loading the latest SOL market context…</p><p class="source">CoinGecko · checking freshness</p></div><div id="hero-canvas"></div><a class="explore" href="#portfolio">↓ Explore your wallet</a></section><section id="portfolio"><h2>Your portfolio</h2><div class="portfolio-row"><form id="wallet-form"><label for="wallet">Wallet address</label><div class="input-row"><input id="wallet" placeholder="Paste public address" autocomplete="off" spellcheck="false"><button type="submit" disabled>View wallet ↗</button></div><div class="source">Public address only</div><div id="wallet-status" role="status"></div></form><div class="balance"><span>Total balance</span><strong id="total"></strong><span id="data-label" class="source"></span></div><div class="allocation"><span>Assets · <span id="count"></span></span><div id="allocation-list"></div></div></div><div class="holdings-title"><h2>Your holdings</h2><span id="scene-label" class="source"></span></div><div class="universe"><div id="holdings-canvas"></div><svg id="leader-lines" aria-hidden="true"></svg><div id="labels"></div><div class="scene-bottom"><span>Select a rock to explore</span><button id="reset">Replay formation</button></div><div id="loading" hidden><span></span><p>Reading your wallet. Forming your holdings…</p></div></div><section id="zoom-out" hidden><h3>Zoom Out</h3><p class="source">Today’s holdings at past prices. Values cover the assets with available quotes.</p><label for="history-range">Valuation date</label> <output id="history-date">Today</output><input id="history-range" type="range" min="0" max="3" step="1" value="0"><div id="history-steps" aria-label="Valuation period"></div><p id="history-status" role="status"></p></section><div class="moment-bar"><div><h3>Screen this moment.</h3><span id="benchmark"></span><span id="benchmark-note" class="source"></span></div><button id="moment">Screen this moment</button></div><div class="powered">Powered by <b>CoinGecko</b></div></section><section id="perspectives"><h2>Previous perspectives</h2><div class="perspective-list">${['Zoom out. Keep your perspective.','A red day is only one chapter.','Patience has its own pace.','Let the noise pass.','Remember why you started.','Builders keep building.','Progress is rarely a straight line.','Take a breath. Look further.','Conviction begins with understanding.','Tomorrow is still unwritten.'].map(x=>`<div>${x}</div>`).join('')}</div></section></main><footer><a class="brand" href="#"><span class="brand-mark"><i></i><i></i><i></i></span>SOLLER</a><span class="footer-tag">Built around Solana</span><span class="footer-note">Not financial advice.</span></footer><dialog id="moment-dialog"><button class="close" aria-label="Close">×</button><span class="eyebrow">CAPTURE YOUR UNIVERSE</span><h2>Your moment. Saved.</h2><p id="capture-note"></p><label class="toggle"><input type="checkbox" id="hide-value"> Hide dollar values on share card</label><canvas id="share" width="1400" height="900"></canvas><button id="download">Download share card</button><p class="source">Saved in this browser only. This snapshot replaces your previous benchmark.</p></dialog><div id="toast" role="status"></div>`;

performance.mark('soller-shell');$('#app').dataset.shellMs=String(Math.round(performance.now()));
refreshMarket();
Object.assign(referenceData,Object.fromEntries([await loadSculpture('hero','high')]));
function scene(container,hero=false){const el=$(container),s=new THREE.Scene(),cam=new THREE.OrthographicCamera(-7,7,5,-5,.1,100);cam.position.set(0,0,18);const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0x000000,0);el.appendChild(renderer.domElement);const resize=()=>{const r=el.getBoundingClientRect();renderer.setSize(r.width,r.height);const height=hero?7.4:Number(el.dataset.sceneHeight||12.5);const width=height*r.width/r.height;cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;if(!hero&&width<14){cam.top*=14/width;cam.bottom*=14/width;cam.left=-7;cam.right=7;}cam.updateProjectionMatrix();};new ResizeObserver(resize).observe(el);resize();return {s,cam,renderer};}

let hero,world;try{hero=scene('#hero-canvas',true);world=scene('#holdings-canvas');}catch(e){$('#wallet-status').textContent='Your browser could not initialize WebGL. Try enabling hardware acceleration.';throw e;}

const colors=[new THREE.Color('#40ffd4'),new THREE.Color('#ab65ff'),new THREE.Color('#79adff'),new THREE.Color('#e7a2ff')];


const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const trail=[];let lastPointer=null;
window.addEventListener('pointermove',e=>{const now=performance.now();if(e.pointerType==='touch')return;if(lastPointer){const distance=Math.hypot(e.clientX-lastPointer.x,e.clientY-lastPointer.y);if(distance>.4){trail.unshift({x:e.clientX,y:e.clientY,time:now,power:Math.min(1,Math.max(.15,distance/Math.max(8,now-lastPointer.time)*1.4))});trail.length=Math.min(8,trail.length);}}lastPointer={x:e.clientX,y:e.clientY,time:now};},{passive:true});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget)lastPointer=null;});
function particleMaterial(){return new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,uniforms:{uSize:{value:1.55*Math.min(devicePixelRatio,1.7)},uTime:{value:0},uMotion:{value:reduced?0:1},uProgress:{value:1},uOpacity:{value:1},uSlide:{value:0},uNebula:{value:0},uLogoGreen:{value:new THREE.Vector3(.011,1.,.835)},uLogoPurple:{value:new THREE.Vector3(.525,.189,1.)},uViewport:{value:new THREE.Vector2(1,1)},uPointer:{value:new THREE.Vector3(-10000,-10000,0)},uTrail:{value:Array.from({length:8},()=>new THREE.Vector4())}},vertexShader:`
attribute vec3 aFrom;attribute vec3 aFromColor;attribute vec3 aFlow;varying vec3 vColor;varying float vCloudBoost;
uniform float uSize,uTime,uMotion,uProgress,uSlide,uNebula;uniform vec2 uViewport;uniform vec3 uPointer;uniform vec4 uTrail[8];
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){float seed=hash(position);float progress=clamp((uProgress-seed*.16)/.84,0.,1.);progress=progress*progress*(3.-2.*progress);vec3 cloud=aFrom;float phase=uTime*.85+seed*6.28318;float flow=uMotion*uNebula;cloud.xy+=aFlow.xy*sin(phase)*.32*flow+vec2(-aFlow.y,aFlow.x)*cos(phase)*.095*flow;cloud.z+=cos(phase*.8)*.14*flow;vec3 p=mix(cloud,position,progress);vColor=aFromColor;vCloudBoost=uNebula*(1.-progress);
float journey=sin(progress*3.14159265);p.xy+=vec2(sin(seed*19.+progress*6.28),cos(seed*23.+progress*6.28))*journey*(.35+seed*.7);
float amplitude=mix(.10,.045,uProgress)*uMotion;
float angle=sin(uTime*.19)*.04*(1.-progress)*uMotion;mat2 turn=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));p.xy=turn*p.xy;float aura=(1.-progress)*uMotion;p.x+=sin(uTime*.30+aFrom.y*.48)*.12*aura;p.y+=cos(uTime*.25+aFrom.x*.5)*.08*aura;p.z+=sin(uTime*.32+seed*6.28)*.25*aura;p.x+=sin(uTime*(.7+seed)+seed*67.)*amplitude;p.y+=cos(uTime*(.65+seed*.5)+seed*53.)*amplitude;
p.x+=sin(uTime*.85+seed*21.)*.12*uSlide*uMotion;p.y+=cos(uTime*.7+seed*19.)*.035*uSlide*uMotion;vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);vec2 pixel=(clip.xy/clip.w*.5+.5)*uViewport;
float wake=0.;for(int j=0;j<8;j++){float d=length(pixel-uTrail[j].xy);wake=max(wake,exp(-d*d/1800.)*uTrail[j].z);}
float scatterAngle=hash(position+vec3(17.13,43.71,9.27))*6.28318530718;float scatterRadius=sqrt(hash(position+vec3(71.29,3.17,29.53)));vec2 scatter=vec2(cos(scatterAngle),sin(scatterAngle))*scatterRadius;clip.xy+=scatter*wake*96.*2./uViewport*clip.w*uMotion;

gl_Position=clip;gl_PointSize=uSize;
}`,fragmentShader:`varying vec3 vColor;varying float vCloudBoost;uniform float uOpacity;uniform vec3 uLogoGreen,uLogoPurple;
vec3 rgbToHsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+.00001)),d/(q.x+.00001),q.x);}
vec3 hsvToRgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(0.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;vec3 base=min(vColor*1.35,vec3(1.));vec3 hsv=rgbToHsv(base),green=rgbToHsv(uLogoGreen),purple=rgbToHsv(uLogoPurple);
float chromatic=smoothstep(.16,.48,hsv.y)*smoothstep(.025,.12,hsv.z);
float greenRegion=smoothstep(.23,.34,hsv.x)*(1.-smoothstep(.56,.63,hsv.x));float purpleRegion=smoothstep(.59,.67,hsv.x)*(1.-smoothstep(.88,.96,hsv.x));
float greenWeight=greenRegion*chromatic,purpleWeight=purpleRegion*chromatic;
hsv.x=mix(hsv.x,green.x,greenWeight*.78);hsv.x=mix(hsv.x,purple.x,purpleWeight*.78);
hsv.y=clamp(hsv.y*(1.+greenWeight*.17+purpleWeight*.43),0.,1.);
// Keep the original luminance ordering, neutral whites and dark material faces.
hsv.z=clamp(pow(hsv.z,.97)*1.045,0.,1.);vec3 harmonized=hsvToRgb(hsv);vec3 displayed=mix(base,harmonized,clamp(vCloudBoost,0.,1.));gl_FragColor=vec4(displayed,smoothstep(.5,.18,r)*.95*uOpacity);}
`,blending:THREE.NormalBlending});}
function particleObject(pos,col){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setAttribute('aFrom',new THREE.Float32BufferAttribute(pos.slice(),3));geo.setAttribute('aFromColor',new THREE.Float32BufferAttribute(col.slice(),3));geo.setAttribute('aFlow',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3));const object=new THREE.Points(geo,particleMaterial());object.frustumCulled=false;return object;}
function sculpture(name,width){const data=referenceData[name],pos=[],col=[];for(let n=0;n<data.length;n+=6){pos.push(data[n]*width,data[n+1]*width,data[n+2]*width);col.push(data[n+3],data[n+4],data[n+5]);}return particleObject(pos,col);}
const logo=new THREE.Group(),logoCloud=sculpture('hero',7.8);logo.add(logoCloud);hero.s.add(logo);
let loadingSculptures=true;
function previewHero(now){if(!loadingSculptures)return;const t=now*.001;logo.rotation.y=reduced?0:Math.sin(t*.32)*THREE.MathUtils.degToRad(12);const u=logoCloud.material.uniforms,r=hero.renderer.domElement.getBoundingClientRect();u.uTime.value=t;u.uViewport.value.set(r.width,r.height);u.uSize.value=1.55*Math.min(devicePixelRatio,1.7)*THREE.MathUtils.clamp(r.height/(hero.cam.top-hero.cam.bottom)/80,.75,2.5);hero.renderer.render(hero.s,hero.cam);requestAnimationFrame(previewHero);}
previewHero(performance.now());performance.mark('soller-hero');$('#app').dataset.heroMs=String(Math.round(performance.now()));
Object.assign(referenceData,Object.fromEntries(await Promise.all(['SOL','JUP','JTO','USDC','nebula','connection'].map(name=>loadSculpture(name)))));
performance.mark('soller-particles');

world.s.add(new THREE.AmbientLight(0xffffff,2));const keyLight=new THREE.DirectionalLight(0xffffff,4);keyLight.position.set(-3,7,10);world.s.add(keyLight);
const font=new FontLoader().parse(fontData);
// Thirty visibly different outlines: six profiles, five asymmetric ledge/undercut treatments.
const ROCK_VARIANTS=Array.from({length:30},(_,i)=>({id:i,base:['SOL','JUP','JTO','USDC'][(i*7)%4],profile:i%6,treatment:Math.floor(i/6),stretch:[1.2,.85,1.06,.96,1.32,.92][i%6],height:[.86,1.28,1.05,1.14,.82,1.19][i%6],skew:((i*7)%9-4)*.045,ridge:((i*11)%7-3)*.025}));
const usedVariantIds=new Set();
function variantFor(a,index){let n=0;for(const c of a.mint||a.symbol)n=(n*31+c.charCodeAt(0))>>>0;let id=(n+index*7)%30;while(usedVariantIds.has(id))id=(id+1)%30;usedVariantIds.add(id);return ROCK_VARIANTS[id];}
function warpRock(x,y,v){const bottom=Math.max(0,-y),under=Math.min(1,bottom*5),edge=Math.abs(x)*2;let xx=x,yy=y;
// Keep the top ledges planar; vary silhouettes and crystal undersides independently.
if(v.profile===0){xx*=1+.10*Math.sin(y*12)*under;yy-=bottom*.1;}
if(v.profile===1){xx*=.88+.40*bottom;yy-=bottom*.32;}
if(v.profile===2){xx+=y*.20;yy+=x*.10;}
if(v.profile===3){xx*=1-.17*edge;yy-=bottom*.15;}
if(v.profile===4){xx*=1+.20*Math.max(0,y);yy-=bottom*.06;}
if(v.profile===5){xx+=Math.sin(y*10)*.06*under;yy-=bottom*.24;}
xx+=bottom*(v.treatment-2)*.10;yy+=Math.sin(x*(11+v.treatment*3)+v.id)*(.006+v.treatment*.004)*under;
return [xx*v.stretch+yy*v.skew,yy*v.height];}
const POOL_COUNT=140000,idlePositions=[],idleColors=[];
// Flowing knots, wisps and luminous channels sampled from the supplied nebula reference.
const nebulaData=referenceData.nebula;
const nebulaColors=[];
const sampleVariants=[],paletteUsed=new Set();for(let index=0;index<demo.length;index++){let n=0;for(const c of demo[index].symbol)n=(n*31+c.charCodeAt(0))>>>0;let id=(n+index*7)%30;while(paletteUsed.has(id))id=(id+1)%30;paletteUsed.add(id);sampleVariants.push(ROCK_VARIANTS[id]);}
for(let i=0;i<POOL_COUNT;i++){const j=i*6;idlePositions.push(nebulaData[j],nebulaData[j+1],nebulaData[j+2]);nebulaColors.push(nebulaData[j+3],nebulaData[j+4],nebulaData[j+5]);const data=referenceData[sampleVariants[Math.floor(i/POOL_COUNT*4)].base],k=i%(data.length/6)*6;idleColors.push(data[k+3],data[k+4],data[k+5]);}
// Rock material is authoritative. Place those exact colored particles back into the cloud.
const paletteCloud=matchPositionsByColor(idlePositions,nebulaColors,idleColors);for(let i=0;i<idlePositions.length;i++)idlePositions[i]=paletteCloud[i];
const pool=particleObject(idlePositions,idleColors);pool.name='Shared nebula-to-holdings particle population';world.renderer.domElement.setAttribute('role','img');world.renderer.domElement.setAttribute('aria-label','A living Solana-colored nebula. Enter a wallet to gather its particles into your holdings.');world.s.add(pool);pool.material.uniforms.uProgress.value=0;pool.material.uniforms.uNebula.value=1;setCloudFlow(idlePositions);
const cloudGlow=new THREE.Points(pool.geometry,pool.material.clone());cloudGlow.material.uniforms=THREE.UniformsUtils.clone(pool.material.uniforms);cloudGlow.material.blending=THREE.AdditiveBlending;cloudGlow.material.uniforms.uSize.value=5*Math.min(devicePixelRatio,1.7);cloudGlow.material.uniforms.uOpacity.value=.075;cloudGlow.renderOrder=-1;cloudGlow.frustumCulled=false;world.s.add(cloudGlow);

// Continuous thin particle filament: from the hero's left tip to the nebula below.
const filamentElement=document.createElement('div');filamentElement.id='nebula-filament';filamentElement.setAttribute('aria-hidden','true');document.body.append(filamentElement);
const filamentRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true});filamentRenderer.setPixelRatio(Math.min(devicePixelRatio,1.4));filamentElement.append(filamentRenderer.domElement);const filamentScene=new THREE.Scene(),filamentCamera=new THREE.OrthographicCamera(0,innerWidth,0,2000,.1,10);filamentCamera.position.z=2;
const filamentGeometry=new THREE.BufferGeometry(),filamentSeeds=[],filamentColors=[],connection=referenceData.connection;for(let n=0;n<connection.length;n+=6){filamentSeeds.push(connection[n],connection[n+1],connection[n+2]);filamentColors.push(connection[n+3],connection[n+4],connection[n+5]);}filamentGeometry.setAttribute('position',new THREE.Float32BufferAttribute(filamentSeeds,3));filamentGeometry.setAttribute('color',new THREE.Float32BufferAttribute(filamentColors,3));
// Reference-following centerline and thickness; particles advect along it, not in place.
const pathData=new Float32Array(256*4);for(let row=0;row<256;row++){const y=224+row/255*528;let weight=0,sum=0,sum2=0;for(let n=0;n<connection.length;n+=6){if(Math.abs(connection[n+1]-y)>7)continue;const w=.1+Math.max(connection[n+3],connection[n+4],connection[n+5]);weight+=w;sum+=connection[n]*w;sum2+=connection[n]*connection[n]*w;}const x=weight?sum/weight:(row?pathData[(row-1)*4]:435);pathData[row*4]=x;pathData[row*4+1]=y;pathData[row*4+2]=weight?Math.max(2,Math.sqrt(Math.max(0,sum2/weight-x*x))):3;pathData[row*4+3]=1;}
const pathTexture=new THREE.DataTexture(pathData,256,1,THREE.RGBAFormat,THREE.FloatType);pathTexture.minFilter=THREE.LinearFilter;pathTexture.magFilter=THREE.LinearFilter;pathTexture.needsUpdate=true;
const filamentMaterial=new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uPath:{value:pathTexture},uStart:{value:new THREE.Vector2()},uEnd:{value:new THREE.Vector2()},uHeroScale:{value:1},uCloudScale:{value:1},uFade:{value:1},uDpr:{value:Math.min(devicePixelRatio,1.4)}},vertexShader:`varying vec3 vColor;varying float vAlpha;uniform float uTime,uFade,uDpr,uHeroScale,uCloudScale;uniform vec2 uStart,uEnd;uniform sampler2D uPath;
void main(){float origin=clamp((position.y-224.)/528.,0.,1.);vec3 originalPath=texture2D(uPath,vec2(origin,.5)).xyz;float across=clamp((position.x-originalPath.x)/max(2.,originalPath.z),-2.5,2.5);float t=fract(origin+uTime*.045);vec3 path=texture2D(uPath,vec2(t,.5)).xyz;float blend=smoothstep(0.,1.,t);float seed=position.z;float x=path.x+across*path.z+sin(uTime*.8+seed*12.)*.6;vec2 ref=vec2(x,path.y);vec2 a=uStart+(ref-vec2(435.,224.))*uHeroScale;vec2 b=uEnd+(ref-vec2(300.,730.))*uCloudScale;vec2 p=mix(a,b,blend);vColor=color;float pulse=.7+.3*sin(t*24.-uTime*3.);float edge=smoothstep(0.,.015,t)*(1.-smoothstep(.98,1.,t));vAlpha=pulse*edge*mix(1.,uFade,smoothstep(.7,1.,t));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);gl_PointSize=(1.+seed*.8)*uDpr;}
`,fragmentShader:`varying vec3 vColor;varying float vAlpha;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vColor*1.25,smoothstep(.5,.1,d)*vAlpha);}`,blending:THREE.AdditiveBlending});const filament=new THREE.Points(filamentGeometry,filamentMaterial);filament.frustumCulled=false;filamentScene.add(filament);
function resizeFilament(){const h=$('#hero-canvas').getBoundingClientRect(),w=$('#holdings-canvas').getBoundingClientRect(),height=Math.ceil(w.bottom+scrollY);filamentRenderer.setSize(innerWidth,height);filamentElement.style.height=height+'px';filamentCamera.right=innerWidth;filamentCamera.bottom=height;filamentCamera.updateProjectionMatrix();const heroScale=7.8/383*h.height/7.4,cloudScale=14/772*w.width/(world.cam.right-world.cam.left);filamentMaterial.uniforms.uStart.value.set(h.left+h.width/2+(363-552.5)*heroScale,h.top+scrollY+h.height/2+(319-203)*heroScale);filamentMaterial.uniforms.uEnd.value.set(w.left+w.width/2+(300-404)*cloudScale,w.top+scrollY+w.height/2+(730-967.5)*cloudScale);filamentMaterial.uniforms.uHeroScale.value=heroScale;filamentMaterial.uniforms.uCloudScale.value=cloudScale;}
new ResizeObserver(resizeFilament).observe($('main'));window.addEventListener('resize',resizeFilament);resizeFilament();
let holdingsLayout={positions:[],height:12.5},islands=[],viewAssets=[],born=Infinity,entered=false,formationPending=false,forming=false,formationProgress=0;
const observer=new IntersectionObserver(entries=>{const entry=entries[0];if(entry.isIntersecting){entered=true;if(formationPending)startFormation();}else{entered=false;if(assets.length){formationPending=true;forming=false;pool.visible=true;pool.material.uniforms.uProgress.value=0;for(const item of islands){item.label.style.opacity='0';item.leader.style.opacity='0';item.group.visible=false;}}}},{threshold:.18});observer.observe($('.universe'));
function disposeGroup(g){g.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});world.s.remove(g);}
function makeIsland(a,index,count){const group=new THREE.Group(),width=2.2+Math.sqrt(a.share)*7.8,variant=holdingsLayout.variants[index];
const [x,y]=holdingsLayout.positions[index];group.position.set(x,y,0);
const small=width<3.5;const displayName=small&&a.symbol.length>7?a.symbol.slice(0,3)+'…'+a.symbol.slice(-3):a.symbol.length>12?a.symbol.slice(0,9)+'...':a.symbol;const geometry=new TextGeometry(displayName,{font,size:Math.min(Math.max(.27,width*.075*Math.pow(Math.max(.01,a.share)/.585,.18)),width*.70/(displayName.length*.62)),depth:.006,curveSegments:5,bevelEnabled:true,bevelThickness:.006,bevelSize:.011,bevelSegments:3});geometry.computeBoundingBox();geometry.translate(-(geometry.boundingBox.max.x-geometry.boundingBox.min.x)/2,0,0);const material=[new THREE.MeshStandardMaterial({color:0xc6d1d8,roughness:.50,metalness:.20,transparent:true,depthWrite:false,opacity:0}),new THREE.MeshStandardMaterial({color:0x303344,roughness:.62,metalness:.14,transparent:true,depthWrite:false,opacity:0})];const title=new THREE.Mesh(geometry,material);title.rotation.set(-.78,-.08,-.10);title.position.set(0,width*.105,.075);title.renderOrder=5;
const shadowMaterial=new THREE.MeshBasicMaterial({color:0x01030a,transparent:true,opacity:0,depthTest:false,depthWrite:false});const shadow=new THREE.Mesh(geometry.clone(),shadowMaterial);shadow.rotation.copy(title.rotation);shadow.position.copy(title.position).add(new THREE.Vector3(.004,-.008,-.012));shadow.scale.set(1.065,1.10,.08);shadow.renderOrder=4;
// A fine catchlight on the outside lip and inverted bevel lighting suggest an inset cut.
const lip=new THREE.Mesh(geometry.clone(),new THREE.MeshBasicMaterial({color:0x8cabb5,transparent:true,opacity:0,depthTest:false,depthWrite:false}));lip.rotation.copy(title.rotation);lip.position.copy(title.position).add(new THREE.Vector3(-.007,.009,-.018));lip.scale.set(1.079,1.12,.06);lip.renderOrder=3;
for(const mat of material){mat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xy *= -1.0;');};mat.customProgramCacheKey=()=> 'soller-inset-bevel-v1';}title.name='Shallow engraved ticker floor';shadow.name='Narrow recessed contact groove';lip.name='Inset edge catchlight';group.add(lip,shadow,title);world.s.add(group);group.visible=false;
const label=document.createElement('button');label.className='asset-label';label.innerHTML=`<b>${a.symbol} &middot; ${(a.share*100).toFixed(0)}%</b><small>${a.price===null?'Price unavailable':money(a.amount*a.price)}${a.unpricedCount?' + '+a.unpricedCount+' unpriced':''}</small><em class="${a.change<0?'red':''}">24h ${a.change==null?'Unavailable':`${a.change>=0?'+':''}${a.change.toFixed(1)}%`}</em>`;label.onclick=()=>showAsset(a);label.style.opacity='0';$('#labels').append(label);const leader=document.createElementNS('http://www.w3.org/2000/svg','polyline');leader.setAttribute('fill','none');leader.setAttribute('stroke','#dddcd5');leader.setAttribute('stroke-width','1');leader.style.opacity='0';$('#leader-lines').append(leader);return {group,title,shadow,lip,veil:null,label,leader,a,width,variant,baseY:group.position.y,radius:width/2};}
function setPoolTargets(){if(!islands.length)return;const pos=new Float32Array(POOL_COUNT*3),col=new Float32Array(POOL_COUNT*3);const weights=islands.map(item=>item.width**2),totalWeight=weights.reduce((a,b)=>a+b,0);let cumulative=0;islands.forEach((item,n)=>{item.particleStart=n?islands[n-1].particleEnd:0;cumulative+=weights[n];item.particleEnd=n===islands.length-1?POOL_COUNT:Math.round(cumulative/totalWeight*POOL_COUNT);item.label.dataset.particles=String(item.particleEnd-item.particleStart);item.label.dataset.rockWidth=String(item.width);});let current=0;for(let i=0;i<POOL_COUNT;i++){while(i>=islands[current].particleEnd)current++;const item=islands[current],data=referenceData[item.variant.base],samples=data.length/6,local=i-item.particleStart,j=((local*7919)%samples)*6,v=item.variant;const warped=warpRock(data[j],data[j+1],v),x=warped[0]*item.width,y=warped[1]*item.width;const repeat=Math.floor(local/samples),jitter=repeat? .0035:0;pos[i*3]=x+item.group.position.x+Math.sin(local*2.39996)*jitter*item.width;pos[i*3+1]=y+item.baseY+Math.cos(local*2.39996)*jitter*item.width;pos[i*3+2]=data[j+2]*item.width;col[i*3]=data[j+3];col[i*3+1]=data[j+4];col[i*3+2]=data[j+5];}const samePalette=col.every((value,index)=>value===Math.fround(idleColors[index]));const cloud=samePalette?new Float32Array(idlePositions):matchPositionsByColor(idlePositions,idleColors,col);pool.geometry.setAttribute('aFrom',new THREE.BufferAttribute(cloud,3));pool.geometry.setAttribute('aFromColor',new THREE.BufferAttribute(col.slice(),3));pool.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));pool.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));setCloudFlow(cloud);buildTickerVeils(pos,col);requestAnimationFrame(layoutHoldingLabels);world.renderer.domElement.dataset.colorMode='immutable-rock-reference';}
function setCloudFlow(from){const cores=[[-2.4,1.8],[3,-1],[-3,-3],[3,-4]],vectors=new Float32Array(from.length);for(let i=0;i<from.length;i+=3){const x=from[i],y=from[i+1];let nearest=cores[0],best=Infinity;for(const core of cores){const d=(x-core[0])**2+(y-core[1])**2;if(d<best){best=d;nearest=core;}}const dx=x-nearest[0],dy=y-nearest[1],length=Math.max(.25,Math.hypot(dx,dy));vectors[i]=-dy/length;vectors[i+1]=dx/length*.7;vectors[i+2]=0;}pool.geometry.setAttribute('aFlow',new THREE.BufferAttribute(vectors,3));}
function colorBin(r,g,b){const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let hue=0;if(d>.001){hue=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;}return Math.min(11,Math.floor(hue*2))*8+Math.min(7,Math.floor(max*8));}
function matchPositionsByColor(target,colors,source){const buckets=Array.from({length:96},()=>[]);for(let i=0;i<POOL_COUNT;i++){const k=i*3;buckets[colorBin(colors[k],colors[k+1],colors[k+2])].push(i);}const order=Array.from({length:96},(_,bin)=>Array.from({length:96},(_,j)=>j).sort((a,b)=>{const distance=j=>{const dh=Math.abs(Math.floor(bin/8)-Math.floor(j/8));return Math.min(dh,12-dh)*2+Math.abs(bin%8-j%8);};return distance(a)-distance(b);}));const result=new Float32Array(target.length);for(let i=0;i<POOL_COUNT;i++){const k=i*3,bin=colorBin(source[k],source[k+1],source[k+2]);const available=order[bin].find(b=>buckets[b].length);const j=buckets[available].pop()*3;result[k]=target[j];result[k+1]=target[j+1];result[k+2]=target[j+2];}return result;}
function buildTickerVeils(pos,col){
 world.s.updateMatrixWorld(true);
 for(let n=0;n<islands.length;n++){
  const item=islands[n],bounds=new THREE.Box3().setFromObject(item.title);bounds.expandByScalar(.065);
  const positions=[],colors=[];const start=item.particleStart,end=item.particleEnd;
  // Reuse one in eight surface points: 12.5% coverage, never a particle text outline.
  for(let i=start;i<end;i++){if(i%8!==0)continue;const k=i*3,x=pos[k],y=pos[k+1];if(x<bounds.min.x||x>bounds.max.x||y<bounds.min.y||y>bounds.max.y)continue;positions.push(x-item.group.position.x,y-item.group.position.y,.42);colors.push(col[k],col[k+1],col[k+2]);}
  const veil=particleObject(positions,colors);veil.name='Surface particles drifting across ticker';veil.renderOrder=6;veil.material.depthTest=false;veil.material.uniforms.uSlide.value=1;veil.material.uniforms.uOpacity.value=0;veil.userData.surfaceFraction=.125;item.group.add(veil);item.veil=veil;
 }
}


function projectHolding(x,y){const v=new THREE.Vector3(x,y,0).project(world.cam),el=$('#holdings-canvas');return {x:(v.x*.5+.5)*el.clientWidth,y:(-v.y*.5+.5)*el.clientHeight};}
function rectOverlap(a,b,padding=0){return Math.max(0,Math.min(a.r,b.r+padding)-Math.max(a.l,b.l-padding))*Math.max(0,Math.min(a.b,b.b+padding)-Math.max(a.t,b.t-padding));}
function lineHitsBox(a,b,box){let lo=0,hi=1;for(const [origin,delta,min,max] of [[a.x,b.x-a.x,box.l-5,box.r+5],[a.y,b.y-a.y,box.t-5,box.b+5]]){if(Math.abs(delta)<.001){if(origin<min||origin>max)return false;}else{let t0=(min-origin)/delta,t1=(max-origin)/delta;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)return false;}}return true;}
function layoutHoldingLabels(){if(!islands.length)return;world.cam.updateMatrixWorld();const el=$('#holdings-canvas'),W=el.clientWidth,H=el.clientHeight,placed=[],routes=[];if(!W||!H)return;$('#leader-lines').setAttribute('viewBox',`0 0 ${W} ${H}`);
const boxes=islands.map(item=>{const data=referenceData[item.variant.base];let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;const surface=[];for(let k=0;k<data.length;k+=48){const [x,y]=warpRock(data[k],data[k+1],item.variant);const q=projectHolding(x*item.width+item.group.position.x,y*item.width+item.baseY);l=Math.min(l,q.x);r=Math.max(r,q.x);t=Math.min(t,q.y);b=Math.max(b,q.y);surface.push(q);}return item.bounds={l,r,t,b,surface};});
for(let index=0;index<islands.length;index++){const item=islands[index],rock=boxes[index],width=item.label.offsetWidth,height=item.label.offsetHeight,center={x:(rock.l+rock.r)/2,y:(rock.t+rock.b)/2},right=center.x>W*.5,candidates=[];const add=(x,y)=>{x=Math.max(12,Math.min(W-width-12,x));y=Math.max(15,Math.min(H-height-55,y));const rect={l:x,r:x+width,t:y,b:y+height};let end,start;if(rect.r<rock.l+15){end={x:rock.l+16,y:Math.max(rock.t+12,Math.min(rock.b-12,y+height*.6))};start={x:rect.r+8,y:y+height*.55};}else if(rect.l>rock.r-15){end={x:rock.r-16,y:Math.max(rock.t+12,Math.min(rock.b-12,y+height*.6))};start={x:rect.l-8,y:y+height*.55};}else if(rect.b<rock.t+15){end={x:Math.max(rock.l+15,Math.min(rock.r-15,x+width*.5)),y:rock.t+12};start={x:x+width*.5,y:rect.b+7};}else{end={x:Math.max(rock.l+15,Math.min(rock.r-15,x+width*.5)),y:rock.b-12};start={x:x+width*.5,y:rect.t-7};}let closest=rock.surface[0],distance=Infinity;for(const point of rock.surface){const d=(point.x-end.x)**2+(point.y-end.y)**2;if(d<distance){distance=d;closest=point;}}end=closest;const elbow={x:start.x+(end.x-start.x)*.22,y:start.y};let score=Math.hypot(end.x-start.x,end.y-start.y)+Math.max(0,Math.abs(y+height/2-center.y)-100)*8;for(let j=0;j<boxes.length;j++){score+=rectOverlap(rect,boxes[j],14)*10000;if(j!==index&&(lineHitsBox(start,elbow,boxes[j])||lineHitsBox(elbow,end,boxes[j])))score+=1e7;}for(const other of placed)score+=rectOverlap(rect,other,14)*20000;for(const route of routes)if(lineHitsBox(route.start,route.end,rect))score+=1e6;if(right&&x<center.x)score+=240;if(!right&&x>center.x)score+=240;candidates.push({rect,start,elbow,end,score});};
// Prefer exterior side lanes, then search all empty space around the scene.
for(const offset of [-height-18,-height*.5,18,70,-130]){add(right?rock.r+28:rock.l-width-28,center.y+offset);add(right?rock.l-width-28:rock.r+28,center.y+offset);}for(let y=Math.max(16,rock.t-height-100);y<Math.min(H-height-55,rock.b+100);y+=24){add(14,y);add(W-width-14,y);add(center.x-width*.5,y);}candidates.sort((a,b)=>a.score-b.score);const best=candidates[0];item.label.style.left=best.rect.l+'px';item.label.style.top=best.rect.t+'px';item.leader.setAttribute('points',`${best.start.x},${best.start.y} ${best.elbow.x},${best.elbow.y} ${best.end.x},${best.end.y}`);item.label.dataset.placement=best.rect.l>center.x?'right':'left';item.label.dataset.rockOverlaps=String(boxes.filter(box=>rectOverlap(best.rect,box,8)>0).length);placed.push(best.rect);routes.push(best);}}
new ResizeObserver(()=>requestAnimationFrame(layoutHoldingLabels)).observe($('#holdings-canvas'));document.fonts?.ready.then(()=>requestAnimationFrame(layoutHoldingLabels));
function startFormation(){if(!assets.length||!islands.length)return;world.renderer.domElement.setAttribute('aria-label','Particle holdings with shallow engraved token names. Move your cursor to scatter particles. Select a rock for details.');formationPending=false;forming=true;born=performance.now();formationProgress=0;pool.visible=true;pool.material.uniforms.uProgress.value=0;for(const item of islands)item.group.visible=true;}
function idleState(){pool.geometry.setAttribute('position',new THREE.Float32BufferAttribute(idlePositions,3));pool.geometry.setAttribute('color',new THREE.Float32BufferAttribute(idleColors,3));pool.material.uniforms.uProgress.value=0;pool.visible=true;$('#total').textContent='—';$('#count').textContent='—';$('#allocation-list').textContent='';$('#data-label').textContent='Enter an address to see your holdings';$('#moment').disabled=true;$('#benchmark').textContent='';$('#benchmark-note').textContent='';$('#scene-label').textContent='';}
function showAsset(a){
 const item=islands.find(i=>i.a===a);
 if(!item||!item.bounds||formationPending||formationProgress<.66)return;
 const r=$('#holdings-canvas').getBoundingClientRect();
 enterRock(item,pool.geometry,projectHolding,r,viewAssets.length&&$('#history-date').textContent);
}
function hitRock(e){
 if(formationPending||formationProgress<.66)return;
 const r=$('#holdings-canvas').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 return islands.find(({bounds:b})=>b&&x>b.l-10&&x<b.r+10&&y>b.t-10&&y<b.b+10&&b.surface.some(q=>(q.x-x)**2+(q.y-y)**2<Math.max(18,(b.r-b.l)*.065)**2));
}
const rockCanvas=world.renderer.domElement;
rockCanvas.addEventListener('pointermove',e=>rockCanvas.style.cursor=hitRock(e)?'pointer':'default');
rockCanvas.addEventListener('click',e=>{const item=hitRock(e);if(item)showAsset(item.a);});

const historyDays=[0,7,30,90], historyRequests=new Map();
let historyVersion=0;
function resetHistory(){
 historyVersion++;
 $('#zoom-out').hidden=!assets.some(a=>a.id&&a.amount>0);
 $('#history-range').value='0';
 $('#history-date').textContent='Today';
 $('#history-status').textContent='';
}
async function showHistory(index){
 const version=++historyVersion,days=historyDays[index],wallet=assets;
 $('#history-range').value=String(index);
 const target=Date.now()-days*86400000;
 $('#history-date').textContent=days?new Date(target).toLocaleDateString():'Today';
 const status=$('#history-status');
 if(!days){status.textContent='';renderAssets();return;}
 $('#moment').disabled=true;
 status.textContent='Loading historical prices…';
 const {sorted}=groupHoldings(wallet),ids=[...new Set(sorted.filter(a=>a.amount>0&&a.id).map(a=>a.id))].slice(0,8);
 const quotes=await Promise.all(ids.map(async id=>{
  try{
   if(!historyRequests.has(id)){
    if(historyRequests.size>=32)historyRequests.delete(historyRequests.keys().next().value);
    historyRequests.set(id,fetch('/api/history?id='+encodeURIComponent(id)).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(error=>{historyRequests.delete(id);throw error;}));
   }
   const {prices}=await historyRequests.get(id);
   let point;for(let i=prices.length-1;i>=0;i--){if(prices[i][0]<=target){point=prices[i];break;}}
   return [id,point&&target-point[0]<2*86400000?point[1]:null];
  }catch{return [id,null];}
 }));
 if(version!==historyVersion||wallet!==assets)return;
 const byId=new Map(quotes),historical=wallet.filter(a=>a.amount>0).map(a=>({...a,price:byId.get(a.id)??null,change:null}));
 const priced=historical.filter(a=>a.price!==null);
 if(!priced.length){resetHistory();renderAssets();status.textContent='Historical prices are temporarily unavailable for this wallet.';return;}
 renderAssets(historical);
 $('#data-label').textContent='Historical pricing · CoinGecko';
 status.textContent=money(priced.reduce((sum,a)=>sum+a.amount*a.price,0))+' · '+priced.length+' of '+historical.length+' holdings priced';
}
$('#history-range').oninput=e=>showHistory(Number(e.target.value));
historyDays.forEach((days,index)=>{
 const b=document.createElement('button');b.type='button';b.textContent=days?days+'D':'Today';b.onclick=()=>showHistory(index);$('#history-steps').append(b);
});



function planHoldingsLayout(items){
 usedVariantIds.clear();const variants=items.map(variantFor);
 const shapes=items.map((a,i)=>{const width=2.2+Math.sqrt(a.share)*7.8,v=variants[i],data=referenceData[v.base];let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(let j=0;j<data.length;j+=48){const [x,y]=warpRock(data[j],data[j+1],v);left=Math.min(left,x*width);right=Math.max(right,x*width);top=Math.max(top,y*width);bottom=Math.min(bottom,y*width);}
  return {share:a.share,left,right,top,bottom};
 });return {...composeHoldings(shapes),variants};
}
function configureHoldingsLayout(count){const el=$('#holdings-canvas'),area=$('.universe');if(count>0){const height=holdingsLayout.height;el.dataset.sceneHeight=String(height);area.style.height=Math.max(innerWidth<=750?650:800,el.clientWidth*height/18)+'px';}else{delete el.dataset.sceneHeight;area.style.height='';}const r=el.getBoundingClientRect(),height=Number(el.dataset.sceneHeight||12.5),width=height*r.width/r.height;world.cam.left=-width/2;world.cam.right=width/2;world.cam.top=height/2;world.cam.bottom=-height/2;if(width<14){world.cam.top*=14/width;world.cam.bottom*=14/width;world.cam.left=-7;world.cam.right=7;}world.cam.updateProjectionMatrix();world.renderer.setSize(r.width,r.height);requestAnimationFrame(layoutHoldingLabels);}
window.addEventListener('resize',()=>{if(viewAssets.length)configureHoldingsLayout(viewAssets.length);});
function renderAssets(sceneAssets=assets){for(const i of islands)disposeGroup(i.group);$('#labels').innerHTML='';$('#leader-lines').innerHTML='';const {total,sorted,display}=groupHoldings(sceneAssets);viewAssets=display;holdingsLayout=planHoldingsLayout(viewAssets);configureHoldingsLayout(viewAssets.length);usedVariantIds.clear();islands=viewAssets.map((a,i)=>makeIsland(a,i,viewAssets.length));if(!assets.length){idleState();$('#total').textContent=money(0);$('#data-label').textContent='No positive balances found';return;}setPoolTargets();formationPending=true;forming=false;pool.visible=true;pool.material.uniforms.uProgress.value=0;if(entered)startFormation();$('#moment').disabled=!assets.length||sceneAssets!==assets;$('#total').textContent=money(total);$('#count').textContent=assets.length;$('#allocation-list').innerHTML=viewAssets.map(a=>`<span>${a.symbol} ${(a.share*100).toFixed(0)}%</span>`).join('');$('#scene-label').textContent=sceneAssets!==assets?$('#history-date').textContent:isDemo?'Sample portfolio':'';$('#data-label').textContent=isDemo?'Illustrative demo · not live prices':`CoinGecko · ${new Date().toLocaleTimeString()} · ${assets.filter(a=>a.price===null).length} unpriced assets`;updateBenchmark();}

function updateBenchmark(){if(!snapshot||snapshot.address!==address||snapshot.demo!==isDemo){$('#benchmark').textContent='Start a moment.';$('#benchmark-note').textContent='Your perspective starts here.';return;}const result=compareBasket(snapshot.assets,assets,benchmarkPrices?.prices);const {current,baseline:base,delta,missing,unpriced}=result;if(missing){$('#benchmark').textContent='Benchmark price unavailable';$('#benchmark-note').textContent=`${missing} saved asset(s) could not be repriced. Your saved quantities are intact.`;return;}$('#benchmark').textContent=`${delta>=0?'+':''}${money(delta)} (${base?(delta/base*100).toFixed(2):'0.00'}%)`;$('#benchmark').className=delta<0?'negative':'positive';$('#benchmark-note').textContent=`Fixed basket since ${new Date(snapshot.time).toLocaleString()}${unpriced?' · '+unpriced+' originally unpriced':''}${benchmarkPrices?.stale?' · cached prices':''}`;}
async function repriceBenchmark(){benchmarkPrices=null;if(!snapshot||isDemo||snapshot.address!==address||snapshot.demo)return;const ids=[...new Set(snapshot.assets.map(a=>a.id).filter(Boolean))];if(!ids.length)return;try{const merged={prices:{},stale:false};for(let i=0;i<ids.length;i+=100){const r=await fetch('/api/prices?ids='+encodeURIComponent(ids.slice(i,i+100).join(',')));if(!r.ok)throw Error();const part=await r.json();Object.assign(merged.prices,part.prices);merged.stale ||= part.stale;}benchmarkPrices=merged;updateBenchmark();}catch{benchmarkPrices={prices:{},unavailable:true};$('#benchmark-note').textContent='Saved benchmark retained. Latest comparison prices could not be refreshed.';}}
async function refreshMarket(){try{const r=await fetch('/api/market');if(!r.ok)throw Error();const data=await r.json();const text=data.perspective;$('.hero h1').textContent=text.text;$('.hero-sub').textContent=text.context;const link=document.createElement('a');link.href=text.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='CoinGecko · '+(data.stale?'cached market data':'market data')+' · '+new Date(data.fetchedAt).toLocaleTimeString();$('.hero-copy .source').replaceChildren(link);}catch{$('.hero h1').textContent='Zoom out. Keep your perspective.';$('.hero-sub').textContent='Live market data is temporarily unavailable.';$('.hero-copy .source').textContent='No price claims until fresh data is available.';}}
setInterval(()=>{if(!document.hidden)refreshMarket();},240000);


idleState();if(address){$('#wallet').value=address;}


function updateUniforms(object,scene,t,now){const u=object.material.uniforms,r=scene.renderer.domElement.getBoundingClientRect();u.uTime.value=t;u.uSize.value=1.55*Math.min(devicePixelRatio,1.7)*THREE.MathUtils.clamp(r.height/(scene.cam.top-scene.cam.bottom)/(scene===hero?80:65),.75,2.5);u.uViewport.value.set(r.width,r.height);const inside=lastPointer&&!reduced&&lastPointer.x>=r.left&&lastPointer.x<=r.right&&lastPointer.y>=r.top&&lastPointer.y<=r.bottom;u.uPointer.value.set(lastPointer?lastPointer.x-r.left:-10000,lastPointer?r.height-(lastPointer.y-r.top):-10000,inside?1:0);for(let i=0;i<8;i++){const point=trail[i];if(point&&!reduced)u.uTrail.value[i].set(point.x-r.left,r.height-(point.y-r.top),point.power*Math.exp(-Math.max(0,now-point.time)/660),0);else u.uTrail.value[i].set(0,0,0,0);}}
function animate(now){requestAnimationFrame(animate);if(document.querySelector('#dive[open]'))return;const t=now*.001;logo.rotation.set(0,reduced?0:Math.sin(t*.32)*THREE.MathUtils.degToRad(12),0);logo.position.y=0;updateUniforms(logoCloud,hero,t,now);hero.renderer.render(hero.s,hero.cam);const heroRect=$('#hero-canvas').getBoundingClientRect();const attachment=new THREE.Vector3((363-552.5)/383*7.8,-(319-203)/383*7.8,0);logo.localToWorld(attachment);attachment.project(hero.cam);filamentMaterial.uniforms.uStart.value.set(heroRect.left+(attachment.x*.5+.5)*heroRect.width,heroRect.top+scrollY+(-attachment.y*.5+.5)*heroRect.height);filamentMaterial.uniforms.uTime.value=reduced?0:t;filamentMaterial.uniforms.uFade.value=assets.length?1-pool.material.uniforms.uProgress.value:1;filamentRenderer.render(filamentScene,filamentCamera);updateUniforms(pool,world,t,now);
if(forming){formationProgress=reduced?1:Math.min(1,(now-born)/3200);const ease=formationProgress;pool.material.uniforms.uProgress.value=ease;for(const i of islands){i.group.visible=true;const opacity=Math.max(0,(formationProgress-.65)/.35);i.title.material.forEach(m=>m.opacity=opacity*.90);if(i.veil)i.veil.material.uniforms.uOpacity.value=opacity*.85;i.shadow.material.opacity=opacity*.94;i.lip.material.opacity=opacity*.30;i.label.style.opacity=String(opacity);i.leader.style.opacity=String(opacity);}if(formationProgress===1)forming=false;}
for(const i of islands){if(i.veil)updateUniforms(i.veil,world,t,now);}
world.renderer.domElement.dataset.state=assets.length?(formationPending?'waiting':forming?'forming':'formed'):'awaiting-address';world.renderer.domElement.dataset.rockVariants=String(ROCK_VARIANTS.length);hero.renderer.domElement.dataset.pointerWake=String(trail[0]?Math.exp(-Math.max(0,now-trail[0].time)/660):0);cloudGlow.geometry=pool.geometry;cloudGlow.visible=pool.visible;updateUniforms(cloudGlow,world,t,now);cloudGlow.material.uniforms.uProgress.value=pool.material.uniforms.uProgress.value;cloudGlow.material.uniforms.uOpacity.value=.04;world.renderer.render(world.s,world.cam);}
loadingSculptures=false;
performance.mark('soller-ready');$('#app').dataset.readyMs=String(Math.round(performance.now()));
$('#wallet-form button[type=submit]').disabled=false;
requestAnimationFrame(animate);
$('#reset').onclick=()=>{if(assets.length)startFormation();else $('#wallet').focus();};

$('#wallet-form').onsubmit=async e=>{e.preventDefault();const input=$('#wallet').value.trim();if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(input)){$('#wallet-status').textContent='Enter a valid Solana public address. ';return;}$('#loading').hidden=false;$('#loading').classList.add('reading');const button=$('#wallet-form button[type=submit]');button.disabled=true;$('#wallet-status').textContent='Reading on-chain balances, then matching market prices… ';try{const r=await fetch('/api/wallet?address='+encodeURIComponent(input));const d=await r.json();if(!r.ok)throw Error(d.error);assets=d.assets.map(a=>({...a,symbol:safeTicker(a.symbol)}));address=input;isDemo=false;try{localStorage.setItem('soller-wallet',JSON.stringify({address,assets,updated:Date.now()}));}catch{}resetHistory();renderAssets();repriceBenchmark();$('#wallet-status').textContent=assets.length?'Wallet loaded. '+(d.stalePrices?'Cached prices. ':'')+(d.warnings?.join(' ') || 'Unnamed assets and holdings below 0.5% are grouped under Others.')+' ':'This wallet has no assets to display. ';}catch(err){$('#wallet-status').textContent=err.message+' Your previous view is still displayed. ';}finally{$('#loading').hidden=true;button.disabled=false;}};

function drawHoldingsForShare(ctx){const progress=pool.material.uniforms.uProgress.value,visible=pool.visible,glowProgress=cloudGlow.material.uniforms.uProgress.value;const states=islands.map(i=>({visible:i.group.visible,title:i.title.material.map(m=>m.opacity),shadow:i.shadow.material.opacity,lip:i.lip.material.opacity,veil:i.veil?.material.uniforms.uOpacity.value}));pool.visible=true;pool.material.uniforms.uProgress.value=1;cloudGlow.material.uniforms.uProgress.value=1;for(const i of islands){i.group.visible=true;i.title.material.forEach(m=>m.opacity=.9);i.shadow.material.opacity=.94;i.lip.material.opacity=.30;if(i.veil)i.veil.material.uniforms.uOpacity.value=.85;}world.renderer.render(world.s,world.cam);ctx.drawImage(world.renderer.domElement,300,130,1050,650);pool.visible=visible;pool.material.uniforms.uProgress.value=progress;cloudGlow.material.uniforms.uProgress.value=glowProgress;islands.forEach((i,n)=>{const state=states[n];i.group.visible=state.visible;i.title.material.forEach((m,j)=>m.opacity=state.title[j]);i.shadow.material.opacity=state.shadow;i.lip.material.opacity=state.lip;if(i.veil)i.veil.material.uniforms.uOpacity.value=state.veil;});world.renderer.render(world.s,world.cam);}
function card(){const c=$('#share'),ctx=c.getContext('2d'),hide=$('#hide-value').checked;ctx.fillStyle='#070b11';ctx.fillRect(0,0,1400,900);const g=ctx.createRadialGradient(900,440,10,900,440,650);g.addColorStop(0,'#153e39');g.addColorStop(1,'#070b11');ctx.fillStyle=g;ctx.fillRect(0,0,1400,900);drawHoldingsForShare(ctx);ctx.fillStyle='#d8fff1';ctx.font='bold 38px monospace';ctx.fillText('SOLLER',70,85);ctx.fillStyle='#70ffd3';ctx.font='18px monospace';ctx.fillText('SCREEN THIS MOMENT'+(isDemo?' / DEMO':''),70,145);ctx.fillStyle='#f4f5f4';ctx.font='42px monospace';ctx.fillText('A universe you hold.',70,230);ctx.font='bold 52px monospace';ctx.fillText(hide?'My SOLLER moment':$('#total').textContent,70,320);ctx.font='20px monospace';ctx.fillStyle='#a7b1b8';ctx.fillText(new Date(snapshot.time).toLocaleString(),70,365);viewAssets.slice(0,9).forEach((a,i)=>{ctx.fillStyle=['#5effce','#bd92ff','#93bcff'][i%3];ctx.font='19px monospace';ctx.fillText(`${a.symbol}  ${(a.share*100).toFixed(1)}%`,70,430+i*32);});ctx.fillStyle='#a7b1b8';ctx.font='18px monospace';ctx.fillText('Powered by CoinGecko · Wallet address hidden',70,825);ctx.font='15px monospace';ctx.fillText(isDemo?'Illustrative sample data. Not live prices.':'Fixed basket benchmark. Not investment performance.',70,858);}

$('#moment').onclick=()=>{benchmarkPrices=null;snapshot={time:Date.now(),address,demo:isDemo,assets:assets.map(a=>({...a}))};try{localStorage.setItem('soller-snapshot',JSON.stringify(snapshot));$('#capture-note').textContent='Your fixed basket benchmark is saved on this device. Wallet address stays private on the card.';}catch{$('#capture-note').textContent='Browser storage is unavailable. You can download the card, but this benchmark will not persist.';}updateBenchmark();card();$('#moment-dialog').showModal();};$('#hide-value').onchange=card;$('.close').onclick=()=>$('#moment-dialog').close();$('#download').onclick=()=>{const a=document.createElement('a');a.download=`soller-moment-${Date.now()}.png`;a.href=$('#share').toDataURL('image/png');a.click();};



}

main().catch(e=>{(document.querySelector('#wallet-status')||document.querySelector('#app')).textContent='The particle scene could not load. Please refresh to try again.';console.error(e);});

