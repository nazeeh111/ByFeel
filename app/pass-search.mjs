import {byColor} from './spot-color.mjs'
import {earlierPass,passSearch} from './other-pass.mjs'
import {recallLead,recallTrack,recallFirst,recallReturns} from './reacquire.mjs'

function colorsFor(batch,photos,index,mark){
  if(!photos?.length)return null
  const key=[index,...mark.tip,...mark.base].join(',')
  if(batch.colors?.key!==key)batch.colors={key,trace:byColor(batch,photos,index,mark)}
  return batch.colors.trace
}
export function priorPass(batch,photos,index,now){
  const colors=colorsFor(batch,photos,index,now)
  if(colors){
    const viaColor=recallLead(batch,colors,index)
    if(viaColor)return {...viaColor,via:'color'}
  }
  const p=earlierPass(batch,index,now)
  if(p)return p
  const q=recallFirst(batch,index,now)
  return q?{...q,via:'shape'}:null
}
export function* returnSearch(batch,photos,pass){
  const colors=colorsFor(batch,photos,pass.index,pass.now)
  if(colors){
    const choices=recallReturns(batch,colors,pass)
    if(choices.length)return choices.map(p=>({...p,via:'color'}))
  }
  const picks=yield* passSearch(batch,pass)
  if(picks.length)return picks
  const trace=yield* recallTrack(batch,pass.index,pass.now)
  return recallReturns(batch,trace,pass).map(p=>({...p,via:'shape'}))
}
export function earlierQuestion(batch,index){
  // Give a slow movement room to become visible if tracking broke. Keep
  // the endpoint fixed and ask for one location on a real earlier frame.
  let start=index-1
  while(start>0&&batch.times[index]-batch.times[start-1]<=1.01)start--
  return start
}
