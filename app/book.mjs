import {checkedPlace,sheetCue} from './placement.mjs'
import {checkApproach} from './approach.mjs'
import {checkedPour} from './glass.mjs'
import {checkedRound} from './switch.mjs'
import {checkCalls} from './calls.mjs'
import {checkedAudio} from './memory-audio.mjs'
import {clipLicense} from './credit.mjs'
import {checkedShade} from './shade.mjs'
import {checkedMove} from './move.mjs'
import {widthPair} from './model.mjs'

export const recipe='Stir cold plain yogurt and add water a little at a time until the sauce feels right.'
export const sampleMethod='Use the same plain yogurt and temperature each time. Put one level 5 mL teaspoon on a clean, flat, dark plate. Let it fall without spreading it. After 20 seconds, measure across the center and again at a right angle.'
export const cueNames={sight:'Sight',sound:'Sound',touch:'Touch',smell:'Smell',timing:'Timing',show:'Show me'}
export const responseNames={wait:'Wait for the sign',clock:'Use time instead',other:'It depends',unknown:'Still unknown'}
export const observations={slower:'Less movement',faster:'More movement',louder:'Sound picks up',quieter:'Sound drops',manual:'Selected moment'}
export const judgmentNames=['Too thick','Just right','Too thin']
export const formatName='by-feel/1'
export const examples=[
  {id:'fold',title:'Yogurt sauce',by:'Mira',kind:'yogurt',instruction:recipe,example:true,
    moments:[{at:null,near:null,reason:'manual',sense:'sight',cue:'The ribbon folds over itself. I can still see the crease for a breath.',
      action:'Stop adding water. Lift one last spoonful and check that the fold holds.',
      early:'It falls in a lump and leaves a pointed peak.',late:'The ribbon disappears on contact.',
      replies:[{mask:1,doIt:true}],change:'wait',adapt:'If it is still clinging in lumps, try a little more water in a separate spoonful. Cold yogurt can loosen as it warms.',stills:[]}],
    samples:[{a:29,b:29,y:-1},{a:36,b:36,y:0},{a:45,b:45,y:1}]},
  {id:'ribbon',title:'Yogurt sauce',by:'Sam',kind:'yogurt',instruction:recipe,example:true,
    moments:[{at:null,near:null,reason:'manual',sense:'sight',cue:'A narrow stream leaves a line that sinks back in almost at once.',
      action:'Stop while the sauce still leaves a coat on the spoon.',
      early:'A soft fold stays on the surface.',late:'Bare metal shows through the coating.',
      second:'A film still coats the back of the spoon.',replies:[{mask:6,doIt:false},{mask:5,doIt:true},{mask:3,doIt:false}],change:'wait',adapt:'If the fold stays put, test a little water in a small portion. A wider spoon changes the ribbon, so check the coating as well.',stills:[]}],
    samples:[{a:43,b:43,y:-1},{a:54,b:54,y:0},{a:62,b:62,y:1}]}
]
export function readings(lesson){
  return lesson.samples.map(({a,b,y})=>({...widthPair(a,b),y}))
}

