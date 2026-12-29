import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {trackPour,atPour} from '../app/pour.mjs'
const out=[]
for(const path of ['work/pour.mp4','work/glass.wav',...['measurement_error','order_error','preparation_error','technique_error_1','technique_error_2'].map(f=>'work/media/'+f+'.mp4')]){
  const raw=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i',path,'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:8000000})
  if(raw.status!==0) throw Error(String(raw.stderr||raw.error))
  const samples=new Float32Array(raw.stdout.buffer,raw.stdout.byteOffset,raw.stdout.length/4)
  const t=trackPour(samples,16000)
  if(t.ok) {
    const {points,...rest}=t
    out.push({path,...rest,markers:[.25,.5,.75].map(u=>atPour(t,t.begin+u*(t.end-t.begin))),
      reversedPasses:trackPour(samples.slice().reverse(),16000).ok,
      points:points.map(p=>[+p.time.toFixed(3),+p.hz.toFixed(1),+p.part.toFixed(4)])})
  } else out.push({path,...t})
}
console.log(out.map(({points,...a})=>a))
writeFileSync('reports/pours.json',JSON.stringify(out,null,2)+'\n')
