import {windowGuide} from './window-table.mjs'

// Work only with ordered positions within a single take. The table stores
// an index for each number of answers left and each unresolved region.
export function windowNext(n,answers){
  if(!Number.isInteger(n)||n<4||n>12)throw Error('Use four to twelve distinct pictures.')
  if(answers.length>=5||answers.some(([,v])=>v===null))return null
  let lo=0,hi=n,first=n,last=-1
  for(const [j,v]of answers){
    if(v===-1)lo=Math.max(lo,j+1)
    if(v===1)hi=Math.min(hi,j)
    if(v===0){first=Math.min(first,j);last=Math.max(last,j)}
  }
  if(lo>hi||last>=hi||first<lo)return null
  const state=last<0?hi-lo:13+(first-lo)*13+hi-last-1
  const choice=windowGuide[5-answers.length][state]
  if(choice===0)return null
  if(choice===99||!Number.isInteger(choice))throw Error('Use a shorter sequence and try again.')
  const j=choice<=12?lo+choice-1:last+choice-13
  if(j<lo||j>=hi||answers.some(([p])=>p===j))throw Error('The picture choices need another look.')
  return j
}
export const windowReply=(i,[a,b])=>i<a?-1:i<b?0:1
export function windowFits(n,answers){
  const exact=[],one=[]
  for(let a=0;a<=n;a++)for(let b=a;b<=n;b++){
    const option=[a,b]
    let errors=0
    for(const [i,y] of answers)if(y!==null&&windowReply(i,option)!==y)errors++
    if(errors===0)exact.push(option)
    else if(errors===1)one.push(option)
  }
  return {exact,one}
}

// Optional extra check. How many plausible one-slip stories would this
// picture contradict? Scores use only earlier answers from this maker.
export function challengeWindow(n,answers){
  if(answers.some(([,y])=>y===null)||!answers.length||answers.length>=6)return null
  const {exact,one}=windowFits(n,answers)
  if(!exact.length||windowNext(n,answers)!==null)return null
  let best=null
  for(let j=0;j<n;j++){
    if(answers.some(([p])=>p===j))continue
    const votes=[0,0,0]
    for(const r of exact)votes[windowReply(j,r)+1]++
    const exclude=one.filter(w=>!votes[windowReply(j,w)+1]).length
    const split=exact.length**2-votes.reduce((s,x)=>s+x*x,0)
    if(!best||exclude>best.exclude||exclude===best.exclude&&split>best.split)best={at:j,exclude,split}
  }
  return best?.at??null
}

export function windowMoments(answers){
  const at=value=>answers.filter(([,y])=>y===value).map(([i])=>i).sort((a,b)=>a-b)
  const ready=at(0),direct=ready[Math.floor(ready.length/2)]
  return [at(-1).at(-1),direct,at(1)[0]].filter(Number.isInteger)
}
export function windowStatus(n,set){
  if(!windowFits(n,set.answers).exact.length)return 'conflict'
  if(set.shape==='again')return 'repeats'
  if(set.shape!=='once'||set.answers.some(([,y])=>y===null))return 'unknown'
  if(!set.answers.some(([,y])=>y===0))return 'missed'
  return 'observed'
}
export function windowCheck(n,data){
  const bad=()=>{throw Error('This sequence of choices could not be read. The notebook is unchanged.')}
  const word=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s)
  const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&
    Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
  if(!exact(data,['v','move','sets'])||data.v!==2||!word(data.move,140)||!data.move.trim()||
    !Number.isInteger(n)||n<4||n>12||!Array.isArray(data.sets)||data.sets.length!==1)bad()
  const s=data.sets[0]
  if(!exact(s,['answers','sign','shape'])||!Array.isArray(s.answers)||!word(s.sign,240)||
    !['once','again','unsure'].includes(s.shape)||s.answers.length>6||!s.answers.length)bad()
  const answers=[]
  let reviewed=false
  for(const row of s.answers){
    if(reviewed||!Array.isArray(row)||row.length!==2||!Number.isInteger(row[0])||![-1,0,1,null].includes(row[1]))bad()
    let p=windowNext(n,answers)
    if(p===null){
      p=challengeWindow(n,answers)
      reviewed=true
    }
    if(p===null||p!==row[0])bad()
    answers.push([p,row[1]])
  }
  if(windowNext(n,answers)!==null)bad()
  return {v:2,move:data.move.trim(),sets:[{shape:s.shape,sign:s.sign.trim(),answers}]}
}
