import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {passDirection,comparePasses,matchApproach,tapRadius,canCoachPass} from '../app/approach.mjs'
import {viewCheck} from '../app/view-angle.mjs'
import {passTimeline,otherPasses,earlierPass} from '../app/other-pass.mjs'
import {passesExample} from '../app/example.mjs'
import {kitchenCard} from '../app/card.mjs'
import {checkedLesson,openTransfer,transfer,loadBook,saveBook} from '../app/book.mjs'
const fixture=JSON.parse(readFileSync('examples/passes.json'))
const lesson=passesExample(fixture)
const model=lesson.moments[0].approach
const make=(a,b,base=[0,0])=>({before:{tip:a,base},now:{tip:b,base}})
const len=v=>Math.hypot(...v)
test('shared evidence carries no inferred direction or attempt data',()=>{
  assert.equal(canCoachPass(model),true)
  const privateCopy=transfer(lesson,{replays:true,pictures:true,calls:true,movements:true})
  assert.doesNotMatch(privateCopy,/image\/jpeg|approach|gap"/)
  assert.match(privateCopy,/the spoon came closer/)
  const shared=transfer(lesson,{passes:true})
  assert.deepEqual(openTransfer(shared),lesson)
  assert.equal((kitchenCard(shared).match(/<img /g)||[]).length,4)
  assert.doesNotMatch(kitchenCard(shared),/<script|<iframe/)
  assert.ok(!kitchenCard(privateCopy).includes('passPhoto'))
  const injected=structuredClone(lesson)
  injected.moments[0].approach.part='</strong><img src=x onerror=alert()>'
  assert.doesNotMatch(kitchenCard(transfer(injected,{passes:true})),/<img src=x/)
  assert.doesNotMatch(shared,/confidence|steady|"score"|attempt|storage/)
})
test('existing data survives checking and a readback after explicit save',()=>{
  const old={id:'abcde00000000000',...openTransfer(transfer(lesson))}
  let saved=JSON.stringify({v:1,history:[],lessons:[old]})
  const initial=saved,store={getItem:()=>saved,setItem:(k,next)=>{saved=next}}
  const check=loadBook(store)
  assert.equal(initial,saved)
  const next=saveBook(store,{...check,lessons:[...check.lessons,{id:'000000000000abcd',...lesson}]})
  assert.equal(next.snapshot,saved)
  assert.deepEqual(loadBook(store).lessons,[old,{id:'000000000000abcd',...lesson}])
  assert.throws(()=>saveBook(store,check),/changed/)
})
test('import recomputes opposing directions and validates marks against image dimensions',()=>{
  const mutate=f=>{
    const l=structuredClone(lesson)
    f(l.moments[0].approach)
    assert.throws(()=>checkedLesson(l))
  }
  for(const f of [a=>a.w++,a=>a.h--,a=>a.rule='always',a=>a.weight=5,a=>a.v=2,a=>a.part='',
    a=>a.landmark=a.part.toUpperCase(),a=>a.passes.push(a.passes[0]),
    a=>a.passes[0].now.tip[0]=272,a=>a.passes[0].before.base[0]=-1,
    a=>a.passes[1].before.tip[0]=44.5,a=>a.passes[1].before.tip=null,
    a=>a.passes[1].gap=2000,a=>a.passes[0].images.reverse().pop(),
    a=>a.passes[0].images[0]=a.passes[0].images[1],a=>a.passes[0].score=.95,
    a=>a.passes[1].before=a.passes[0].before,a=>a.passes[1].now.tip=[249,172]
  ])mutate(f)
})
test('direction survives pan, zoom between attempts and handedness, never implies intent',()=>{
  const base=[78,100],p=make([202,108],[109,113],base)
  assert.equal(matchApproach(model,p,240,190),'matches')
  const mirror=([x,y],k)=>[280-y+k,235-x+k]
  const seen=Object.fromEntries(['before','now'].map((key,k)=>[key,{tip:mirror(p[key].tip,k*10),base:mirror(base,k*10)}]))
  assert.equal(matchApproach(model,seen,288,260),'matches')
  assert.equal(matchApproach(model,{before:p.now,now:p.before},240,190),'opposite')
  for(const rule of ['context','either']){
    const other={...model,rule}
    assert.equal(canCoachPass(other),false)
    assert.equal(matchApproach(other,p,240,190),'open')
  }
  assert.equal(comparePasses(p,p,240,190),'same')
  assert.equal(passDirection(make([61,0],[51,0]),250,177),0)
  assert.equal(passDirection(make([0,62],[62,0]),250,177),0)
  assert.equal(comparePasses(p,make([20,0],[96,0]),240,190),'distant')
})
test('a geometric counterexample blocks automatic advice across angles',()=>{
  const p=make([91,0],[0,80])
  assert.equal(passDirection(p,200,144),1)
  assert.equal(matchApproach(model,p,200,144),'view')
  const fail=viewCheck(p,2)
  assert.equal(fail.state,'reversible')
  assert.equal(fail.adjusted,false)
  assert.ok(len(fail.turned[0])<len(fail.turned[1]))
  assert.equal(viewCheck(make([91,0],[80,0]),2).state,'stable')
  assert.equal(viewCheck(make([91,0],[83,0]),2).state,'small')
  const critical=viewCheck(make([105,0],[0,80]),2)
  assert.equal(critical.state,'reversible')
  assert.equal(critical.adjusted,true)
  assert.throws(()=>viewCheck(p,-1))
})
test('comparison under independently sampled taper, shift and tap variations',()=>{
  let state=42
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32)
  const ray=(d,a)=>[d*Math.cos(a),d*Math.sin(a)]
  const vector=(d=128)=>ray(rand()*d,rand()*6.284)
  const sum=(a,b,f=1)=>a.map((v,k)=>v+f*b[k])
  let stable=0,reversed=0
  for(let t=0;t<1600;t++){
    const a=vector(),b=vector(),e=rand()*3,K=1+rand()*1.7
    const truth=Math.sign(len(a)-len(b))
    const result=viewCheck(make(a,b),e,K)
    if(result.state==='stable'){
      stable++
      for(let i=0;i<50;i++){
        const theta=rand()*Math.PI,k=i%2?K:1+rand()*(K-1)
        const measure=p=>{
          const [x,y]=sum(p,vector(2*e))
          return Math.hypot(k*(x*Math.cos(theta)-y*Math.sin(theta)),y*Math.cos(theta)+x*Math.sin(theta))
        }
        assert.equal(Math.sign(measure(a)-measure(b)),truth)
      }
    }
    if(result.state==='reversible'){
      reversed++
      assert.equal(Math.sign(len(result.turned[0])-len(result.turned[1])),-truth)
      const [u,v]=result.axis
      assert.ok(Math.abs(Math.hypot(u,v)-1)<1e-10)
      for(const [i,x] of result.possible.entries()){
        assert.ok(len(sum(x,[a,b][i],-1))<=2*e+1e-10)
        const expected=Math.hypot(K*(u*x[0]+v*x[1]),u*x[1]-v*x[0])
        assert.ok(Math.abs(expected-len(result.turned[i]))<1e-8)
      }
    }
  }
  assert.ok(stable>300&&reversed>150)
})
test('seeking includes the chosen instant and the discrete frame even near the ends',()=>{
  for(const end of [.5,.51,.89,1.32,5,20,1230])for(const t of [0,.005,.35,end*.5,end-.1,end])for(const period of [0,.125]){
    const {times,index}=passTimeline(end,t,period)
    assert.ok(index>=0&&index<times.length)
    const expected=Math.min(t,end-.03)
    assert.ok(Math.abs(times[index]-(period?Math.floor(expected/period)*period:expected))<1e-6)
    assert.ok(times.length<=56&&times.every((v,i)=>v>=0&&v<end&&(!i||v>times[i-1])))
  }
  assert.throws(()=>passTimeline(.3,0))
})
function strip(hidden=false){
  const w=216,h=148,times=Array.from({length:41},(_,i)=>i/10)
  const base=[29,74],x=i=>58+6*Math.min(i,40-i)
  const frames=times.map((_,i)=>Uint8Array.from({length:w*h},(_,j)=>{
    const dy=Math.floor(j/w)-74,px=j%w,dx=px-x(i)
    if(hidden&&[9,29].includes(i))return 64
    if(Math.abs(dx)<=11&&Math.abs(dy)<=11)return ((113*dx+37*dy+dx*dy+9000)%149)+45+i
    const bx=px-base[0]
    if(Math.abs(bx)<=11&&Math.abs(dy)<=11)return ((63*bx+97*dy-bx*dy+8000)%110)+30
    return 46+(j%7)
  }))
  return {w,h,times,frames,mark:{base,tip:[x(10),74]},x}
}
test('automatically finds the other pass without a tap on it or a time hint',()=>{
  const s=strip()
  const a=earlierPass(s,10,s.mark)
  assert.ok(a&&a.stable&&a.score>.95)
  const [b]=otherPasses(s,a)
  assert.equal(b.index,30)
  assert.equal(b.before.tip[0],s.x(b.start))
  assert.deepEqual(a.now,b.now)
  assert.equal(comparePasses(a,b,s.w,s.h),'opposite')
  assert.equal(passDirection(b,s.w,s.h),1)
  assert.equal(earlierPass(strip(true),10,s.mark),null)
  assert.throws(()=>earlierPass(s,0,s.mark))
  assert.equal(earlierPass(s,10,{...s.mark,tip:[0,0]}),null)
})
