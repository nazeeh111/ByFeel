import {$,$$,esc,btn,bind,icon,modal,tell,clearStatus,errorAt,confirmAction,panelError,download,attribution,caution} from './ui.mjs'
import {loadBook,saveBook,eraseBook,examples,transfer,readings,sampleMethod} from './book.mjs'
import {samplesTable} from './gauge.mjs'
import {readerInstalled} from './software.mjs'
import {beginCapture,editLesson} from './capture.mjs'
import {differenceLab,practice,portionCoach,momentView} from './practice.mjs'
import {accepted,inconsistent} from './model.mjs'
import {compareSigns,interview} from './contrast.mjs'
import {shadeChip,toastExample,tryColor} from './color.mjs'
import {buildPair,swirlPair,practicePair} from './two-ways.mjs'
import {createMove,moveShelf,rehearse} from './rehearsal.mjs'
import {spiral} from './move.mjs'
import {decisionPage,callCss} from './decision.mjs'
import {questionFromText} from './return.mjs'
import {returnView,prepareReturn} from './return-view.mjs'
import {passStyle} from './pass-view.mjs'
import {foldDrill} from './fold-drill.mjs'
import {tryLine,pastryPractice} from './place-view.mjs'
import {boardPractice} from './board-example.mjs'
import {scoopFrames} from './next-scoop.mjs'
import {pauseDirection} from './pair-check.mjs'
import {testPass} from './rewind.mjs'
import {clipSource,creditBlock,spoonExample,fleetingExample,passesExample} from './example.mjs'
import {wireReplays,compareReplay} from './replay.mjs'
import {glassCard} from './glass-view.mjs'
import {teachPour} from './glass-teach.mjs'
import {adaptPour} from './glass-adapt.mjs'
import {waterPractice} from './water.mjs'
import {kitchenRound} from './kitchens.mjs'
import {fourView} from './four-view.mjs'
import {fourFromText,sampleFour} from './four.mjs'
import {keepWithout} from './switch.mjs'
import {kitchenCard} from './card.mjs'
import {canLock,privateText,lockForm,unlockForm} from './private.mjs'
import {pocketFile,envelopeFromPage,lessonFromFile} from './pass.mjs'

const portableSource=document.currentScript?.textContent
const portablePolicy=document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content')
  ?.replace("worker-src blob:; script-src 'wasm-unsafe-eval' ","script-src ")
