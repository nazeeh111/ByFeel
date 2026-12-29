// Exploratory visual check. Vertical reading on the center of the meniscus
// in each one-second tile of the project example. y coordinates are from
// ffmpeg -i work/pour.mp4 -vf 'fps=1,crop=94:270:88:208,scale=164:470:flags=lanczos,tile=8x2'
// The annotator saw the signal first. Faint boundaries are uncertain by roughly
// ten pixels. No fitting or parameter selection to these reference coordinates.
import {writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {trackPour,atPour,pitchOnly} from '../app/pour.mjs'
const ys=[423,394,374,331,301,270,242,212,180,152,123,101,79,63,61]
const midpoint=7.2
const variants=[[1,1],[.75,1.5],[1.5,.75]]
const all=[]
for(const [a,b] of variants){
  const chain=`[0:a]asplit=2[l][r];[l]atrim=end=${midpoint},asetpts=PTS-STARTPTS,atempo=${a}[left];[r]atrim=start=${midpoint},asetpts=PTS-STARTPTS,atempo=${b}[right];[left][right]concat=n=2:v=0:a=1[out]`
  const opts=a===1?[]:['-filter_complex',chain,'-map','[out]']
  const raw=spawnSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-i','work/pour.mp4',...opts,'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:8000000})
  if(raw.status!==0)throw Error(String(raw.stderr||raw.error))
  const samples=new Float32Array(raw.stdout.buffer,raw.stdout.byteOffset,raw.stdout.length/4)
  const trace=trackPour(samples)
  const time=t=>Math.min(t,midpoint)/a+Math.max(t-midpoint,0)/b
  const checks=[]
  // Compare the same interior markers on every variant. Endpoints for the
  // clock comparator come from the same audio track, not the file boundary.
  for(let i=1;i<=12;i++){
    const t=time(i+.5)
    const truth=100*(ys[0]-ys[i])/(ys[0]-ys[13])
    const pitch=atPour(trace,t)
    const clock=trace.ok?100*(t-trace.begin)/(trace.end-trace.begin):null
    checks.push({time:t,referenceY:ys[i],referencePercent:truth,pitch:pitchOnly(trace,t),estimate:pitch,clock})
  }
  const usable=checks.filter(c=>c.pitch!==null)
  const err=method=>usable.length?usable.reduce((s,c)=>s+Math.abs(c[method]-c.referencePercent),0)/usable.length:null
  const result={speeds:[a,b],original:a===1,usable:usable.length,attempts:checks.length,pitchErrorPoints:err('pitch'),estimateErrorPoints:err('estimate'),timeErrorPoints:err('clock'),checks}
  console.log({...result,checks:undefined})
  all.push(result)
}
writeFileSync('reports/relative-level.json',JSON.stringify({notes:'Exploratory, one public example and two time modifications. Manual marks made after signal inspection. Not calibrated volume.',ys,all},null,2)+'\n')
