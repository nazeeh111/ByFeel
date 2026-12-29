// Inert HTML DOM test of the offline file. This supplements the real browser
// suite. Only the missing host APIs below are approximated. No network access.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {spawnSync} from 'node:child_process'
import {parseHTML} from '../work/linkedom.mjs'

const html=readFileSync('dist/BY FEEL.html','utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'"))
assert.doesNotMatch(html,/\b(?:href|src)=["']https?:/)
assert.ok(html.includes("connect-src 'none'"))
const checks=[]
function pass(s){console.log('ok',s);checks.push(s)}
pass('bundle script digest and local resource policy')
const bytes=new Map(),downloads=[]
const storage={getItem:k=>bytes.get(k)??null,setItem:(k,v)=>bytes.set(k,v),removeItem:k=>bytes.delete(k)}
const clip=readFileSync('work/media/technique_error_1.mp4')
function ff(args){
  const p=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-nostdin','-i','work/media/technique_error_1.mp4','-an',...args,'pipe:1'],{maxBuffer:16000000})
  if(p.status!==0)throw Error(String(p.stderr||p.error))
  return p.stdout
}
const pixels=ff(['-vf','fps=7,scale=64:40:flags=area','-pix_fmt','rgba','-f','rawvideo'])
const jpeg=ff(['-vf','scale=560:-2','-frames:v','1','-f','image2pipe','-vcodec','mjpeg','-flags','+bitexact'])
assert.ok(pixels.length>=34*64*40*4)
mkdirSync('work/ui',{recursive:true})
const local=new Map()
let frameAt=0,created=0,doc
const testURL={createObjectURL:v=>{const name='blob:local/'+(++created);local.set(name,v);return name},revokeObjectURL:v=>local.delete(v)}
function start(input=html){
  const {document:d}=parseHTML(input)
  assert.equal(d.querySelector('script:last-of-type').textContent,script)
  assert.ok(d.querySelector('meta[http-equiv]').getAttribute('content').includes("script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'"))
  doc=d
  Object.defineProperty(d,'currentScript',{value:d.querySelector('script:last-of-type')})
  const select=d.createElement('select').constructor.prototype
  if(!Object.getOwnPropertyDescriptor(select,'value')?.set)Object.defineProperty(select,'value',{configurable:true,get(){const o=this.querySelector('[selected]')||this.querySelector('option');return o?.getAttribute('value')??o?.textContent},set(v){for(const o of this.querySelectorAll('option')){if((o.getAttribute('value')??o.textContent)===v)o.setAttribute('selected','');else o.removeAttribute('selected')}}})
  const create=d.createElement.bind(d)
  function host(el){
    if(el.tagName==='VIDEO'&&!el.mocked){
      Object.defineProperties(el,{
        mocked:{value:true},readyState:{value:4},videoWidth:{value:3200},videoHeight:{value:360},duration:{value:5},
        src:{set(v){this.loc=v;queueMicrotask(()=>this.onloadedmetadata?.())},get(){return this.loc}},
        currentTime:{set(v){this.t=v;queueMicrotask(()=>{this.ontimeupdate?.();this.dispatchEvent(new d.defaultView.Event('seeked'))})},get(){return this.t||0}}
      })
      el.load=el.pause=()=>{}
      el.play=()=>Promise.resolve()
    }
    if(el.tagName==='CANVAS'){
      el.getContext=()=>({drawImage:v=>{frameAt=Math.min(34,Math.floor(v.currentTime*7))},getImageData:()=>({data:pixels.subarray(frameAt*10240,(frameAt+1)*10240)})})
      el.toDataURL=()=>('data:image/jpeg;base64,'+jpeg.toString('base64'))
    }
    if(el.tagName==='INPUT' && el.type==='file' && !el.files) el.files=[]
    if(el.tagName==='A')el.click=()=>downloads.push(local.get(el.href))
    return el
  }
  d.createElement=tag=>host(create(tag))
  const query=d.querySelector.bind(d)
  d.querySelector=s=>{const found=query(s);return found?host(found):null}
  const proto=Object.getPrototypeOf(d.createElement('form'))
  if(!('elements' in proto))Object.defineProperty(proto,'elements',{get(){
    return Object.fromEntries([...this.querySelectorAll('[name]')].filter(el=>el.type!=='radio'||el.checked).map(el=>[el.getAttribute('name'),el]))
  }})
  const dialog=d.querySelector('dialog')
  const dialogQuery=dialog.querySelector.bind(dialog)
  dialog.querySelector=s=>{const found=dialogQuery(s);return found?host(found):null}
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new d.defaultView.Event('close'))}
  class Image {naturalWidth=320;naturalHeight=184;decode(){return Promise.resolve()}}
  const window={document:d,addEventListener(){},scrollTo(){},print(){}}
  class FormData {constructor(el){this.el=el}get(key){return this.el.elements[key]?.value??''}}
  runInNewContext(script,{window,Image,Event:d.defaultView.Event,document:d,crypto,structuredClone,console,localStorage:storage,atob,btoa,Blob,TextEncoder,TextDecoder,URL:testURL,FormData,DOMException,AbortController,
    setInterval,clearInterval,setTimeout:(f,t)=>{const id=setTimeout(f,t);id.unref();return id},clearTimeout})
}
function one(s){
  const el=doc.querySelector(s)
  assert.ok(el,'Missing '+s+' in '+doc.querySelector('main').textContent.slice(0,380))
  return el
}
const go=k=>one('[data-go="'+k+'"]').onclick()
const act=k=>one('[data-act="'+k+'"]').onclick()
const set=(k,v)=>{
  const el=one('[name="'+k+'"]')
  if(el.type==='radio'){one('[name="'+k+'"][value="'+v+'"]').checked=true;return}
  if(el.tagName==='SELECT'){
    for(const o of el.querySelectorAll('option')){
      if(o.value===v)o.setAttribute('selected','')
      else o.removeAttribute('selected')
    }
  }else el.value=v
  if(el.onchange)el.onchange({target:el})
}
const submit=sel=>{const el=one(sel);if(sel==='#setup'&&!el.elements.kind.value)set('kind','open');if(sel==='#reflection')one('[name=result][value=different]').checked=true;return el.onsubmit({preventDefault(){},target:el})}
const view=()=>one('main').textContent.replace(/\s+/g,' ')
const expect=s=>assert.ok(view().includes(s),'Expected '+s+' in '+view().slice(0,660))
const tick=()=>new Promise(r=>setImmediate(r))
start()
expect('What do you notice?')
writeFileSync('work/ui/home.html',doc.toString().replace(/<script>[\s\S]*?<\/script>/g,''))
act('compare');act('who1')
expect('54 mm')
one('#scenario').onchange({target:{value:'2'}})
act('who0');expect('too loose')
act('open');act('adapt')
for(const x of [28,44,36]){
  act('measure')
  set('a',String(x));set('b',String(x))
  submit('#gauge')
}
expect('Check the maker’s sign at 1 g')
act('exit')
pass('comparison, changing ingredients and a three-portion check')
go('home');act('realLesson')
expect('Watch the bowl of the spoon')
assert.equal(one('.filmStrip img').getAttribute('src').slice(0,23),'data:image/jpeg;base64,')
act('jump');act('slow');act('slow')
act('share')
one('#dialog [data-act=download]').onclick()
const extract=JSON.parse(await downloads.at(-1).text())
assert.equal(extract.lesson.moments[0].replay,undefined)
assert.equal(extract.lesson.moments[0].stills.length,0)
act('share')
one('#withReplay').checked=true
one('#dialog [data-act=playable]').onclick()
const movie=await downloads.at(-1).text()
assert.ok(!movie.includes('id="kitchenExample"'))
assert.ok(!movie.includes(clip.toString('base64').slice(0,300)))
start(movie)
expect('Watch the bowl of the spoon')
const slider=one('.filmScrub input')
slider.value=0
slider.oninput()
expect('before')
act('sync0');one('#close').onclick()
start()
act('tryClip');await tick()
expect('Worth a second look')
go('home');act('ok')
pass('real footage example, consent defaults, cropped replay handoff without source video and clip analysis')
go('practice');act('recall');one('[data-id=fold]').onclick()
assert.doesNotMatch(view(),/ribbon|crease|36 mm/)
act('return');set('noticed','Private note');act('reveal')
expect('crease');submit('#reflection');expect('Practice note saved');act('exit')
expect('Private note')
act('share');one('#dialog [data-act=download]').onclick()
assert.doesNotMatch(await downloads.at(-1).text(),/Private note|Mira/)
pass('cue concealment, private note and withheld attribution')
go('capture')
set('kind','yogurt');set('by','Tester')
submit('#setup');set('cue','The trail holds');set('action','Pause')
await submit('#describe');act('test')
set('a','34');set('b','34');set('y','0');submit('#gauge')
expect('spoonful near')
act('finish');act('save');act('edit')
set('cue','The curved trail stays.');submit('#edit');act('save')
start()
one('.entry').onclick();expect('The curved trail stays.')
act('start');act('start');act('reveal');expect('Pause')
act('next');act('exit');act('delete');act('ok')
expect('Your notebook is empty')
pass('memory capture, sample question, editing, reload, guided practice and deletion')
go('capture');set('title','Mixing corn');set('instruction','Mix gently.');set('by','Private Maker')
one('#clip').files=[new Blob([clip],{type:'video/mp4'})]
one('#clip').onchange();one('#consent').checked=true
submit('#setup')
await tick()
expect('Worth a second look')
const picks=[...doc.querySelectorAll('[data-pick]')]
assert.ok(picks.length>0)
picks.at(-1).onclick()
await tick()
act('mark')
set('sense','sight');set('cue','The kernels turn together.');set('action','Lift the spoon.')
one('[name=pictures]').checked=true
await submit('#describe')
expect('Review your lesson')
act('finish');act('save')
assert.equal(doc.querySelectorAll('main .frames img').length,2)
act('share');one('#dialog [data-act=download]').onclick()
assert.doesNotMatch(await downloads.at(-1).text(),/data:image|Private Maker|blob:/)
act('share')
one('#withName').checked=true;one('#withImages').checked=true
one('#dialog [data-act=download]').onclick()
const full=downloads.at(-1)
assert.match(await full.text(),/Private Maker/)
act('share');one('#dialog [data-act=playable]').onclick()
const shared=await downloads.at(-1).text()
assert.doesNotMatch(shared,/Private Maker|Private note|blob:local/)
assert.ok(!shared.includes(jpeg.toString('base64')))
assert.ok(!Array.from(local.values()).some(v=>v.type==='video/mp4'))
pass('decoded research pixels through capture, two JPEG slots via a canvas stand-in, selective download')
bytes.clear();start();go('open')
await one('#import').onchange({target:{files:[full]}})
expect('The kernels turn together.')
act('save');start();one('.entry').onclick()
expect('Private Maker')
go('privacy');act('erase');act('ok')
assert.equal(bytes.size,0)
start();expect('Your notebook is empty')
go('open')
await one('#import').onchange({target:{files:[new Blob(['{"format":"by-feel/2"}'])]}})
expect('different format')
pass('fresh notebook import, storage readback, deletion and unsupported format')
const altered=shared.replace('<body>','<body><script>throw new Error("Never execute this page")</script>')
await one('#import').onchange({target:{files:[new Blob([altered],{type:'text/html'})]}})
expect('The kernels turn together.')
assert.equal(bytes.size,0)
act('share')
one('#dialog [data-act=paper]').onclick()
const card=await downloads.at(-1).text()
assert.match(card,/The kernels turn together\./)
assert.doesNotMatch(card,/<script|Private Maker|blob:local|id="fromMaker"/)
assert.ok(!card.includes(jpeg.toString('base64')))
pass('read inert data only from playable HTML, then save a script-free kitchen card')
start(shared)
expect('The kernels turn together.')
expect('Erasing the notebook leaves the file you opened intact.')
assert.doesNotMatch(view(),/Private Maker/)
assert.equal(bytes.size,0)
act('share');one('#dialog [data-act=playable]').onclick()
start(await downloads.at(-1).text())
expect('The kernels turn together.')
assert.equal(bytes.size,0)
pass('standalone re-sharing with the same CSP, no notebook, raw clip, selected frame or attribution leakage')
start(readFileSync('dist/Mira’s dip.html','utf8'))
expect('The ribbon folds')
act('move1');expect('Try the maker’s move')
act('points')
const key=key=>one('svg.motionPad').onkeydown({key,preventDefault(){}})
for(const k of ['Enter','ArrowRight','ArrowRight','Enter','ArrowUp','ArrowUp','Enter'])key(k)
assert.equal(one('[data-act=acceptMove]').disabled,false)
act('acceptMove')
expect('Attempt 1')
act('blind')
expect('Work from memory')
act('exit')
expect('the outside')
pass('playable example, movement comparison, keyboard path entry, hiding the guide')
start()
act('swirl');act('out')
expect('Both swirls')
act('exit');go('move')
act('points')
for(const k of ['Enter','ArrowLeft','ArrowLeft','Enter','ArrowDown','ArrowDown','Enter'])key(k)
act('acceptMove')
set('title','One spoon turn')
set('action','Lift at the edge.')
set('cue','A dark line <script>private</script> & a line of “milk”.')
submit('#nameMove')
act('save')
act('interview0')
const inDialog=k=>one('#dialog [data-act="'+k+'"]').onclick()
inDialog('no');inDialog('yes');inDialog('done')
act('save')
act('signs0')
const early=one('#dialog [value="1"]')
early.checked=true;early.onchange()
assert.match(one('#reply').textContent,/make the move now/)
one('#close').onclick()
act('share');assert.ok(!one('#withMoves').hasAttribute('checked')); one('#withMoves').checked=true;inDialog('playable')
const movementPage=await downloads.at(-1).text()
assert.doesNotMatch(movementPage,/<script>private/)
bytes.clear();start(movementPage)
expect('One spoon turn');expect('Lift at the edge.')
assert.equal(doc.querySelectorAll('main script').length,0)
act('share')
one('#withMoves').checked=false
inDialog('download')
assert.equal(JSON.parse(await downloads.at(-1).text()).lesson.moments[0].moves,undefined)
pass('teaching a stroke, asking contrasts, escaping lesson content and withholding movement data')
start()
go('capture');set('title','Moving bowl');set('instruction','Fold once.')
one('#clip').files=[new Blob([clip],{type:'video/mp4'})];one('#clip').onchange()
one('#consent').checked=true;submit('#setup');await tick()
;[...doc.querySelectorAll('[data-pick]')].at(-1).onclick();await tick()
act('mark');act('point');await tick()
for(const answer of ['yes','no','yes','no','yes']){inDialog(answer);await tick()}
one('#agreePair').checked=true;inDialog('use')
await submit('#describe');expect('Review your lesson')
act('finish');act('share')
one('#withImages').checked=true;inDialog('download')
const moment=JSON.parse(await downloads.at(-1).text()).lesson.moments[0]
assert.equal(moment.stills.length,2)
assert.equal(moment.judged,true)
assert.ok(moment.at-moment.near<=.25)
pass('five recognition answers retain an ordered before/ready pair without typing a cue')
start(readFileSync('dist/One spoon.html','utf8'))
expect('When would you make the move?')
assert.doesNotMatch(view(),/small folds|middle\. I want/)
act('myCall')
for(let i=0;i<5;i++)act('actCall')
expect('One last picture')
act('actCall');expect('Here’s where the answers split')
assert.equal(one('.callMarks div:last-child strong').textContent,'By now')
act('seeCallLesson');act('share')
assert.ok(one('#withCalls').disabled)
one('#withReplay').checked=true;one('#withReplay').onchange()
assert.equal(one('#withCalls').disabled,false)
assert.doesNotMatch(one('#jsonView').textContent,/one full fold/)
one('#withCalls').checked=true;one('#withCalls').onchange()
inDialog('playable')
const duet=await downloads.at(-1).text()
start(duet);act('answers');expect('one full fold')
assert.equal(doc.querySelectorAll('.callMarks strong').length,2)
act('seeCallLesson');act('share');one('#withReplay').checked=true;inDialog('download')
assert.doesNotMatch(await downloads.at(-1).text(),/one full fold/)
pass('two independently scripted decisions, a fresh learner and re-sharing with permission reset')
start(readFileSync('dist/Two rhythms.html','utf8'))
expect('Watch the pace');expect('67–69%')
act('memoryPair');act('firstWay')
assert.doesNotMatch(view(),/linger in the center|Take your time at the rim/)
act('exitPair');act('share');inDialog('download')
assert.doesNotMatch(await downloads.at(-1).text(),/"moves"|"points"/)
pass('two repeated versions of one stroke, hidden guide and no movement export by default')
start()
act('realLesson');act('share')
one('#withReplay').checked=true
inDialog('lock')
const localPhrase='test input only '+crypto.randomUUID()
one('[name=secret]').value=localPhrase
one('[name=repeat]').value='x'
await submit('#makeLock')
assert.match(one('#makeLock .error').textContent,/differ/)
one('[name=repeat]').value=localPhrase
await submit('#makeLock')
const packageBytes=downloads.at(-1)
const locked=await packageBytes.text()
assert.ok(locked.startsWith('BY FEEL private lesson 1'))
assert.ok(!locked.includes(localPhrase))
const priorStorage=new Map(bytes)
start();go('open')
await one('#import').onchange({target:{files:[packageBytes]}})
one('[name=secret]').value=localPhrase+' wrong'
await submit('#readLock')
assert.match(view(),/Nothing was saved/)
assert.deepEqual(bytes,priorStorage)
one('[name=secret]').value=localPhrase
await submit('#readLock')
expect('Unlocked preview');expect('Watch the bowl of the spoon')
assert.ok(one('.filmStrip img'))
assert.ok(!doc.querySelector('main .frames img'))
act('save');assert.deepEqual(bytes,priorStorage)
inDialog('cancel');assert.deepEqual(bytes,priorStorage)
act('save');inDialog('ok');assert.notDeepEqual(bytes,priorStorage)
assert.ok(![...bytes.values()].some(s=>s.includes(localPhrase)))
act('delete');inDialog('ok');expect('Your notebook is empty')
pass('passphrase-protected video replay, wrong passphrase, readable-copy consent and erasure')
start(readFileSync('dist/Just right.html','utf8'))
expect('Catch the moment')
act('practiceWindow');act('afterWindow');act('afterWindow');act('afterWindow')
expect('I turn just as');expect('Look at the difference')
act('finishWindow');act('share');one('#withReplay').checked=true
one('#withReplay').onchange();one('#withCalls').checked=true;inDialog('paper')
const windowSheet=await downloads.at(-1).text()
assert.ok(windowSheet.includes('I turn just as')&&windowSheet.includes('Too early')&&windowSheet.includes('Too late'))
assert.doesNotMatch(windowSheet,/<script\b/i)
pass('a short opportunity tested from a standalone lesson and preserved on paper')
writeFileSync('reports/dom.json',JSON.stringify({sha256:createHash('sha256').update(html).digest('hex'),environment:'Node + LinkeDOM. Emulated host controls and media elements. No layout engine.',checks},null,2)+'\n')