const training=clipSource()
if(typeof packedShell==='undefined'){
  const style=document.createElement('style')
  style.textContent=passStyle;document.head.append(style)
}
let pocket=null,unlockedId=null
let book={snapshot:null,lessons:[],history:[],rounds:[]}
let problem='',unsaved=false,disposeView=()=>{}
const main=$('#main')
const builtIn=l=>examples.some(v=>v.id===l.id)
const kept=l=>book.lessons.some(v=>v.id===l.id)
const dirty=value=>{unsaved=value}
try{book=loadBook(localStorage)}catch(err){
  problem=err.message.includes('existing notebook')?err.message:'This browser has disabled local storage. Export lessons as files to keep them.'
}
function uid(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
}
function storeChange(patch) {
  if(problem)throw Error(problem)
  book=saveBook(localStorage,{...book,...patch})
}
function closeMenu(){
  $('#nav').removeAttribute('data-open');$('#menu').setAttribute('aria-expanded','false')
  $('#menu').innerHTML=icon('menu')+' Menu'
}
function navigate(key) {
  const go=()=>{
    dirty(false)
    if(key==='home')home()
    if(key==='capture')capture()
    if(key==='practice')practiceList()
    if(key==='move')movePage()
    if(key==='glass')glassPage()
    if(key==='compare')compare()
    if(key==='open')openFile()
    if(key==='privacy')privacy()
    if(key==='guide')help()
  }
  closeMenu()
  if(unsaved)confirmAction('Leave this work?','Unsaved changes and selected media will be released. Files you already saved are unaffected.','Leave',go)
  else go()
}
const destinations=[
  ['home','Notebook','book'],['capture','Capture','plus'],['practice','Practice','practice'],['move','Teach a move','edit'],['glass','Teach a pour','glass'],
  ['compare','Compare','timer'],['open','Open a lesson','import'],['privacy','Privacy','lock'],['guide','How it works','help']
]
$('#nav').innerHTML=destinations.map(([key,label,glyph])=>`${key==='open'?'<div class="part"></div>':''}<button type="button" data-go="${key}">${icon(glyph)}${label}</button>`).join('')
$('#menu').onclick=()=>{
  if($('#nav').hasAttribute('data-open'))return closeMenu()
  $('#nav').toggleAttribute('data-open',true)
  $('#menu').setAttribute('aria-expanded','true');$('#menu').innerHTML=icon('close')+' Close'
}
closeMenu()
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').hasAttribute('data-open')){closeMenu();$('#menu').focus()}})
$$('[data-go]').forEach(b=>b.onclick=()=>navigate(b.dataset.go))
window.addEventListener('beforeunload',e=>{if(unsaved){e.preventDefault();e.returnValue=true}})
function page(key,crumb,small=false){
  clearStatus()
  $$('audio,video',main).forEach(el=>el.pause?.())
  disposeView();disposeView=()=>{}
  window.speechSynthesis?.cancel()
  closeMenu()
  $('#crumb').textContent=crumb
  $('#privacyHint').innerHTML=icon('lock')+(problem?'Session only':'On this device')
  $$('nav button').forEach(b=>b.dataset.go===key?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
  document.title='BY FEEL · '+crumb
  main.innerHTML=`<div class="page${small?' narrow':''}"></div>`
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
  return $('.page',main)
}
const heading=(title,desc,action='')=>`<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>${action}</div>`
function mark(i){
  return `<svg viewBox="0 0 64 64" class="drop" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#e1e3d7"/><circle cx="32" cy="32" r="26" stroke="#a6b5a6" stroke-width="1.25"/>
    ${i?'<path d="M12 34C10 22 20 13 32 13S51 20 52 32C53 42 45 52 31 51S14 45 12 34Z" fill="#fffdf1" stroke="#2a6358" stroke-width="1.5"/><path d="M20 35Q34 30 44 32" stroke="#699184" stroke-width="1.6" stroke-linecap="round"/>':'<path d="M18 33C16 22 26 18 33 18C44 19 48 28 46 34C45 44 37 46 30 46S19 41 18 33Z" fill="#fffdf1" stroke="#2a6358" stroke-width="1.6"/><path d="M21 34C25 22 42 24 39 32S26 37 29 32" stroke="#517868" stroke-width="1.8" stroke-linecap="round"/>'}
    </svg>`
}
function entry(l,mode='open'){
  const photo=l.moments.find(m=>m.stills.length)?.stills[0]
  const n=l.moments.length
  const count=book.history.filter(r=>r.id===l.id).length
  return `<button type="button" class="entry" data-id="${esc(l.id)}">
    ${photo?`<img src="${esc(photo)}" alt="">`:builtIn(l)?mark(Number(l.id==='ribbon')):icon('book')}
    <span>${esc(l.title)}<small>${attribution(l)} · ${n} ${n===1?'moment':'moments'}${l.example?' · Example':''}${mode==='practice'&&count?' · '+count+' saved attempts':''}</small></span>${icon('arrow')}</button>`
}
function entryActions(root,fn){
  $$('[data-id]',root).forEach(b=>b.onclick=()=>fn([...examples,...book.lessons].find(l=>l.id===b.dataset.id)))
}
function home(){
  const root=page('home','Kitchen notebook')
  const n=book.lessons.length
  const saved=`<section aria-labelledby="saved">
    <div class="sectionHeading"><h2 id="saved">Saved lessons${n?' · '+n:''}</h2>${btn('Open a file','open','plain','import')}</div>
    ${n?book.lessons.map(l=>entry(l)).join(''):`<div class="empty">${icon('book')}<div>
      <h3>Your notebook is empty</h3><p class="muted">Choose a clip or write down a moment. You decide what stays.</p>
    </div></div>`}</section>`
  const feature=`<section class="grid feature" aria-labelledby="exampleTitle">
    <div class="cover six"><img alt="A painted spoonful of yogurt folds back into a deep green bowl." src="assets/spoon.jpg"></div>
    <div class="featureText six">
      <p class="kicker">Example lesson · Yogurt sauce</p>
      <div><h2 id="exampleTitle">Two ways to tell it’s ready</h2>
        <p>Both cooks start with “thin it until it feels right.” Which finish would you like to learn?</p></div>
      <div class="endpoints">
        ${examples.map((l,i)=>`<button type="button" class="endpoint" data-id="${l.id}">${mark(i)}
          <span>${i?'Sam’s drizzle':'Mira’s dip'}<small>${i?'The ribbon sinks back in':'The fold holds its shape'}</small></span>${icon('arrow')}</button>`).join('')}
      </div>
      ${btn('Compare both finishes','compare','link','practice')}
    </div></section>`
  root.innerHTML=heading(n?'Your kitchen notebook':'What do you notice?',n?'Return to a lesson, or keep another moment.':'Film a familiar recipe. Keep the little decisions that make it theirs.',`<div class="actions">${btn('Capture a skill','capture','primary','plus')}${training?.passes?btn('Try two passes','passes','secondary','film'):''}</div>`)+
    (problem?`<p class="error">${esc(problem)}</p>`:'')+
    (pocket?`<div class="note row" style="margin-bottom:20px">${esc(pocket.title)} · Shared lesson ${btn('Reopen','pocket','secondary')}</div>`:'')+
    (n?saved+'<div style="height:32px"></div>'+feature:feature)+`
    ${glassCard()}
    ${training?`<section class="looks realClip">
      <img src="${esc(training.lesson.moments[0].replay.images[6])}" alt="A spoon folding corn in a close view of the bowl">
      <div><h3>When would you scoop again?</h3><p class="small">Choose first, then see two ways to read the same moment.</p></div>
      <div class="actions">${btn('Make my call','tryCalls','primary','play')}${btn('See the lesson','realLesson','link')}${btn('Try the clip','tryClip','link')}</div>
    </section>`:''}
    <div class="shelfSpace">${moveShelf()}</div>
    <section class="looks"><div><h3>Match a shade</h3><p class="small">Try a photo of your toast against a saved example.</p></div>
    ${shadeChip(toastExample.moments[0].shade,'Sample toast')}${btn('Compare a photo','color','secondary')}</section>`+(n?'':saved)
  bind({passes:()=>runPractice({id:uid(),...passesExample(training.passes)},'guided',scoopFrames(training.reel.images)),glass:glassPage,tryCalls:()=>callPage({id:uid(),...spoonExample(training.lesson)},0),realLesson:()=>lessonPage({id:uid(),...training.lesson},true),tryClip:()=>capture(training),capture:()=>navigate('capture'),compare:()=>navigate('compare'),open:()=>navigate('open'),swirl:swirlPage,color:()=>tryColor(toastExample.moments[0]),newMove:()=>navigate('move'),pairMove:pairMoves,pocket:()=>lessonPage(pocket,true)})
  entryActions(root,l=>lessonPage(l))
}
function callPage(l,i){
  const wasDirty=unsaved
  const r=l.moments[i].replay
  const root=page('practice','One decision',true)
  decisionPage(root,r,{
    example:l.credit==='captaincook4d',move:l.credit?'Begin the next scoop.':'',
    onWorking:()=>dirty(true),
    onExit:()=>{dirty(wasDirty);lessonPage(l)},
    onKeep:calls=>{
      const copy=structuredClone(l)
      copy.moments[i].replay.calls=calls
      dirty(true);lessonPage(copy)
    }
  })
}
function glassPage(){
  const root=page('glass','Teach a pour',true)
  disposeView=teachPour(root,l=>{dirty(true);lessonPage({id:uid(),...l})},home,dirty)
}
function pairMoves(){
  const root=page('compare','Compare two moves')
  const example=()=>{
    const start=()=>{dirty(false);pairPractice({id:uid(),...swirlPair()})}
    if(unsaved)confirmAction('Leave your comparison?','This will discard the unsaved movement examples.','Show the example',start)
    else start()
  }
  buildPair(root,book.lessons,l=>{dirty(true);lessonPage({id:uid(),...l})},example,dirty)
}
function pairPractice(l,recall=false){
  const root=page('practice','Two ways')
  disposeView=practicePair(root,l,()=>lessonPage(l),recall)
}
function movePage(initial=null){
  const root=page('move','Teach a move')
  createMove(root,l=>{dirty(true);lessonPage({id:uid(),...l})},dirty,initial)
}
function swirlPage(){
  const root=page('practice','Swirl the sauce')
  disposeView=rehearse(root,[spiral()],home,{demo:true,title:'Swirl the sauce',save:movePage})
}
function compareFour({source=null,index=0,received=null,back=compare}={}){
  const wasDirty=unsaved
  const root=page(received?'open':'compare','Four moments',true)
  fourView(root,{
    example:training?sampleFour(training.lesson.moments[0].replay):null,
    received,fromReplay:source?.moments[index].replay,credited:!!source?.credit,
    exit:()=>{dirty(wasDirty);back()},working:()=>dirty(true),onCapture:()=>navigate('capture'),
    onLesson:received||source?null:lesson=>{dirty(true);lessonPage({id:uid(),...lesson})}
  })
}
function compare(){
  const root=page('compare','Compare finishes')
  differenceLab(root,l=>lessonPage(l))
  if(training){
    const span=document.createElement('section')
    span.className='looks realClip'
    span.innerHTML=`<img alt="Corn spilling off the spoon" src="${esc(training.lesson.moments[0].replay.images[9])}">
      <div><h2>When does the moment pass?</h2><p class="small">See if you can catch one short opening. Real footage, illustrative choices.</p></div>
      ${btn('Catch the lift','windows','secondary','film')}`
    root.append(span)
    bind({windows:()=>callPage({id:uid(),...fleetingExample(training.lesson)},0)},span)
  }
  const board=document.createElement('section')
  board.className='looks'
  board.innerHTML=`<div><h2>Can a phone get it backwards?</h2><p class="small">Keep a fold while the size and angle change. Or see why a gap can appear to grow as it shrinks.</p></div>
    <div class="actions">${btn('Try a pastry fold','pastry','primary','edit')}${btn('Try the tilted board','board','secondary','practice')}</div>`
  const firstTool=$('section.looks',root)
  if(firstTool)root.insertBefore(board,firstTool)
  else root.append(board)
  bind({pastry:pastryPractice,board:()=>boardPractice(page('compare','A tilted board',true),compare,()=>capture())},board)
  const four=document.createElement('section')
  four.className='looks'
  four.innerHTML=`<div><h2>Can you see what they feel?</h2><p class="small">Compare four examples. Find one difference you can each notice in your own way.</p></div>
    ${btn('Four moments','fourStart','secondary','practice')}`
  root.insertBefore(four,board)
  bind({fourStart:()=>compareFour()},four)
  const test=document.createElement('section')
  test.className='looks'
  test.innerHTML=`<div><h2>Can you switch cooks?</h2><p class="small">Make both sauces before seeing how your two spoonfuls compare.</p></div>
    ${btn('Try both ways','round','primary','practice')}`
  root.append(test)
  bind({round:twoKitchens},test)
  const shelf=document.createElement('div')
  shelf.className='looks'
  shelf.innerHTML=`<div><h2>Compare two movements</h2><p class="small">Look for a difference that holds up when both makers repeat the move.</p></div>
    <div class="actions">${btn('Try two rhythms','tryWays','secondary','practice')}${btn('Use my moves','pairMove','link')}</div>`
  root.append(shelf)
  bind({tryWays:()=>pairPractice({id:uid(),...swirlPair()}),pairMove:pairMoves},shelf)
}
function capture(fixture=null,checking=false){
  const root=page('capture','Capture a skill')
  disposeView=beginCapture(root,l=>{dirty(true);lessonPage({id:uid(),...l})},dirty,fixture,checking)
}
function saveLesson(l,root){
  try{
    storeChange({lessons:[l,...book.lessons.filter(v=>v.id!==l.id)]})
    dirty(false);lessonPage(l);tell('Lesson saved in this browser.')
  }catch(err){errorAt($('#saveWarning',root),err.message)}
}
function edit(l){
  const root=page('home','Edit lesson')
  const wasDirty=unsaved
  dirty(true)
  editLesson(root,l,edited=>{dirty(true);lessonPage(edited)},()=>{dirty(wasDirty);lessonPage(l)})
}
function extraPictures(m){
  return (m.approach?4:0)+(m.replay?.calls?.sets[0]?.closer?.length||0)
}
function share(l){
  const extras=l.moments.reduce((n,m)=>n+(m.replay?.calls?.sets[0]?.closer?.length||0),0)
  const places=l.moments.filter(m=>m.place).length
  const pairs=l.moments.filter(m=>m.approach).length
  const moves=l.moments.reduce((n,m)=>n+(m.moves?.length||0),0)
  const sounds=l.moments.filter(m=>m.sound).length
  const clips=l.moments.filter(m=>m.replay).length
  const choices=l.moments.reduce((a,m)=>a+(m.replay?.calls?.sets.length||0),0)
  const images=l.moments.reduce((n,m)=>n+m.stills.length,0)
  const d=modal('Pass on this lesson',`<div class="stack" id="shareOptions">
    <p>Choose what to include. The same choices apply to every copy below.</p>
    ${l.by?`<label class="check"><input type="checkbox" id="withName">Include maker’s name (${esc(l.by)})</label>`:''}
    ${moves?`<label class="check"><input type="checkbox" id="withMoves">Include movement paths and their timing. A distinctive gesture can identify someone.</label>`:''}
    ${places?`<label class="check"><input type="checkbox" id="withLines">Include the maker’s line measurements and choice on a different size. The written cue and any numbers in it travel in every copy.</label>`:''}
    ${pairs?`<label class="check"><input type="checkbox" id="withPasses">I have permission to include ${pairs*4} pictures of paired passes with marks and choices. The written cue travels in every copy.</label>`:''}
    ${sounds?`<label class="check"><input type="checkbox" id="withSounds">I have permission to share ${sounds} sound ${sounds===1?'selection':'selections'} with captions, including any voices.</label>`:''}
    ${clips?`<label class="check"><input type="checkbox" id="withReplay">I have permission to include ${clips} silent ${clips===1?'replay':'replays'} of twelve pictures each.</label>`:''}
    ${choices?`<label class="check"><input type="checkbox" id="withCalls" disabled>Everyone agrees to include their picture choices, marks and words${extras?', including '+extras+' extra '+(extras===1?'picture':'pictures')+' from closer views':''}. Choose silent replays first.</label>`:''}
    ${images?`<label class="check"><input type="checkbox" id="withImages">I have permission to include ${images} selected ${images===1?'picture':'pictures'}.</label>`:''}
    <div class="note" id="sharing" role="status"></div>
    <details><summary>Inspect the text and fields</summary><pre id="jsonView" style="white-space:pre-wrap;font-size:.85rem"></pre></details>
    <p class="small">Check names and private details in the words. The source file, practice notes and local IDs stay out. A selected sound can include everything said during it. Only a locked copy is encrypted. Anyone with a regular copy can read it. Shared copies can’t be recalled.</p>
    ${panelError}
    ${canLock()?btn('Lock a copy with a passphrase','lock','secondary','lock')+'<p class="small">An encrypted lesson file. Open with a trusted copy of BY FEEL and your passphrase.</p>':'<p class="small">Protected downloads need Web Crypto. The files below are readable without a passphrase.</p>'}
    ${typeof packedShell==='string'&&portableSource?`${btn('Save a playable copy','playable','primary','share')}
      <p class="small">One HTML file, including the app. Only open playable files from people you trust.</p>`:''}
    ${btn('Save a kitchen card','paper','secondary','book')}
    <p class="small">A simple HTML page to read or print without scripts. Replays appear as picture sequences.</p>
    ${btn('Download lesson','download','secondary','import')}
    <p class="small">A smaller JSON file for importing into a notebook. The words, measurements and chosen media can be read by anyone with the file.</p>
  </div><div id="lockPanel" hidden></div>`)
  const packageText=()=>transfer(l,{placements:!!$('#withLines')?.checked,passes:!!$('#withPasses')?.checked,calls:!!$('#withCalls')?.checked,audio:!!$('#withSounds')?.checked,replays:!!$('#withReplay')?.checked,pictures:!!$('#withImages')?.checked,movements:!!$('#withMoves')?.checked,author:!!$('#withName')?.checked})
  function preview(){
    if(choices){
      const calls=$('#withCalls',d)
      calls.disabled=!$('#withReplay',d).checked
      if(calls.disabled)calls.checked=false
    }
    let next
    try{next=JSON.parse(packageText()).lesson}
    catch(err){
      $('#jsonView').textContent=''
      $('#sharing').textContent='Reduce the size of the shared copy.'
      errorAt($('.error',d),err.message)
      $$('[data-act=download],[data-act=playable],[data-act=paper],[data-act=lock]',d).forEach(b=>b.disabled=true)
      return
    }
    $('.error',d).hidden=true
    $$('[data-act=download],[data-act=playable],[data-act=paper],[data-act=lock]',d).forEach(b=>b.disabled=false)
    const n=next.moments.reduce((s,m)=>s+m.stills.length+extraPictures(m),0)
    const count=(qty,word)=>qty+' '+word+(qty===1?'':'s')
    const missing=next.moments.some(m=>m.sense==='show'&&!m.stills.length&&!m.replay&&!m.approach)
    $('#sharing').textContent=[count(next.moments.length,'moment'),count(next.samples.length,'spoon test'),count(n,'picture'),...(places?[count(next.moments.filter(m=>m.place).length,'line guide')]:[]),count(next.moments.filter(m=>m.sound).length,'sound'),count(next.moments.filter(m=>m.replay).length,'replay'),...(choices?[count(next.moments.reduce((s,m)=>s+(m.replay?.calls?.sets.length||0),0),'picture response set')]:[]),count(next.moments.reduce((s,m)=>s+(m.moves?.length||0),0),'path'),next.by?'Name included':'Name withheld'].join(' · ')+(missing?'. A visual demonstration is missing its pictures. Add a description or include the pictures with permission.':'')
    $('#jsonView').textContent=JSON.stringify(next,(k,v)=>k==='sound'?'(selected sound)':k==='photo'?'(closer view)':k==='stills'||k==='images'?v.map(()=>'(selected JPEG)'):v,2)
  }
  $$('input',d).forEach(el=>el.onchange=preview)
  preview()
  bind({lock:()=>lockForm(d,packageText),download:()=>{download('BY FEEL lesson.json',packageText());d.close()},
    paper:()=>{
      try{download('BY FEEL · Kitchen card.html',kitchenCard(packageText()),'text/html;charset=utf-8');d.close()}
      catch(err){errorAt($('.error',d),err.message)}
    },
    playable:()=>{
      try{
        const content=pocketFile(packageText(),packedShell,portableSource,portablePolicy)
        download('BY FEEL · One lesson.html',content,'text/html;charset=utf-8')
        d.close()
      }catch(err){errorAt($('.error',d),err.message)}
    }
  },d)
}
function openFile(){
  const root=page('open','Open a lesson',true)
  root.innerHTML=heading('Open a lesson','Choose a BY FEEL file someone shared with you.')+`<div class="sheet stack">
    <label>Lesson file<input type="file" id="import" accept=".byfeel,.json,.html,application/json,text/html,application/octet-stream"></label>
    <p class="small">Choose a locked .byfeel file, a Four moments card, a JSON question, a JSON lesson or a playable BY FEEL copy. The notebook reads only the lesson data from an HTML file. It won’t run that file’s code.</p>
    <p class="small">You can review every moment before saving a copy. Imported instructions and identities are unverified. Only try familiar, low-risk tasks.</p>
    ${panelError}<div id="unlockPanel"></div></div>`
  $('#import').onchange=async e=>{
    const unlock=$('#unlockPanel',root)
    unlock.replaceChildren();$('.error',root).hidden=true
    const f=e.target.files[0]
    if(!f)return
    try{
      if(f.size>12000000)throw Error('Choose a playable lesson under 12 MB or a JSON file under 4.5 MB.')
      const text=await f.text()
      if(!root.isConnected||e.target.files[0]!==f)return
      function receive(l,protectedFile){
        if(!root.isConnected||e.target.files[0]!==f)return
        const id=uid()
        unlockedId=protectedFile?id:null
        dirty(true)
        lessonPage({id,...l},true)
      }
      const four=fourFromText(text)
      if(four)return compareFour({received:four,back:openFile})
      const question=questionFromText(text)
      if(question){
        const view=page('open','Picture check',true)
        returnView(view,question,{receiver:true,style:callCss,onWorking:()=>dirty(true),onExit:()=>{dirty(false);openFile()}})
        return
      }
      if(privateText(text))unlockForm(unlock,text,l=>receive(l,true))
      else receive(lessonFromFile(text),false)
    }catch(err){if(root.isConnected&&e.target.files[0]===f){errorAt($('.error',root),err.message);e.target.value=''}}
  }
}
function historyBlock(l){
  const history=book.history.filter(x=>x.id===l.id).sort((a,b)=>b.date-a.date)
  if(!history.length)return ''
  const labelsForResults={close:'Close',different:'Different',unsure:'Unsure'}
  return `<section class="stack noPrint"><h2>Private practice notes</h2>
    ${history.map(h=>`<div><p>${new Date(h.date).toLocaleDateString()} · ${h.mode==='recall'?'From memory':'Guided'} · ${labelsForResults[h.result]}</p>
    ${h.note?`<p class="small preserve">${esc(h.note)}</p>`:''}</div>`).join('')}
    ${btn('Erase these notes','clearNotes','link')}</section>`
}
function lessonPage(l,imported=false,previous=null){
  const example=builtIn(l),stored=kept(l)
  const attached=l===pocket || !stored&&!example&&!unsaved
  const root=page('home',example?'Example lesson':unsaved?'Review lesson':'Saved lesson',true)
  const canTest=l.kind==='yogurt'&&accepted(l.samples).length&&!inconsistent(readings(l))
  const headingText=example?l.by+'’s '+(l.id==='fold'?'dip':'drizzle'):l.title
  const subtitle=example?'Yogurt sauce · Fictional example':l.credit?'Real footage · Illustrative cues':
    [l.by,l.example?'Example':imported?'Imported lesson':''].filter(Boolean).join(' · ')||'Kitchen lesson'
  root.innerHTML=heading(headingText,subtitle,(unsaved||attached&&!stored)?btn(stored?'Save changes':'Save on this device','save','primary','check'):btn('Practice','start','primary','practice'))+`
  <div class="stack loose">
    <p id="saveWarning" class="error" role="alert" hidden></p>
    ${l.id===unlockedId&&!stored?'<p class="note">Unlocked preview. Saving on this device will create a readable copy. The original locked file will stay intact.</p>':''}
    ${previous?`<p class="note">Review this revision before keeping it. ${btn('Back to the original','restoreOriginal','link')}</p>`:''}
    ${unsaved?`<p class="note">${imported?'Preview only. Check the source before using these instructions.':'This lesson is still in memory.'} Save it in this browser or download a copy before leaving.</p>`:''}
    <section class="stack tight"><h2>The written instruction</h2><p class="preserve">${esc(l.instruction)}</p></section>
    ${l.twoWays?`<section class="note stack tight"><h2>Two versions of the same move</h2>
      ${l.moments.every(m=>m.moves)?btn('Compare and practice','tryWays','primary','practice'):'This copy is missing movement paths. Ask for a demonstration to compare.'}</section>`:''}
    ${l.moments.map((m,i)=>momentView(m,i,!!l.credit)+`<div class="actions noPrint">
      ${m.replay?btn(m.replay.calls?'Make my call':'Teach this decision','pictureCall'+i,m.replay.calls?'primary':'secondary','film'):''}
      ${m.replay?btn('Compare four pictures','fourFilm'+i,'secondary'):''}
      ${m.shade?btn('Compare a photo','shade'+i,'secondary'):''}
      ${m.moves?.length?btn('Practice this move','move'+i,'primary','practice'):''}
      ${!example?btn('Ask the maker','interview'+i,'plain','help'):''}
      ${m.rise!==undefined?btn('Compare your pour','pour'+i,'secondary','film'):''}
    </div>`).join('')}
    ${l.kind==='yogurt'?`<section class="stack tight"><h2>The spoon test</h2><p>${sampleMethod}</p>
      ${l.samples.length?samplesTable(l):'<p class="small">No measurements yet. Edit this lesson to add one with the maker.</p>'}
      ${canTest?btn('Adapt to my yogurt','adapt','secondary','timer'):l.samples.length?'<p class="note">We need a clear accepted sample first. Check for conflicting judgments with the maker.</p>':''}
      <p class="small">${example?'These numbers are illustrations. ':''}${caution}</p></section>`:''}
    <div class="actions noPrint">${btn('Guided practice','start','primary','practice')}${btn('Try from memory','recall')}
    ${example?btn('Compare finishes','compare','link'):''}</div>
    <hr><div class="actions noPrint">
      ${btn('Pass it on','share','secondary','share')}${btn('Print lesson','print','plain')}
      ${!example?btn('Edit','edit','plain','edit'):''}
      ${stored?btn('Delete','delete','plain','trash'):''}
    </div>
    ${l.credit?creditBlock():''}
    ${attached?'<p class="small">Erasing the notebook leaves the file you opened intact.</p>':''}
    ${historyBlock(l)}
  </div>`
  wireReplays(root,l.moments)
  bind({
    ...Object.fromEntries(l.moments.flatMap((m,i)=>[
      ['tryLine'+i,()=>tryLine(m)],
      ['testPass'+i,()=>testPass(m,words=>reviseDirection(l,i,words))],
      ['pictureCall'+i,()=>callPage(l,i)],
      ['fourFilm'+i,()=>compareFour({source:l,index:i,back:()=>lessonPage(l,imported,previous)})],
      ['signs'+i,()=>compareSigns(m)],
      ['adaptGlass'+i,()=>adaptPour(m.glass)],
      ['shade'+i,()=>tryColor(m)],
      ['sync'+i,()=>compareReplay(m)],
      ['move'+i,()=>{const r=page('practice','Rehearsal');disposeView=rehearse(r,m.moves,()=>lessonPage(l),{title:l.title})}],
      ['interview'+i,()=>{
        const copy=structuredClone(l)
        interview(copy.moments[i],()=>{dirty(true);lessonPage(copy)})
      }],
      ['pour'+i,()=>{const r=page('practice','Compare your pour',true);disposeView=waterPractice(r,m,()=>lessonPage(l))}]
    ])),
    restoreOriginal:()=>{
      if(!previous)return
      const {original,locked,dirtyBefore}=previous
      unlockedId=locked;dirty(dirtyBefore);lessonPage(original)
    },
    save:()=>l.id===unlockedId&&!stored?confirmAction('Save a readable copy?','Anyone with this browser profile can read it. Your protected file stays as it is.','Save readable copy',()=>saveLesson(l,root)):saveLesson(l,root),start:()=>runPractice(l,'guided'),recall:()=>runPractice(l,'recall'),
    compare,tryWays:()=>pairPractice(l),edit:()=>edit(l),share:()=>share(l),print:()=>window.print(),
    adapt:()=>{const p=page('practice','Adapt a spoonful',true);portionCoach(p,l,()=>lessonPage(l))},
    delete:()=>confirmAction('Delete this lesson?','This browser will remove this lesson, its practice notes and any two-cook rounds that use it.','Delete lesson',()=>{
      try{
        storeChange({lessons:book.lessons.filter(x=>x.id!==l.id),history:book.history.filter(x=>x.id!==l.id),rounds:keepWithout(book.rounds,l.id)})
        dirty(false);home();tell('Lesson and notes deleted.')
      }catch(err){errorAt($('#saveWarning',root),err.message)}
    }),
    clearNotes:()=>confirmAction('Erase practice notes?','This removes every practice note for this lesson in this browser.','Erase notes',()=>{
      try{storeChange({history:book.history.filter(x=>x.id!==l.id)});lessonPage(l)}
      catch(err){errorAt($('#saveWarning',root),err.message)}
    })
  },root)
}
function reviseDirection(l,index,words){
  const copy=pauseDirection(l,index,words)
  const id=uid(),previous={original:l,locked:unlockedId,dirtyBefore:unsaved}
  if(l.id===unlockedId)unlockedId=id
  dirty(true)
  lessonPage({id,...copy},false,previous)
}
function runPractice(l,mode,more=null){
  if(l.twoWays&&l.moments.every(m=>m.moves))return pairPractice(l,mode==='recall')
  const root=page('practice',mode==='guided'?'Guided practice':'From memory',true)
  practice(root,l,mode,()=>lessonPage(l),row=>{
    if(unsaved||(!kept(l)&&!builtIn(l)))throw Error('Save the lesson first to keep private notes. You can finish without saving.')
    storeChange({history:[...book.history,row]})
  },(index,words)=>reviseDirection(l,index,words),more)
}
function twoKitchens(){
  const root=page('practice','Two kitchens',true)
  kitchenRound(root,book,{
    leave:practiceList,guard:dirty,
    keep:r=>{
      storeChange({rounds:[...book.rounds,r]})
      dirty(false);practiceList();tell('Private measurements saved in this browser.')
    },
    remove:j=>{storeChange({rounds:book.rounds.filter((_,i)=>i!==j)});twoKitchens()}
  })
}
function timingExample(){
  if(!training)return practiceList()
  const root=page('practice','Your attempt',true)
  prepareReturn(root,training.lesson.moments[0].replay.images,'Turn the scoop back into the corn.',true,{
    style:callCss,onWorking:()=>dirty(true),onExit:()=>{dirty(false);practiceList()}
  })
}
function practiceList(){
  const root=page('practice','Practice',true)
  root.innerHTML=heading('Practice','Choose a lesson. Make your own call before you check the maker’s.')+`
    <div class="stack"><div class="tabs">${btn('Guided','guided')}${btn('From memory','recall')}</div>
      <p id="mode" class="note"></p>
      ${book.lessons.length?`<section><h2>Yours</h2>${book.lessons.map(l=>entry(l,'practice')).join('')}</section>`:''}
      <section class="sheet stack tight"><h2>Which fold would they make?</h2>
        <p>Two people start in the same place. Try both ways on different sizes of paper before you look back.</p>
        ${btn('Test two makers','foldTest','primary','practice')}</section>
      <section class="note stack tight"><h2>Can you switch cooks?</h2><p>Two yogurt sauces. One instruction. Keep both results hidden until you finish.</p>
      ${btn('Try both ways','round','secondary','practice')}${book.rounds.length?`<span class="small">${book.rounds.length} private ${book.rounds.length===1?'round':'rounds'} saved</span>`:''}</section>
      <section class="sheet stack tight"><h2>Would they have waited?</h2>
        <p>Record your own attempt. Ask someone to judge the pictures without showing them your choice.</p>
        <div class="actions">${btn('Check my timing','checkTiming','secondary','film')}
          ${training?btn('Try the sample','timingExample','plain'):''}</div>
        ${btn('Open a question file','readQuestion','link')}</section>
      ${training?.passes?`<section class="sheet stack tight"><h2>The spoon passes twice</h2><p>Two similar positions. Go back a beat to see the difference. Real footage, illustrative choice.</p>${btn('Try two passes','passes','secondary','film')}</section>`:''}
      <section><h2>Fictional examples</h2>${examples.map(l=>entry(l,'practice')).join('')}</section>
    </div>`
  let mode
  function choose(value){
    mode=value
    $$('.tabs button',root).forEach(b=>b.setAttribute('aria-pressed',String(value===b.dataset.act)))
    $('#mode').textContent=mode==='guided'?'See one moment at a time. Try it, then compare.':'Make the attempt without hints. Come back to reveal the lesson.'
  }
  choose('guided')
  bind({foldTest:()=>foldDrill(book.lessons,mode==='recall'),passes:()=>runPractice({id:uid(),...passesExample(training.passes)},mode,scoopFrames(training.reel.images)),guided:()=>choose('guided'),recall:()=>choose('recall'),round:twoKitchens,checkTiming:()=>capture(null,true),timingExample,readQuestion:openFile},root)
  entryActions(root,l=>runPractice(l,mode))
}
function privacy(){
  const root=page('privacy','Privacy',true)
  const sounds=book.lessons.reduce((n,l)=>n+l.moments.filter(m=>m.sound).length,0)
  const count=book.lessons.reduce((n,l)=>n+l.moments.reduce((s,m)=>s+m.stills.length+extraPictures(m)+(m.replay?.images.length||0),0),0)
  root.innerHTML=heading('On this device','No account, uploads, analytics or remote model. The app works as a local file.')+`<div class="stack loose">
    <section class="sheet stack"><h2>What this browser keeps</h2>
      ${problem?`<p class="error">${esc(problem)}</p>`:`<p>${book.lessons.length} saved lessons · ${count} selected pictures · ${sounds} selected sounds · ${book.history.length} practice notes · ${book.rounds.length} two-cook rounds</p>`}
      ${readerInstalled()?'<p>The local edition includes an offline video reader for short MP4 and MOV clips. It runs in a temporary worker and stops after reading the excerpt. The reader is left out of shared lessons.</p>':''}
      <p>With “Catch a moment”, the camera starts only after a separate permission step. Silent pictures roll out of memory after six seconds. Tapping stops the camera and keeps just the recent passage for review. No microphone is requested.</p><p>Only saving a lesson, a practice round or a practice note writes to the notebook. The app reads selected clips and photos in memory. With permission, it can keep selected stills, four pictures of paired passes, a silent replay of twelve cropped pictures and up to eight seconds of sound per moment.</p>
      <p>Text, widths, movement paths, timing, private rounds and any saved pictures are readable by others with access to this browser profile. The notebook is not encrypted. Avoid shared devices for private lessons.</p>
      ${panelError}
      ${!problem&&book.snapshot!==null?btn('Erase this notebook','erase','danger','trash'):''}
    </section>
    <section class="stack tight"><h2>Before you record</h2><p>Ask everyone first. Frame just the hands and the task. Get separate permission to keep or share pictures. Your phone may save original media in its own library or backup.</p></section>
    <section class="stack tight"><h2>Passing it on</h2><p>Downloads omit the maker’s name field, movement paths, pictures, paired passes and marks, replays, visual choice records, sound and captions unless you choose them. Measurements, glass dimensions, what-if answers, selected times and written cues travel with the lesson. Check the words for names or private details. Printing includes the visible attribution and saved pictures. Copies you have shared or downloaded need to be deleted separately.</p>
    <p>Practice questions work differently. The question file contains the approved pictures and action, without sound or the learner’s choice. Reply numbers can disclose the maker’s judgments. The app does not keep these checks in the notebook. Files and numbers you keep elsewhere will remain there.</p>
    <p>Only “Lock a copy with a passphrase” encrypts a file. Protect the passphrase separately. A protected file can be read by anyone with the file and passphrase. This feature cannot recover lost passphrases.</p>
    <p>Storage depends on this browser and location. Moving the app, clearing data or using a private window may lose your notebook. Download a copy of each lesson you want to keep.</p></section>
    <section class="stack tight"><h2>Sound and video</h2><p>Short clips may be checked for changes in loudness and sound texture. Speech is never transcribed automatically. A sound can identify people. Listen all the way through before saving or sharing. Read-aloud uses a voice the browser marks as local, if one is available.</p></section>
  </div>`
  bind({erase:()=>confirmAction('Erase this notebook?','All lessons, pictures, private rounds and practice notes saved here will be deleted. Your original media and exported files will stay where they are.','Erase everything',()=>{
    try{book=eraseBook(localStorage,book.snapshot);privacy();tell('Local notebook erased.')}
    catch(err){errorAt($('.error',root),err.message)}
  })},root)
}
function help(){
  const root=page('guide','How it works',true)
  root.innerHTML=heading('A moment worth keeping','Start with a change of mind. What made someone act a little earlier, or wait a little longer?')+`<div class="stack loose">
    <section class="stack tight"><h2>Watch together</h2><p>Pick a clip with a few seconds on either side of a decision. The app samples pictures and, when supported, sound. It suggests up to three moments. Any of them could be a camera bump. Use your own marker if it missed the change.</p><p>For a long take, move the playhead near a decision and choose “Scan around here.” For sound, use a clip under three minutes and 48 MB.</p></section>
    <section class="stack tight"><h2>Ask for a contrast</h2><p>“Would you have stopped here?” is easier to answer than “How do you do it?” Use a frame from just before the change. Ask what the hand felt or the ear heard. Choose “I can show it better” to narrow the gap by answering yes or no. If words fail, save a pair of pictures with permission.</p></section>
    <section class="stack tight"><h2>Where a fold belongs</h2>
      <p>Use a flat rectangle, like a sheet of pastry or fabric. In Capture, choose “Mark a line in a photo” or pause a recording and choose “Mark a line.” Tap around all four corners, starting with one edge. Tap where you would fold. On a deeper sheet, what changes? Confirm a guide only if the proposed reason fits.</p>
      <p>In a new setting, choose “Check my line.” Mark a new picture or use a ruler. Overlapping ranges leave the comparison open. A crooked edge, a lifted surface or a wide-angle lens can fool it.</p>
      <div class="actions">${btn('Try a pastry fold','pastry','secondary','edit')}</div></section>
    <section class="stack tight"><h2>When a tool passes twice</h2><p>Film from a steady position. Choose a moment in Capture, then “Find another pass.” Mark the moving part and a fixed point. For a straight edge, mark two points on it. In an angled view, mark both opposite edges of a flat board. They must be parallel in real life. Check each proposed mark. If the direction matters, a learner can test it on their own recording. Keep the action in one plane and use a similar view. Distance on screen can be misleading if the camera zooms or the tool moves toward the lens.</p></section>
    <section class="stack tight"><h2>Find the moment you see differently</h2><p>Keep a short, silent replay around one change. Open the lesson and choose “Teach this decision.” Choose “When it’s just right” for a brief opportunity. For a starting point, each cook makes up to five private choices, then can mark the detail that matters. Keep one person’s choices for later, or pass the phone before you compare. A learner can try a saved decision without seeing the answers first.</p></section>
    <section class="stack tight"><h2>Check a new attempt</h2><p>In Practice, choose “Check my timing.” Make your own recording. Pick a passage, crop the pictures, then mark the moment you chose. Pass the screen or save a question file. The maker judges the pictures independently. Compare actual answers first. A cue that comes and goes can fool a guess about an unasked picture.</p></section>
    <section class="stack tight"><h2>Find a sign you can both notice</h2><p>Choose Compare → Four moments or open a lesson with a silent replay and choose “Compare four pictures.” Order the examples by one sign. Pass the device or save a card. The next person can choose their own sign before seeing your answers. Look for a pair where the signs split.</p></section>
    <section class="stack tight"><h2>Change one thing</h2><p>For plain yogurt, the app can choose a new spoon test and adapt to a different yogurt with small trial portions. Compare the sign as well as the measurement. This experiment does not establish flavor, safety or a correct recipe.</p></section>
    <section class="stack tight"><h2>Hear the maker</h2><p>On supported recordings, keep a sound you want to recognize, or a few words in the maker’s own voice. Preview the selection, add a caption and check permission. Sharing is a separate choice.</p></section>
    <section class="stack tight"><h2>Keep a shade</h2><p>Sample a color from the recording or a photo and mark something matte white next to it. In another kitchen, compare the same part of the food against a similar white surface. Tap a second area if the color is uneven. The app stores only a summary of the colors.</p></section>
    <section class="stack tight"><h2>Teach a movement</h2><p>Make the path of the tool with your finger. Repeat it up to three times. Or tap the same moving point in a short video. Check where the dot goes before keeping the path. Another person can trace it at their size or try it with the real tool.</p></section>
    <section class="stack tight"><h2>Listen for the change</h2><p>With cool water and an open, straight-sided cup, the pitch can rise as the water gets higher. A clear clip can capture roughly where someone eased the stream. Compare another recording afterwards. Check the visible water line. Never use it to prevent spills.</p></section>
    <section class="stack tight"><h2>Return without hints</h2><p>Practice in another kitchen. A day or a week later, try from memory before revealing the lesson. Your own notes are for reflection.</p></section>
    ${training?creditBlock():''}
    <section class="stack tight"><h2>Change the glass</h2>
      <p>A fill line can mean the same mix, an amount, a layer, or room at the rim. Show the level on two different glasses, or leave the reason open. A pictured answer is a guess about a new setting. Test it with cool water before using it.</p>
      <p class="small">The shape model assumes a flat base, round cross sections, straight walls and liquid that adds volume without foaming or swelling. It cannot check safety or measure a dose.</p>
      <div class="actions">${btn('Teach a pour','glass','secondary')}</div></section>
    <section class="stack tight"><h2>Beyond the kitchen</h2><p>Try a watercolor wash or a stitch. Film the instant the sheen leaves the paper or the fabric begins to pucker. Use the general capture option. The spoon test applies only to yogurt.</p>
    <p class="small">Avoid hazardous procedures. These lessons reflect a person’s judgment. The app cannot verify safety or teach a dangerous repair.</p></section>
    <div class="actions">${btn('Capture a skill','capture','primary','plus')}${btn('See the comparison','compare')}</div></div>`
  bind({pastry:pastryPractice,glass:glassPage,capture:()=>navigate('capture'),compare})
}
try{
  const gift=envelopeFromPage(document)
  if(gift){
    pocket={id:uid(),...gift}
    const first=pocket.moments.findIndex(m=>m.replay?.calls)
    if(pocket.twoWays&&pocket.moments.every(m=>m.moves))pairPractice(pocket)
    else if(pocket.moments[0]?.approach)runPractice(pocket,'guided',JSON.parse(document.getElementById('laterScoop')?.textContent||'null'))
    else if(first>=0)callPage(pocket,first)
    else lessonPage(pocket,true)
  }else if(document.getElementById('startRound'))twoKitchens()
  else if(document.getElementById('startCheck'))timingExample()
  else if(document.getElementById('startFold')){home();pastryPractice()}
  else if(document.getElementById('startFour'))compareFour({back:home})
  else if(document.getElementById('startPour'))glassPage()
  else home()
}catch(err){
  home()
  tell('The shared lesson could not be opened. Your notebook is unchanged.')
}
