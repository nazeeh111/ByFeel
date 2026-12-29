// A second kitchen. One neutral set of pictures leaves the learner's device.
// Neither the choice of questions nor the exchange file uses their decision.
import {windowNext,windowFits,windowReply} from './window.mjs'
import {callFrames} from './calls.mjs'
import {frame} from './book.mjs'
import {clipLicense} from './credit.mjs'

export const questionFormat='by-feel/question-1'
const shapes=['once','again','unsure']
const invalidTurn=()=>{throw Error('This picture check does not fit. Use the original question and the full reply.')}

export function newQuestion(images,move,example=false){
  if(!Array.isArray(images)||images.length>12)invalidTurn()
  const map=callFrames(images)
  if(!map.length)throw Error('Try a longer passage with at least four distinct pictures in a row.')
  return readQuestion({format:questionFormat,move,images:map.map(i=>images[i]),...(example?{credit:clipLicense}:{})})
}
export function readQuestion(record){
  if(!record||record.format!==questionFormat||!Array.isArray(record.images)||record.images.length>12||
    record.images.length<4||typeof record.move!=='string'||!record.move.trim()||record.move.length>140||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(record.move)||
    Object.keys(record).some(k=>!['format','images','move','credit'].includes(k))||
    record.credit!==undefined&&record.credit!==clipLicense)invalidTurn()
  const images=record.images.map(s=>{
    if(typeof s!=='string'||s.length>72000)invalidTurn()
    return frame(s)
  })
  if(callFrames(images).length!==images.length)invalidTurn()
  return {format:questionFormat,move:record.move.trim(),images,...(record.credit?{credit:clipLicense}:{})}
}
export function questionFromText(text){
  if(typeof text!=='string'||text.length>900000||!text.trimStart().startsWith('{'))return null
  const data=JSON.parse(text)
  return data?.format===questionFormat?readQuestion(data):null
}

// Five questions to bound each edge to one picture. Only unresolved
// positions can trigger a sixth or seventh. The other person's mark is
// never an input. A refusal or contradiction ends the interview.
export function returnNext(n,answers){
  const next=windowNext(n,answers)
  if(next!==null||answers.some(([,v])=>v===null))return next
  const {exact}=windowFits(n,answers)
  if(exact.length<=1)return null
  for(let i=0;i<n;i++){
    const v=windowReply(i,exact[0])
    if(exact.some(w=>windowReply(i,w)!==v))return i
  }
  invalidTurn()
}

// Even refusals and inconsistent answers have a place in the codebook.
// Freeze the traversal order in format 1. Every response can be recovered
// exactly, including the sequence of pictures shown.
const catalogs=new Map()
export function returnCatalog(n){
  if(catalogs.has(n))return catalogs.get(n)
  const paths=[]
  function branch(a){
    const i=returnNext(n,a)
    if(i===null){paths.push(Object.freeze(a));return}
    if(a.length>=7||a.some(([p])=>p===i))invalidTurn()
    for(const reply of [-1,0,1,null])branch([...a,Object.freeze([i,reply])])
  }
  branch([])
  if(paths.length*shapes.length>1000)invalidTurn()
  catalogs.set(n,Object.freeze(paths))
  return paths
}
function replyIndex(n,answers,shape){
  const ix=returnCatalog(n).findIndex(a=>a.length===answers.length&&a.every(([i,y],j)=>
    Array.isArray(answers[j])&&answers[j].length===2&&i===answers[j][0]&&y===answers[j][1]))
  const m=shapes.indexOf(shape)
  if(ix<0||m<0)invalidTurn()
  return String(ix*shapes.length+m).padStart(3,'0')
}
// Six decimal check digits catch ordinary mix-ups in a spoken reply.
// The number is readable, reproducible and unauthenticated. No secrets.
export async function returnCode(question,answers,shape){
  const clean=readQuestion(question)
  const index=replyIndex(clean.images.length,answers,shape)
  return pairDigits(clean,index)
}
export async function pairDigits(clean,index){
  if(!globalThis.crypto?.subtle||typeof TextEncoder==='undefined')throw Error('Use a browser with Web Crypto to exchange replies, or take turns here.')
  const bytes=new TextEncoder().encode(JSON.stringify([clean,index]))
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const digits=String(new DataView(digest).getUint32(0)%1000000).padStart(6,'0')
  const groups=index.length===8?[index.slice(0,4),index.slice(4)]:[index]
  return [...groups,digits.slice(0,3),digits.slice(3)].join(' ')
}
export async function readCode(question,code){
  const digits=typeof code==='string'&&code.replace(/[ -]/g,'')
  if(!digits||!/^\d{9}$/.test(digits))invalidTurn()
  const ix=Number(digits.slice(0,3))
  const answers=returnCatalog(question.images.length)[Math.floor(ix/shapes.length)]
  const shape=shapes[ix%shapes.length]
  if(!answers||(await returnCode(question,answers,shape)).replaceAll(' ','')!==digits)invalidTurn()
  return {answers,shape}
}

// Keep direct observation, a model with perfect answers, and conclusions
// robust to one slip separate. Do not fill in a single label on a repeated
// or uncertain change. Only report an actual yes as a comparison picture.
export function compareReturn(n,choice,record){
  if(!Number.isInteger(choice)||choice<0||choice>=n)invalidTurn()
  const {answers,shape}=record
  replyIndex(n,answers,shape)
  const {exact,one}=windowFits(n,answers)
  const refusal=answers.some(([,v])=>v===null)
  const fits=shape==='once'&&!refusal&&exact.length===1
  const direct=answers.find(([i])=>i===choice)?.[1]
  const labels=fits?[...new Set([...exact,...one].map(w=>windowReply(choice,w)))]:[]
  const robust=labels.length===1?labels[0]:undefined
  const accepted=answers.filter(([,v])=>v===0).map(([i])=>i)
    .sort((a,b)=>Math.abs(a-choice)-Math.abs(b-choice)||a-b)
  const reason=refusal?'refused':!exact.length?'conflict':shape==='again'?'repeats':shape!=='once'?'unsure':'once'
  return {direct,robust,reason,accepted,possible:labels}
}
export function sharedDifference(n,a,b){
  replyIndex(n,a.answers,a.shape)
  replyIndex(n,b.answers,b.shape)
  const common=a.answers.flatMap(([at,first])=>{
    const second=b.answers.find(([j])=>j===at)?.[1]
    return Number.isInteger(first)&&Number.isInteger(second)&&first!==second?[{at,first,second}]:[]
  })
  return common.sort((p,q)=>Number(q.first===0||q.second===0)-Number(p.first===0||p.second===0)||p.at-q.at)[0]
}