function ensure(ok,message='This file does not look like a BY FEEL lesson. Nothing was saved.'){
  if(!ok) throw Error(message)
}
function fields(value,allowed) {
  ensure(value && typeof value==='object' && !Array.isArray(value))
  ensure(Object.keys(value).every(k=>allowed.includes(k)))
}
function line(s,max,required=false) {
  ensure(typeof s==='string' && s.length<=max && (!required || s.trim()) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/.test(s))
  return s.trim()
}
function choice(s,options) {
  ensure(typeof s==='string' && Object.hasOwn(options,s))
  return s
}
export const frame=s=>readFrame(s)
function readFrame(s,w,h) {
  ensure(typeof s==='string' && s.length<280000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(s))
  const bytes=atob(s.slice(23))
  const u16=i=>bytes.charCodeAt(i)*256+bytes.charCodeAt(i+1)
  ensure(u16(0)===0xffd8 && u16(bytes.length-2)===0xffd9)
  // The browser encoder only generates small baseline/progressive JPEGs.
  for(let p=2;p+9<bytes.length;){
    ensure(bytes.charCodeAt(p)===255)
    const tag=bytes.charCodeAt(p+1),len=u16(p+2)
    ensure(len>1 && p+len+2<bytes.length && tag!==225 && tag!==254)
    if(tag===192||tag===194){
      ensure(u16(p+5)>0 && u16(p+5)<=560 && u16(p+7)>0 && u16(p+7)<=560)
      if(w!==undefined)ensure(w===u16(p+7)&&h===u16(p+5))
      return s
    }
    p+=len+2
  }
  throw Error('This picture could not be read.')
}
export function checkedLesson(v) {
  fields(v,['title','by','kind','instruction','moments','samples','example','credit','twoWays'])
  ensure(v.credit===undefined||v.credit==='captaincook4d')
  ensure(['yogurt','open','water'].includes(v.kind) && typeof v.example==='boolean')
  ensure(Array.isArray(v.moments) && v.moments.length>0 && v.moments.length<=8)
  const moments=v.moments.map(m=>{
    fields(m,['at','near','reason','sense','cue','action','early','late','change','adapt','stills','second','replies','rise','judged','moves','shade','priorShade','replay','sound','caption','glass','approach','place'])
    ensure(m.at===null || (Number.isFinite(m.at)&&m.at>=0&&m.at<86400))
    ensure(m.near===null || (m.at!==null && Number.isFinite(m.near)&&m.near>=0&&m.near<m.at))
    ensure(Array.isArray(m.stills)&&m.stills.length<=2)
    ensure(!m.stills.length || m.at!==null)
    ensure(m.stills.length<2 || m.near!==null)
    const extra={}
    if(m.place!==undefined){
      ensure(v.kind==='open'&&m.approach===undefined&&m.replay===undefined&&m.glass===undefined)
      extra.place=checkedPlace(m.place,line)
      ensure(m.cue===sheetCue(extra.place))
    }
    if(m.approach!==undefined){
      ensure(m.at!==null&&m.replay===undefined&&m.glass===undefined)
      extra.approach=checkApproach(m.approach,readFrame,line)
    }
    if(m.glass!==undefined)extra.glass=checkedPour(m.glass)
    if(m.sound!==undefined||m.caption!==undefined){
      ensure(m.at!==null)
      extra.sound=checkedAudio(m.sound)
      extra.caption=line(m.caption,480,true)
    }
    if(m.replay!==undefined){
      const r=m.replay
      fields(r,['images','mark','interval','calls'])
      ensure(m.at!==null&&Array.isArray(r.images)&&r.images.length===12&&Number.isInteger(r.mark)&&r.mark>=0&&r.mark<12)
      ensure(Number.isInteger(r.interval)&&r.interval>=40&&r.interval<=60000)
      extra.replay={interval:r.interval,mark:r.mark,images:r.images.map(s=>{ensure(typeof s==='string'&&s.length<=72000);return frame(s)})}
      if(r.calls!==undefined)extra.replay.calls=checkCalls(extra.replay.images,r.calls,frame)
    }
    if(m.shade!==undefined)extra.shade=checkedShade(m.shade)
    if(m.priorShade!==undefined){ensure(extra.shade);extra.priorShade=checkedShade(m.priorShade)}
    if(m.moves!==undefined){
      ensure(Array.isArray(m.moves) && m.moves.length>=1 && m.moves.length<=3)
      extra.moves=m.moves.map(checkedMove)
    }
    if(m.judged!==undefined){
      ensure(m.judged===true && m.near!==null && m.at!==null)
      extra.judged=true
    }
    if(m.second!==undefined)extra.second=line(m.second,240,true)
    if(m.replies!==undefined){
      ensure(Array.isArray(m.replies) && m.replies.length<=3)
      const used=new Set()
      extra.replies=m.replies.map(r=>{
        fields(r,['mask','doIt'])
        ensure(Number.isInteger(r.mask)&&r.mask>0&&r.mask<(extra.second?7:3)&&!used.has(r.mask)&&typeof r.doIt==='boolean')
        ensure(extra.second || r.mask!==2 || !['wait','clock'].includes(m.change))
        used.add(r.mask)
        return {mask:r.mask,doIt:r.doIt}
      })
    }
    if(m.rise!==undefined){
      ensure(v.kind==='water' && m.at!==null && Number.isInteger(m.rise) && m.rise>=4 && m.rise<=96)
      extra.rise=m.rise
    }
    return {...extra,at:m.at,near:m.near,reason:choice(m.reason,observations),sense:choice(m.sense,cueNames),
      cue:line(m.cue,480,true),action:line(m.action,480,true),early:line(m.early,480),late:line(m.late,480),
      change:choice(m.change,responseNames),adapt:line(m.adapt,480),stills:m.stills.map(frame)}
  })
  ensure(Array.isArray(v.samples)&&v.samples.length<=5&&(v.kind==='yogurt'||!v.samples.length))
  const samples=v.samples.map(t=>{
    fields(t,['a','b','y']);widthPair(t.a,t.b)
    ensure([-1,0,1].includes(t.y))
    return {a:t.a,b:t.b,y:t.y}
  })
  if(v.twoWays!==undefined)ensure(v.twoWays===true&&v.kind==='open'&&moments.length===2)
  return {...(v.twoWays?{twoWays:true}:{}),...(v.credit?{credit:v.credit}:{}),title:line(v.title,90,true),by:line(v.by,60),kind:v.kind,instruction:line(v.instruction,900,true),
    example:v.example,moments,samples}
}
export function transfer(lesson,{pictures=false,author=false,movements=false,replays=false,audio=false,calls=false,passes=false,placements=false}={}) {
  const {title,by,kind,instruction,moments,samples,example}=lesson
  const body=checkedLesson({credit:lesson.credit,twoWays:lesson.twoWays,title,by:author?by:'',kind,instruction,example,
    moments:moments.map(m=>{
      const copy={...m,stills:pictures?m.stills:[]}
      if(!audio){delete copy.sound;delete copy.caption}
      if(!placements)delete copy.place
      if(!passes)delete copy.approach
      if(!replays)delete copy.replay
      else if(copy.replay?.calls&&!calls){
        const {interval,mark,images}=copy.replay
        copy.replay={interval,mark,images}
      }
      if(!movements)delete copy.moves
      return copy
    }),samples})
  const terms=body.credit?{notice:clipLicense}:{}
  const text=JSON.stringify({format:formatName,lesson:body,...terms},null,2)
  ensure(new TextEncoder().encode(text).length<=4500000,'That lesson is over 4.5 MB. Remove some pictures or replays and try again.')
  return text
}
export function openTransfer(text) {
  ensure(typeof text==='string'&&text.length<=4500000,'That file is too large. Choose one lesson under 4.5 MB.')
  let pkg
  try{pkg=JSON.parse(text)}catch{throw Error('Choose a BY FEEL lesson file. Nothing was saved.')}
  fields(pkg,['format','lesson','notice'])
  ensure(!Object.hasOwn(pkg,'notice')||typeof pkg.notice==='string')
  ensure(pkg.format===formatName,'This lesson uses a different format. The notebook is unchanged.')
  return checkedLesson(pkg.lesson)
}

