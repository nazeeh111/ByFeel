import {localColor} from './local-color.mjs'
import {passLength,passSeparation,passDirection,passTolerance,tapRadius} from './approach.mjs'
import {recallLead,recallReturns} from './reacquire.mjs'
import {priorPass,returnSearch,earlierQuestion} from './pass-search.mjs'

function localTrace(batch,photos,index,mark){
  const key=[index,...mark.tip,...mark.base].join(',')
  if(batch.local?.key!==key)batch.local={key,trace:localColor(batch,photos,index,mark)}
  return batch.local.trace
}
// A trace is a proposal only. A failed search never overwrites an approved
// tap. If nothing survives, choose actual pictures for the next question.
export function suggestLead(batch,photos,index,now){
  const earlier=priorPass(batch,photos,index,now)
  if(earlier)return earlier
  const trace=localTrace(batch,photos,index,now)
  const p=trace&&recallLead(batch,trace,index)
  return p?{...p,via:'patch'}:null
}
export function* suggestReturn(batch,photos,p){
  const found=yield* returnSearch(batch,photos,p)
  if(found.length)return found
  const trace=localTrace(batch,photos,p.index,p.now)
  return trace?recallReturns(batch,trace,p).map(v=>({...v,via:'patch'})):[]
}
export function questionTimes(batch,index){
  const start=earlierQuestion(batch,index)
  return [...new Set([start,Math.floor((start+index)/2),index-1])]
}
export function possibleLandings(batch,pass){
  const {times,w,h}=batch
  const options=[]
  for(const track of [batch.local?.trace,batch.colors?.trace]){
    if(!track)continue
    for(let j=1;j<track.length;j++){
      if(!track[j]||Math.abs(times[pass.index]-times[j])<.28)continue
      const observed=k=>({...batch.edge,...track[k]})
      const sep=passSeparation(pass.now,observed(j))
      if(sep>1.5*passTolerance(w,h))continue
      const earlier=questionTimes(batch,j).filter(t=>track[t])
      const toward=passDirection(pass,w,h)
      const shift=Math.max(0,...earlier.map(t=>toward*(passLength(observed(j))-passLength(observed(t)))))
      const score=track[j].score-sep/passTolerance(w,h)+Math.min(1,shift/(4*tapRadius(w,h)))
      options.push({j,score})
    }
  }
  // Fill any empty choices by spreading them through time. Don't populate
  // either mark in these pictures. A person must identify the actual part.
  options.sort((a,b)=>b.score-a.score||a.j-b.j)
  const choices=[]
  for(const {j} of options)if(choices.length<3&&choices.every(t=>Math.abs(times[t]-times[j])>=.5))choices.push(j)
  while(choices.length<3){
    const occupied=[pass.index,...choices]
    let select=null,largest=.279999
    for(let j=1;j<times.length;j++){
      const gap=Math.min(...occupied.map(k=>Math.abs(times[k]-times[j])))
      if(gap>largest){select=j;largest=gap}
    }
    if(select===null)break
    choices.push(select)
  }
  return choices
}
