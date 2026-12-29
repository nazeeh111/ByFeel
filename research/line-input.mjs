import {readFileSync,writeFileSync} from 'node:fs'
import {lineFeatures} from '../app/line.mjs'
for(const split of ['train','validation']){
  const folder='work/levels/'
  const read=path=>readFileSync(folder+path)
  const data=JSON.parse(read(split+'.json')),out=[]
  for(const r of data)if(!r.skipped){
    const pixels=read(r.id+'.rgba')
    const result=lineFeatures(pixels,r.w,r.h,{...r,xTop:r.center,xBottom:r.center})
    if(!result){console.log('manual only',r.id);continue}
    out.push({id:r.id,x:result.x.map(f=>f.map(v=>+v.toFixed(6))),truth:r.truth,edge:result.edge})
  }
  writeFileSync(folder+split+'-features.json',JSON.stringify(out))
  console.log(split,out.length)
}
