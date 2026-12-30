// No camera and no inferred intention. These are controlled projections
// of independent marker records from CoMaD. See VIEWS-PLAN and VIEWS-SCHEMA.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {viewCheck,viewLimit} from '../app/view-angle.mjs'
import {passLength,passDirection,tapRadius} from '../app/approach.mjs'

const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const text=path=>readFileSync(path,'utf8')
const manifest='research/view-inputs.txt',root='work/twins/'
const files=text(manifest).trim().split('\n').map(line=>{
  const [path,bytes,checksum]=line.split(' ')
  const data=readFileSync(root+path)
  assert.equal(data.length,+bytes)
  assert.equal(createHash('sha256').update(data).digest('hex'),checksum)
  return path
})
const map=JSON.parse(text(root+'mapping.json'))
assert.deepEqual([map.Chest,map.LHandOut,map.RHandOut],[3,8,15])
const w=288,e=tapRadius(w,w)
assert.equal(viewLimit,1.25)
const conditions={flat:1,fifth:.8,steep:.55,depth:.8}
const sides=['seen','taps','lengths','shared']
const diff=(a,b)=>a.map((v,i)=>v-b[i])
const norm=p=>Math.hypot(...p)
// Integer squared lengths keep exact ties, even across libraries whose
// hypot implementations round equal Pythagorean lengths differently.
const squared=p=>diff(p.tip,p.base).reduce((s,z)=>s+z*z,0)
const keys=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]))
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p.some(Boolean)
function marker(p,q){
  if(!valid(p)||!valid(q))return null
  const v=diff(p,q)
  return norm(v)>=.06&&norm(v)<=1.1?v:null
}
const direction=x=>Math.abs(x)<=1e-9?0:Math.sign(x)
function projection(v,i,j,k,g){
  const theta=Math.PI*j/8,cos=Math.cos(theta),sin=Math.sin(theta)
  const x=(j%2?-1:1)*120*(v[0]*cos-v[1]*sin)
  const y=g*120*(v[0]*sin+v[1]*cos)
  function mark(a,b,id){
    const t=Math.PI*((5*i+3*j+7*id)%16)/8
    const x=144+a,y=144+b
    const p=[Math.round(x+1.5*Math.cos(t)),Math.round(y+1.5*Math.sin(t))]
    assert.ok(p.every(u=>u>=0&&u<w)&&norm(diff(p,[x,y]))<=e)
    return p
  }
  return {base:mark(0,0,k),tip:mark(x,y,k+1)}
}
function verifyWitness(pass,r){
  const before=diff(pass.before.tip,pass.before.base),now=diff(pass.now.tip,pass.now.base)
  assert.ok(Math.abs(norm(r.axis)-1)<1e-10)
  let last=0
  for(const [i,v] of r.possible.entries()){
    assert.ok(norm(diff(v,i?now:before))<=2*e+1e-8)
    const [c,s]=r.axis
    const stretch=Math.hypot(viewLimit*(v[0]*c+v[1]*s),v[1]*c-v[0]*s)
    assert.ok(Math.abs(norm(r.turned[i])-stretch)<1e-8)
    last+=stretch*(i?-1:1)
  }
  assert.equal(Math.sign(last),-Math.sign(norm(before)-norm(now)))
}
function panel(group){
  const hh=group==='HH'
  const snapshots=files.filter(f=>f.includes('/'+group+'/'))
  assert.equal(snapshots.length,hh?4:5)
  const summary=keys(Object.keys(conditions),()=>({
    projected:0,targetTies:0,small:0,unclear:0,reversible:0,withoutShift:0,
    policies:keys(sides,()=>({correct:0,wrong:0,onTie:0,open:0}))
  }))
  const tasks={}
  let count=0,raw=0
  for(const path of snapshots){
    const data=JSON.parse(text(root+path))
    const part=tasks[path.split('/')[1]]={segments:0,eligible:0,sharedCalls:0,sharedWrong:0}
    for(const subject of (hh?['Person_1','Person_2']:['Person_1'])){
      const trace=data[subject]
      assert.ok(trace.length>=61&&trace.every(p=>p.length===(hh?25:11)))
      for(const hand of (hh?[map.LHandOut,map.RHandOut]:[9,10])){
        const extract=p=>{
          const u=marker(p[hand],p[hh?map.Chest:0])
          return hh&&u?[u[0],u[2],u[1]]:u
        }
        for(let t=0;t+60<trace.length;t+=60){
          raw++;part.segments++
          const a=extract(trace[t]),b=extract(trace[t+60])
          if(!a||!b)continue
          const i=count++
          part.eligible++
          const plane=direction(norm(a.slice(0,2))-norm(b.slice(0,2)))
          const three=direction(norm(a)-norm(b))
          for(let j=0;j<8;j++)for(const [name,g] of Object.entries(conditions)){
            const out=summary[name],target=name==='depth'?three:plane
            out.projected++
            if(!target)out.targetTies++
            const p={before:projection(a,i,j,0,g),now:projection(b,i,j,2,g)}
            const u=passLength(p.before),v=passLength(p.now)
            const seen=Math.sign(squared(p.before)-squared(p.now)),taps=passDirection(p,w,w)
            const lengths=Math.max(u,v)-2*e>viewLimit*(Math.min(u,v)+2*e)?seen:0
            const r=viewCheck(p,e)
            if(r.state!=='stable')out[r.state]++
            if(r.state==='reversible'){
              if(!r.adjusted)out.withoutShift++
              verifyWitness(p,r)
            }
            const shared=r.state==='stable'?seen:0
            for(const [method,call] of Object.entries({seen,taps,lengths,shared})){
              const row=out.policies[method]
              if(!call)row.open++
              else if(call===target)row.correct++
              else{row.wrong++;if(!target)row.onTie++}
            }
            if(name==='fifth'&&shared){
              part.sharedCalls++
              if(shared!==target)part.sharedWrong++
            }
          }
        }
      }
    }
  }
  return {reference:hh?'chest':'upper back',raw,count,tasks,summary}
}
const panels={HH:panel('HH'),HR:panel('HR')}
const sources=[manifest,'research/VIEWS-PLAN.md','research/VIEWS-SCHEMA.md','research/view-inputs.py',
  'research/views.mjs','app/view-angle.mjs','app/approach.mjs']
const report={scope:'Real CoMaD trajectories, simulated projections. Adjacent intervals and rotations reuse data. No action judgments or learners.',
  sha256:keys(sources,sha),settings:{w,e,viewLimit,projections:8,step:60},panels}
const result=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--check'))assert.equal(text('reports/views.json'),result)
else if(process.argv.includes('--write')){mkdirSync('reports',{recursive:true});writeFileSync('reports/views.json',result)}
else{mkdirSync(root,{recursive:true});writeFileSync(root+'view-scores.json',result)}
for(const [id,p] of Object.entries(panels)){
  console.log(id,p.raw,p.count)
  for(const [k,v] of Object.entries(p.summary))
    console.log(k,v.projected,...sides.map(s=>s+' '+v.policies[s].correct+'/'+v.policies[s].wrong),v.reversible,v.unclear)
}
