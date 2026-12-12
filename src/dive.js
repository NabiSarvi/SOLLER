import * as THREE from 'three';
import './dive.css';

const fmt=(n,options={})=>n==null||n===''||!Number.isFinite(+n)?'—':Number(n).toLocaleString('en-US',options);
const usd=n=>fmt(n,{style:'currency',currency:'USD',maximumFractionDigits:+n<.01?10:+n<2?5:2});
const short=n=>fmt(n,{notation:'compact',maximumFractionDigits:2});
const cash=n=>n==null?'—':'$'+short(n);
const pct=n=>n==null?'—':fmt(n,{maximumFractionDigits:2})+'%';
const get=async(url,signal)=>{
 const r=await fetch(url,{signal});
 if(!r.ok)throw Error();
 return r.json();
};
function el(parent,tag,text,cls){
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 if(text!=null)e.textContent=text;
 parent.append(e);return e;
}

// Start in the wallet's screen coordinates. Fly through the selected surface,
// then wind its samples into a tilted, slowly precessing accretion disk.
function flight(dialog,item,geometry,project,rect,reduced){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 dialog.prepend(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(48,1,.1,10000),scene=new THREE.Scene();
 const g=new THREE.BufferGeometry(),start=item.particleStart,end=item.particleEnd;
 const count=Math.min(65000,Math.max(44000,end-start));
 const points=new Float32Array(count*3),colors=new Float32Array(count*3),disk=new Float32Array(count*3);
 const b=item.bounds,cx=(b.l+b.r)/2,cy=(b.t+b.b)/2;
 const depth=rect.width/(project(1,0).x-project(0,0).x);
 for(let i=0;i<count;i++){
  const j=start+Math.floor(i*(end-start)/count),p=geometry.attributes.position;
  const x=project(p.getX(j),p.getY(j));
  points.set([x.x-cx,cy-x.y,p.getZ(j)*rect.width/depth],3*i);
  colors.set(geometry.attributes.color.array.subarray(3*j,3*j+3),3*i);
  const u=Math.random(),angle=Math.random()*Math.PI*2;
  const rad=.19+.47*u*u+.009*Math.sin(3*angle+9*u);
  disk.set([rad,angle,(Math.random()-.5)*(.035+.16*u*u)],i*3);
 }
 for(const [name,array] of Object.entries({position:points,color:colors,disk}))g.setAttribute(name,new THREE.BufferAttribute(array,3));
 const uniforms={phase:{value:0},time:{value:0},size:{value:1},ratio:{value:renderer.getPixelRatio()},offset:{value:new THREE.Vector2()}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,vertexColors:true,
 vertexShader:`
 attribute vec3 disk;
 uniform float phase,time,size,ratio;
 uniform vec2 offset;
 varying vec3 tint;
 void main(){
  float m=smoothstep(.39,.94,phase);
  float a=disk.y+time*.085/disk.x+3.*(1.-m);
  vec3 orbit=vec3(cos(a)*disk.x,disk.z+.008*sin(3.*a+time),sin(a)*disk.x);
  orbit.yz=mat2(.85,.527,-.527,.85)*orbit.yz;
  orbit.xy=mat2(.94,.342,-.342,.94)*orbit.xy;
  vec3 p=mix(position,orbit*size+vec3(offset,0.),m);
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=ratio*clamp(size/max(1.,-view.z)*2.5,1.2,6.);
  vec3 glow=mix(vec3(.01,1.,.76),vec3(.58,.13,1.),smoothstep(-.18,.16,orbit.x));
  tint=mix(color,glow*(.77+.85*color.g+.58*color.b),m);
 }`,
 fragmentShader:`varying vec3 tint;void main(){
 float r=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(tint,.88*(1.-smoothstep(.05,1.,r)));
 }`});
 const cloud=new THREE.Points(g,material);cloud.frustumCulled=false;scene.add(cloud);
 let distance;
 function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  distance=h/(2*Math.tan(24*Math.PI/180));
  uniforms.size.value=Math.min(w*.52,h*.66);
  uniforms.offset.value.set(w>760?w*.225:w*.24,w>760?h*.14:h*.5-181);
 }
 resize();window.addEventListener('resize',resize);
 return {draw(p,t){
  const aim=THREE.MathUtils.smoothstep(p,0,.52),exit=THREE.MathUtils.smoothstep(p,.53,.99);
  camera.position.set((innerWidth/2-rect.left-cx)*(1-aim),(rect.top+cy-innerHeight/2)*(1-aim),distance*(1-.94*aim+.94*exit));
  uniforms.phase.value=p;uniforms.time.value=reduced?0:t;
  renderer.domElement.style.opacity=String(Math.max(0,1-THREE.MathUtils.smoothstep(p,.6,1)*dialog.querySelector('.dive-scroll').scrollTop/300));
  renderer.render(scene,camera);
 },dispose(){window.removeEventListener('resize',resize);material.dispose();g.dispose();renderer.dispose();renderer.forceContextLoss();}};
}

