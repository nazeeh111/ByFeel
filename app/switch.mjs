import {widthPair,inconsistent,accepted} from './model.mjs'

// Every recorded accepted width remains a separate possibility. A result
// near an actual rejected spoonful cannot be marked as a clear match.
function spreadEvidence(targets,sample) {
  const pairs=targets.map(({a,b,y})=>{
    const t=widthPair(a,b)
    const offset=Math.abs(t.x-sample.x)
    return {y,upper:offset+t.u+sample.u,lower:Math.max(0,offset-t.u-sample.u)}
  })
  const yes=pairs.filter(p=>p.y===0)
  if(!yes.length)return 'unclear'
  if(yes.every(p=>p.lower>4))return 'apart'
  if(yes.some(p=>p.upper<=4)&&!pairs.some(p=>p.y!==0&&p.lower<=4))return 'close'
  return 'unclear'
}
export function whichSpread(mine,other,widths){
  if(widths===null)return 'missed'
  const v=widthPair(...widths)
  const own=spreadEvidence(mine,v),second=spreadEvidence(other,v)
  if(own==='close'&&second==='apart')return 'target'
  if(own==='apart'&&second==='close')return 'other'
  if(own==='close'&&second==='close')return 'both'
  if(own==='apart'&&second==='apart')return 'neither'
  return 'uncertain'
}
function siteSamples(samples) {
  return samples.map(({a,b,y})=>({...widthPair(a,b),y}))
}
export function eligibleSpoons(l) {
  return l.kind==='yogurt'&&accepted(l.samples).length>0&&!inconsistent(siteSamples(l.samples))
}
export function pairFit(a,b){
  if(!a||!b||!eligibleSpoons(a)||!eligibleSpoons(b))return 'samples'
  if(a.id===b.id)return 'same'
  const words=l=>l.instruction.trim().replace(/\s+/g,' ')
  if(words(a)!==words(b))return 'instructions'
  if(a.example!==b.example)return 'mixed'
  const separated=(l,m)=>accepted(l.samples).some(t=>
    whichSpread(l.samples,m.samples,[t.a,t.b])==='target')
  if(!separated(a,b)||!separated(b,a))return 'overlap'
  return 'ready'
}
export function switchScore(round){
  const calls=round.entries.map(({targets,widths},i)=>whichSpread(targets,round.entries[1-i].targets,widths))
  const both=calls.every(c=>c==='target')
  const reverse=calls.every(c=>c==='other')
  const unsure=calls.some(c=>['missed','both','uncertain'].includes(c))
  return {calls,both,reverse,unsure}
}
export function checkedRound(r,ids) {
  const fail=()=>{throw Error('This practice round could not be read.')}
  const only=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
  const numTime=t=>Number.isSafeInteger(t)&&t>=0&&t<8640000000000000
  if(!only(r,['mode','changed','began','ended','entries'])||!['guided','recall'].includes(r.mode)||
    typeof r.changed!=='boolean'||!numTime(r.began)||!numTime(r.ended)||r.began>r.ended||
    !Array.isArray(r.entries)||r.entries.length!==2)fail()
  for(const t of r.entries){
    if(!only(t,['id','targets','widths'])||!ids.has(t.id)||!Array.isArray(t.targets)||
      t.targets.length>5||!t.targets.every(s=>only(s,['a','b','y'])&&[-1,0,1].includes(s.y))||
      !eligibleSpoons({kind:'yogurt',samples:t.targets}))fail()
    if(t.widths!==null){
      if(!Array.isArray(t.widths)||t.widths.length!==2)fail()
      widthPair(...t.widths)
    }
  }
  if(r.entries[0].id===r.entries[1].id)fail()
  return r
}
export function earlierRound(round,records){
  // A timer cannot tell who was at the counter or whether they had help.
  return records.filter(prev=>prev.ended<round.began&&prev.entries.every(e=>
    e.widths&&round.entries.some(t=>t.id===e.id&&JSON.stringify(t.targets)===JSON.stringify(e.targets))))
    .sort((a,b)=>b.ended-a.ended)[0]??null
}
export function keepWithout(rounds,id){
  return rounds.filter(r=>r.entries.every(e=>e.id!==id))
}
