import {windowNext,windowFits,windowCheck,windowStatus} from './window.mjs'

// Locate a jump straight from "too early" to "too late". There has to
// be a real reply on both sides, with the positions adjacent in the film.
// The maker may decline. Nothing is interpolated into a synthetic image.
export function openingGap(n,answers){
  if(answers.length>5||windowNext(n,answers)!==null||
    answers.some(([,v])=>v===null||v===0)||!windowFits(n,answers).exact.length)return null
  const firstLate=Math.min(...answers.filter(([,v])=>v===1).map(([i])=>i))
  const lastEarly=Math.max(...answers.filter(([,v])=>v===-1).map(([i])=>i))
  if(firstLate!==lastEarly+1||firstLate>=n)return null
  return {low:lastEarly,high:firstLate}
}
export function nextInside(n,answers,extra=[]){
  const gap=openingGap(n,answers)
  if(!gap||extra.length>=2)return null
  const reply=extra[0]?.reply
  const quarter=!extra.length?2:reply===-1?3:reply===1?1:null
  return quarter===null?null:{...gap,quarter}
}

// Collapse repeated frames by taking the last picture before the next
// distinct picture. Ask for an actual frame from the original time span.
export function insideTime(times,positions,ask){
  const hi=positions[ask.high],lo=hi-1
  if(!Number.isInteger(hi)||lo<0||hi>=times.length||!(times[lo]<times[hi]))throw Error('No gap in this recording.')
  return times[lo]+(times[hi]-times[lo])*ask.quarter/4
}

export function checkedWindowProof(images,n,data,validate){
  const e=data?.sets?.[0]?.closer
  if(e===undefined)return windowCheck(n,data)
  const {closer,...body}=data.sets[0]
  if(!Array.isArray(data.sets)||data.sets.length!==1||!Array.isArray(closer)||
    closer.length<1||closer.length>2||typeof validate!=='function')throw Error('Missing closer pictures.')
  const result=windowCheck(n,{...data,sets:[body]})
  const set=result.sets[0],tested=[]
  for(const value of closer){
    const p=nextInside(n,set.answers,tested)
    if(!p||!value||Object.keys(value).length!==3||value.quarter!==p.quarter||
       ![-1,0,1].includes(value.reply)||typeof value.photo!=='string'||value.photo.length>72000||
       images.includes(value.photo)||tested.some(v=>v.photo===value.photo))throw Error('The extra picture does not fit the original choices.')
    tested.push({quarter:p.quarter,reply:value.reply,photo:validate(value.photo)})
  }
  set.closer=tested
  return result
}

// A practice picture must have an answer from the maker. Prefer actual
// counterexamples immediately on either side of the selected position.
export function closeEvidence(replay,map){
  const set=replay.calls.sets[0]
  const rows=set.answers.map(([i,reply])=>({at:i,reply,image:replay.images[map[i]],label:'Picture '+(map[i]+1)}))
  const shift=openingGap(map.length,set.answers)
  if(shift&&set.closer)for(const [j,v] of set.closer.entries()){
    rows.push({at:shift.low+v.quarter/4,reply:v.reply,image:v.photo,label:'Closer view '+(j+1)})
  }
  rows.sort((a,b)=>a.at-b.at)
  const pick=v=>rows.filter(p=>p.reply===v),mid=pick(0)
  const examples=[pick(-1).at(-1),mid[Math.floor(mid.length/2)],pick(1)[0]].filter(Boolean)
  let status=windowStatus(map.length,set)
  if(status==='missed'&&mid.length)status='observed'
  return {status,rows,examples}
}
