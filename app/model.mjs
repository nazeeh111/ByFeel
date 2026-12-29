// A small, inspectable learner. Each hypothesis predicts an ordered three-way
// judgment for every available probe. -1 means too little spread, 1 too much.
export function bands(n) {
  if (!Number.isInteger(n) || n < 1 || n > 128) throw Error('Invalid number of probes')
  const h = []
  for (let left = 0; left <= n; left++) {
    for (let right = left; right <= n; right++) {
      h.push(Int8Array.from({length: n}, (_, i) => i < left ? -1 : i < right ? 0 : 1))
    }
  }
  return h
}

export const ordLoss = (p, y) => p[0] * (y+1) + p[1]*Math.abs(y) + p[2]*(1-y)
export const decide = p => p[0] > 0.5 ? -1 : p[2] > 0.5 ? 1 : 0

// Disagreement can be noisy. Updating never deletes an alternative altogether.
export function belief(h, replies = [], prior = null, slip = 0.12) {
  if (!h.length || !(slip>0 && slip<2/3)) throw Error('Bad model')
  const weights = Float64Array.from(h, (_, i) => prior ? prior[i] : 1)
  for (const {i, y} of replies) {
    if (!Number.isInteger(i) || i < 0 || i >= h[0].length || ![-1,0,1].includes(y)) throw Error('Bad reply')
    for (let k=0; k<h.length; k++) weights[k] *= h[k][i] === y ? 1-slip : slip/2
  }
  const sum = weights.reduce((a,b) => a+b, 0)
  if (!(sum>0 && isFinite(sum))) throw Error('Bad prior')
  for (let k=0; k<h.length; k++) weights[k] /= sum
  function distribution(i) {
    const p = [0,0,0]
    for (let k=0; k<h.length; k++) p[h[k][i]+1] += weights[k]
    return p
  }
  // Expected reduction in decision loss, not entropy of a camera feature.
  // Accumulate joint mass for each possible answer and eventual action.
  function choose(candidates, targets) {
    if (!targets.length) throw Error('No targets')
    let best = null
    const base = targets.map(i => distribution(i))
    const risk = base.reduce((s,p) => s+ordLoss(p,decide(p)),0)
    for (const i of candidates) {
      if (replies.some(r => r.i === i)) continue
      let future = 0
      for (let t=0; t<targets.length; t++) {
        const j = targets[t]
        const joint = new Float64Array(9)
        for (let k=0; k<h.length; k++) joint[(h[k][i]+1)*3+h[k][j]+1] += weights[k]
        for (let a=0;a<3;a++) {
          const p0 = joint[a*3]*(1-1.5*slip)+base[t][0]*slip/2
          const p1 = joint[a*3+1]*(1-1.5*slip)+base[t][1]*slip/2
          const p2 = joint[a*3+2]*(1-1.5*slip)+base[t][2]*slip/2
          future += Math.min(p1+2*p2,p0+p2,2*p0+p1)
        }
      }
      const gain = Math.max(0,(risk-future)/targets.length)
      if (!best || gain > best.gain+1e-10) best = {i,gain}
    }
    return best
  }
  return {distribution,choose}
}

