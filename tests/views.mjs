// Read the native engine's actual page measurements, not a second DOM model.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const widths=[320,390,768,1024,1440]
const source=readFileSync('tests/engine.m','utf8')
const expected=source.match(/SCREENS"\] \?: @"([^"]+)"/)[1].split(',')
assert.equal(expected.length,new Set(expected).size,'Duplicate screen names')
const digest=()=>createHash('sha256').update(readFileSync('dist/BY FEEL.html')).digest('hex')
const sha=digest()
const env={...process.env,SHOTS:process.env.SHOTS??'home,glass,line,blindline,matched,offtarget,learnexception,mylesson,demo,rehearsal,lesson,share,compare,swirl,correction,media,crop,spoon,choosecall,tellcalls,firstcall,bothcalls,rhythms,checkrhythm,buildways,paired,rounds,unaided,roundresult,momentdemo,readytest,ingap,readnow,closerask,midpoint,onehit,insidereview,returnstart,returnreview,returnsecond,replyboth,replydigits,twins,backbeat,passanswer,mirrored,mirrortest,markoptions,ownresult,pairbegin,pairdots,pairearly,pairreturn,pairlater,freshcheck,freshblind,freshrevise,boardstart,boardview,boardside,edgeopen,edgetap,edgeother,edgekeep,edgecheck,foldbegin,folddrawing,foldreveal,foldrepeat,foldproportion,linecheck,linedeep,lineshare,foldtest,foldready,foldone,foldfour,foldchange,foldretry,foldcopy'}
delete env.SCREENS
mkdirSync('work',{recursive:true})
const r=spawnSync('sh',['tests/run-views.sh',...widths],{env,encoding:'utf8',timeout:3*60*60*1000,maxBuffer:8e6})
writeFileSync('work/views.log',r.stdout+'\n'+r.stderr)
const runs={},covers={},failures=[]
let which=0
for(const row of r.stdout.split('\n')){
  let m=row.match(/^TEST (\d+) (.*)$/)
  if(m){
    which=Number(m[1])
    const test=JSON.parse(m[2])
    if(!test.pass||test.errors.length)failures.push({which,test})
    runs[which]??=[]
    runs[which].push({screen:test.name,...(test.result?{sample:test.result}:{})})
    continue
  }
  m=row.match(/^COVER (\d+) (\d+) (\d+)$/)
  if(m)covers[m[1]]={colored:Number(m[2]),checked:Number(m[3])}
  m=row.match(/^LAYOUT ([a-z]+) (.*)$/)
  if(m){
    const v=JSON.parse(m[2])
    const screen=runs[which].at(-1)
    if(m[1]!==screen.screen||v.headings!==1||!v.title||v.viewport!==which||v.width>which||
      v.images.includes(0)||v.small.length||v.unnamed.length||v.errors.length)
      failures.push({which,at:m[1],...v})
    Object.assign(screen,{heading:v.title,width:v.width,loadedImages:v.images.length})
  }
}
for(const w of widths){
  if(!covers[w]||covers[w].colored<.05*covers[w].checked)failures.push({width:w,cover:covers[w]})
  if(String(runs[w]?.map(x=>x.screen))!==String(expected)||runs[w].some(x=>!x.width))
    failures.push({width:w,completed:runs[w]?.length,expected:expected.length})
}
if(r.error)console.error(r.error)
assert.equal(sha,digest(),'The bundle changed during testing')
if(failures.length)console.error(failures.slice(0,12))
assert.equal(r.status,0,'Test engine failed. Check work/views.log')
assert.equal(failures.length,0,'A viewport or a journey failed')
const result={sha256:sha,engine:'macOS WebKit WebView, private offscreen view. No phone hardware.',
  data:'Licensed corn images. Test-entered answers, words, pointer positions and spoon widths.',
  checks:['All actions completed without a page error','One h1','No page overflow','Visible pictures decoded',
    'Visible buttons and form controls have text or a label','Visible buttons, selects and summaries at least 43 CSS px high'],
  limitations:['No assistive technology audit','Synthetic viewport widths, not physical devices',
    'Actual sample frames and JPEG encoding. MP4 hardware decoding not exercised by this test.'],
  screenChecks:expected.length*widths.length,covers,runs}
mkdirSync('reports',{recursive:true})
writeFileSync('reports/engine.json',JSON.stringify(result,null,2)+'\n')
console.log('Passed',result.screenChecks,'checks of screens and interactions at widths',widths)
