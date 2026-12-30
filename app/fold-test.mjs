// An attempt is measured in ruler ticks (tenths of a cm or inch).
// Size and placement readings each stand for an interval of ± half a tick.
import {rulerGuide} from './place-ruler.mjs'
import {sheetDepth} from './placement.mjs'

const foldRules=['share','start','end']
const foldOverlap=(a,b)=>a.low<=b.high&&b.low<=a.high
export const foldUnits=unit=>unit==='cm'?[5,80,30]:unit==='in'?[2,32,12]:null

export function foldSheet(places,n,unit){
  const limit=foldUnits(unit)
  if(!limit||!Number.isInteger(n)||n%10||n<10*limit[0]||n>10*limit[1])return null
  const ranges=places.map(p=>rulerGuide(p,{tenths:n,unit}))
  if(ranges.some(r=>!r||r.low<=0||r.high>=n))return null
  if(Math.max(ranges[1].low-ranges[0].high,ranges[0].low-ranges[1].high)<2)return null
  return {n,ranges,unit}
}

// Enclose every possible rounded continuation of any accepted mark.
// A span of readings x..y represents true marks in [x−½,y+½]. Allow
// ties to round in either direction. Depths have the same rounding.
export function carriedMark(rule,{low,high},from,to){
  if(rule==='start')return {low:low-1,high:high+1}
  if(rule==='end')return {low:low+(to-from)-2,high:high+(to-from)+2}
  if(rule!=='share')throw Error('Unknown line rule.')
  const lo=2*from-1,hi=2*from+1
  return {low:Math.ceil(((2*low-1)*(2*to-1)-hi)/(2*hi)),
    high:Math.floor(((2*high+1)*(2*to+1)+lo)/(2*lo))}
}
export function separatesFolds(places,first,second){
  if(!first||!second||first.n>=second.n||first.unit!==second.unit)return false
  for(let i=0;i<2;i++)for(const rule of foldRules){
    if(rule===places[i].rule)continue
    if(foldOverlap(carriedMark(rule,first.ranges[i],first.n,second.n),second.ranges[i]))return false
  }
  return true
}
export function foldPlan(places,unit='cm',maximum){
  const limits=foldUnits(unit)
  if(!limits||places.length!==2)return null
  const [min,max,usual]=limits
  const cap=maximum??max
  if(!Number.isInteger(cap)||cap>max||cap<min)return null
  const sizes=[]
  for(let size=min;size<=cap;size++){
    const sheet=foldSheet(places,size*10,unit)
    if(sheet)sizes.push(sheet)
  }
  const distance=a=>Math.abs(a.n-usual*10)
  const order=[...sizes].sort((a,b)=>distance(a)-distance(b)||a.n-b.n)
  for(const a of order)for(const b of sizes)if(separatesFolds(places,a,b))return [a,b]
  return null
}
const belowFold=([x,d],[y,e])=>x*e<y*d
function consistentFolds(p,plan,values){
  // A compatible interval at each size is insufficient. One common
  // physical quantity must agree with the source and BOTH readings.
  const relative=p.rule==='share',end=p.rule==='end'
  const d=relative?{low:1,high:1}:sheetDepth(p.tenths,p.unit)
  const low=[[(end?10000-p.high:p.low)*d.low,10000]]
  const high=[[(end?10000-p.low:p.high)*d.high,10000]]
  plan.forEach(({n,unit},i)=>{
    const x=values[i],u=unit==='cm'?100:254
    if(relative){low.push([2*x-1,2*n+1]);high.push([2*x+1,2*n-1])}
    else if(end){low.push([2*u*(n-x-1),1]);high.push([2*u*(n-x+1),1])}
    else {low.push([u*(2*x-1),1]);high.push([u*(2*x+1),1])}
  })
  return low.every(left=>high.every(right=>!belowFold(right,left)))
}
export function readFolds(places,plan,answers){
  const [a,b]=plan
  if(!separatesFolds(places,a,b)||answers.length!==2||answers.some((row,i)=>
    !Array.isArray(row)||row.length!==2||!Array.from(row).every(x=>Number.isInteger(x)&&x>0&&x<plan[i].n)))
    throw Error('Check the four readings and sheet sizes.')
  const records=places.map((p,i)=>{
    const values=answers.map(row=>row[i])
    const where=values.map((x,k)=>{
      const inRange=({low,high})=>x>=low&&x<=high
      return inRange(plan[k].ranges[i])?'own':inRange(plan[k].ranges[1-i])?'other':'outside'
    })
    const first={low:values[0],high:values[0]},second={low:values[1],high:values[1]}
    const candidates=foldRules.filter(rule=>foldOverlap(carriedMark(rule,first,a.n,b.n),second))
    const own=where.every(k=>k==='own')&&consistentFolds(p,plan,values)
    return {own,values,where,candidates}
  })
  const repeated=answers.every(([x,y])=>x===y)
  const swapped=records.every(r=>r.where.every(k=>k==='other'))
  return {records,both:records.every(r=>r.own),repeated,swapped}
}
