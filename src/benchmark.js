export function compareBasket(savedAssets, currentAssets, independentPrices = null) {
  let baseline=0,current=0,missing=0,unpriced=0;
  const now=new Map(currentAssets.map(a=>[a.mint||a.symbol,a]));
  for(const asset of savedAssets){
    if(!Number.isFinite(asset.price)){unpriced++;continue;}
    const quote=independentPrices?.[asset.id];
    const price=Number.isFinite(quote?.usd)?quote.usd:now.get(asset.mint||asset.symbol)?.price;
    if(!Number.isFinite(price)){missing++;continue;}
    baseline+=asset.amount*asset.price;current+=asset.amount*price;
  }
  return {baseline,current,delta:current-baseline,percent:baseline?(current-baseline)/baseline*100:0,missing,unpriced};
}
