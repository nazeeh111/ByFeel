// One mark fits several laws. Use virtual glass changes to separate them.
// Store millimetres. Volume is in mL. Only round vessels with straight walls,
// a flat inside bottom and an optional linear taper have this geometry.
export const pourGoals=Object.freeze({
  balance:['Keep the same mix','Use the same amount of water for each part already in the glass.'],
  added:['Add the same amount','Pour the same volume of water, even if the level rises less.'],
  layer:['Raise it by the same depth','Measure from the starting line, even in a wider glass.'],
  gap:['Leave the same gap','Keep the same distance below the rim.'],
  fraction:['Fill to the same fraction of the height','Keep the line in the same relative place on the side.'],
  total:['Make the same total amount','Count the first liquid as part of the finished volume.']
})
export const limeGlass=Object.freeze({h:100,b:62,t:70,start:20,stop:60})
const withinGlass=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
export const limitLine=g=>g.h-Math.max(6,Math.ceil(g.h*.06))
export function checkedGlass(g,marked=false) {
  const keys=marked?['h','b','t','start','stop','ml']:['h','b','t','start','ml']
  if(!g||typeof g!=='object'||Array.isArray(g)||Object.keys(g).some(k=>!keys.includes(k)))throw Error('Check the glass measurements.')
  const {h,b,t,start,stop,ml}=g
  if(!withinGlass(h,45,225)||!withinGlass(b,28,145)||!withinGlass(t,28,145)||b/t<.55||b/t>1.6)
    throw Error('Use a simple round glass 4.5–22.5 cm tall and 2.8–14.5 cm across. Avoid steep or curved sides.')
  if(!withinGlass(start,0,limitLine(g)-5))throw Error('Check the starting level. Leave room to add water.')
  if(marked&&!withinGlass(stop,start+5,limitLine(g)))throw Error('Choose a stop at least 0.5 cm above the start, leaving room at the rim.')
  if(ml!==undefined&&!withinGlass(ml,15,3500))throw Error('Check the measured capacity in millilitres.')
  return {h,b,t,start,...(ml===undefined?{}:{ml}),...(marked?{stop}:{})}
}

export function rawCapacity(g,y=g.h) {
  const d=g.b+(g.t-g.b)*y/g.h
  return Math.PI*y*(g.b*g.b+g.b*d+d*d)/12000
}
export function glassVolume(g,y) {
  return rawCapacity(g,y)*(g.ml===undefined?1:g.ml/rawCapacity(g))
}
function heightAt(g,v) {
  if(v<0||v>glassVolume(g,g.h)+1e-6)return null
  let lo=0,hi=g.h
  for(let i=0;i<21;i++){
    const m=(lo+hi)/2
    if(glassVolume(g,m)<v)lo=m
    else hi=m
  }
  return (lo+hi)/2
}
export const availableGoals=g=>g.start>=5?Object.keys(pourGoals):['added','layer','gap','fraction']
export function lineFor(a,g,rule){
  const start=glassVolume(a,a.start),end=glassVolume(a,a.stop),base=glassVolume(g,g.start)
  const y=rule==='balance'?start>0&&base>0?heightAt(g,end*base/start):null:
    rule==='added'?heightAt(g,base+end-start):
    rule==='layer'?g.start+a.stop-a.start:
    rule==='gap'?g.h-(a.h-a.stop):
    rule==='fraction'?a.stop*g.h/a.h:
    rule==='total'?heightAt(g,end):null
  // An overshoot is not an instruction to fill to the brim. Never clip.
  return y!==null&&y>=g.start+5-.001&&y<=limitLine(g)+.001?y:null
}
export const lineTolerance=(g,band=4)=>Math.max(3,band*g.h/100)
export function fittingGoals(a,answers=[],band=4) {
  return availableGoals(a).filter(rule=>answers.every(q=>{
    const y=lineFor(a,q,rule)
    return y!==null&&Math.abs(y-q.stop)<=lineTolerance(q,band)
  }))
}
export function examineMark(source,rule,answer,band=4){
  const prediction=lineFor(source,answer,rule)
  if(prediction===null)return {fits:false,prediction}
  const difference=Math.abs(answer.stop-prediction)
  return {fits:difference<=lineTolerance(answer,band),difference,prediction}
}
export function checkedPour(obj){
  const invalid=()=>{throw Error('Check the glass lesson and its answers.')}
  if(!obj||Object.keys(obj).some(k=>!['source','answers','confirmed','unresolved','band','preview','check'].includes(k)))invalid()
  const source=checkedGlass(obj.source,true)
  if(!Array.isArray(obj.answers)||obj.answers.length>2)invalid()
  const answers=obj.answers.map(q=>checkedGlass(q,true))
  if(obj.band!==undefined&&![4,6,8].includes(obj.band))invalid()
  if(obj.confirmed!==undefined&&!fittingGoals(source,answers,obj.band).includes(obj.confirmed))invalid()
  if(obj.unresolved!==undefined&&(obj.unresolved!==true||obj.confirmed!==undefined))invalid()
  const preview=obj.preview!==undefined?checkedGlass(obj.preview):null
  if(preview&&(!obj.confirmed||lineFor(source,preview,obj.confirmed)===null))invalid()
  let check
  if(obj.check!==undefined){
    if(!obj.check||Array.isArray(obj.check)||Object.keys(obj.check).length!==2||
      !Object.hasOwn(obj.check,'rule')||!Object.hasOwn(obj.check,'answer')||!answers.length)invalid()
    const rule=obj.check.rule,answer=checkedGlass(obj.check.answer,true)
    if(!fittingGoals(source,answers,obj.band).includes(rule)||answer.ml!==undefined||
      [source,...answers].some(g=>glassDistance(g,answer)<=.28))invalid()
    const mark=examineMark(source,rule,answer)
    if(mark.prediction===null)invalid()
    if(obj.confirmed){
      if(rule!==obj.confirmed||!mark.fits||!preview||
        ['h','t','b','start','ml'].some(k=>preview[k]!==answer[k]))invalid()
    }else if(!obj.unresolved)invalid()
    check={rule,answer}
  }
  return {source,answers,...(check?{check}:{}),...(preview?{preview}:{}),...(obj.band?{band:obj.band}:{}),...(obj.confirmed?{confirmed:obj.confirmed}:{}),...(obj.unresolved?{unresolved:true}:{})}
}