const bookKey='byfeel.notebook.1'
export function loadBook(storage) {
  const snapshot=storage.getItem(bookKey)
  if(snapshot===null) return {snapshot,lessons:[],history:[],rounds:[]}
  let data
  try{
    data=JSON.parse(snapshot)
    fields(data,['v','lessons','history','rounds'])
    ensure(data.v===1 && Array.isArray(data.lessons)&&Array.isArray(data.history))
    const ids=new Set(examples.map(x=>x.id))
    data.lessons=data.lessons.map(r=>{
      const {id,...body}=r
      ensure(typeof id==='string'&&/^[a-f0-9-]{16,48}$/.test(id)&&!ids.has(id))
      ids.add(id)
      return {id,...checkedLesson(body)}
    })
    if(data.rounds!==undefined){ensure(Array.isArray(data.rounds));data.rounds.forEach(r=>checkedRound(r,ids))}
    for(const entry of data.history) {
      fields(entry,['id','date','mode','result','note'])
      ensure(ids.has(entry.id) && ['guided','recall'].includes(entry.mode) &&
        ['close','unsure','different'].includes(entry.result) && Number.isFinite(entry.date) &&
        entry.date>=0 && entry.date<8640000000000000)
      line(entry.note,360)
    }
  }catch{throw Error('Your existing notebook could not be read. It has been left untouched. Export any new lesson as a file.')}
  return {snapshot,lessons:data.lessons,history:data.history,rounds:data.rounds??[]}
}
export function saveBook(storage,next) {
  const before=storage.getItem(bookKey)
  if(next.snapshot!==before)throw Error('The notebook changed in another tab. Export this lesson and reopen the notebook.')
  const rounds=next.rounds??loadBook(storage).rounds
  const bytes=JSON.stringify({v:1,lessons:next.lessons,history:next.history,...(rounds.length?{rounds}:{})})
  loadBook({getItem:()=>bytes})
  try{storage.setItem(bookKey,bytes)}
  catch{throw Error('No room to save here. Export the lesson or try saving without pictures.')}
  const after=loadBook(storage)
  if(after.snapshot!==bytes) throw Error('The notebook changed. Reopen it to check what was saved.')
  return after
}
export function eraseBook(storage,snapshot) {
  if(storage.getItem(bookKey)!==snapshot) throw Error('The notebook changed. Reopen it before erasing.')
  storage.removeItem(bookKey)
  if(storage.getItem(bookKey)!==null) throw Error('Erasure could not be verified.')
  return loadBook(storage)
}
