import {writeFileSync} from 'node:fs'
import {distanceMove,replayDistance,shapeDistance} from '../app/move.mjs'
import {groups,strokes,valid} from './paths.mjs'
const methods={image:shapeDistance,clock:replayDistance,ordered:(a,b)=>distanceMove(a,b).ordered,full:(a,b)=>distanceMove(a,b).loss}
const summary={strokes,valid,completeSymbolSets:groups.reduce((n,g)=>n+g.length,0),pairs:0,queries:0,maxShiftGap:0,shiftedDecisionsChanged:0,correct:{},symbols:[]}
const credit=(a,b)=>Math.abs(a-b)<1e-8?.5:a<b?1:0
for(const [symbol,g] of groups.entries()){
  const result={symbol,pairs:Math.floor(g.length/2),queries:0,correct:{}}
  for(let i=1;i<g.length;i+=2){
    summary.pairs++
    const pair=[g[i-1],g[i]]
    for(const [j,source] of pair.entries())for(const query of source.slice(3)){
      const other=pair[1-j]
      summary.queries++;result.queries++
      for(const [name,fn] of Object.entries(methods))for(const n of [1,3]){
        const loss=(which,q)=>which.slice(0,n).reduce((s,v)=>s+fn(v.m,q),0)/n
        const yes=loss(source,query.m),no=loss(other,query.m)
        const v=credit(yes,no),key=name+n
        result.correct[key]=(result.correct[key]||0)+v
        summary.correct[key]=(summary.correct[key]||0)+v
        if(name==='full'&&n===3){
          const a=loss(source,query.shift),b=loss(other,query.shift)
          summary.maxShiftGap=Math.max(summary.maxShiftGap,Math.abs(a-yes),Math.abs(b-no))
          if(v!==credit(a,b))summary.shiftedDecisionsChanged++
        }
      }
    }
  }
  summary.symbols.push(result)
}
summary.rate=Object.fromEntries(Object.entries(summary.correct).map(([k,v])=>[k,v/summary.queries]))
writeFileSync('reports/gestures.json',JSON.stringify(summary,null,2)+'\n')
console.log({...summary,symbols:undefined})
