// Distances in a picture are rounded OUTWARD to ten-thousandths of
// the sheet's depth. A separate question changes that depth alone.
const placementChoices=['share','start','end']
const placementScales=[125,150,200,250,300]
const placementMark=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const placementWidth=r=>r.high-r.low
const usableLine=r=>r&&placementMark(r.low,1,9999)&&placementMark(r.mark,r.low,r.high)&&
  placementMark(r.high,1,9999)&&placementWidth(r)<=1800
export function sheetOptions(range,scale){
  if(!usableLine(range)||!placementScales.includes(scale))return []
  return placementChoices.map(rule=>{
    // A whole-percent slider. Allow up to three percentage points on
    // either side. Integer comparisons keep exact endpoints inclusive.
    const offset=rule==='end'?(scale-100)*100:0
    const divisor=rule==='share'?100:scale
    const low=Math.max(1,Math.ceil((range.low+offset)/divisor)-3)
    const high=Math.min(99,Math.floor((range.high+offset)/divisor)+3)
    return {rule,low,high}
  })
}
export function sheetQuestion(range){
  if(!usableLine(range))return null
  let best=null
  for(const scale of placementScales){
    const [share,start,end]=sheetOptions(range,scale)
    const gap=Math.min(share.low-start.high,end.low-share.high)
    if(!best||gap>best.gap)best={scale,gap}
    if(gap>0)break
  }
  return best
}
export function sheetRules(range,scale,answer){
  if(!placementMark(answer,1,99))return []
  return sheetOptions(range,scale).filter(r=>answer>=r.low&&answer<=r.high).map(r=>r.rule)
}
// A depth is a reading rounded to a tenth of a centimetre or inch.
// Each endpoint is represented as an integer count of 0.005 mm steps.
export function sheetDepth(n,unit){
  const tenth=unit==='cm'?100:unit==='in'?254:0
  if(!Number.isInteger(n)||!tenth||n*tenth<500||n*tenth>300000)return null
  return {low:(2*n-1)*tenth,mark:2*n*tenth,high:(2*n+1)*tenth}
}
export function checkedPlace(p,line){
  const fail=()=>{throw Error('This line has missing or conflicting measurements. Nothing was saved.')}
  if(!p||typeof p!=='object'||Array.isArray(p)||p.v!==1||!usableLine(p))fail()
  const {v,low,mark,high,scale,answer,rule}=p
  const edge=line(p.edge,70,true)
  if(sheetQuestion(p).scale!==scale)fail()
  const matched=sheetRules(p,scale,answer)
  if(matched.length!==1||matched[0]!==rule)fail()
  const out={v,edge,low,mark,high,scale,answer,rule}
  if(rule!=='share'){
    if(!sheetDepth(p.tenths,p.unit))fail()
    out.tenths=p.tenths
    out.unit=p.unit
  }
  if(Object.keys(p).some(k=>!Object.hasOwn(out,k)))fail()
  return out
}
const reverseRange=r=>({low:10000-r.high,mark:10000-r.mark,high:10000-r.low})
export function sheetTarget(p,depth){
  if(p.rule==='share')return {low:p.low,mark:p.mark,high:p.high}
  const from=sheetDepth(p.tenths,p.unit)
  const to=depth&&sheetDepth(depth.tenths,depth.unit)
  if(!from||!to||!['start','end'].includes(p.rule))return null
  const margin=p.rule==='end'?reverseRange(p):p
  const next={low:Math.floor(margin.low*from.low/to.high),
    mark:Math.round(margin.mark*from.mark/to.mark),high:Math.ceil(margin.high*from.high/to.low)}
  if(next.low<=0||next.high>=10000)return null
  return p.rule==='end'?reverseRange(next):next
}
export const sheetNames={share:'Keep the same proportion',start:'Keep the same gap from the starting edge',end:'Keep the same gap from the opposite edge'}
export const sheetBand=r=>Math.floor(r.low/100)+'–'+Math.ceil(r.high/100)+'%'
export const sheetSize=x=>x===200?'twice as deep':x===300?'three times as deep':(x/100)+' times as deep'
export function sheetCue(p){
  if(p.rule==='share')return 'Keep the same proportion. Look about '+Math.round(p.mark/100)+'% of the way from '+p.edge+' to the opposite edge.'
  const margin=p.rule==='end'?10000-p.mark:p.mark
  const width=margin*p.tenths/100000
  const amount=width<.1?'under 0.1':'about '+width.toFixed(1)
  return 'Keep a gap of '+amount+' '+p.unit+' from '+(p.rule==='end'?'the edge opposite ':'')+p.edge+'.'
}