export function enterRock(item,geometry,project,rect,date){
 if(document.getElementById('dive'))return;
 const dialog=el(document.body,'dialog');dialog.id='dive';dialog.setAttribute('aria-label','Token explorer');
 const nav=el(dialog,'div',null,'dive-nav'),back=el(nav,'button','←  Back to wallet');
 el(nav,'span','SOLLER  /  '+item.a.symbol);
 const scroll=el(dialog,'div',null,'dive-scroll'),body=el(scroll,'article');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let fx;
 try{fx=flight(dialog,item,geometry,project,rect,reduced);}catch{dialog.classList.add('still');}
 const top=scrollY,previous=document.activeElement;
 dialog.showModal();document.documentElement.classList.add('diving');
 let request,closing=false,p=reduced?1:0,last=performance.now();
 function frame(now){
  const step=Math.min(85,now-last);last=now;
  p=THREE.MathUtils.clamp(p+(closing?-step/790:step/1280),0,1);
  if(closing&&!p){
   fx?.dispose();dialog.close();dialog.remove();document.documentElement.classList.remove('diving');
   previous?.focus({preventScroll:true});window.scrollTo({top,behavior:'instant'});return;
  }
  dialog.style.setProperty('--veil',Math.min(1,p*2.5));
  dialog.classList.toggle('arrived',p>.72&&!closing);
  fx?.draw(p,now*.001);
  if(!reduced)requestAnimationFrame(frame);
 }
 function close(){
  if(closing)return;closing=true;request?.abort();
  if(reduced){p=0;frame(performance.now());}
 }
 dialog.oncancel=e=>{e.preventDefault();close();};back.onclick=close;
 function open(a){
  request?.abort();request=new AbortController();
  body.replaceChildren();scroll.scrollTop=0;
  renderToken(a,body,request.signal,date,open);
  nav.lastChild.textContent='SOLLER  /  '+a.symbol;
  if(a!==item.a){
   const ret=el(body,'button','← All grouped assets','group-back');
   ret.onclick=()=>open(item.a);body.prepend(ret);
  }
 }
 open(item.a);frame(last);
}

