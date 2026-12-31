// macOS application acceptance. Feed only known public clips to the
// packaged file picker. No photos, accounts or browser state from the user.
import {sampleMovie} from '../examples/movie.mjs'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const digest=name=>createHash('sha256').update(readFileSync(name)).digest('hex')
const file='BY FEEL.html'
const hash=digest(file)
const run=(exe,args,opts={})=>{
  const result=spawnSync(exe,args,{timeout:25*60*1000,maxBuffer:4e6,encoding:'utf8',...opts})
  if(result.status!==0){
    console.error(result.error||result.stderr?.slice(-410)||result.status,result.stdout?.slice(-950))
    throw Error('Movie test did not finish cleanly')
  }
  return result.stdout
}
const sampleCorn=sampleMovie()
const probe='work/phone-compatible.mov'
const ffmpeg=process.env.FFMPEG||'ffmpeg'
mkdirSync('work/ui',{recursive:true})
if(!existsSync(probe)){
  run(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-n','-i',sampleCorn,'-an','-vf','fps=12,scale=240:138','-c:v','libx265','-tag:v','hvc1',
    '-preset','ultrafast','-crf','24','-x265-params','pools=none:frame-threads=1:log-level=error','-map_metadata','-1',probe])
}
const media=spawnSync(ffmpeg,['-hide_banner','-nostdin','-i',probe,'-t','0.1','-f','null','-'],{encoding:'utf8'})
assert.equal(media.status,0)
assert.match(media.stderr,/Video: hevc/i)
const engine='work/accept-video'
run('clang',['-fobjc-arc','-Wno-deprecated-declarations','-framework','Cocoa','-framework','WebKit','tests/engine.m','-o',engine])
const proof={sha256:hash,scope:'Private macOS WebKit view. Input via file control. Public recordings and a local transcode. Synthetic answers. No physical phone used.',cases:[]}
function exercise(sample,path,force,journey){
  console.log('Opening',sample)
  const screens=['upload','uploaded',...journey].join(',')
  const env={...process.env,RUNTIME:'1',SAMPLE:sample,SCREENS:screens,SHOTS:'none'}
  delete env.CARD
  if(force)env.FORCE='1'
  else delete env.FORCE
  const text=run(engine,['390'],{env,timeout:80*60*1000})
  writeFileSync('work/accept-'+sample+'.log',text)
  const checks=text.split('\n').filter(s=>s.startsWith('TEST 390 ')).map(s=>JSON.parse(s.substring(9)))
  assert.equal(checks.map(t=>t.name).join(','),screens)
  assert.ok(checks.every(t=>t.pass&&!t.errors.length))
  const input=checks[1].result
  assert.ok(input.picks>0&&input.duration>0&&!input.err&&!input.message)
  if(force)assert.equal(input.element,'CANVAS')
  const facts=text.split('\n').filter(s=>s.startsWith('LAYOUT ')).map(s=>JSON.parse(s.slice(s.indexOf('{'))))
  assert.equal(facts.length,checks.length)
  assert.ok(facts.every(x=>x.width===390&&x.headings===1&&!x.unnamed.length&&!x.errors.length))
  assert.equal(hash,digest(file),'The app changed during playback')
  const result={sample,source:path,sourceSHA256:digest(path),manualReader:force,checks}
  proof.cases.push(result)
  writeFileSync('work/accepted-'+sample+'.json',JSON.stringify(result,null,2)+'\n')
  console.log(sample,input.duration,'seconds,',input.picks,'suggestions,',input.scan)
}
const fourCheck=['clipfour','faststrip','fourallow','fourfrommovie','fourresume']
exercise('mp4',sampleCorn,false,[...fourCheck,'decision','pictures','kept'])
exercise('phone',probe,true,[
  ...fourCheck,'phonebegin','phonedots','phoneproof',
  'fastcrop','faststrip','trytiming','tryresume',
  'fastcrop','faststrip','tryinside','midpoint','quarter','tryback',
  'fastcrop','faststrip','fastask','oneturn','fastkeep','fastlesson','fasttest','fastclean'])
exercise('pour','work/pour.mp4',true,['soundcheck','pourframe','rim','levelmark','answerone','answertwo','markfirst','confirmed','glassdone'])
writeFileSync('reports/movies.json',JSON.stringify(proof,null,2)+'\n')
