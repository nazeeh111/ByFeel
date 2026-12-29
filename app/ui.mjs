export const $=(s,root=document)=>root.querySelector(s)
export const $$=(s,root=document)=>Array.from(root.querySelectorAll(s))
export function esc(s) {
  return String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
}
export function stamp(t) {
  if(t===null) return ''
  const tenths=Math.round(t*10)
  return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10
}
export const sym={
  book:'M4 5q4-2 8 1q4-3 8-1v14q-4-2-8 1q-4-3-8-1z M12 6v14',
  plus:'M12 4v16M4 12h16',
  practice:'M5 8a8 8 0 1 1 0 8M5 4v5h5M10 9l5 3-5 3z',
  import:'M3 19v-5m18 5v-5M3 19h18M12 3v12m-5-5 5 5 5-5',
  share:'M3 20v-6m18 6v-6M3 20h18M12 15V3M7 8l5-5 5 5',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  film:'M3 6h12v12H3z M15 10l6-3v10l-6-3z',
  arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
  trash:'M3 6h18M10 10v7m4-7v7M8 6l1-3h6l1 3M6 6l1 15h10l1-15',
  glass:'M5 3h14l-2 18H7L5 3Zm1 7h12M8 14h4M8 17h2',
  speaker:'M4 9h4l5-5v16l-5-5H4zM17 8q4 4 0 8M20 5q6 7 0 14',
  close:'M5 5l14 14M5 19 19 5',
  help:'M9 8a3 3 0 0 1 6 0c0 3-3 3-3 6M12 17v.2 M22 12a10 10 0 1 0-20 0a10 10 0 1 0 20 0',
  edit:'M4 16L16 4l4 4L8 20H4zM13 7l4 4',
  check:'M4 12l5 5L20 6',play:'M6 4v16l13-8z',
  timer:'M9 3h6m-3 0v3m0 4v4l3 2M20 14a8 8 0 1 0-16 0a8 8 0 1 0 16 0',
  menu:'M3 6h18M3 12h18M3 18h18'
}
export const icon=name=>`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${sym[name]||''}"/></svg>`
export const btn=(label,act,style='secondary',glyph='')=>`<button type="button" class="${style}" data-act="${esc(act)}">${glyph?icon(glyph):''}${esc(label)}</button>`
export function bind(actions,root=$('#main')) {
  $$('[data-act]',root).forEach(b=>{
    const f=Object.hasOwn(actions,b.dataset.act) && actions[b.dataset.act]
    if(f)b.onclick=()=>f(b)
  })
}
export const field=(name,label,value='',hint='',limit=480,multi=false,required=false)=>`<label>${esc(label)}
  ${multi?`<textarea rows="2"`:`<input type="text" value="${esc(value)}"`} name="${name}" maxlength="${limit}" ${required?'required':''} placeholder="${esc(hint)}">${multi?esc(value)+'</textarea>':''}</label>`
export const num=(name,label,min=10,max=110,step=1)=>`<label>${esc(label)}<input type="number" required name="${name}" step="${step}" inputmode="decimal" min="${min}" max="${max}"></label>`
export const choiceList=(options,selected)=>Object.entries(options).map(([k,v])=>`<option value="${esc(k)}" ${k===selected?'selected':''}>${esc(v)}</option>`).join('')
let toast
export function clearStatus(){
  clearTimeout(toast)
  $('#status').textContent=''
}
export function tell(message){
  clearTimeout(toast)
  const el=$('#status')
  el.textContent=message
  toast=setTimeout(()=>{el.textContent=''},5500)
}
export function errorAt(el,message) {
  el.hidden=false
  el.textContent=message
  el.setAttribute('tabindex','-1')
  el.focus()
}
export function modal(title,body,close=()=>{}){
  let d=$('#dialog')
  if(d.open)d.close()
  // The native close event can arrive after the next dialog opens. Keep
  // late cleanup callbacks on the old instance, away from the new media.
  if(d.childElementCount){
    const next=d.cloneNode(false)
    d.replaceWith(next)
    d=next
  }
  d.innerHTML=`<div class="dialogHead"><h2 id="dialogTitle">${esc(title)}</h2><button type="button" class="plain" id="close" aria-label="Close">${icon('close')}</button></div>${body}`
  $('#close').onclick=()=>d.close()
  d.addEventListener('close',()=>{close();if(!d.open)d.replaceChildren()},{once:true})
  d.showModal()
  return d
}
export function confirmAction(title,message,yes,fn) {
  const d=modal(title,`<p>${esc(message)}</p><div class="actions">${btn('Cancel','cancel')}${btn(yes,'ok','danger')}</div>`)
  bind({cancel:()=>d.close(),ok:()=>{d.close();fn()}},d)
}
export function download(filename,content,type='application/json'){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([content],{type}))
  link.download=filename
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),15000)
}
export function frames(m) {
  if(!m.stills.length)return ''
  return `<div class="frames">${[...m.stills].reverse().map((src,i,arr)=>{
    const early=arr.length===2&&i===0
    return `<figure><img src="${esc(src)}" alt="${esc(early?m.early||'Earlier in the demonstration':m.cue)}"><figcaption>${early?'Before':'At the change'} · ${stamp(early?m.near:m.at)}</figcaption></figure>`
  }).join('')}</div>`
}
export function speak(text) {
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService && /^en\b/i.test(v.lang))
  if(!voice){tell('No local English voice found. The text is on screen.');return}
  const utterance=new SpeechSynthesisUtterance(text)
  utterance.voice=voice;utterance.rate=.91
  speechSynthesis.cancel();speechSynthesis.speak(utterance)
}
export const attribution=l=>l.by?esc(l.by):'No name attached'
export const panelError='<p role="alert" class="error" hidden></p>'
export const caution='This is a texture check. Keep dairy cold. Avoid milk if allergic. The app cannot check food safety.'
