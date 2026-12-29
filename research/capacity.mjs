// Read each of 9 containers exactly once. See GLASSES.md for scope.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {rawCapacity} from '../app/glass.mjs'
const url='https://raw.githubusercontent.com/CORSMAL/CORSMALChallengeEvalToolkit/3e689d89701b3bfedd336b44b997d03eff57e564/annotations/ccm_train_annotation.csv'
const file='work/ccm.csv'
mkdirSync('work',{recursive:true})
const response=existsSync(file)?null:await fetch(url)
if(response&&!response.ok)throw Error('Check public dataset availability.')
const csv=response?Buffer.from(await response.arrayBuffer()):readFileSync(file)
const sha=createHash('sha256').update(csv).digest('hex')
assert.equal(sha,'34c9e9f20ab418b94e6cc04c069396d2e80f66f93085ee6fbcdf6c0f1f7e9e16')
if(response)writeFileSync(file,csv,{flag:'wx'})
const [head,...data]=String(csv).trim().split(/\r?\n/),source={}
assert.equal(head.split(',')[9],'container capacity')
for(const line of data){
  const [,id,,,,t,b,h,depth,ml]=line.split(',').map(Number)
  const item={id,t,b,h,depth,ml}
  if(id in source)assert.deepEqual(source[id],item)
  source[id]=item
}
assert.equal(Object.keys(source).length,9)
const rows=Object.values(source).map(g=>{
  const cyl=rawCapacity({...g,b:g.t}),taper=rawCapacity(g)
  return {...g,category:g.id>6?'rectangular box':'cup or glass',cyl,taper,topError:Math.abs(cyl/g.ml-1),taperError:Math.abs(taper/g.ml-1)}
})
function med(list){
  list.sort((a,b)=>a-b)
  return (list[Math.floor((list.length-1)/2)]+list[Math.floor(list.length/2)])/2
}
const stats=group=>({n:group.length,top:med(group.map(r=>r.topError)),taper:med(group.map(r=>r.taperError))})
const results={all:stats(rows),cupsAndGlasses:stats(rows.filter(r=>r.id<=6))}
mkdirSync('reports',{recursive:true})
writeFileSync('reports/capacity.json',JSON.stringify({url,sha,n:data.length,notes:'Reported dimensions only. Outside dimensions need not equal the inner cavity. Fixed examples, no fitting. Boxes intentionally outside the model.',rows,results},null,2)+'\n')
console.log(results)
console.table(rows.map(({id,ml,cyl,taper})=>({id,ml,cylinder:Math.round(cyl),taper:Math.round(taper)})))