export function glassDistance(g,q){
  return Math.hypot(Math.log(g.h/q.h),Math.log(g.t/q.t),Math.log(g.b/q.b),2*(g.start/g.h-q.start/q.h))
}
export function glassPool(a){
  const rivals=availableGoals(a)
  const options=[],keys=new Set()
  for(const size of [.74,.88,1.14,1.32,1.54]){
    for(const width of [.78,.92,1.12,1.34]){
      for(const taper of [.82,1,1.12]){
        for(const proportion of (a.start>=5?[.10,.16,.23,.32]:[0])){
          const h=Math.round(a.h*size),t=Math.round(a.t*width)
          const g={h,b:Math.round(t*taper),t,start:Math.round(h*proportion)}
          if(h<45||h>225||Math.min(g.b,t)<28||Math.max(g.b,t)>145||g.start>limitLine(g)-5)continue
          const key=[h,t,g.b,g.start].join('/')
          if(keys.has(key))continue
          keys.add(key)
          const levels=Object.fromEntries(rivals.map(r=>[r,lineFor(a,g,r)]))
          options.push({g,levels})
        }
      }
    }
  }
  return options
}
export function glassCandidates(a,answers=[],live=fittingGoals(a,answers),pool=glassPool(a)){
  if(!live.length||answers.length>=2)return []
  const rivals=availableGoals(a),options=[]
  for(const {g,levels} of pool){
    if(answers.some(q=>glassDistance(g,q)<.28)||live.some(r=>levels[r]===null))continue
    let score=0,min=1
    // Prefer separating every still viable pair by more than twice
    // the tap allowance. With one survivor, challenge it against the
    // eliminated alternatives in a different geometry.
    for(let i=0;i<live.length;i++){
      const r=live[i]
      const rest=live.length===1?rivals.filter(v=>r!==v):live.slice(i+1)
      for(const other of rest){
        const gap=levels[other]===null?0:Math.abs(levels[other]-levels[r])/(2*lineTolerance(g))
        score+=Math.min(gap,1)+.12*Math.min(gap,2.5)
        min=Math.min(min,gap)
      }
    }
    // Small preference for ordinary differences and simple silhouettes.
    score+=.28*min-.04*glassDistance(a,g)-(g.b===g.t?0:.018)
    options.push({g,score,levels})
  }
  return options.sort((l,r)=>r.score-l.score)
}
export function nextGlass(a,answers=[]){
  return glassCandidates(a,answers)[0]?.g??null
}

export function transferLine(lesson,glass){
  const {source,answers,confirmed,unresolved,band}=checkedPour(lesson),g=checkedGlass(glass)
  if(unresolved)return {status:'open',predictions:[]}
  const fits=confirmed?[confirmed]:fittingGoals(source,answers,band)
  const predictions=fits.map(rule=>({rule,y:lineFor(source,g,rule)}))
  const result=status=>({status,predictions})
  if(!fits.length)return result('conflict')
  if(predictions.some(p=>p.y===null))return result('outside')
  const lo=Math.min(...predictions.map(p=>p.y)),hi=Math.max(...predictions.map(p=>p.y))
  if(hi-lo>lineTolerance(g))return result('apart')
  const y=(lo+hi)/2
  return {...result(confirmed?'confirmed':fits.length>1?'agree':'suggested'),lo,hi,y,
    ml:glassVolume(g,y)-glassVolume(g,g.start)}
}
