// Two people need not share a unit, a descriptor, or a direction. Only
// comparisons strictly perceptible in both orderings can be proposed.
function noticeGap(row,i,j){
  const lo=Math.min(row[i],row[j]),hi=Math.max(row[i],row[j])
  if(lo===hi)return 0
  return 1+row.filter(x=>x>lo&&x<hi).length
}

export function noticePair(orders,i,j){
  const gaps=orders.map(row=>noticeGap(row,i,j))
  if(!gaps[0]||!gaps[1])return null
  const choices=orders.map(row=>row[i]>row[j]?i:j)
  return {i,j,gaps,choices,same:choices[0]===choices[1]}
}

export function contrastOrder(orders,anchor=null){
  if(!Array.isArray(orders)||orders.length!==2||orders.some(x=>!Array.isArray(x))||
    orders[0].length!==orders[1].length||orders[0].length<2||orders[0].length>12||
    orders.some(x=>!Array.from(x).every(Number.isFinite)))throw Error('Use the same examples for both people.')
  const n=orders[0].length
  if(anchor!==null&&(!Number.isInteger(anchor)||anchor<0||anchor>=n))throw Error('Choose the original example.')
  const candidates=[]
  for(let i=0;i<n;i++)if(anchor===null||anchor===i)
    for(let j=anchor===null?i+1:0;j<n;j++)if(j!==i){
      const pair=noticePair(orders,i,j)
      if(pair)candidates.push(pair)
    }
  const weakest=p=>Math.min(...p.gaps)
  const total=p=>p.gaps[0]+p.gaps[1]
  // Stable sort retains the original display order for an exact tie.
  candidates.sort((a,b)=>weakest(b)-weakest(a)||total(b)-total(a))
  return candidates
}

export function sharedContrast(orders,anchor=null){
  const candidates=contrastOrder(orders,anchor)
  const first=candidates[0]??null
  const exception=first?candidates.find(p=>p.same!==first.same)??null:null
  return {first,exception}
}

export function noticeAgain(pair,replies){
  if(!pair||!Array.isArray(replies)||replies.length!==2||
    !Array.from(replies).every(x=>x===pair.i||x===pair.j))return 'open'
  return replies.every((v,i)=>v===pair.choices[i])?'again':'changed'
}
