// Grayscale-only search on actual pixels. Separate color-based check.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {width as w,height as h,splitFrames} from './grip-reference.mjs'
import {earlierPass,otherPasses,passTimeline} from '../app/other-pass.mjs'
import {priorPass,returnSearch} from '../app/pass-search.mjs'
import {tapRadius,passDirection,comparePasses} from '../app/approach.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const followup=process.argv.includes('--color')
const base=[22,108],e=tapRadius(w,h),limit=2*e
const mark=tip=>({tip,base})
const permitted=(i,j)=>Math.abs(i-j)>=4
const go=(a,b)=>{
  const x=distance(a,base)-distance(b,base)
  return Math.abs(x)>4*e?Math.sign(x):0
}
function trace(task,bytes){
  const {centers,frames}=splitFrames(bytes)
  const N=frames.length
  const pictures=followup?frames.map((_,j)=>{
    const data=new Uint8ClampedArray(w*h*4)
    for(let i=0;i<w*h;i++){
      const offset=(j*w*h+i)*3
      for(let k=0;k<3;k++)data[4*i+k]=bytes[offset+k]
      data[4*i+3]=255
    }
    return {data}
  }):[]
  const out={frames:N,observed:centers.filter(Boolean).length,sha256:sha(bytes),
    checked:0,usable:0,first:0,firstVerified:0,opportunities:0,
    returned:0,location:0,verified:0,tight:0,verifiedInThree:0,
    nearest:0,proposedOutside:0,endToEnd:0,endToEndProposed:0}
  for(let index=12;index<N;index+=4){
    out.checked++
    const sel=passTimeline(N/12,index/12)
    const lo=Math.round(sel.times[0]*12),hi=lo+sel.times.length
    const c=centers.slice(lo,hi),i=index-lo
    const batch={w,h,times:sel.times,frames:frames.slice(lo,hi)}
    assert.equal(i,sel.index)
    const ref=(j,start)=>{
      if(!c[j]||!c[start])return null
      const sign=go(c[start],c[j])
      if(!sign)return null
      for(let k=start;k<j;k++){
        if(!c[k]||!c[k+1])return null
        if(sign*(distance(c[k],base)-distance(c[k+1],base))< -e)return null
      }
      return {sign,index:j,start,before:mark(c[start]),now:mark(c[j])}
    }
    const history=j=>{
      for(let t=j-1;t>=Math.max(0,j-12);t--){
        const v=ref(j,t)
        if(v)return v
      }
      return null
    }
    const origin=history(i)
    if(!origin)continue
    out.usable++
    const landing=j=>permitted(i,j)&&c[j]&&distance(c[j],c[i])<=.095*w
    const choices=c.map((_,j)=>j).filter(landing)
    const returns=choices.filter(j=>history(j)?.sign===-origin.sign)
    if(returns.length)out.opportunities++
    choices.sort((u,v)=>distance(c[u],c[i])-distance(c[v],c[i])||u-v)
    if(returns.includes(choices[0]))out.nearest++
    function verified(a,expected,slack=limit){
      if(!a||ref(a.index,a.start)?.sign!==expected||passDirection(a,w,h)!==expected)return false
      return distance(a.before.tip,c[a.start])<=slack&&distance(a.now.tip,c[a.index])<=slack&&
        distance(a.before.base,base)<=slack&&distance(a.now.base,base)<=slack
    }
    const crop=pictures.slice(lo,hi)
    function proposalsFor(start){
      if(!followup)return otherPasses(batch,start)
      const steps=returnSearch(batch,crop,start)
      for(;;){
        const item=steps.next()
        if(item.done)return item.value
      }
    }
    const auto=followup?priorPass(batch,crop,i,origin.now):earlierPass(batch,i,origin.now)
    const started=verified(auto,origin.sign)
    if(auto)out.first++
    if(started)out.firstVerified++
    const proposals=proposalsFor(origin)
    const hit=(p,slack)=>!!p&&returns.includes(p.index)&&verified(p,-origin.sign,slack)
    const best=proposals[0]
    if(best){
      out.returned++
      if(!returns.length)out.proposedOutside++
      if(returns.includes(best.index))out.location++
      if(hit(best)){
        out.verified++
        if(hit(best,e))out.tight++
      }
      if(proposals.some(v=>hit(v)))out.verifiedInThree++
      assert.equal(comparePasses(origin,best,w,h),'opposite')
    }
    if(auto){
      // Given the same final mark, the search uses only the direction
      // of the first history. Reuse that search only when the signs agree.
      const follow=passDirection(auto,w,h)===origin.sign?best:proposalsFor(auto)[0]
      if(follow)out.endToEndProposed++
      if(started&&hit(follow))out.endToEnd++
    }
    if(process.env.TRACE)console.log(task,index,returns.length,started,best?best.index+lo:'open',hit(best))
  }
  return out
}
const dev=process.argv.includes('--dev')
const tasks=dev?['react']:['cabinet','cart','handover','tabletop']
const items={}
for(const name of tasks){
  items[name]=trace(name,readFileSync('work/twins/'+name+'-288.rgb'))
  console.log(name,JSON.stringify(items[name]))
}
const source=['app/approach.mjs','app/view-angle.mjs','app/other-pass.mjs','app/follow.mjs','research/grip-inputs.txt',
  'research/grip-inputs.py','research/grip-reference.mjs','research/grip-score.mjs']
if(followup)source.push('app/pass-search.mjs','app/spot-color.mjs','app/reacquire.mjs')
const result=JSON.stringify({scope:followup?
  'Post-hoc engineering check only. The color pathway and reference both use chroma on previously inspected movies. This is not independent validation.':
  'CoMaD HR snapshots. Grayscale-only search on four test tasks. Reference positions from a blue grip. No human judgment labels.',
  sha256:Object.fromEntries(source.map(f=>[f,sha(readFileSync(f))])),tasks:items},null,2)+'\n'
const output=followup?'reports/grip-color.json':'reports/grip.json'
if(!dev&&process.argv.includes('--check'))assert.equal(readFileSync(output,'utf8'),result)
else if(!dev&&process.argv.includes('--write'))writeFileSync(output,result)
else writeFileSync('work/twins/'+(dev?'dev':'other')+(followup?'-color':'')+'-grip.json',result)
