// A private browser receives two actual calibration photos. All corner
// positions and scale responses are scripted. Nothing captures the photos.
import {spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=path=>readFileSync(path)
const hash=path=>createHash('sha256').update(read(path)).digest('hex')
const source='dist/BY FEEL.html'
const proof={
  scope:'Private macOS WebKit views. Two uncorrected OpenCV grid photos, scripted taps and size choices, two saved records tested on paper inputs and drawings. Close-up controls checked on the cover illustration. No human test.',
  sha256:hash(source), inputs:{},runs:{}
}
const inputs=read('research/boards.txt').toString().trim().split('\n').map(s=>s.split(/\s+/))
for(const name of ['left02.jpg','right04.jpg']){
  const [,size,id]=inputs.find(([n])=>n===name)
  const path='work/boards/'+name
  const data=read(path)
  assert.equal(data.length,Number(size))
  assert.equal(createHash('sha1').update('blob '+size+'\0').update(data).digest('hex'),id)
  proof.inputs[name]=hash(path)
}
const compiler=['-fobjc-arc','-Wno-deprecated-declarations','-framework','Cocoa','-framework','WebKit']
mkdirSync('work/ui',{recursive:true})
const exe='work/lineCamera'
const compiled=spawnSync('clang',[...compiler,'tests/engine.m','-o',exe],{encoding:'utf8',timeout:240000})
assert.equal(compiled.status,0,compiled.stderr?.slice(-280))
const screens='lineupload,linephoto,linepermit,linedepth,placeruler,linesave,linefile,linetry,linecompare,pairphotos,pairmarking,pairrule,pairborn,pairnames,pairpaper,pairwrites,pairreads,pairpaperend,linezoom,linefine,lineexact,linezoomend'
const env={...process.env,BOARD_PHOTOS:'1',SCREENS:screens,SHOTS:'none'}
for(const k of ['RUNTIME','SAMPLE','CARD','FORCE','COVER_ONLY','STARTER'])delete env[k]
for(const width of [320,390,1024]){
  const run=spawnSync(exe,[String(width)],{encoding:'utf8',timeout:45*60*1000,env})
  assert.equal(run.status,0,run.stdout.slice(-600))
  const rows=run.stdout.split('\n')
  const parse=k=>rows.filter(r=>r.startsWith(k+' ')).map(line=>JSON.parse(line.slice(line.indexOf('{'))))
  const checks=parse('TEST'),layouts=parse('LAYOUT')
  assert.equal(checks.map(c=>c.name).join(','),screens)
  assert.ok(checks.every(c=>c.pass&&c.errors.length===0))
  assert.equal(checks.length,layouts.length)
  assert.ok(layouts.every(x=>x.width===width&&x.headings===1&&!x.unnamed.length&&!x.small.length&&
    !x.errors.length&&!x.images.includes(0)))
  const row=Object.fromEntries(checks.filter(c=>c.result).map(c=>[c.name,c.result]))
  const m=row.linedepth
  assert.equal(m.rule,'start')
  assert.ok(m.low<=4000&&m.high>=4000&&Math.abs(m.mark-4000)<=120)
  assert.equal(Number(row.linetry.guide),Math.round(m.mark*2/300))
  assert.equal(Number(row.placeruler.ruler),Number((m.mark*20/25400).toFixed(1)))
  proof.runs[width]={screens:checks.map(c=>c.name),...row}
  console.log(width,checks.length,'steps. New guide at',row.linetry.guide+'%.')
}
assert.equal(proof.sha256,hash(source))
writeFileSync('reports/line-camera.json',JSON.stringify(proof,null,2)+'\n')
