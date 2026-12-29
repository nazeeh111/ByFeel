// Cross-check the primary analysis using the companion JSON, floating-point
// arithmetic, independent grouping and all duration-error corners. No row IDs
// leave memory. Run after python3 -B research/crossover.py.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'

const data='work/kitchens/public-steps.json'
const url='https://raw.githubusercontent.com/CaptainCook4D/annotations/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/annotation_json/step_annotations.json'
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=existsSync(data)?readFileSync(data):
  execFileSync('curl',['-qfsSL','--proto','=https','--max-time','60',url],{maxBuffer:2_000_000})
assert.equal(sha(bytes),'c9f3050b7f7487bbcf5f798f22a232a1030c92b8825da26b2dc08c889bb182cf')
if(!existsSync(data))writeFileSync(data,bytes,{flag:'wx',mode:0o600})
const all=Object.values(JSON.parse(bytes))
const meta=readFileSync('work/metadata.csv')
assert.equal(sha(meta),'51febe466df9d336eaca8c5a467475bc3909b9d597208861316be78f4dd50138')
const lines=meta.toString().trim().split(/\r?\n/)
assert.ok(lines.shift().startsWith('recording_id,environment_id,person_id,'))
const lookup=new Map(lines.map(s=>{
  const [id,room,person]=s.split(',')
  return [id,{person,room,recipe:id.split('_')[0]}]
}))
assert.equal(lookup.size,384)
const records=all.filter(t=>t.steps.every(s=>s.has_errors===false)).map(t=>{
  const order=t.steps.filter(s=>s.end_time>s.start_time&&s.start_time>=0&&
    t.steps.filter(x=>s.step_id===x.step_id).length===1)
    .sort((l,r)=>l.start_time-r.start_time||l.step_id-r.step_id)
  const ids=order.map(s=>s.step_id)
  const timed=/(?:^|[^a-z])(?:sec(?:ond)?|min(?:ute)?|h(?:ou)?r)s?(?![a-z])|[0-9]\s*[smh]\b/i
  const keep=order.filter(s=>!timed.test(s.description)).map(s=>s.step_id).sort((a,b)=>a-b)
  return {...lookup.get(t.recording_id),ids,keep,
    time:Object.fromEntries(order.map(s=>[s.step_id,s.end_time-s.start_time]))}
})
assert.equal(records.length,164)
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length

// Compare the products Ai*Bj and Aj*Bi, inverting the comparison when the
// selected first step changes. Enumerate endpoints instead of reusing the
// closed-form lower bound in the primary implementation.
function products(a,b,x,y){return [a.time[x],b.time[y],a.time[y],b.time[x]]}
function bounds(four){
  const [a,b,c,d]=four
  const corners=Array.from({length:16},(_,bits)=>{
    const [p,q,r,s]=four.map((v,k)=>Math.max(0,v+(bits&(1<<k)?2:-2)))
    return [p*q,r*s]
  })
  const lower=Math.min(...corners.map(([u,v])=>v===0?Infinity:u/v))
  return {lower,nominal:a*b/(c*d),win:corners.every(([u,v])=>u>v),
    lose:corners.every(([u,v])=>u<v)}
}
const groups={shared:new Map(),different:new Map()}
for(const a of records)for(const b of records){
  if(a.recipe!==b.recipe||a.room!==b.room||a.person>=b.person)continue
  const pairs=[]
  for(const x of a.keep)for(const y of a.keep){
    if(x===y)continue
    const q=bounds(products(a,b,x,y))
    if(q.win)pairs.push({x,y,...q})
  }
  pairs.sort((a,b)=>b.lower-a.lower||b.nominal-a.nominal||a.x-b.x||a.y-b.y)
  const chosen=pairs[0]
  const others=t=>records.filter(s=>s.recipe===t.recipe&&s.person===t.person&&s.room!==t.room)
  for(const c of others(a))for(const d of others(b)){
    const takes=[a,b,c,d],shared=c.room===d.room
    for(const v of takes)assert.deepEqual(v.keep,a.keep)
    const destinations=shared?[a.room,c.room].sort():[a.room,c.room,d.room]
    const key=[a.recipe,a.person,b.person,...destinations].join('/')
    const map=shared?groups.shared:groups.different
    if(!map.has(key))map.set(key,[])
    const entry={win:0,reversed:0,comparable:0,order:0,offered:Number(!!chosen)}
    if(chosen){
      const {x,y}=chosen
      const result=bounds(products(c,d,x,y))
      entry.win=Number(result.win)
      entry.reversed=Number(result.lose)
      const before=(v,id)=>v.ids.slice(0,v.ids.indexOf(id)).sort((i,j)=>i-j).join('-')
      entry.order=Number(new Set(takes.map(t=>t.ids.indexOf(x)<t.ids.indexOf(y))).size===1)
      entry.comparable=Number([x,y].every(id=>new Set(takes.map(t=>before(t,id))).size===1))
      assert.ok(!entry.comparable||entry.order)
    }
    map.get(key).push(entry)
  }
}
function summarize(map){
  const rows=[...map.values()].flat()
  const total=(rows,key)=>rows.filter(r=>r[key]).length
  const partition=flag=>{
    const part=rows.filter(r=>r.offered&&r.comparable===flag)
    return {n:part.length,win:total(part,'win'),reversed:total(part,'reversed')}
  }
  return {groups:map.size,n:rows.length,offered:total(rows,'offered'),win:total(rows,'win'),reversed:total(rows,'reversed'),
    mean:mean([...map.values()].map(g=>mean(g.map(r=>r.win)))),sameOrder:total(rows,'order'),
    matchingHistory:partition(1),differentHistory:partition(0)}
}
const source=readFileSync('reports/crossover.json')
const reference=JSON.parse(source)
const audit={scope:'Companion annotation file for the same recordings. Comparison by observed preceding steps is post hoc.',
  verifier:sha(readFileSync('research/check-crossover.mjs')),result:sha(source),jsonSource:sha(bytes)}
for(const [group,map] of Object.entries(groups)){
  const r=reference[group],proof=summarize(map),expected=r.counts.guarded
  assert.deepEqual([proof.groups,proof.n,proof.offered,proof.win,proof.reversed,proof.sameOrder,proof.matchingHistory.n],
    [r.groups,r.comparisons,r.comparisons-expected.abstain,expected.robust,expected.reversed,r.context.sameOrder,r.context.samePast])
  assert.ok(Math.abs(proof.mean-r.groupMeans.guarded.robust)<1e-12)
  audit[group]=proof
  console.log(group,proof)
}
const path='reports/crossover-check.json'
const text=JSON.stringify(audit,null,2)+'\n'
if(existsSync(path))assert.equal(readFileSync(path,'utf8'),text)
else writeFileSync(path,text,{flag:'wx'})
