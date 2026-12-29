// One local decision with two or three coincident signals. A 1 in the mask
// means that sign is present. Bit 0 is the main sign, bit 1 the usual time,
// bit 2 an optional second sign. Answers are hypothetical until observed.
const libraries = new Map()
export function rulesFor(dims) {
  if(![2,3].includes(dims))throw Error('Only two or three signs fit this comparison.')
  if(!libraries.has(dims)){
    const max=2**dims-1
    const rules=[]
    // Enumerate all upward-closed decisions with f(empty)=wait, f(all)=act.
    // Stronger readiness signals may not undo a previous yes. No statement
    // here assumes that the maker's real judgment satisfies this restriction.
    for(let bits=0;bits<2**(max-1);bits++){
      const answers=Array.from({length:max+1},(_,i)=>i===0?0:i===max?1:(bits>>(i-1))&1)
      const monotone=answers.every((v,i)=>!v||answers.every((w,j)=>(i&j)!==i||w))
      if(monotone)rules.push(Object.freeze(answers))
    }
    libraries.set(dims,Object.freeze(rules))
  }
  return libraries.get(dims)
}
export function possibilities(m) {
  const dims=m.second?3:2, max=2**dims-1
  const replies=[...(m.replies||[])]
  // With a second cue, the original missing-sign question leaves that cue
  // unspecified. Do not silently code it as absent.
  if(!m.second && ['wait','clock'].includes(m.change)){
    replies.unshift({mask:2,doIt:m.change==='clock'})
  }
  const fits=rulesFor(dims).filter(rule=>replies.every(({mask,doIt})=>rule[mask]===Number(doIt)))
  return {fits,replies,max}
}
export function nextQuestion(m) {
  const {fits,replies,max}=possibilities(m)
  if(!fits.length)return {status:'conflict'}
  if(m.change==='other'&&!m.second)return {status:'another'}
  if(fits.length===1)return {status:'covered'}
  if((m.replies?.length||0)>=3)return {status:'pause'}
  // Maximize the number of disagreeing pairs this question separates.
  // A tie prefers a case with more signals already available.
  let best=null
  for(let i=max-1;i>0;i--){
    if(replies.some(r=>r.mask===i))continue
    const yes=fits.filter(h=>h[i]).length
    const score=yes*(fits.length-yes)
    if(score && (!best || score>best.score))best={mask:i,score}
  }
  return best?{status:'question',mask:best.mask}:{status:'pause'}
}
export function advice(m,mask) {
  const {fits,replies,max}=possibilities(m)
  if(!Number.isInteger(mask)||mask<0||mask>max)throw Error('Invalid set of signs.')
  const known=replies.find(r=>r.mask===mask)
  if(!fits.length)return {basis:'conflict'}
  if(m.change==='other'&&!m.second)return {basis:'another'}
  if(known)return {basis:'answer',doIt:known.doIt}
  if(mask===0||mask===max)return {basis:'limit'}
  if(fits.every(h=>h[mask]===fits[0][mask]))return {basis:'inferred',doIt:Boolean(fits[0][mask])}
  return {basis:'missing'}
}
export function situation(m,mask) {
  const s=[mask&2?'The usual time has passed.':'It’s earlier than usual.',
    mask&1?'The main sign is there.':'The main sign is missing.']
  if(m.second)s.push(mask&4?'The second sign is there.':'The second sign is missing.')
  return s.join(' ')
}
