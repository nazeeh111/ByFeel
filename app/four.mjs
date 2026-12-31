import {frame,checkedLesson,recipe} from './book.mjs'
import {clipLicense} from './credit.mjs'
import {contrastOrder} from './notice.mjs'

const fourFormat='by-feel/four-1'
export const fourSlots=[0,1,2,3]
export const sampleLetter=i=>'ABCD'[i]

export function fourText(s,max){
  if(typeof s!=='string'||s.length>max||!s.trim()||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s))
    throw Error('Check the words on the card. Use short descriptions on one line.')
  return s.trim()
}

export function readFour(v){
  const reject=()=>{throw Error('Check the four examples and their order. Nothing was saved.')}
  if(!v||v.format!==fourFormat||Object.keys(v).some(k=>
    !['format','task','sign','labels','pictures','target','ranks','credit','example','water'].includes(k))||
    !Array.isArray(v.labels)||v.labels.length!==4||!Array.isArray(v.ranks)||v.ranks.length!==4||
    !fourSlots.includes(v.target)||!Array.from(v.ranks).every(k=>fourSlots.includes(k))||
    v.credit!==undefined&&v.credit!==clipLicense||v.example!==undefined&&v.example!==true)reject()
  const levels=new Set(v.ranks)
  if(levels.size<2||levels.size!==Math.max(...v.ranks)+1)reject()
  const labels=Array.from(v.labels,s=>fourText(s,60))
  if(new Set(labels.map(x=>x.toLowerCase())).size!==4)throw Error('Give each example a different label.')
  const card={format:fourFormat,task:fourText(v.task,128),sign:fourText(v.sign,64),
    labels,target:v.target,ranks:Array.from(v.ranks)}
  if(v.water!==undefined){
    if(v.pictures!==undefined||v.example||v.credit||!Array.isArray(v.water)||v.water.length!==4||
      ![0,2,4,6].every(d=>v.water.includes(d))||!labels.every((label,i)=>label==='Cup '+sampleLetter(i)))reject()
    card.water=Array.from(v.water)
  }
  if(v.pictures!==undefined){
    if(!Array.isArray(v.pictures)||v.pictures.length!==4||new Set(v.pictures).size!==4)reject()
    card.pictures=Array.from(v.pictures,p=>{
      if(typeof p!=='string'||p.length>72000)reject()
      return frame(p)
    })
  }
  if(v.credit)card.credit=clipLicense
  if(v.example)card.example=true
  return card
}

// The card contains only the four reviewed items and the maker's input.
// No source ID, neighboring frames, time, name, or learner choices.
export function makeFour({task,sign,labels,pictures,target,ranks,credited,example,water}){
  return readFour({format:fourFormat,task,sign,labels,pictures,target,ranks,water,
    ...(credited?{credit:clipLicense}:{}),...(example?{example:true}:{})})
}

export function fourFromText(text){
  if(typeof text!=='string'||text.length>350000||!text.trimStart().startsWith('{'))return null
  const v=JSON.parse(text)
  return v?.format===fourFormat?readFour(v):null
}

export function fourCups(order){
  return makeFour({task:recipe,sign:'Pull on the spoon',
    labels:fourSlots.map(i=>'Cup '+sampleLetter(i)),water:order.map(i=>2*i),target:0,ranks:fourSlots})
}

// Only a cup the maker separately marked "just right" can seed a lesson.
// A ranking gives the order on one named sign. It cannot imply approval.
export function cupLesson(input,reading,{by='',words='',sense='touch'}={}){
  const card=readFour(input)
  if(!card.water||reading?.y!==0)throw Error('Use a cup the maker actually accepts.')
  const i=card.target,dose=card.water[i]
  const nearest=fourSlots.filter(j=>card.ranks[j]!==card.ranks[i]).sort((a,b)=>
    Math.abs(card.water[a]-dose)-Math.abs(card.water[b]-dose)||a-b)[0]
  const other=card.water[nearest]
  const more=card.ranks[i]>card.ranks[nearest]
  const relation=`The maker ranked “${card.sign}” higher with ${more?dose:other} g of water than with ${more?other:dose} g. Both cups started with 25 g of plain yogurt.`
  const cue=words.trim()||'Compare “'+card.sign+'” with the example the maker kept.'
  return checkedLesson({
    title:'Yogurt sauce',by,kind:'yogurt',instruction:card.task,example:false,
    samples:[{a:reading.a,b:reading.b,y:0}],
    moments:[{at:null,near:null,reason:'manual',sense,cue,
      action:`Pause and check the spoonful. The maker accepted ${dose} g of added water in 25 g of this yogurt after ten gentle stirs.`,
      early:'',late:'',change:'unknown',stills:[],
      adapt:relation+' In another kitchen, test a small portion. Check the maker’s sign even if the width matches.'}]
  })
}

