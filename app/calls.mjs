import {checkedWindowProof} from './closer.mjs'
import {callPaths} from './call-paths.mjs'

// Positions in an interview refer to distinct pictures. Consecutive copies
// from a low frame rate are a single observation, regardless of duration.
export function callFrames(images) {
  const indexes=[]
  for(let j=0;j<images.length;j++){
    if(j&&images[j]===images[j-1])continue
    if(indexes.some(k=>images[j]===images[k]))return []
    indexes.push(j)
  }
  return indexes.length>=4&&indexes.length<=12?indexes:[]
}

// t = first picture by which I would already have acted. t=n means later.
// An unknown answer neither contradicts nor reinforces any candidate.
export function callBounds(n,answers) {
  const costs=Array.from({length:n+1},(_,t)=>answers.reduce((sum,[i,y])=>
    sum+Number(y!==null && (i>=t)!==y),0))
  const possible=costs.flatMap((c,t)=>c<=1?[t]:[])
  const exact=costs.flatMap((c,t)=>c===0?[t]:[])
  return {possible,exact,costs}
}
export function nextCall(n,answers) {
  const plans=callPaths[n]
  if(!plans)throw Error('Use four to twelve different pictures of a single change.')
  if(answers.length>=Math.min(n,5)||answers.filter(([,y])=>y===null).length>=2)return null
  const {possible,exact,costs}=callBounds(n,answers)
  if(!possible.length)return null
  const d=answers.length
  // The two people never influence each other's choices. A clean prefix
  // has exactly one scheduled next picture, even after the initial split.
  if(exact.length&&!answers.some(([,y])=>y===null)){
    const path=plans[exact[0]]
    if(answers.every(([i],k)=>path[k]===i))return path[d]
  }
  // A skipped picture or a reversal leaves the tree. Try a fresh one
  // which divides the remaining candidates, favoring consistent branches.
  let at=null,best=-Infinity
  for(let j=0;j<n;j++){
    if(answers.some(([i])=>i===j))continue
    let yes=0,no=0
    for(const t of possible){
      const w=costs[t]===0?2:1
      if(j>=t)yes+=w
      else no+=w
    }
    const center=(possible[0]+possible.at(-1)-1)/2
    const score=Math.min(yes,no)*n-Math.abs(j-center)
    if(score>best){best=score;at=j}
  }
  return at
}

export function compareCalls(n,a,b) {
  const bounds=[callBounds(n,a),callBounds(n,b)]
  const [x,y]=bounds.map(z=>z.possible)
  const common=a.flatMap(([i,act])=>{
    const other=b.find(([j])=>j===i)?.[1]
    return act!==null && typeof other==='boolean'?[{i,act,other}]:[]
  }).sort((v,w)=>v.i-w.i)
  const conflicts=common.filter(v=>v.act!==v.other)
  const reversal=bounds.some(v=>!v.exact.length)
  const skipped=[...a,...b].some(([,v])=>v===null)
  const order=x.length&&y.length&&x.at(-1)<y[0]?1:x.length&&y.length&&y.at(-1)<x[0]?2:0
  // Keep the assumption separate from the two answers to this very image.
  const earlier=!reversal&&!skipped&&conflicts.length?order:0
  let solid=null
  if(earlier){
    const [left,right]=earlier===1?[x,y]:[y,x]
    solid=conflicts.find(p=>p.i>=left.at(-1)&&p.i<right[0])??null
  }
  const focus=solid||conflicts[Math.floor(conflicts.length/2)]||null
  return {bounds,common,conflicts,reversal,skipped,earlier,focus,atPicture:!!solid}
}

// An optional mark on the first picture that the person explicitly accepted,
// or the last one where they explicitly waited. Never infer the spot.
export function callAnchor(answers) {
  const definite=answers.filter(([,y])=>y!==null).slice().sort((a,b)=>a[0]-b[0])
  return (definite.find(([,act])=>act)||definite.at(-1))?.[0]??null
}

// Replay the actual policy. An imported file cannot supply a classification,
// score or apparent answer to an unasked question.
export function checkCalls(images,data,validate) {
  if(data?.v===2)return checkedWindowProof(images,callFrames(images).length,data,validate)
  const bad=()=>{throw Error('Those picture answers could not be verified. The notebook is unchanged.')}
  if(!data||typeof data!=='object'||Array.isArray(data)||
    Object.keys(data).some(k=>!['v','move','sets'].includes(k))||data.v!==1||
    typeof data.move!=='string'||!data.move.trim()||data.move.length>140||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(data.move)||
    !Array.isArray(data.sets)||data.sets.length<1||data.sets.length>2)bad()
  const n=callFrames(images).length
  if(!n)bad()
  const sets=data.sets.map(s=>{
    if(!s||typeof s!=='object'||Array.isArray(s)||
        Object.keys(s).some(k=>!['answers','sign','shape','spot'].includes(k))||!['once','again','unsure'].includes(s.shape)||
        !Array.isArray(s.answers)||s.answers.length<1||s.answers.length>5||
        typeof s.sign!=='string'||s.sign.length>240||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s.sign))bad()
    const answers=[]
    for(const row of s.answers){
      if(!Array.isArray(row)||row.length!==2||!Number.isInteger(row[0])||
        row[0]!==nextCall(n,answers)||![true,false,null].includes(row[1]))bad()
      answers.push([row[0],row[1]])
    }
    if(nextCall(n,answers)!==null)bad()
    const clean={answers,sign:s.sign.trim(),shape:s.shape}
    if(s.spot!==undefined){
      if(callAnchor(answers)===null||!Array.isArray(s.spot)||s.spot.length!==2||
        !s.spot.every(x=>Number.isInteger(x)&&x>=0&&x<=1000))bad()
      clean.spot=s.spot.slice()
    }
    return clean
  })
  return {v:1,move:data.move.trim(),sets}
}
