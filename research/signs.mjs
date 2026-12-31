// Compare two ways a learner can order the same examples. Larger means
// "more" in that description. Only order and ties enter the comparison.
function signRanks(orders){
  if(!Array.isArray(orders)||orders.length!==2||orders.some(x=>!Array.isArray(x))||
    orders[0].length!==orders[1].length||orders[0].length<4||orders[0].length>12)
    throw Error('Use two readings of the same four to twelve examples.')
  return orders.map(row=>{
    const values=Array.from(row)
    if(!values.every(Number.isFinite))throw Error('Check every sign first.')
    const levels=[...new Set(values)].sort((a,b)=>a-b)
    return values.map(x=>levels.indexOf(x))
  })
}

function signPair(ranks,i,j){
  const gaps=ranks.map(row=>row[i]-row[j])
  if(!gaps[0]||!gaps[1])return null
  return {i,j,sign:gaps.map(Math.sign),same:gaps[0]*gaps[1]>0,span:Math.min(...gaps.map(Math.abs))}
}

function signBetter(next,best){
  if(!best)return true
  const weakest=p=>Math.min(...p.map(q=>q.span))
  const spread=p=>p.reduce((s,q)=>s+q.span,0)
  if(weakest(next)!==weakest(best))return weakest(next)>weakest(best)
  return spread(next)>spread(best)
}

// The only three ways of partitioning four samples into disjoint pairs.
// Each chosen partition must use the whole set. Any one sample can spoil
// at most one question of each kind.
function signFour(pairs,a,b,c,d){
  const groups=[[pairs[a][b],pairs[c][d]],[pairs[a][c],pairs[b][d]],[pairs[a][d],pairs[b][c]]]
  const common=groups.filter(g=>g.every(q=>q?.same))
  const split=groups.filter(g=>g.every(q=>q&&!q.same))
  let best=null
  for(const x of common)for(const y of split){
    const four=[...x,...y]
    if(signBetter(four,best))best=four
  }
  return best
}

export function signPlan(orders){
  const ranks=signRanks(orders),n=ranks[0].length
  const pairs=ranks[0].map((_,i)=>ranks[0].map((_,j)=>j>i?signPair(ranks,i,j):null))
  let best=null
  for(let a=0;a<n-3;a++)for(let b=a+1;b<n-2;b++)
    for(let c=b+1;c<n-1;c++)for(let d=c+1;d<n;d++){
      const four=signFour(pairs,a,b,c,d)
      if(four&&signBetter(four,best))best=four
    }
  return best
}

export function signRules(questions,answers){
  if(!Array.isArray(answers)||answers.length>questions.length||
    answers.some((v,i)=>v!==null&&v!==questions[i].i&&v!==questions[i].j))
    throw Error('Use one of the two samples or leave it open.')
  if(answers.includes(null))return []
  return [0,1].flatMap(axis=>[1,-1].map(direction=>({axis,direction}))).filter(({axis,direction})=>
    answers.every((v,i)=>questions[i].sign[axis]*direction===(v===questions[i].i?1:-1)))
}

// Intersect the explanations only after the answers are fixed. A failed
// or missing comparison is never taken as evidence for the opposite sign.
export function signResult(questions,answers){
  if(!questions||questions.length!==4||answers.length!==4||answers.includes(null))return {state:'open'}
  const rules=signRules(questions,answers)
  return rules.length===1?{state:'possible',...rules[0]}:{state:'conflict'}
}

// Check a fresh pair. The learner uses whichever signs are accessible,
// without seeing which direction the demonstration supported.
export function signFollow(rule,choice,answer){
  if(rule?.state!=='possible'||![0,1].includes(rule.axis)||![1,-1].includes(rule.direction)||
    ![0,1].includes(choice)||![0,1].includes(answer))return 'open'
  return (rule.direction===1?choice:1-choice)===answer?'agreed':'opposite'
}

// Plan a new observation, never change a recorded vote. Preserve all
// relationships between retained samples, including ties. It suffices
// to insert replacements in open gaps. Any tie involving a replacement
// can be broken without affecting the four strict comparisons.
function signInsert(row,replace){
  const keep=[0,1,2,3].filter(i=>!replace.includes(i))
  const levels=[...new Set(keep.map(i=>row[i]))].sort((a,b)=>a-b)
  let choices=[row.map((v,i)=>keep.includes(i)?levels.indexOf(v):null)]
  for(const id of replace)choices=choices.flatMap(current=>
    Array.from({length:Math.max(...current)+2},(_,slot)=>
      current.map((v,i)=>i===id?slot:v===null?null:v>=slot?v+1:v)))
  return choices
}

export function signRepair(orders){
  const ranks=signRanks(orders)
  if(ranks[0].length!==4)throw Error('Choose four samples to adjust.')
  if(signPlan(ranks))return {replace:[],ranks}
  for(let count=1;count<=3;count++){
    for(let mask=1;mask<16;mask++){
      const replace=[3,2,1,0].filter(i=>mask&(8>>i))
      if(replace.length!==count)continue
      const [one,two]=ranks.map(row=>signInsert(row,replace))
      for(const a of one)for(const b of two){
        if(signPlan([a,b]))return {replace,ranks:[a,b]}
      }
    }
  }
  throw Error('Could not separate these signs.')
}
