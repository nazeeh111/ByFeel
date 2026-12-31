import {$,$$,esc,field,btn,bind,panelError,errorAt,download,tell,confirmAction,caution} from './ui.mjs'
import {creditBlock} from './example.mjs'
import {measure} from './gauge.mjs'
import {fourSlots,sampleLetter,makeFour,readFour,fourText,fourRanks,fourPairs,fourCups,cupLesson,distinctFour,fourThumbnails} from './four.mjs'
import {recheckContrast} from './notice-check.mjs'

const displayFour=(indices=fourSlots)=>{
  const shuffled=[...indices]
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]
  }
  return shuffled
}

function fourFace(card,i,badge=''){
  const text=esc(card.labels[i]),letter=sampleLetter(i)
  const heading=['Cup ','Sample ','View '].some(prefix=>text===prefix+letter)?`<b>${text}</b>`:`<b>${letter}</b><span>${text}</span>`
  const picture=card.pictures?`<img alt="" src="${esc(card.pictures[i])}">`:''
  return `<span class="fourFace${picture?'':' textOnly'}">${picture}
    <span class="fourName">${heading}</span>
    ${badge?`<strong class="fourBadge">${esc(badge)}</strong>`:''}</span>`
}
function fourDuo(card,pair,mark=false){
  return `<div class="fourGrid pairOnly">${[pair.i,pair.j].map(i=>fourFace(card,i,mark&&i===card.target?'To copy':'')).join('')}</div>`
}
function fourNameOf(card,i){return sampleLetter(i)+' · '+card.labels[i]}
function fourWords(card,pair,sign){
  return `<dl class="fourWords"><dt>Maker · ${esc(card.sign)}</dt><dd>More in ${sampleLetter(pair.choices[0])}</dd>
    <dt>You · ${esc(sign)}</dt><dd>More in ${sampleLetter(pair.choices[1])}</dd></dl>`
}

