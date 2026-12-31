import test from 'node:test'
import assert from 'node:assert/strict'
import {recentIndex,recentDistance,recentGray} from '../research/recent.mjs'

function brute(times,features,count,extra){
  const options=[]
  function tryNext(a,remaining,cost){
    if(!remaining){if(a===times.length)options.push(cost);return}
    for(let b=a+1;b<=times.length+1-remaining;b++)for(let i=a;i<b;i++){
      let [time,visual,loss,duration]=cost
      for(let j=a;j<b;j++){
        const dt=Math.abs(times[j]-times[i]),dv=features[j][i]
        time=Math.max(dt,time);visual=Math.max(dv,visual)
        loss+=dv*dv;duration+=dt*dt
      }
      tryNext(b,remaining-1,[time,visual,loss,duration])
    }
  }
  tryNext(0,Math.min(count,times.length),[0,0,0,0])
  const bestTime=Math.min(...options.map(x=>x[0]))
  const valid=options.filter(([t])=>t<=bestTime+extra)
  const [,bestVisual,loss,elapsed]=valid.sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[3]-b[3])[0]
  return {bestTime,bestVisual,loss,elapsed}
}
function direct(a,b){
  const delta=Array.from(a,(v,i)=>v-b[i])
  const shift=delta.reduce((s,v)=>s+v)/768
  const cells=new Array(12).fill(0)
  delta.forEach((d,i)=>cells[Math.floor(i/256)*4+Math.floor(i%32/8)]+=Math.min(64,Math.abs(d-shift)))
  return Math.round(4*cells.reduce((s,x)=>s+x)+12*Math.max(...cells))
}

test('the six-picture search attains the joint optimum on independently enumerated short recordings',()=>{
  let seed=123476
  const rand=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n
  for(let pass=1;pass<=90;pass++){
    const n=1+pass%10,spacing=pass%2===1?125:null,count=1+rand(6),extra=[0,250,6000][rand(3)]
    let time=43000
    const times=Array.from({length:n},()=>time+=spacing??(50+rand(300)))
    const images=times.map(()=>Uint8Array.from({length:768},()=>Math.floor(rand(65536)/256)))
    const matrix=images.map(a=>images.map(b=>direct(a,b)))
    const {bestTime,bestVisual,loss,elapsed,radius,groups}=recentIndex(times,images,{count,extra})
    assert.deepEqual({bestTime,bestVisual,loss,elapsed},brute(times,matrix,count,extra))
    assert.ok(radius<=bestTime+extra)
    assert.equal(groups.length,Math.min(n,count))
    let at=0,observed=0
    for(const q of groups){
      assert.ok(q.start===at&&q.start<=q.index&&q.index<q.end)
      for(;at<q.end;at++)observed=Math.max(observed,matrix[at][q.index])
    }
    assert.equal(at,n);assert.equal(observed,bestVisual)
  }
})

test('a flash of local change survives a late tap and global brightness alone is discounted',()=>{
  const flat=new Uint8Array(768).fill(80),busy=flat.slice()
  for(let y=3;y<10;y++)busy.fill(170,y*32+7,y*32+19)
  assert.equal(recentDistance(flat,new Uint8Array(768).fill(142)),0)
  assert.ok(recentDistance(flat,busy)>0)
  const times=Array.from({length:48},(_,i)=>125*i)
  for(let at=0;at<48;at++){
    const out=recentIndex(times,times.map((_,i)=>at===i?busy:flat))
    assert.equal(out.bestTime,500)
    assert.ok(out.radius<=750)
    if(out.bestVisual===0)assert.ok(out.groups.some(g=>g.index===at))
    if(at===22)assert.equal(out.bestVisual,0)
  }
  assert.equal(recentGray(new Uint8Array(768*4).fill(155))[0],155)
  for(const bad of [[125,124],[1,1],[-1],[0,6050],Array.from({length:49},(_,i)=>i)])
    assert.throws(()=>recentIndex(bad,bad.map(()=>flat)))
})
