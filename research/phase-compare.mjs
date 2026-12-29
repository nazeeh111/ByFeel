// Use training set clips only. No fitting on the official test partition.
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {trackPour,atPour} from '../app/pour.mjs'
import {createHash} from 'node:crypto'
const cols={}
const data=JSON.parse(readFileSync('reports/water-train.json')).results
for(const {id,checks} of data){
  const raw=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i','work/level/train_audio/'+id+'.wav','-vn','-ac','1','-ar','16000','-f','f32le','pipe:1'],{maxBuffer:8000000})
  if(raw.status!==0)throw Error(String(raw.stderr))
  const wave=new Float32Array(raw.stdout.buffer,raw.stdout.byteOffset,raw.stdout.length/4)
  const key=createHash('sha256').update(raw.stdout).digest('hex')
  if(cols[key])console.log('Duplicate audio',cols[key],id)
  cols[key]=id
  const tr=trackPour(wave)
  if(!tr.ok||!checks)continue
  for(const [i,r] of checks.entries()){
    if(r.estimate===null)continue
    // Rebuild unrounded decile times. The exported display values can
    // move a boundary case by a sample at the edge of the pitch window.
    const percent=atPour(tr,tr.begin+(i+1)*(tr.end-tr.begin)/10)
    if(percent!==r.estimate)throw Error('Saved estimate mismatch on '+id)
    if(percent!==null)r.refined=percent
  }
}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
for(const method of ['pitch','refined','clock']){
  const err=data.filter(r=>r.checks).map(r=>mean(r.checks.filter(t=>Number.isFinite(t.refined)).map(t=>Math.abs(t[method]-t.truth))))
  console.log(method,mean(err))
}
