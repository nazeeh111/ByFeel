import {esc} from './ui.mjs'
import {openTransfer} from './book.mjs'

// Copy only the immutable shell embedded when building and the approved
// envelope. Never serialize the live page, file controls, video or notebook.
export function pocketFile(text,shell,source,policy) {
  const lesson=openTransfer(text)
  if(!source || !shell || !policy || !policy.includes("connect-src 'none'"))
    throw Error('Use Download lesson to save this copy as data.')
  const safe=text.replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  const fallback=`<h1>${esc(lesson.title)}</h1><p>${esc(lesson.instruction)}</p>${lesson.moments.map((m,i)=>`<h2>${i+1}. ${esc(m.cue)}</h2><p>${esc(m.action)}</p><p>${esc(m.adapt)}</p>`).join('')}`
  const executable='<script>'+source+'</scr'+'ipt>'
  const contents='<script type="application/json" id="fromMaker">'+safe+'</scr'+'ipt>'
  return shell.replace('%%POLICY%%',()=>esc(policy))
    .replace('%%CONTENT%%',()=>contents+executable)
    .replace('%%FALLBACK%%',()=>fallback)
}
// Read the inert lesson block as text. No DOMParser, script execution,
// iframe, stylesheet or media load from a sender's HTML.
export function lessonFromFile(text) {
  if(typeof text!=='string')throw Error('Choose a BY FEEL lesson file.')
  const trimmed=text.trimStart()
  if(!trimmed.startsWith('<'))return openTransfer(trimmed)
  const open='<script type="application/json" id="fromMaker">'
  const close='</scr'+'ipt>'
  const start=trimmed.indexOf(open)
  const end=start<0?-1:trimmed.indexOf(close,start+open.length)
  if(start<0||end<0||end-start-open.length>4500000)
    throw Error('Choose a playable lesson or JSON file. A kitchen card is a reading copy.')
  const data=trimmed.slice(start+open.length,end)
  if(data.includes('<'))throw Error('Invalid lesson data. Nothing was saved.')
  return openTransfer(data)
}
export function envelopeFromPage(doc){
  const element=doc.getElementById('fromMaker')
  if(!element)return null
  return openTransfer(element.textContent)
}