export const validWidth = x => Number.isFinite(x) && x >= 10 && x <= 110
export const accepted = samples => samples.filter(s=>s.y===0)
export const inconsistent = samples => samples.some(a=>samples.some(b=>a.x<=b.x && a.y>b.y))
export function middle(xs) {
  if (!xs.length) return null
  const v=[...xs].sort((a,b)=>a-b)
  return (v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2
}

export function askSpread(samples) {
  if (!samples.every(s=>validWidth(s.x) && [-1,0,1].includes(s.y))) throw Error('Check the sample')
  if (inconsistent(samples)) return {status:'conflict'}
  if (!accepted(samples).length) return {status:'anchor'}
  if (samples.length >= 5) return {status:'enough'}
  const anchor=middle(accepted(samples).map(s=>s.x))
  // A uniform grid around the demonstration avoids asking for unreachable pours.
  const options=Array.from({length:9},(_,i)=>anchor+5*(i-4)).filter(validWidth)
  const values=Array.from(new Set([...options,...samples.map(s=>s.x)])).sort((a,b)=>a-b)
  const replies=samples.map(s=>({i:values.indexOf(s.x),y:s.y}))
  const model=belief(bands(values.length),replies)
  const indexes=options.map(x=>values.indexOf(x))
  const q=model.choose(indexes.filter(i=>!samples.some(s=>Math.abs(s.x-values[i])<3)),indexes)
  return !q || q.gain<.006 ? {status:'enough'} : {status:'ask',x:values[q.i],gain:q.gain}
}

export function widthPair(a,b) {
  if (![a,b].every(validWidth)) throw Error('Use two widths between 10 and 110 mm.')
  const x = (a+b)/2
  if (Math.abs(a-b)>Math.max(5,0.15*x)) throw Error('That drop looks uneven. Try a fresh drop on a level plate.')
  return {x,u:1+Math.abs(a-b)/2}
}

// Distinct 25 g trial portions. Never dose a whole bowl from an extrapolation.
// u is a user-visible guard for asymmetric drops, not a confidence interval.
export function planPortion(samples, trials) {
  const wanted=accepted(samples)
  if (!wanted.length || inconsistent(samples) || samples.some(s=>!validWidth(s.x) || ![-1,0,1].includes(s.y)))
    return {status:'ask'}
  if (trials.some(t=>!Number.isInteger(t.dose) || t.dose<0 || t.dose>10 || !validWidth(t.x) ||
    !Number.isFinite(t.u) || t.u<1)) throw Error('Invalid trial')
  // Prefer an actual accepted example. Never manufacture an intermediate target.
  const xs=wanted.map(s=>s.x)
  const center=middle(xs)
  const anchor=wanted.slice().sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center) || a.x-b.x)[0]
  const target=anchor.x, uncertainty=anchor.u ?? 1
  const result=(status,extra={})=>({status,target,...extra})
  if (!trials.length) return result('start',{dose:0})
  const sorted=[...trials].sort((a,b)=>a.dose-b.dose)
  for (const a of sorted) for (const b of sorted) {
    if (a.dose<=b.dose && a.x-a.u>b.x+b.u) return result('reverse')
  }
  const closest=sorted.slice().sort((a,b)=>Math.abs(a.x-target)+a.u-Math.abs(b.x-target)-b.u)[0]
  if (Math.abs(closest.x-target)+closest.u+uncertainty<=4) return result('check',{dose:closest.dose})
  if (sorted.length>=5) return result('pause')
  if (sorted[0].dose!==0) return result('start',{dose:0})
  const uncertain = sorted.find(t=>Math.abs(t.x-target)<=t.u+uncertainty)
  if (uncertain) return result('repeat',{dose:uncertain.dose})
  if (sorted[0].x>target) return result('thin')
  const hi=sorted.find(t=>t.x>target)
  const lo=hi ? sorted[sorted.indexOf(hi)-1] : sorted.at(-1)
  if (!hi) {
    if (lo.dose>=10) return result('limit')
    const first=sorted[0]
    if (lo.dose>=4 && lo.x-lo.u<=first.x+first.u) return result('flat')
    return result('probe',{dose:Math.min(10,lo.dose+2)})
  }
  if (hi.dose-lo.dose<2) return result('between',{lo:lo.dose,hi:hi.dose})
  const raw=lo.dose+(hi.dose-lo.dose)*(target-lo.x)/(hi.x-lo.x)
  const dose=Math.min(hi.dose-1,Math.max(lo.dose+1,Math.round(raw)))
  return result('interpolate',{dose,lo:lo.dose,hi:hi.dose})
}