function section(root,title,rows){
 const part=el(root,'section');el(part,'h3',title);
 for(const [key,value] of rows){
  const row=el(part,'div');el(row,'span',key);el(row,'b',value??'—');
 }
 return part;
}
function renderToken(a,body,signal,date,open){
 const intro=el(body,'div',null,'dive-hero');
 el(intro,'small',a.name||'Solana token');
 el(intro,'h2',a.symbol);
 const price=el(intro,'div',null,'dive-price');
 const quote=el(price,'strong',a.members?'': '…'),delta=el(price,'span');
 const summary=el(intro,'p',pct(a.share*100)+' of wallet   /   '+usd(a.price==null?null:a.amount*a.price)+'   ·   '+(date||'Today'));
 if(a.members){
  quote.remove();
  for(const m of a.members){
   const link=el(body,'button',null,'member');
   el(link,'span',m.symbol);el(link,'b',m.price==null?'Unpriced  ↗':usd(m.amount*m.price)+'  ↗');
   link.onclick=()=>open(m);
  }
  return;
 }
 summary.prepend(fmt(a.amount,{maximumSignificantDigits:7})+' '+a.symbol+'   ·   ');
 const market=el(body,'div',null,'dive-market'),chart=el(body,'div',null,'dive-chart');
 const grid=el(body,'div',null,'dive-grid'),supply=el(grid,'div'),chain=el(grid,'div'),pool=el(grid,'div');
 const info=el(body,'div',null,'dive-info');
 const native=a.id==='solana'&&!a.mint;
 const mint=native?'So11111111111111111111111111111111111111112':a.mint;
 const foot=el(body,'p','Powered by CoinGecko  ·  Current market and onchain data'+(native?'  ·  Onchain metrics refer to wrapped SOL.':''));
 if(a.id){
  const link=el(foot,'a','View on CoinGecko ↗');link.href='https://www.coingecko.com/en/coins/'+encodeURIComponent(a.id);link.target='_blank';link.rel='noopener';
  market.textContent='Reading market data…';
  get('/api/overview?id='+encodeURIComponent(a.id),signal).then(d=>{
   if(!d.id)throw Error();
   market.replaceChildren();
   quote.textContent=usd(d.current_price);
   delta.textContent=pct(d.price_change_percentage_24h)+'  24h';delta.className=d.price_change_percentage_24h<0?'loss':'';
   for(const [k,v] of [['Market cap',cash(d.market_cap)],['Volume · 24h',cash(d.total_volume)],['Fully diluted',cash(d.fully_diluted_valuation)],['Market rank',d.market_cap_rank?'#'+d.market_cap_rank:'—']]){
    const cell=el(market,'div');el(cell,'small',k);el(cell,'strong',v);
   }
   const s=section(supply,'Supply',[['Circulating',short(d.circulating_supply)],['Total',short(d.total_supply)],['Maximum',short(d.max_supply)],['Locked tokens',d.locked_supply==null?'Not reported':short(d.locked_supply)]]);
   if(d.total_supply&&d.circulating_supply!=null){
    const fraction=d.circulating_supply/d.total_supply;
    el(s,'small',pct(fraction*100)+' circulating');
    el(el(s,'div',null,'meter'),'i').style.width=Math.min(fraction*100,100)+'%';
   }
   section(supply,'Price range',[['Low · 24h',usd(d.low_24h)],['High · 24h',usd(d.high_24h)],['7 days',pct(d.price_change_percentage_7d_in_currency)],['30 days',pct(d.price_change_percentage_30d_in_currency)],['All-time high',usd(d.ath)],['From high',pct(d.ath_change_percentage)],['All-time low',usd(d.atl)]]);
  }).catch(()=>{quote.textContent='';market.textContent='Current market data unavailable.';});
  get('/api/history?id='+encodeURIComponent(a.id),signal).then(d=>{
   if(d.prices.length<2)return;
   const data=d.prices.slice(-91),values=data.map(v=>v[1]),min=Math.min(...values),max=Math.max(...values);
   const path=values.map((v,i)=>(i?'L':'M')+(1000*i/(values.length-1))+','+(108-96*(v-min)/(max-min||1))).join(' ');
   const title=el(chart,'div','Daily price · USD'),read=el(title,'b');
   const show=i=>read.textContent=new Date(data[i][0]).toLocaleDateString('en-US',{month:'short',day:'numeric'})+'   '+usd(values[i]);
   show(values.length-1);
   chart.insertAdjacentHTML('beforeend','<svg viewBox="0 0 1000 120" preserveAspectRatio="none"><defs><linearGradient id="wave"><stop stop-color="#00ffcf"/><stop offset="1" stop-color="#bb70ff"/></linearGradient></defs><path d="'+path+' L1000,120 H0 Z" fill="url(#wave)" opacity=".09"/><path d="'+path+'" fill="none" stroke="url(#wave)" stroke-width="2" vector-effect="non-scaling-stroke"/><line y2="120" stroke="white" opacity=".5"/></svg>');
   const svg=chart.lastChild,line=svg.querySelector('line');
   svg.onpointermove=e=>{const i=Math.round(THREE.MathUtils.clamp(e.offsetX/svg.clientWidth,0,1)*(values.length-1));show(i);line.setAttribute('transform','translate('+1000*i/(values.length-1)+' 0)');};
   el(chart,'small',new Date(data[0][0]).toLocaleDateString('en-US',{month:'short',day:'numeric'})+' — '+new Date(data.at(-1)[0]).toLocaleDateString('en-US',{month:'short',day:'numeric'}));
  }).catch(()=>chart.textContent='Price history unavailable.');
 }else{quote.textContent='';market.textContent='No CoinGecko market listing matched.';}
 if(!mint)return;
 chain.textContent='Reading Solana pools…';
 get('/api/token-details?mint='+encodeURIComponent(mint),signal).then(d=>{
  chain.replaceChildren();
  section(chain,native?'Wrapped SOL holders':'Ownership',[['Holders',fmt(d.holders)],['Top 10',pct(d.top10)],['Next 40',pct(d.distribution?.['11_50'])],['Next 50',pct(d.distribution?.['51_100'])],['Other holders',pct(d.distribution?.rest)]].filter(([,v],i)=>i<2||v!=='—'));
  section(chain,'Token controls',[['Mint authority',d.mintAuthority],['Freeze authority',d.freezeAuthority],['GeckoTerminal score',d.score],['Mint',mint]]);
  const tx=d.transactions;
  section(pool,'Top pool',[['Pair',d.pool],['Liquidity',cash(d.liquidity)],['Locked liquidity',d.lockedLiquidity==null?'Not reported':pct(d.lockedLiquidity)],['Volume · 24h',cash(d.volume)],['Buys · 24h',fmt(tx?.buys)],['Sells · 24h',fmt(tx?.sells)],['Buyers',fmt(tx?.buyers)],['Sellers',fmt(tx?.sellers)],['Created',d.poolCreated?.slice(0,10)]]);
  if(d.description){el(info,'h3','About '+(d.name||a.symbol));el(info,'p',d.description);}
 }).catch(()=>chain.textContent='Onchain data unavailable.');
}

