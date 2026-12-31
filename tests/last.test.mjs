import test from 'node:test'
import assert from 'node:assert/strict'
import {lastSections,backwardTimes,cameraRoll,lastSeconds,discardStills} from '../app/last.mjs'
import {cameraPlayer} from '../app/film.mjs'

const sample=(i=0,w=288,h=216)=>({id:i,width:w,height:h})
function fixture(){
  const host=Object.assign(new EventTarget(),{hidden:false}),view=new EventTarget()
  const track=Object.assign(new EventTarget(),{kind:'video',stopped:0,stop(){this.stopped++}})
  const stream={getTracks:()=>[track]}
  const video={videoWidth:288,videoHeight:216,readyState:4,srcObject:null,played:0,
    play(){this.played++},pause(){}}
  const requests=[],events=[],dead=[],frames=[]
  let grant,deny,at=0,step=null,due=null
  const devices={getUserMedia(options){
    requests.push(options)
    return new Promise((yes,no)=>{grant=()=>yes(stream);deny=()=>no(new Error('No'))})
  }}
  const timers={
    setInterval(fn,t){assert.equal(t,125);step=fn},
    clearInterval(){step=null},
    setTimeout(fn,t){assert.equal(t,120000);due=fn},
    clearTimeout(){due=null}
  }
  const input={devices,timers,host,view,video,onState:v=>events.push(v),dead:v=>dead.push(v),clock:()=>at,
    capture(){const frame=sample(at);frames.push(frame);return frame}}
  const roll=cameraRoll(input)
  const tick=(ms=125)=>{at+=ms;step?.()}
  return {host,view,video,track,stream,events,dead,requests,frames,roll,tick,
    grant:()=>grant(),deny:()=>deny(),expire:()=>due?.(),
    begin:async()=>{const opened=roll.start();grant();await opened}}
}

test('at most six sections of eight cover every sample exactly once, with the tested midpoint',()=>{
  for(let n=1;n<=48;n++){
    const groups=lastSections(n)
    assert.equal(groups.length,Math.min(n,6))
    let next=0
    for(const [k,row] of groups.entries()){
      assert.ok(row.start===next&&row.start<=row.index&&row.index<row.end&&row.end-row.start<=8)
      assert.equal(row.index,Math.floor((k+.5)*n/groups.length))
      next=row.end
    }
    assert.equal(next,n)
  }
  for(const n of [0,49,2.5,NaN])assert.throws(()=>lastSections(n))
  for(const t of [0,.25,1.7,5.85,6.05,12.24,59.999,60]){
    const times=backwardTimes(t,60)
    assert.ok(times.length<=48&&times[0]>=0&&times[0]>=t-6&&times.at(-1)<=t)
    assert.ok(times.every((v,i)=>!i||Math.abs(v-times[i-1]-.125)<1e-8))
  }
})

test('preview never requests sound, leaves no active track after a tap and clears evicted stores',async()=>{
  const f=fixture()
  assert.equal(f.requests.length,0)
  await f.begin();await f.roll.start()
  assert.equal(f.requests.length,1)
  assert.equal(f.requests[0].audio,false)
  assert.equal(f.requests[0].video.facingMode.ideal,'environment')
  assert.equal(f.video.srcObject,f.stream)
  for(let i=0;i<80;i++)f.tick()
  assert.equal(f.events.at(-1).count,48)
  assert.ok(f.frames.slice(0,-48).every(v=>!v.width&&!v.height))
  const rows=f.roll.take()
  assert.equal(f.track.stopped,1)
  assert.equal(f.video.srcObject,null)
  assert.equal(rows.length,48)
  assert.equal(rows.at(-1).at-rows[0].at,5875)
  assert.ok(rows.every(({canvas})=>canvas.width===288&&canvas.height===216))
  f.tick();f.expire();f.roll.discard()
  assert.equal(f.frames.length,81)
  assert.deepEqual(f.roll.take(),[])
  discardStills(rows)
  assert.ok(f.frames.every(v=>!v.width&&!v.height))
})

test('expiry, tab hiding, navigation, permission interruptions, rejection and late grants release the source',async()=>{
  for(const event of ['discard','expiry','hidden','pagehide','freeze','ended','mute']){
    const f=fixture()
    await f.begin()
    f.tick()
    if(event==='discard')f.roll.discard()
    else if(event==='expiry')f.expire()
    else if(event==='hidden'){f.host.hidden=true;f.host.dispatchEvent(new Event('visibilitychange'))}
    else if(event==='pagehide')f.view.dispatchEvent(new Event('pagehide'))
    else if(event==='freeze')f.host.dispatchEvent(new Event('freeze'))
    else f.track.dispatchEvent(new Event(event))
    assert.equal(f.track.stopped,1,event)
    assert.equal(f.video.srcObject,null)
    assert.equal(f.dead.length,+(event!=='discard'))
    assert.deepEqual(f.roll.take(),[])
    assert.ok(f.frames.every(v=>v.width===0&&v.height===0))
  }
  const late=fixture()
  const pending=late.roll.start()
  late.roll.discard();late.grant();await pending
  assert.equal(late.video.played,0)
  assert.equal(late.track.stopped,1)
  const refused=fixture()
  const failed=refused.roll.start()
  refused.deny();await failed
  assert.equal(refused.dead.length,1)
  assert.equal(refused.video.srcObject,null)
  const covered=fixture()
  covered.host.hidden=true;await covered.roll.start()
  assert.equal(covered.requests.length,0)
  assert.deepEqual(covered.roll.take(),[])
})

test('a gap, orientation change or stalled feed cannot bring old samples back',async()=>{
  const list=lastSeconds()
  const original=sample()
  list.append(9,original)
  const portrait=sample(1,190,320)
  list.append(134,portrait)
  assert.equal(original.width,0)
  assert.deepEqual(list.read(134),{count:1,span:0})
  assert.deepEqual(list.take(670),[])
  assert.equal(portrait.width,0)
  const f=fixture()
  await f.begin()
  for(let i=0;i<45;i++)f.tick(200)
  assert.deepEqual(f.events.at(-1),{count:31,span:6000})
  f.video.readyState=1
  f.tick(510)
  assert.ok(f.frames.every(v=>!v.width))
  assert.deepEqual(f.roll.take(),[])
})

test('temporary player honors irregular sample instants and never manufactures audio',()=>{
  const calls=[]
  const canvas={className:'',setAttribute(){},dispatchEvent(){},getContext:()=>({drawImage:f=>calls.push(f.id)})}
  const before=globalThis.document
  try{
    globalThis.document={createElement:()=>canvas}
    const rows=[3000,3125,3320,3443,3735].map((at,i)=>({at,canvas:sample(i)}))
    const view=cameraPlayer(rows)
    assert.equal(view.localSound,null)
    for(const t of [0,.124,.125,.250,.335,.442,.443,.735])view.currentTime=t
    assert.deepEqual(calls.slice(1),[0,0,1,1,2,2,3,4])
    assert.throws(()=>cameraPlayer(rows.slice(0,2)))
    assert.throws(()=>cameraPlayer([...rows].reverse()))
  }finally{
    if(before===undefined)delete globalThis.document
    else globalThis.document=before
  }
})
