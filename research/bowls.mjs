import {planPortion,widthPair} from '../app/model.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// A deliberately transparent family of response curves, not yogurt data.
// Center the exponent at 4 grams to vary the curvature and scale separately.
const rows=[]
const teachers=[36,54]
let rng=14159
function random(){rng=Math.imul(1664525,rng)+1013904223>>>0;return rng/4294967296}
function replay(target,reading){
  const trials=[]
  for(let i=0;i<=5;i++){
    const plan=planPortion([{x:target,y:0,u:1}],trials)
    if(!['start','probe','interpolate','repeat'].includes(plan.status)){
      return {dose:plan.status==='check'?plan.dose:null,status:plan.status,tests:trials.length}
    }
    assert.ok(i<5)
    const {a,b}=reading[plan.dose][i]
    try{trials.push({dose:plan.dose,...widthPair(a,b)})}
    catch{return {dose:null,status:'measurement_refused',tests:i+1}}
  }
  throw Error('Unbounded decision')
}
const tol=4
for(const base of [22,28,34,40,46])for(const slope of [1.5,2.5,3.5,5])
for(const bend of [.72,1,1.28])for(const noise of [0,2,5])for(let r=0;r<(noise?20:1);r++){
  const f=g=>base+slope*4*(g/4)**bend
  // Everyone gets the same potential measurement errors at every dose and step.
  const reading=Array.from({length:11},(_,g)=>Array.from({length:5},()=>{
    const shift=noise*(2*random()-1)
    const tilt=noise*(random()-.5)
    return {a:Math.round(f(g)+shift+tilt),b:Math.round(f(g)+shift-tilt)}
  }))
  for(const target of teachers) {
    const reach=Array.from({length:11},(_,g)=>g).some(g=>Math.abs(f(g)-target)<=tol)
    const variants={unchanged:{dose:0},copy:{dose:(target-30)/3},pooled:replay(45,reading),personal:replay(target,reading)}
    for(const [method,{dose,status='fixed',tests=0}] of Object.entries(variants)){
      const hit=dose!==null&&Math.abs(f(dose)-target)<=tol
      const wrong=dose!==null&&Math.abs(f(dose)-(90-target))<Math.abs(f(dose)-target)
      rows.push({base,slope,bend,target,noise,method,tests,reach,status,offered:dose!==null,hit,wrong})
    }
  }
}
const report=[]
const count=(items,k)=>items.filter(x=>x[k]).length
for(const noise of [0,2,5])for(const method of ['unchanged','copy','pooled','personal']) {
  const v=rows.filter(x=>x.method===method&&x.noise===noise)
  const summary={noise,method,total:v.length,reachable:count(v,'reach'),offered:count(v,'offered'),within4mm:count(v,'hit'),
    closerToOther:count(v,'wrong'),checks:v.reduce((s,x)=>s+x.tests,0),
    byTarget:teachers.map(t=>({target:t,hits:count(v.filter(x=>x.target===t),'hit')})),
    reasons:v.reduce((s,x)=>{s[x.status]=(s[x.status]||0)+1;return s},{})}
  assert.ok(summary.within4mm<=summary.reachable)
  report.push(summary)
  console.log(noise,method,summary.total,summary.reachable,summary.offered,summary.within4mm,summary.closerToOther)
}
writeFileSync('reports/bowls.json',JSON.stringify({source:'simulation only',units:'millimeters after 20 seconds',report},null,2)+'\n')
