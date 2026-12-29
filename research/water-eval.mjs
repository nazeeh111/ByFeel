import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {trackPour,atPour,pitchOnly,pitchWeight} from '../app/pour.mjs'
const split=process.argv[2],limit=+(process.argv[3]||(split==='test'?30:120))
if(!['train','test'].includes(split)||!Number.isInteger(limit)||limit<1)throw Error('Choose a split and count.')
const round5=x=>Math.round(x*1e5)/1e5
const average=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null
const results=[]
const known=new Set(),seen=new Set()
const hashFile=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
if(split==='test')for(let i=1;i<=24;i++)known.add(hashFile('work/level/train_audio/'+String(i).padStart(3,'0')+'.wav'))
const root='work/level/'
for(let i=1;i<=limit;i++){
  const id=String(i).padStart(3,'0')
  const path=root+split+'_audio/'+id+'.wav'
  const digest=hashFile(path)
  if(known.has(digest)||seen.has(digest)){
    results.push({id,reason:'Duplicate audio',duplicate:known.has(digest)?'development':'within split'})
    continue
  }
  seen.add(digest)
  const raw=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i',path,'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1'],{maxBuffer:8000000})
  if(raw.status!==0)throw Error(String(raw.stderr||raw.error))
  const samples=new Float32Array(raw.stdout.buffer,raw.stdout.byteOffset,raw.stdout.length/4)
  const trace=trackPour(samples)
  const file=root+(split==='test'?'Test':'Train')+'_Annotations/'+id+'.csv'
  const lines=readFileSync(file,'utf8').trim().split(/\r?\n/)
  if(lines.shift()!=='time,square,percentage')throw Error('Unexpected columns in '+file)
  const values=lines.map(s=>s.split(',').map(Number))
  const lag=Math.abs(samples.length/16000-values.at(-1)[0])
  if(!trace.ok){
    results.push({id,lag:round5(lag),reason:trace.message});continue
  }
  const level=t=>values.reduce((b,r)=>Math.abs(r[0]-t)<Math.abs(b[0]-t)?r:b)[2]
  const a=level(trace.begin),b=level(trace.end)
  const events={id,lag:round5(lag),begin:round5(trace.begin),end:round5(trace.end),startHz:round5(trace.startHz),
    endHz:round5(trace.endHz),a:round5(a),b:round5(b),track:round5(trace.coverage)}
  if(lag>.5 || b-a<10){results.push({...events,reason:'Insufficient reference change or recording length mismatch.'});continue}
  const checks=[]
  for(let j=1;j<10;j++){
    const t=trace.begin+j*(trace.end-trace.begin)/10
    const estimate=atPour(trace,t),truth=100*(level(t)-a)/(b-a)
    checks.push({time:round5(t),clock:j*10,estimate,pitch:pitchOnly(trace,t),truth:round5(truth)})
  }
  const scored=checks.filter(r=>r.estimate!==null)
  if(!scored.length) {results.push({...events,reason:'No usable estimates.'});continue}
  results.push({...events,checks,pitchWeight:pitchWeight(trace),pitchError:average(scored.map(r=>Math.abs(r.pitch-r.truth))),error:average(scored.map(r=>Math.abs(r.estimate-r.truth))),clockError:average(scored.map(r=>Math.abs(r.clock-r.truth)))})
}
const ok=results.filter(r=>r.checks)
const points=ok.flatMap(x=>x.checks).filter(r=>r.estimate!==null)
const summary={split,count:results.length,tracked:results.filter(r=>r.begin!=null).length,accepted:ok.length,
  unique:seen.size,estimates:points.length,attempts:9*seen.size,meanPitchOnlyError:average(ok.map(x=>x.pitchError)),meanAbsoluteError:average(ok.map(x=>x.error)),meanAbsoluteClockError:average(ok.map(x=>x.clockError)),
  better:ok.filter(x=>x.error<x.clockError).length,over10:points.filter(r=>Math.abs(r.estimate-r.truth)>10).length}
console.log(summary)
writeFileSync('reports/water-'+split+'.json',JSON.stringify({summary,results},null,2)+'\n')
