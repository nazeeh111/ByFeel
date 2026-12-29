import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {proposeLines} from '../app/find-line.mjs'
const splits=process.argv.includes('--development')?['train','validation']:['train','validation','test']
const get=r=>readFileSync('work/levels/'+r)
const avg=x=>x.length?x.reduce((s,a)=>s+a,0)/x.length:null
function median(x){
  const a=x.slice().sort((a,b)=>a-b)
  return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null
}
const refs=new Set(),results={}
for(const split of splits){
  const files=JSON.parse(get(split+'.json'))
  const rows=[],skip=[]
  for(const {id,skipped,image,w,h,top,bottom,center,truth} of files){
    if(skipped){skip.push({id,why:skipped});continue}
    if(refs.has(image)){skip.push({id,why:'duplicate'});continue}
    refs.add(image)
    const rgba=get(id+'.rgba')
    assert.equal(rgba.length,w*h*4)
    const run=dx=>{
      const x=center+dx*(bottom-top)
      return proposeLines(rgba,w,h,{top,bottom,xTop:x,xBottom:x})
    }
    const r=run(0),left=run(-.03),right=run(.03)
    rows.push({id,truth,half:.5,edge:r.edge,one:r.ranked[0]?.row??null,
      two:r.ranked.map(q=>q.row),manualChoice:r.offered.map(q=>q.row),salience:r.ranked.map(q=>q.score),
      firstOffer:r.offered[0]?.row??null,thirdsOrHalf:[1/3,.5],left:left.ranked[0]?.row??null,right:right.ranked[0]?.row??null})
  }
  function stats(k){
    // For a set of lines score whether the set contains a close proposal.
    // This upper bound assumes a person selects the closer proposal.
    const e=rows.flatMap(r=>{
      const a=[r[k]].flat().filter(Number.isFinite)
      return a.length?[Math.min(...a.map(x=>Math.abs(x-r.truth)))]:[]
    })
    return {n:e.length,mean:avg(e),median:median(e),within5:e.filter(x=>x<=.05).length,beyond10:e.filter(x=>x>.1).length}
  }
  const report=Object.fromEntries(['half','edge','one','thirdsOrHalf','two','firstOffer','manualChoice','left','right'].map(k=>[k,stats(k)]))
  results[split]={input:files.length,eligible:rows.length,skip,report,rows}
  console.log(split,rows.length,'eligible',skip.length,'skipped')
  console.table(Object.fromEntries(Object.entries(report).map(([k,s])=>[k,{...s,mean:s.mean?.toFixed(4),median:s.median?.toFixed(4)}])))
}
const digests=Object.fromEntries(['ellipse','line','line-fit','find-line'].map(n=>[n,createHash('sha256').update(readFileSync('app/'+n+'.mjs')).digest('hex')]))
const target=splits.includes('test')?'reports/lines.json':'work/levels/development.json'
mkdirSync('reports',{recursive:true})
writeFileSync(target,JSON.stringify({notes:'Mask-derived input marks. Errors as fractions of outline height. For a list, the closest proposal counts. No human made that choice. The final test is small and was not used to fit the model.',digests,results},null,2)+'\n')