// Every draft and every follow-up stays inside this view. Only a reviewed
// card can be downloaded. The learner's ranking never enters that object.
export function fourView(root,{example,received,fromReplay,credited=false,exit,working=()=>{},onCapture,onLesson}){
  let card=received?readFour(received):null
  let busy=false,ownSign='',ownRanks=null,selection=null
  const leave=()=>{
    if(busy)confirmAction('Leave these comparisons?','Your choices here will disappear. Any card you downloaded stays on your device.','Leave',exit)
    else exit()
  }
  function work(){busy=true;working()}
  function show(title,body,actions={},tag='Four moments'){
    root.innerHTML=`<div class="fourView stack">
      <p class="kicker">${esc(tag)}</p><h1 tabindex="-1">${esc(title)}</h1>
      ${body}${panelError}
      <div class="actions noPrint">${btn('Leave comparison','leaveFour','link','back')}</div>
      ${card?.credit||credited?creditBlock():''}</div>`
    bind({leaveFour:leave,...actions},root)
    $('h1',root).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  const problem=msg=>errorAt($('.error',root),msg)
  function cupMethod(){
    return `<p>Use a separate <strong>25 g of cold plain yogurt</strong> in each cup. Add the listed total of cool water and stir gently ten times. Use a clean spoon for each.</p>
      <p class="small">Use pasteurized yogurt. No tasting needed. ${caution}</p>`
  }
  function waterTable(items,ids,fresh=false){
    return `<table><thead><tr><th>Cup</th><th>Yogurt</th><th>Water</th></tr></thead>
      <tbody>${ids.map((id,k)=>`<tr><th>${fresh?k+1:sampleLetter(id)}</th><td>25 g</td><td>${items.water[id]} g</td></tr>`).join('')}</tbody></table>`
  }
  function prepareCups(items,done){
    show('Set out four cups',`<p>Label the cups A through D. A helper can prepare them out of sight. If you make them yourself, you may remember the amounts.</p>
      ${cupMethod()}${waterTable(items,fourSlots)}
      <p>The letters stay. The amounts will be hidden while you compare.</p>
      ${btn('Hide the amounts','cupsHide','primary','arrow')}`,{cupsHide:()=>done(items)},'Yogurt sauce · Set up')
  }
  function start(){
    show('What can you notice?',`<p>One person feels a tug through the spoon. The other can only see the surface. Find a pair of examples where each of you notices a difference.</p>
      ${example?`<div class="fourInvite"><div class="fourMini">${[1,2,3].map(i=>`<img src="${esc(example.pictures[i])}" alt="${esc(example.labels[i])}">`).join('')}</div>
        <div class="stack tight"><h2>Can you see the weight?</h2>
        <p>Four pictures of a scoop. Choose by eye before you see the cook’s order.</p>
        ${btn('Try four pictures','fourDemo','primary','film')}</div></div>`:''}
      <section class="stack tight"><h2>Make one together</h2>
        <p>Try four cups of plain yogurt, or label four examples of your own. Each person can use a different sense.</p>
        ${btn('Try four cups of yogurt','fourCups','primary')}
        <div class="actions">${btn('Use four examples','fourHands','secondary','plus')}${onCapture?btn('Use a recording','fourMovie','secondary','film'):''}</div>
        <p class="small">Pause on the moment to copy and choose “Compare four pictures.” This also works on a lesson with a silent replay.</p>
      </section>`,{fourDemo:()=>{card=example;beginDemo()},fourHands:()=>details(),fourCups:()=>prepareCups(fourCups(displayFour()),x=>details(undefined,null,x)),fourMovie:onCapture})
  }
  function beginDemo(){
    ownSign='Bare spoon showing'
    order(card,ownSign,false,r=>{ownRanks=r;reveal()},true)
  }
  function choosePictures(replay){
    const {images,mark}=replay
    let ids=distinctFour(images,mark),touched=false
    if(!ids)return show('Try a longer moment','<p>Use at least four different pictures. You can also work with examples in front of you.</p>'+btn('Use four examples','fourHands','primary'),{fourHands:()=>details()})
    show('Pick three to compare',`<p>The marked moment stays. Keep three other views that help you tell what changed. Tap a chosen picture to replace it.</p>
      <div class="fourPicker" role="group" aria-label="Twelve pictures">${images.map((p,i)=>`<button type="button" data-frame="${i}" aria-pressed="false"><img src="${esc(p)}" alt=""><span>${i===mark?'Your pick':i+1}</span></button>`).join('')}</div>
      <p class="small" role="status" id="fourProposed">Looking for three different views…</p>
      <div class="actions">${btn('Use these four','fourUse','primary')}${btn('Pick by hand','fourClear','plain')}</div>
      <p class="small">Suggestions follow visible changes. A moving camera or hand can distract them. Check each picture yourself.</p>`,{
      fourClear:()=>{touched=true;ids=[mark];paint()},
      fourUse:()=>{touched=true;ids.sort((a,b)=>a-b);details(ids.map(i=>images[i]),ids.indexOf(mark))}
    })
    const picker=$('.fourPicker',root),buttons=$$('button',picker),note=$('#fourProposed',root)
    function paint(msg=''){
      for(const [i,b] of buttons.entries()){
        b.setAttribute('aria-pressed',String(ids.includes(i)))
        b.setAttribute('aria-label',(i===mark?'Marked moment, picture ':'Picture ')+(i+1))
        b.disabled=i===mark
      }
      $('[data-act=fourUse]',root).disabled=ids.length!==4
      note.textContent=msg||`${ids.length} of 4 chosen.`
    }
    buttons.forEach((b,i)=>b.onclick=()=>{
      touched=true
      if(ids.includes(i)){if(i!==mark)ids=ids.filter(v=>v!==i)}
      else if(ids.some(v=>images[v]===images[i]))return paint('That picture is already included.')
      else if(ids.length===4)return paint('Remove a selected picture first.')
      else ids.push(i)
      paint()
    })
    paint('Looking for three different views…')
    fourThumbnails(images).then(rows=>{
      if(!touched&&picker.isConnected){
        ids=distinctFour(images,mark,rows)
        paint('Marked moment and three suggested views. You can change them.')
      }
    }).catch(()=>{if(!touched&&picker.isConnected)paint('Starting with evenly spaced views. Check them before continuing.')})
  }
  function details(pictures,target=null,prior=null){
    const names=prior?.labels||fourSlots.map(i=>pictures?'View '+sampleLetter(i):'Sample '+sampleLetter(i))
    show('What should they remember?',`<p>Choose the example you want someone to copy. If words are hard, leave the sign blank and go by feel.</p>
      <form class="stack" id="fourDetails">
      ${field('fourTask','What are you doing?',prior?.task||(pictures?'Show when to make the move.':''),'e.g. Lift a spoonful of sauce.',128,false,true)}
      ${field('fourSign','Your sign (optional)',prior?.sign||'','e.g. Pull on the spoon',64)}
      <fieldset class="stack tight"><legend>Example to copy</legend>
      <p class="small">${prior?.water?'Choose by the way the spoon moves in each cup.':pictures?'Check all four views. Add short descriptions for someone who can’t see the pictures.':'Label each example so you can make it again. Use the same letters at the counter.'} Keep names and personal details out.</p>
      <div class="fourGrid fourEdit">${fourSlots.map(i=>`<div class="stack tight">
        <label class="fourPick">${pictures?`<img src="${esc(pictures[i])}" alt="View ${sampleLetter(i)}">`:''}
          <span><input type="radio" name="fourPick" required value="${i}" ${i===target?'checked':''}>Pick ${sampleLetter(i)}</span></label>
        ${prior?.water?'':`<label>Label ${sampleLetter(i)}<input type="text" name="fourLabel" maxlength="60" required value="${esc(names[i])}"></label>`}
      </div>`).join('')}</div></fieldset>
      <label class="check"><input type="checkbox" id="fourOK" required><span>I have permission to use these ${pictures?'pictures and ':''}words in this comparison.</span></label>
      <div class="actions"><button class="primary" type="submit">Put them in order</button>
      ${pictures?btn('Change pictures','fourReplace','plain'):''}</div></form>`,{fourReplace:()=>choosePictures(fromReplay)},'Maker · Your example')
    const form=$('#fourDetails',root)
    form.oninput=work
    form.onsubmit=e=>{
      e.preventDefault()
      try{
        const data=new FormData(form)
        if(!$('#fourOK',root).checked)return problem('Check permission before using the examples.')
        if(!data.has('fourPick'))return problem('Choose an example to copy first.')
        const draft=makeFour({task:data.get('fourTask'),sign:data.get('fourSign').trim()||'Closeness to my usual result',pictures,
          labels:prior?.water?prior.labels:data.getAll('fourLabel'),water:prior?.water,
          target:Number(data.get('fourPick')),credited:!!(pictures&&credited),ranks:fourSlots})
        work()
        order(draft,draft.sign,true,ranks=>{
          if(!data.get('fourSign').trim()&&ranks[draft.target]!==Math.max(...ranks))
            return problem('Put the example you picked first for closeness, or name a different sign.')
          card=readFour({...draft,ranks});handoff()
        })
      }catch(err){problem(err.message)}
    }
  }
  function order(items,sign,maker,proceed,demo=false){
    const groups=[]
    let tied=false
    const ids=maker||demo?fourSlots:displayFour()
    const title=demo?'Where is the spoon showing?':'Start with the most'
    const prompt=demo?'Tap all four from most bare spoon showing to least. The cook went by weight.':`Order the four by <strong>${esc(sign)}</strong>, most to least.`
    show(title,`<p>${prompt}</p>
      <div class="fourGrid" role="group" aria-label="Choose in order">${ids.map(i=>`<button type="button" data-sort="${i}" aria-pressed="false">${fourFace(items,i)}</button>`).join('')}</div>
      <div class="fourTools"><p class="small" id="fourOrder" role="status"></p>
        <div class="actions">${btn('Tie next','fourTie','secondary')}${btn('Undo','fourUndo','plain')}</div></div>
      <div class="actions">${btn(maker?'Review my card':'See the difference','fourOrdered','primary','arrow')}
        ${maker?btn('Edit details','fourEdit','link'):demo?btn('Use a different sign','fourNewSign','link'):btn('Change my sign','fourNewSign','link')}</div>
      <p class="small">For equal examples, choose “Tie next” before the next tap. ${demo?'Real corn footage. The maker’s choices are an illustration.':'Use ties for a difference you can’t detect. You can leave the comparison at any time.'}</p>`,{
      fourTie:()=>{tied=!tied;paint()},
      fourUndo:()=>{
        if(!groups.length)return
        const id=groups.at(-1).pop()
        if(!groups.at(-1).length)groups.pop()
        tied=false;paint()
        $('[data-sort="'+id+'"]',root).focus({preventScroll:true})
      },
      fourOrdered:()=>{
        if(groups.flat().length!==4)return
        if(maker&&groups.length===1)return problem('All four are tied. Choose another sign or different examples.')
        work();proceed(fourRanks(groups))
      },
      fourEdit:()=>details(items.pictures,items.target,items),fourNewSign:observer
    },demo?'Four moments · Try it by eye':maker?'Maker · Your order':'Your order · Answers hidden')
    const tie=$('[data-act=fourTie]',root),undo=$('[data-act=fourUndo]',root),next=$('[data-act=fourOrdered]',root)
    const buttons=$$('[data-sort]',root)
    function paint(){
      const count=groups.flat().length
      $('.error',root).hidden=true
      const words=groups.map(g=>g.map(sampleLetter).join(' = ')).join(' › ')
      $('#fourOrder',root).textContent=words?words+(tied?' · Tie the next one':''):'No choices yet'
      tie.disabled=count===0||count===4
      undo.disabled=count===0
      tie.setAttribute('aria-pressed',String(tied))
      next.disabled=count!==4
      buttons.forEach(b=>{
        const i=+b.dataset.sort,rank=groups.findIndex(g=>g.includes(i))
        b.setAttribute('aria-pressed',String(rank>=0))
        b.setAttribute('aria-disabled',String(rank>=0))
        b.innerHTML=fourFace(items,i,rank>=0?String(rank+1):'')
      })
    }
    buttons.forEach(b=>b.onclick=()=>{
      const id=+b.dataset.sort
      if(groups.flat().includes(id))return
      if(tied)groups.at(-1).push(id)
      else groups.push([id])
      tied=false;work();paint()
    })
    paint()
  }
  function handoff(){
    const ids=fourSlots.slice().sort((a,b)=>card.ranks[b]-card.ranks[a])
    const sequence=ids.map((i,k)=>(k?card.ranks[i]===card.ranks[ids[k-1]]?' = ':' › ':'')+sampleLetter(i)).join('')
    show('Ready for someone else',`<p>Keep the card for later or take turns now. Your order will disappear from the next screen.</p>
      <section class="stack tight sheet"><h2>${esc(card.task)}</h2>
      <div class="fourGrid">${fourSlots.map(i=>fourFace(card,i,i===card.target?'Your pick':'')).join('')}</div>
      <p>Most to least · ${esc(card.sign)}<br><strong>${sequence}</strong></p>
      ${card.water?`<details><summary>Check the amounts in the file</summary>${waterTable(card,fourSlots)}</details>`:''}</section>
      ${btn('Hide my answers and pass over','fourPass','primary','arrow')}
      <details><summary>Save the maker’s card</summary><div class="stack tight">
      <p>The readable JSON file contains exactly the four ${card.pictures?'pictures and ':''}labels above, ${card.water?'water amounts, ':''}your task, sign, pick and order. No learner choices, recording, timestamps or notebook details. Anyone with the file can read the answers.</p>
      <p>Keep it private. Open it with “Open a lesson” in BY FEEL.</p>
      <label class="check"><input type="checkbox" id="fourDownloadOK"><span>I checked the card and have permission to save everything shown.</span></label>
      ${btn('Save maker’s card','fourDownload','secondary','share')}</div></details>
      ${card.water&&onLesson?`<section class="stack tight"><h2>Use this in another kitchen</h2>
        <p>Would you serve cup ${sampleLetter(card.target)}? Measure a spoonful to help someone recreate its texture with their own yogurt. Only “Just right” sets a target.</p>
        ${btn('Measure my pick','fourMeasure','secondary','practice')}</section>`:''}
      ${btn('Edit this card','fourEdit','link')}`,{
      fourMeasure:()=>measure('Cup '+sampleLetter(card.target)+' · Maker’s choice',true,reading=>{
        if(reading.y!==0)return problem('That cup was only a comparison. No target was created. Choose another cup or keep the card on its own.')
        reviewCup(reading)
      }),
      fourDownload:()=>{
        if(!$('#fourDownloadOK',root).checked)return problem('Check permission before saving this file.')
        $('.error',root).hidden=true
        download('BY FEEL · Four moments.json',JSON.stringify(readFour(card),null,2))
        tell('Card prepared. Check your downloads.')
      },
      fourPass:()=>{ownSign='';observer()},fourEdit:()=>details(card.pictures,card.target,card)
    },'Maker · Review')
  }
  function reviewCup(reading){
    const lesson=cupLesson(card,reading)
    show('Keep the maker’s texture',`<p>The maker accepted cup ${sampleLetter(card.target)}. The two widths were ${reading.a} and ${reading.b} mm.</p>
      <p class="note">${esc(lesson.moments[0].adapt)}</p>
      <form class="stack" id="cupLesson">
        ${field('by','Nickname (optional)','','e.g. Aster',60)}
        <label>How do you notice it?<select name="sense" required>
          <option value="" selected disabled>Choose a sense</option><option value="touch">By touch</option><option value="sight">By sight</option>
          <option value="sound">By sound</option><option value="smell">By smell</option></select></label>
        ${field('words','What tells you to stop? (optional)','','e.g. The fold is still there when I lift the spoon.',480,true)}
        <p class="small">The lesson will keep this comparison and the accepted measurements. The full card and the other rankings stay out. Save the card separately before leaving if you want both.</p>
        <label class="check"><input type="checkbox" required id="cupApprove"><span>The maker checked this cup and agrees to keep these details.</span></label>
        <div class="actions"><button class="primary" type="submit">Review the lesson</button>${btn('Back to the card','fourCard','link')}</div>
      </form>`,{fourCard:handoff},'Maker · New yogurt lesson')
    const form=$('#cupLesson',root)
    form.onsubmit=e=>{
      e.preventDefault()
      if(!$('#cupApprove',form).checked)return problem('Check permission before continuing.')
      if(!form.elements.sense.value)return problem('Choose how you notice this change.')
      try{
        const entries=Object.fromEntries(new FormData(form))
        onLesson(cupLesson(card,reading,entries))
      }catch(err){problem(err.message)}
    }
  }
  function observer(){
    show('What can you compare?',`<p class="fourPrompt">${esc(card.task)}</p>
      <p>Pick something you can judge across these four examples. You don’t need to know what the maker chose.</p>
      <div class="fourGrid">${fourSlots.map(i=>fourFace(card,i)).join('')}</div>
      ${field('mySign','Your sign (optional)',ownSign,'e.g. Width of the trail',64)}
      <div class="actions">${btn('Make my choices','fourObserver','primary')}</div>
      <p class="small">Your answers stay in this session. ${received?'This card came from a file. Check its source and use only familiar, low-risk examples.':''}</p>`,{
      fourObserver:()=>{
        try{ownSign=fourText($('[name=mySign]',root).value.trim()||'Closeness to what I’d try',64)}
        catch{return problem('Give your sign a short name first.')}
        work()
        order(card,ownSign,false,r=>{ownRanks=r;reveal()})
      }
    },'Your turn · Answers hidden')
  }
  const checks=[]
  function reveal(){
    selection=fourPairs(card,ownRanks)
    const {first,probe}=selection
    if(!first)return show('No clear pair yet',`<p>The maker chose <strong>${esc(fourNameOf(card,card.target))}</strong>. Every comparison with it was tied for at least one of you.</p>
      <div class="fourGrid">${fourSlots.map(i=>fourFace(card,i,mark&&i===card.target?'To copy':'')).join('')}</div>
      <p>Try a different sign, or ask to see a clearer miss. A tie doesn’t tell us the two examples feel the same.</p>
      ${btn('Use a different sign','fourNewSign','primary')}`,{fourNewSign:observer})
    show('Look at these two',`<p>${esc(card.task)} The maker picked <strong>${sampleLetter(card.target)}</strong>.</p>
      ${fourDuo(card,first,true)}${fourWords(card,first,ownSign)}
      <p>${first.same?'Both signs point to the same example here.':'Your signs point to different examples here. Both observations can be useful.'} ${probe?'Would that hold for another pair?':'The comparison only describes this pair.'}</p>
      ${probe?btn('Try another pair','fourQuiz','primary','practice'):''}
      ${recheckButtons()}
      <details><summary>Why these two?</summary><p>We kept the maker’s pick and looked for a difference that stood out in both orders. A large gap for one person can hide a tie for the other. A single pair cannot establish a rule.</p></details>`,
      {fourQuiz:quiz,...recheckActions()},card.example?'Sample · Illustrative maker choices':'Your comparison')
  }
  function cupAmounts(){
    if(!card.water)return ''
    const dose=card.water[card.target]
    return `<details><summary>What went into cup ${sampleLetter(card.target)}?</summary>
      <p>For the original pick, the card specifies 25 g of plain yogurt ${dose?'with '+dose+' g of cool water':'without added water'}. This is a starting example. Check the result again with your own yogurt.</p>
      ${waterTable(card,fourSlots)}<p class="small">${caution}</p></details>`
  }
  function recheckButtons(){
    return `<div class="actions">${btn(card.example?'Check my choice again':'Check again','fourAgain','secondary')}
      ${btn('Keep a note','fourNote','link')}</div>${cupAmounts()}`
  }
  const recheckActions=()=>({fourAgain:setupCheck,fourNote:keepNote})
  let exposed=false
  function quiz(){
    const pair=selection.probe
    chooseSide('Which did the maker put higher?',card.sign,pair,choice=>{
      exposed=true
      const hit=choice===pair.choices[0]
      const message=selection.trap?
        `In ${sampleLetter(selection.first.i)} and ${sampleLetter(selection.first.j)}, the two signs pointed to ${selection.first.same?'the same example':'different examples'}. Here they point to ${pair.same?'the same example':'different examples'}. Using your sign alone would fail on one of these pairs.`:
        'The two signs line up the same way for both pairs. That could change in another setting.'
      show(choice===null?'Here’s the maker’s choice':hit?'You picked the same one':'Look at the other one',`
        <p>${choice===null?'You left this open.':'You chose '+sampleLetter(choice)+'.'} The maker ranked <strong>${sampleLetter(pair.choices[0])}</strong> higher for “${esc(card.sign)}”.</p>
        ${fourDuo(card,pair)}${fourWords(card,pair,ownSign)}
        ${card===example?'<p>The cook chose C to show when to turn the spoon. B felt heavier. Those are two different decisions in this example.</p>':''}
        <p class="note">${message}</p>
        <details><summary>Compare with the first pair</summary>${fourDuo(card,selection.first)}${fourWords(card,selection.first,ownSign)}</details>
        ${recheckButtons()}`,recheckActions(),card.example?'Illustrated answer · Same recording':'A second comparison')
    },'Same examples · Try from memory',true)
  }
  function chooseSide(title,sign,pair,done,tag,images,cups=null){
    const ids=cups||displayFour([pair.i,pair.j])
    const items=images?card:{labels:card.labels}
    show(title,`<p class="fourPrompt">${esc(sign)}</p>
      <div class="fourGrid">${ids.map((i,k)=>cups?`<button type="button" data-cup="${k+1}">Cup ${k+1}</button>`:`<button type="button" data-side="${i}">${fourFace(items,i)}</button>`).join('')}</div>
      ${btn('Tied or hard to tell','fourOpen','plain')}`,{fourOpen:()=>done(null)},tag)
    $$('[data-cup]',root).forEach(b=>b.onclick=()=>done(cups[Number(b.dataset.cup)-1]))
    $$('[data-side]',root).forEach(b=>b.onclick=()=>done(+b.dataset.side))
  }
  let setting='original',alone=false
  function setupCheck(){
    show('Would you still pick it?',`<p>Make the comparison again. You’ll answer before any earlier choices appear.</p>
      <div class="stack tight">
      <label class="check"><input type="radio" name="fourSetting" value="original" checked><span>Use the same ${card.pictures?'pictures':'examples'}</span></label>
      ${card.example?'':`<label class="check"><input type="radio" name="fourSetting" value="new"><span>Recreate the examples with different materials or tools.</span></label>`}
      </div>
      <p class="small">${card.example?'You’ll check your own observation on the same footage. The maker is fictional.':'If the maker is here, take turns with this device. Each person answers in private. If you’re alone, only your own choice can be checked.'}</p>
      <div class="actions">${card.example?'':btn('We’re both here','fourBoth','primary')}
      ${btn('Check my choice','fourAlone',card.example?'primary':'secondary')}</div>`,
      {fourAlone:()=>beginCheck(true),fourBoth:()=>beginCheck(false)},'Check again')
  }
  function beginCheck(solo){
    checks.length=0
    alone=solo
    setting=$('[name=fourSetting]:checked',root).value
    checkPair(selection.first)
  }
  function checkPair(pair){
    const fresh=setting==='new'
    const cups=fresh&&card.water?displayFour([pair.i,pair.j]):null
    const proceed=()=>chooseSide('Which has more?',ownSign,pair,observerChoice=>{
      if(alone)return result(pair,[null,observerChoice],false,cups)
      show('Pass to the maker',`<p>Your answer is hidden. Hand over the same two examples without giving hints. The maker should make a fresh choice.</p>
        ${btn('I’m the maker','fourIsMaker','primary')}`,{fourIsMaker:()=>
        chooseSide('Which has more?',card.sign,pair,makerChoice=>{
          const replies=[makerChoice,observerChoice]
          show('Pass back to compare',`<p>Both answers are in. Check the comparison together.</p>
            ${btn('See both choices','fourReveal','primary')}`,{fourReveal:()=>result(pair,replies,false,cups)})
        },'Maker · Earlier choices hidden',!fresh,cups)},'Your answer is in')
    },'Your turn · Earlier choices hidden',!fresh,cups)
    if(!fresh)return proceed()
    if(cups)return show('Make just two cups',`<p>Use different plain yogurt. Mark two fresh cups 1 and 2. We shuffled the letters. Have a helper prepare them if you want to hide the amounts.</p>
      ${cupMethod()}${waterTable(card,cups,true)}
      <p class="small">Use the new cup numbers for both people. You’ll see how they match the letters after you answer.</p>
      <div class="actions">${btn('Hide the amounts','fourReady','primary')}${btn('Can’t make these','fourSkip','plain')}</div>`,
      {fourReady:proceed,fourSkip:()=>result(pair,[null,null],true)},'Different yogurt · New labels')
    const refs=displayFour([pair.i,pair.j])
    show('Recreate these two',`<p>${esc(card.task)}</p>
      <div class="fourGrid">${refs.map(i=>fourFace(card,i)).join('')}</div>
      <p>Use the same steps for each letter with your new materials or tools. Compare the results in front of you. The old pictures will stay hidden.</p>
      <p class="small">If you can’t match the steps or their meanings have changed, leave the comparison open. Use only familiar, low-risk tasks.</p>
      <div class="actions">${btn('I have both examples','fourReady','primary')}${btn('Can’t match these','fourSkip','plain')}</div>`,
      {fourReady:proceed,fourSkip:()=>result(pair,[null,null],true)},'Different setting')
  }
  function result(pair,replies,skipped=false,cups=null){
    const verdict=recheckContrast(pair,replies,alone)
    checks.push({pair,replies,state:verdict.state,setting,alone,skipped,cups})
    const story={
      open:['Leave this one open',skipped?'These examples couldn’t be matched. Find a fresh pair before trying the comparison again.':'A tie or missing choice leaves this pair open. Try a clearer comparison or another sign.'],
      observerAgain:['You noticed it again','Your observation repeated. The maker wasn’t here to check theirs.'],
      observerChanged:['Your choice changed','Your sign pointed the other way. The maker’s current choice is unknown.'],
      again:['Both choices repeated','You each made the same choice as before, for this one pair.'],
      changed:['Something changed','At least one choice reversed. Keep this difference in mind before using the old cue.']
    }[verdict.state]
    const label=i=>i===null?'Open':sampleLetter(i)
    const more=checks.length===1&&selection.second&&!['again','observerAgain'].includes(verdict.state)
    show(story[0],`<p>${story[1]}</p>
      ${cups?`<p class="note">Cup 1 matched ${sampleLetter(cups[0])}. Cup 2 matched ${sampleLetter(cups[1])}. The table uses the original letters.</p>`:''}
      ${setting==='new'?'<p class="kicker">Original examples</p>':''}
      ${fourDuo(card,pair)}
      <table><thead><tr><th>Sign</th><th>Before</th><th>Now</th></tr></thead>
      <tbody>${[card.sign,ownSign].map((s,i)=>`<tr><td>${i?'You':'Maker'} · ${esc(s)}</td><td>${label(pair.choices[i])}</td><td>${!i&&alone?'Absent':label(replies[i])}</td></tr>`).join('')}</tbody></table>
      ${more?btn('Check one other pair','fourAnother','primary'):''}
      <p class="small">The original card stays unchanged. This check concerns these two examples only.</p>${cupAmounts()}
      <div class="actions">${btn('Keep a note','fourNote','secondary')}${btn('Return to first pair','fourBack','plain')}</div>`,
      {fourAnother:()=>checkPair(selection.second),fourNote:keepNote,fourBack:reveal},setting==='new'?'New setting · Your report':'Repeated comparison')
  }
  function keepNote(){
    const lines=['BY FEEL · Four moments',card.task,card.example?'Illustration with scripted maker choices.':'Personal observations.',
      'Original example to copy · '+sampleLetter(card.target),'']
    if(card.water)lines.push('Per 25 g of plain yogurt, total cool water in each cup',
      fourSlots.map(i=>sampleLetter(i)+' · '+card.water[i]+' g').join('   '),'Stir each fresh portion gently ten times.',caution,'')
    const describe=(pair)=>{
      lines.push(fourNameOf(card,pair.i),fourNameOf(card,pair.j),
        'Maker · More “'+card.sign+'” in '+sampleLetter(pair.choices[0]),
        'Learner · More “'+ownSign+'” in '+sampleLetter(pair.choices[1]),'')
    }
    describe(selection.first)
    if(exposed&&selection.probe)describe(selection.probe)
    for(const [j,c] of checks.entries()){
      if(j===1&&(!exposed||selection.probe!==c.pair))describe(c.pair)
      const answer=i=>c.replies[i]===null?'open':sampleLetter(c.replies[i])
      if(c.cups)lines.push('New cups 1 and 2 correspond to '+c.cups.map(sampleLetter).join(' and ')+'.')
      lines.push(c.setting==='new'?'New setting':'Same examples',
        'Pair '+sampleLetter(c.pair.i)+' and '+sampleLetter(c.pair.j),
        c.skipped?'Could not match the examples.':(c.alone?'Maker absent':'Maker · '+answer(0))+' / Learner · '+answer(1),'')
    }
    lines.push('These comparisons apply to the examples above. Try again when the setting changes.')
    const text=lines.join('\n')
    show('Keep just these words',`<p>This note includes both people’s observations. It leaves out pictures and sound. Anyone who opens it can read it.</p>
      <div class="sheet preserve fourPreview">${esc(text)}</div>
      <label class="check"><input type="checkbox" id="fourNoteOK"><span>I’ve reviewed the words and have permission to keep both people’s observations.</span></label>
      <div class="actions">${btn('Save text note','fourSaveNote','primary')}${btn('Back to first pair','fourBack','plain')}</div>`,
      {fourBack:reveal,fourSaveNote:()=>{
        if(!$('#fourNoteOK',root).checked)return problem('Check permission before saving.')
        $('.error',root).hidden=true
        download('BY FEEL · My comparison.txt',text+'\n','text/plain;charset=utf-8')
        tell('Note prepared. Check your downloads.')
      }},'Personal comparison')
  }

  if(received&&card.water)prepareCups(card,observer)
  else if(received)observer()
  else if(fromReplay)choosePictures(fromReplay)
  else start()
}
