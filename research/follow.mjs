// Manual reference tracks in grid order (272 x 154, first 20 tiles at 8 fps).
// An exploratory check of two subjects in one column. No pixel-perfect ground truth.
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {locate} from '../app/follow.mjs'
const examples=[
  ['technique_error_1','Center of dark wristband on stirring wrist',[
    [207,102],[201,108],[193,94],[205,101],[203,111],
    [202,106],[199,92],[201,93],[208,102],[200,104],
    [198,96],[191,96],[203,79],[198,83],[208,101],
    [203,106],[199,104],[200,100],[181,115],[190,119]]],
  ['measurement_error','Left corner of white board while carried, from frame 5',[
    [20,127],[21,132],[19,133],[24,126],[43,123],
    [64,99],[80,81],[90,78],[96,73],[94,61],
    [91,56],[90,57],[95,59],[101,66],[106,66]]]
]
const outputs=[]
for(const [filename,description,truth] of examples){
  const w=272,h=154,n=truth.length
  const result=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i','work/media/'+filename+'.mp4','-an',
    '-vf','crop=640:360:640:0,fps=8,scale=272:154,format=gray','-frames:v','20','-f','rawvideo','pipe:1'],{maxBuffer:4000000})
  if(result.status!==0)throw Error(String(result.stderr||result.error))
  const frames=Array.from({length:20},(_,i)=>result.stdout.subarray(w*h*i,w*h*(i+1))).slice(-n)
  const marks=[],steps=[]
  let last
  while(marks.length<=6){
    last=locate(frames,w,h,marks)
    if(last.points)steps.push({anchors:marks.map(s=>s.i),request:last.request,weak:last.weak})
    if(last.request===null)break
    const i=last.request
    marks.push({i,x:truth[i][0],y:truth[i][1]})
  }
  const norm=points=>points.map(([x,y],i)=>Math.hypot(x-truth[i][0],y-truth[i][1]))
  const free=truth.map((_,i)=>i).filter(i=>!marks.some(m=>m.i===i))
  const avg=err=>free.reduce((s,i)=>s+err[i],0)/free.length
  const linear=truth.map((_,i)=>{
    const a=marks.filter(m=>m.i<=i).sort((a,b)=>b.i-a.i)[0],b=marks.filter(m=>m.i>=i).sort((a,b)=>a.i-b.i)[0]
    const f=(i-a.i)/(b.i-a.i||1)
    return [a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f]
  })
  const error=norm(last.points)
  outputs.push({filename,description,steps,free:free.length,meanErrorPx:avg(error),linearMeanErrorPx:avg(norm(linear)),
    maxErrorPx:Math.max(...error),predicted:last.points.map(p=>p.map(v=>+v.toFixed(2)))})
}
console.log(outputs.map(({predicted,...rest})=>rest))
writeFileSync('reports/tracking.json',JSON.stringify(outputs,null,2)+'\n')
