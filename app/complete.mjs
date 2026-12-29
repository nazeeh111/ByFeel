// Optional second pass. The maker can see every unasked picture without
// discovering the learner's mark. The longer reply records each judgment.
import {readQuestion,readCode,returnNext,returnCode,compareReturn,pairDigits,sharedDifference} from './return.mjs'
const fullShapes=['once','again','unsure']
const fullAlphabet=[-1,0,1,null]
const wrongReply=()=>{throw Error('Check the number and use the original question file. Include any zeros at the start.')}

export function remainingPicture(n,all){
  for(let i=0;i<n;i++)if(!all.some(([j])=>j===i))return i
  return null
}
function expandReplies(values,shape){
  const n=values.length,answers=[],extra=[]
  let j
  while((j=returnNext(n,answers))!==null)answers.push([j,values[j]])
  for(let i=0;i<n;i++)if(!answers.some(([j])=>i===j))extra.push([i,values[i]])
  return {answers,shape,extra}
}
function fullIndex(n,r){
  const rows=[...r.answers,...r.extra]
  if(rows.length!==n||!fullShapes.includes(r.shape))wrongReply()
  const values=[]
  let x=fullShapes.indexOf(r.shape)
  for(let i=0;i<n;i++){
    const value=rows.find(([j])=>j===i)?.[1]
    if(!fullAlphabet.includes(value))wrongReply()
    x=x*4+fullAlphabet.indexOf(value)
    values.push(value)
  }
  const canonical=expandReplies(values,r.shape)
  if(!canonical.extra.length||JSON.stringify([r.answers,r.extra])!==JSON.stringify([canonical.answers,canonical.extra]))wrongReply()
  return String(x).padStart(8,'0')
}
export async function messageNumber(question,record){
  if(!record.extra?.length)return returnCode(question,record.answers,record.shape)
  return pairDigits(readQuestion(question),fullIndex(question.images.length,record))
}
export async function messageRecord(question,number){
  const digits=typeof number==='string'&&number.replace(/[ -]/g,'')
  if(!digits||!/^(?:\d{9}|\d{14})$/.test(digits))wrongReply()
  if(digits.length===9)return {...await readCode(question,digits),extra:[]}
  const values=[]
  let x=Number(digits.slice(0,8))
  for(let i=0;i<question.images.length;i++){
    values.unshift(fullAlphabet[x%4])
    x=Math.floor(x/4)
  }
  const record=expandReplies(values,fullShapes[x])
  if((await messageNumber(question,record)).replaceAll(' ','')!==digits)wrongReply()
  return record
}
export function feedbackAt(n,choice,record){
  if(!record.extra?.length)return compareReturn(n,choice,record)
  fullIndex(n,record)
  const all=[...record.answers,...record.extra].sort(([i],[j])=>i-j)
  const direct=all[choice][1]
  const accepted=all.filter(([,y])=>y===0).map(([j])=>j)
    .sort((a,b)=>Math.abs(a-choice)-Math.abs(b-choice)||a-b)
  const definite=all.map(([,y])=>y).filter(v=>v!==null)
  const conflict=definite.some((y,i)=>i&&y<definite[i-1])
  const reason=conflict?'conflict':definite.length<n?'refused':record.shape==='again'?'repeats':record.shape
  return {direct,accepted,reason}
}
export function visibleDifference(n,a,b,preferred=null){
  if(Number.isInteger(preferred)){
    const first=feedbackAt(n,preferred,a).direct,second=feedbackAt(n,preferred,b).direct
    if(Number.isInteger(first)&&Number.isInteger(second)&&first!==second)return [preferred,first,second]
  }
  if(!a.extra?.length&&!b.extra?.length){
    const difference=sharedDifference(n,a,b)
    return difference&&[difference.at,difference.first,difference.second]
  }
  const marks=Array.from({length:n},(_,i)=>[i,feedbackAt(n,i,a).direct,feedbackAt(n,i,b).direct])
  return marks.filter(([,v,w])=>Number.isInteger(v)&&Number.isInteger(w)&&v!==w)
    .sort((x,y)=>Number(y.includes(0,1))-Number(x.includes(0,1))||x[0]-y[0])[0]
}
