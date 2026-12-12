export function groupHoldings(assets) {
  const total=assets.reduce((sum,a)=>sum+a.amount*(a.price||0),0);
  const sorted=assets.map(a=>({...a,share:total?a.amount*(a.price||0)/total:0})).sort((a,b)=>b.share-a.share);
  const individual=[],others=[];
  for(const a of sorted){const unknown=a.nameKnown===false||(!a.name&&!a.id&&/^[1-9A-HJ-NP-Za-km-z]{4}\.\.\.[1-9A-HJ-NP-Za-km-z]{4}$/.test(a.symbol));
    if(unknown||a.share<.005||individual.length>=8)others.push(a);else individual.push(a);
  }
  if(others.length){const priced=others.filter(a=>Number.isFinite(a.price)),value=priced.reduce((sum,a)=>sum+a.amount*a.price,0);individual.push({symbol:'Others',name:'Other assets',nameKnown:true,amount:1,price:priced.length?value:null,share:total?value/total:0,change:null,members:others,unpricedCount:others.length-priced.length});}
  return {total,sorted,display:individual};
}
