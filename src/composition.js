// Art-directed flow with footprint-aware spacing, rather than aligned rows.
export function composeHoldings(shapes){
 if(!shapes.length)return {positions:[],height:12.5};
 const placed=[];
 const footprint=(shape,x,y)=>({x:x+(shape.left+shape.right)/2,y:y+(shape.top+shape.bottom)/2,rx:(shape.right-shape.left)/2,ry:(shape.top-shape.bottom)/2});
 const intersects=(a,b)=>((a.x-b.x)/(a.rx+b.rx+.20))**2+((a.y-b.y)/(a.ry+b.ry+.24))**2<1;
 const put=(shape,x,y)=>{x=Math.max(-5.5-shape.left,Math.min(5.5-shape.right,x));let body=footprint(shape,x,y);for(let step=0;step<300&&placed.some(p=>intersects(body,p.body));step++){y-=.075;body=footprint(shape,x,y);}const entry={x,y,body,shape};placed.push(entry);return entry;};
 // The main silhouette leads; the next one sits diagonally below its shoulder.
 let smallStart=shapes.findIndex((s,i)=>i>1&&s.share<.035);
 if(smallStart<0)smallStart=shapes.length;
 for(let i=0;i<smallStart;i++){
  const shape=shapes[i],previous=placed[i-1];
  const x=[-1.9,3.8,-3.1,3.4,-2.4,4,-3.5,3.2][i%8];
  const top=i===0?3.8:previous.y+previous.shape.top-Math.max(1.05,(previous.shape.top-previous.shape.bottom)*.43);
  put(shape,x,top-shape.top);
 }
 const majorBottom=Math.min(...placed.map(p=>p.y+p.shape.bottom));
 for(let i=smallStart;i<shapes.length;i++){
  const j=i-smallStart,band=Math.floor(j/3),slot=j%3;
  const x=[-2.8,3.9,.3][slot]+(band%2?-.25:0),top=majorBottom+1.15-band*2.6+[.1,-.45,-.95][slot];
  put(shapes[i],x,top-shapes[i].top);
 }
 const top=Math.max(...placed.map(p=>p.y+p.shape.top)),bottom=Math.min(...placed.map(p=>p.y+p.shape.bottom)),height=Math.max(8.5,top-bottom+1.6),center=(top+bottom)/2;
 return {positions:placed.map(p=>[p.x,p.y-center]),height};
}
