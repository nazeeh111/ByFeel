import {tapRadius} from './approach.mjs'
import {viewCheck} from './view-angle.mjs'

// Could a closer read from the source actually settle this sign?
// Pick a feasible crop, then DISCARD the taps and ask again. Magnifying
// old coordinates alone would invent precision. No new answer is stored.
export function focusMarks(p,{w,h,width,height,zoom,x,y}){
  const e=tapRadius(w,h)
  if(viewCheck(p,e).state==='stable')return null
  const limit=Math.min(4,width/w,height/h)
  const points=[p.before.tip,p.before.base,p.now.tip,p.now.base]
  const across=k=>{
    const offset=(k?y:x)*(1-1/zoom)
    return points.map(z=>offset+(z[k]+.5)/((k?h:w)*zoom))
  }
  const axes=[across(0),across(1)]
  for(let n=Math.floor(limit*20);n>=Math.ceil(zoom*1.18*20);n--){
    const z=n/20
    if(viewCheck(p,e*zoom/z).state!=='stable')break
    const center=a=>Math.max(0,Math.min(1,Math.round(100*((Math.min(...a)+Math.max(...a))/2-.5/z)/(1-1/z))/100))
    const coords=axes.map(center)
    if(axes.every((a,k)=>a.every(v=>{
      const u=(v-coords[k]*(1-1/z))*z
      return u>=.075&&u<=.925
    })))return {zoom:z,x:coords[0],y:coords[1]}
  }
  return null
}