export function sampleFour(replay){
  // Scripted for the masked spoon demonstration. The speaker is fictional.
  return makeFour({task:'Turn the scoop back into the corn.',sign:'Weight on the spoon',
    labels:['Kernels fill the view','The scoop comes up','Kernels still on the spoon','A glint of bare metal'],
    pictures:[1,4,9,10].map(i=>replay.images[i]),target:2,ranks:[0,3,2,1],credited:true,example:true})
}

export function fourRanks(groups){
  if(!Array.isArray(groups)||groups.some(g=>!Array.isArray(g)||!g.length)||
    groups.flat().length!==4||!fourSlots.every(i=>groups.flat().includes(i)))
    throw Error('Place each example once. You can group ties.')
  return fourSlots.map(i=>groups.length-1-groups.findIndex(g=>g.includes(i)))
}
export function fourPairs(card,ranks){
  const order=contrastOrder([card.ranks,ranks],card.target)
  const first=order[0],trap=first&&order.find(q=>q.same!==first.same)
  return {first,trap,second:order[1],probe:trap||order[1]}
}

// Pick the marked moment and three different views. Thumbnail values come
// from the crop already approved for this replay. Discount a global shift
// in brightness. This is a way to browse, never a readiness detector.
export function distinctFour(images,mark,features=null){
  if(!Array.isArray(images)||images.length!==12||!Number.isInteger(mark)||mark<0||mark>=12)
    throw Error('Choose a twelve-picture replay.')
  if(features!==null&&(!Array.isArray(features)||features.length!==12||!features[0]?.length||
    features.some(v=>v.length!==features[0].length||!Array.from(v).every(Number.isFinite))))
    throw Error('Check each thumbnail.')
  const indices=images.map((_,i)=>i)
  function distance(i,j){
    if(!features)return 0
    const a=features[i],b=features[j],n=a.length
    let shift=0,total=0
    for(let p=0;p<n;p++)shift+=a[p]-b[p]
    shift/=n
    for(let p=0;p<n;p++)total+=Math.min(55,Math.abs(a[p]-b[p]-shift))
    return Math.round(total/n*8)
  }
  const gaps=indices.map(i=>indices.map(j=>j>i?distance(i,j):0))
  let winner=null
  for(let a=0;a<10;a++)for(let b=a+1;b<11;b++)for(let c=b+1;c<12;c++){
    const selection=[a,b,c,mark].sort((i,j)=>i-j)
    if(new Set(selection.map(i=>images[i])).size!==4)continue
    const space=Math.min(...selection.slice(1).map((v,i)=>v-selection[i]))
    const differences=selection.flatMap((x,k)=>selection.slice(k+1).map(y=>gaps[x][y]))
    const score=[Math.min(...differences),space,differences.reduce((s,x)=>s+x,0),selection[3]-selection[0]]
    const k=winner?score.findIndex((x,i)=>x!==winner.score[i]):-1
    if(!winner||k>=0&&score[k]>winner.score[k])winner={selection,score}
  }
  return winner?.selection??null
}

export async function fourThumbnails(images){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  canvas.width=24;canvas.height=20
  const rows=[]
  for(const src of images){
    const image=new Image()
    image.src=src
    await image.decode()
    ctx.drawImage(image,0,0,24,20)
    const data=ctx.getImageData(0,0,24,20).data
    rows.push(Array.from({length:480},(_,p)=>
      .299*data[p*4]+.587*data[p*4+1]+.114*data[p*4+2]))
  }
  return rows
}
