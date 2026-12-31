// Positions are reserved for scoring. Only luminance and elapsed time enter the index.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {lastSections} from '../app/last.mjs'
import {splitFrames} from './grip-reference.mjs'
import {markedObjects} from './object-labels.mjs'
import {nextObjects} from './new-objects.mjs'
import {recentDistance,recentIndex} from './recent.mjs'

const sha=v=>createHash('sha256').update(v).digest('hex')
const rgb=task=>readFileSync('work/twins/'+task+'.rgb')
const objects=JSON.parse(readFileSync('reports/objects.json')).tasks
const grip=JSON.parse(readFileSync('reports/grip.json')).tasks
const index=n=>Array.from({length:n},(_,k)=>k)
const modes=['recent','middle','ends','largest','strict','visual']
const blank=()=>({six:0,nine:0,twelve:0,exact:0,maxFrames:0})
function tile(gray){
  assert.equal(gray.length,288*216)
  const out=new Uint8Array(768)
  for(let y=0;y<24;y++)for(let x=0;x<32;x++){
    let s=0
    for(let j=0;j<9;j++)for(let i=0;i<9;i++)s+=gray[288*(9*y+j)+9*x+i]
    out[y*32+x]=Math.round(s/81)
  }
  return out
}

function choose(images){
  const n=images.length
  const times=index(n).map(i=>Math.round(i*1000/6))
  const dp=extra=>recentIndex(times,images,{extra})
  const recent=dp(250)
  const indices=r=>r.groups.map(g=>g.index)
  const biggest=index(n-1).map(i=>({index:i+1,d:recentDistance(images[i],images[i+1])}))
      .sort((a,b)=>b.d-a.d||a.index-b.index).slice(0,6)
  assert.ok(recent.radius<=recent.bestTime+250&&recent.groups.length===6)
  return {
    recent:indices(recent),middle:lastSections(n).map(g=>g.index),
    ends:index(6).map(i=>Math.round(i*(n-1)/5)),largest:biggest.map(x=>x.index),
    strict:indices(dp(0)),visual:indices(dp(6000))
  }
}

function score(views,points,ends){
  const record={windows:0,opportunities:0,...Object.fromEntries(modes.map(k=>[k,blank()]))}
  for(const end of ends){
    const start=Math.max(0,end+1-36)
    const designs=choose(views.slice(start,end+1))
    const visible=points.slice(start,end+1)
    record.windows++
    record.opportunities+=visible.filter(Boolean).length
    for(const [key,selected] of Object.entries(designs)){
      const r=record[key]
      assert.equal(new Set(selected).size,6)
      for(const [j,v] of visible.entries()){
        const lag=Math.min(...selected.map(i=>Math.abs(i-j)))
        r.maxFrames=Math.max(r.maxFrames,lag)
        if(!v)continue
        const valid=selected.filter(i=>Math.abs(i-j)<=3&&visible[i])
        const d=Math.min(...valid.map(i=>Math.hypot(visible[i][0]-v[0],visible[i][1]-v[1])))
        r.exact+=+(lag===0)
        r.six+=+(d<=6)
        r.nine+=+(d<=9)
        r.twelve+=+(d<=12)
      }
    }
  }
  return record
}

function combined(parts){
  const out={windows:0,opportunities:0,...Object.fromEntries(modes.map(k=>[k,blank()]))}
  for(const v of Object.values(parts)){
    out.windows+=v.windows;out.opportunities+=v.opportunities
    for(const k of modes)for(const m of Object.keys(v[k])){
      if(m==='maxFrames')out[k][m]=Math.max(out[k][m],v[k][m])
      else out[k][m]+=v[k][m]
    }
  }
  return {parts,total:out}
}

function human(cases){
  const result={}
  for(const {task,start,marks} of cases){
    const held=rgb(task+'-object')
    assert.equal(sha(held),objects[task].cropSHA256)
    const {frames}=splitFrames(held)
    const images=frames.map(tile)
    const points=images.map((_,i)=>marks[i-start]||null)
    assert.equal(marks.length,16)
    const ends=index(16).map(i=>i+start+15).filter(i=>i<images.length)
    result[task]=score(images,points,ends)
  }
  return combined(result)
}

function robot(){
  const result={}
  for(const task of ['react','cabinet','cart','handover','tabletop']){
    const held=rgb(task+'-288')
    const pin=task==='react'?'7f34d11780621077710a56b2f92eaf7f9840659ed3627204b33088269dc74b09':grip[task].sha256
    assert.equal(sha(held),pin)
    const {centers,frames}=splitFrames(held)
    const even=(_,i)=>i%2===0
    const images=frames.filter(even).map(tile),points=centers.filter(even)
    const ends=index(images.length).filter(j=>j>=Math.min(35,images.length-1))
    result[task]=score(images,points,ends)
  }
  return combined(result)
}

const files=['app/last.mjs','research/recent.mjs','research/recent-score.mjs','research/LAST-PLAN.md','research/grip-reference.mjs',
  'research/object-labels.mjs','research/new-objects.mjs','reports/objects.json','reports/grip.json']
const output={scope:'Six suggested pictures with 6 Hz samples. Reused recordings. Visual marks by the project assistant or color proxy. No user choice or learning measured.',
  hashes:Object.fromEntries(files.map(f=>[f,sha(readFileSync(f))])),original:human(markedObjects),other:human(nextObjects),grip:robot()}
if(process.argv.includes('--check'))assert.deepEqual(output,JSON.parse(readFileSync('reports/recent.json')))
else writeFileSync('work/recent/score.json',JSON.stringify(output,null,2)+'\n')
for(const name of ['original','other','grip']){
  const r=output[name].total
  console.log(name,r.windows,r.opportunities)
  for(const mode of modes)console.log(mode,...Object.values(r[mode]))
}
