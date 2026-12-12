export function acceptedEncodings(header=''){
 const values=new Map(String(header).toLowerCase().split(',').map(part=>{const [type,...params]=part.trim().split(';');const q=params.find(p=>p.trim().startsWith('q='));return [type,q?Number(q.trim().slice(2)):1];}));
 return ['br','gzip'].map((name,index)=>({name,index,q:values.get(name)??values.get('*')??0})).filter(v=>Number.isFinite(v.q)&&v.q>0&&v.q<=1).sort((a,b)=>b.q-a.q||a.index-b.index).map(v=>v.name);
}
