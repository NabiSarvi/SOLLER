from pathlib import Path
p=Path('src/main.js');s=p.read_text(encoding='utf-8')
s=s.replace('attribute vec3 aFrom;attribute vec3 aFromColor;', 'attribute vec3 aFrom;attribute vec3 aFromColor;attribute vec3 aFlow;')
s=s.replace('uSlide:{value:0},uViewport:', 'uSlide:{value:0},uNebula:{value:0},uViewport:')
s=s.replace('uMotion,uProgress,uSlide;', 'uMotion,uProgress,uSlide,uNebula;')
s=s.replace('vec3 p=mix(aFrom,position,progress);vColor=aFromColor;', '''vec3 cloud=aFrom;float phase=uTime*.85+seed*6.28318;float flow=uMotion*uNebula;cloud.xy+=aFlow.xy*sin(phase)*.32*flow+vec2(-aFlow.y,aFlow.x)*cos(phase)*.095*flow;cloud.z+=cos(phase*.8)*.14*flow;vec3 p=mix(cloud,position,progress);vColor=aFromColor;''')
s=s.replace("geo.setAttribute('aFromColor',new THREE.Float32BufferAttribute(col.slice(),3));", "geo.setAttribute('aFromColor',new THREE.Float32BufferAttribute(col.slice(),3));geo.setAttribute('aFlow',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3));")
a=s.index('for(let i=0;i<POOL_COUNT;i++){const j=i*6;idlePositions.push');b=s.index('const pool=particleObject',a)
s=s[:a]+'''const nebulaColors=[];
const sampleVariants=[],paletteUsed=new Set();for(let index=0;index<demo.length;index++){let n=0;for(const c of demo[index].symbol)n=(n*31+c.charCodeAt(0))>>>0;let id=(n+index*7)%30;while(paletteUsed.has(id))id=(id+1)%30;paletteUsed.add(id);sampleVariants.push(ROCK_VARIANTS[id]);}
for(let i=0;i<POOL_COUNT;i++){const j=i*6;idlePositions.push(nebulaData[j],nebulaData[j+1],nebulaData[j+2]);nebulaColors.push(nebulaData[j+3],nebulaData[j+4],nebulaData[j+5]);const data=referenceData[sampleVariants[Math.floor(i/POOL_COUNT*4)].base],k=i%(data.length/6)*6;idleColors.push(data[k+3],data[k+4],data[k+5]);}
// Rock material is authoritative. Place those exact colored particles back into the cloud.
const paletteCloud=matchPositionsByColor(idlePositions,nebulaColors,idleColors);for(let i=0;i<idlePositions.length;i++)idlePositions[i]=paletteCloud[i];
''' + s[b:]
s=s.replace("world.s.add(pool);pool.material.uniforms.uProgress.value=0;", "world.s.add(pool);pool.material.uniforms.uProgress.value=0;pool.material.uniforms.uNebula.value=1;setCloudFlow(idlePositions);")
a=s.index('function colorBin(')
s=s[:a]+'''function setCloudFlow(from){const cores=[[-2.4,1.8],[3,-1],[-3,-3],[3,-4]],vectors=new Float32Array(from.length);for(let i=0;i<from.length;i+=3){const x=from[i],y=from[i+1];let nearest=cores[0],best=Infinity;for(const core of cores){const d=(x-core[0])**2+(y-core[1])**2;if(d<best){best=d;nearest=core;}}const dx=x-nearest[0],dy=y-nearest[1],length=Math.max(.25,Math.hypot(dx,dy));vectors[i]=-dy/length;vectors[i+1]=dx/length*.7;vectors[i+2]=0;}pool.geometry.setAttribute('aFlow',new THREE.BufferAttribute(vectors,3));}
''' + s[a:]
s=s.replace("const ordered=matchPositionsByColor(pos,col,idleColors);pool.geometry.setAttribute('position',new THREE.BufferAttribute(ordered,3));pool.geometry.setAttribute('color',new THREE.Float32BufferAttribute(idleColors,3));buildTickerVeils(pos,col);world.renderer.domElement.dataset.colorMode='immutable-per-particle';", """const cloud=matchPositionsByColor(idlePositions,idleColors,col);pool.geometry.setAttribute('aFrom',new THREE.BufferAttribute(cloud,3));pool.geometry.setAttribute('aFromColor',new THREE.BufferAttribute(col.slice(),3));pool.geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));pool.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));setCloudFlow(cloud);buildTickerVeils(pos,col);world.renderer.domElement.dataset.colorMode='immutable-rock-reference';""")
s=s.replace('(433-552.5)*heroScale','(363-552.5)*heroScale').replace('(199-203)*heroScale','(319-203)*heroScale').replace('(199-203)*filamentMaterial','(319-203)*filamentMaterial')
p.write_text(s,encoding='utf-8')
