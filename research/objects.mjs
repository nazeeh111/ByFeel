// Before scoring, keep crop choices, visual marks and eligibility separate
// from the tracker. No visual marks enter the search except the final dot.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {markedObjects} from './object-labels.mjs'
import {luminance} from '../app/follow.mjs'
import {passTimeline} from '../app/other-pass.mjs'
import {byColor} from '../app/spot-color.mjs'
import {recallTrack} from '../app/reacquire.mjs'
import {priorPass,returnSearch} from '../app/pass-search.mjs'
import {passDirection} from '../app/approach.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const w=288,h=216,stride=w*h*3
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const finish=g=>{for(;;){const tick=g.next();if(tick.done)return tick.value}}
const methods=['earlier','still','fixed']
const empty=()=>Object.fromEntries(methods.map(m=>[m,{suggested:0,unmarked:0,sign:0,within9:0,joint6:0,joint9:0,joint12:0}]))
function pixels(rgb,i){
  const data=new Uint8ClampedArray(w*h*4)
  for(let j=0;j<w*h;j++){
    const k=i*stride+j*3
    data[j*4]=rgb[k];data[j*4+1]=rgb[k+1];data[j*4+2]=rgb[k+2];data[j*4+3]=255
  }
  return {data}
}
function evaluate({task,start,marks,base}){
  const rgb=readFileSync('work/twins/'+task+'-object.rgb')
  assert.ok(rgb.length%stride===0&&start>=0&&start+marks.length<=rgb.length/stride)
  const count=rgb.length/stride
  const pic=Array.from({length:count},(_,i)=>pixels(rgb,i))
  const gray=pic.map(v=>luminance(v.data))
  const rows=empty(),cases=[]
  const extra={eligible:0,proposals:0,complete:0,events:[]}
  const measured=p=>distance(p,base)
  function check(p,spot,offset,slack=9){
    if(!p)return null
    const pos=marks[p.start+offset]
    if(!pos)return {absent:true}
    const d=measured(pos)-measured(spot),sign=passDirection(p,w,h)
    const error=distance(p.before.tip,pos)
    const correct=sign!==0&&Math.abs(d)>4*.01*w&&Math.sign(d)===sign
    return {error,correct,joint:correct&&error<=slack}
  }
  function record(name,p,spot,offset){
    if(!p)return null
    const c=rows[name],r=check(p,spot,offset)
    c.suggested++
    if(r.absent){c.unmarked++;return {lead:p.index-p.start,unmarked:true}}
    if(r.correct)c.sign++
    if(r.error<=9)c.within9++
    for(const k of [6,9,12])if(r.correct&&r.error<=k)c['joint'+k]++
    return {lead:p.index-p.start,sign:r.correct,distance:Math.round(r.error*100)/100}
  }
  function shortCut(i,now){
    // Additional exploratory check on a single cabinet return. Give the
    // search the unedited time interval with all 16 actual pictures.
    const photos=pic.slice(start,start+marks.length)
    const batch={w,h,frames:gray.slice(start,start+marks.length),times:marks.map((_,k)=>k/6)}
    const first=priorPass(batch,photos,i,now)
    extra.eligible++
    const event={frame:start+i,first:!!check(first,now.tip,0)?.joint}
    extra.events.push(event)
    if(!first)return
    const [other]=finish(returnSearch(batch,photos,first))
    if(!other)return
    extra.proposals++
    event.proposed=other.index+start
    const dest=marks[other.index]
    event.complete=!!(event.first&&dest&&distance(dest,other.now.tip)<=9&&
      check(other,dest,0)?.joint&&distance(now.tip,dest)<=.095*w&&
      passDirection(first,w,h)===-passDirection(other,w,h))
    if(event.complete)extra.complete++
  }
  for(let k=0;k<marks.length;k++){
    const spot=marks[k]
    if(!spot||!marks.slice(Math.max(0,k-6),k).some(a=>a&&Math.abs(measured(a)-measured(spot))>=20))continue
    const anchor=start+k,now={base,tip:spot}
    const {index,times}=passTimeline(count/6,anchor/6,0,true)
    const lo=anchor-index,hi=lo+times.length
    assert.ok(lo>=0&&hi<=count&&times.every((t,i)=>Math.round(t*6)===lo+i))
    const photos=pic.slice(lo,hi),batch={w,h,frames:gray.slice(lo,hi),times}
    const p=priorPass(batch,photos,index,now)
    const prediction=record('earlier',p,spot,lo-start)
    if(p)record('still',{...p,before:now},spot,lo-start)
    // A fixed delay uses the same color-localization or the independent
    // texture recheck at t-3. It gets no annotated data from the past.
    const j=index-3
    let fixed=null
    if(j>=0){
      const prev=byColor(batch,photos,index,now)?.[j]??
        finish(recallTrack(batch,index,now,j,j+1))[j]
      if(prev)fixed=record('fixed',{before:prev,now,index,start:j},spot,lo-start)
    }
    cases.push({frame:anchor,via:p?(p.via||'local texture'):'ask',prediction,fixed})
    if(task==='cabinet')shortCut(k,now)
  }
  return {frames:count,cropSHA256:sha(rgb),marked:marks.filter(Boolean).length,
    eligible:cases.length,rows,cases,...(task==='cabinet'?{exploratory:extra}:{})}
}
const sources=['app/follow.mjs','app/pass-search.mjs','app/other-pass.mjs','app/reacquire.mjs','app/spot-color.mjs',
  'app/approach.mjs','app/view-angle.mjs','research/objects-inputs.py','research/objects-inputs.txt',
  'research/object-labels.mjs','research/OBJECTS-PLAN.md','research/OBJECTS-EXTRA.md','research/objects.mjs']
const out={scope:'Assistant annotations of four object motions in public CoMaD human-human video. Repeated pictures, no intent or skill ratings.',
  sha256:Object.fromEntries(sources.map(f=>[f,sha(readFileSync(f))])),tasks:{}}
for(const row of markedObjects){
  const t=out.tasks[row.task]=evaluate(row)
  console.log(row.task,t.eligible,JSON.stringify(t.rows),t.exploratory?JSON.stringify(t.exploratory):'')
}
const output=JSON.stringify(out,null,2)+'\n'
const file='reports/objects.json'
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8'),output)
else if(process.argv.includes('--write'))writeFileSync(file,output)
else writeFileSync('work/twins/visual-review.json',output)
