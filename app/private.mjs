// Password protection is a transport option for ONE already-approved
// lesson. The notebook and paper / playable editions are always plaintext.
import {openTransfer} from './book.mjs'
import {$,btn,bind,download,errorAt,panelError} from './ui.mjs'

export const lockHeader='BY FEEL private lesson 1\n'
const lockUnavailable='This browser can’t lock or open protected lessons here. Use a browser with Web Crypto in a secure context.'
const badFile='This protected file is incomplete, damaged or from a different version.'
export function canLock(){
  return typeof crypto!=='undefined'&&!!crypto.subtle&&typeof crypto.getRandomValues==='function'&&typeof TextEncoder==='function'&&typeof TextDecoder==='function'
}
export function privateText(s){
  return typeof s==='string'&&s.startsWith('BY FEEL private lesson ')
}
function secretValue(p){
  if(typeof p!=='string'||p.length>512||[...p.trim()].length<16)throw Error('Use at least 16 characters. Several unrelated random words work well.')
  return p.normalize('NFC')
}
async function lessonKey(pass,salt){
  const bytes=new TextEncoder().encode(secretValue(pass))
  try{
    const input=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey'])
    return await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
      input,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  }finally{bytes.fill(0)}
}
function lessonParams(iv){
  return {name:'AES-GCM',iv,additionalData:new TextEncoder().encode(lockHeader),tagLength:128}
}
function lesson64(b){
  if(b.toBase64)return b.toBase64()
  let txt=''
  for(let i=0;i<b.length;i+=8192)txt+=String.fromCharCode(...b.subarray(i,i+8192))
  return btoa(txt)
}
export async function lockCopy(text,pass){
  if(!canLock())throw Error(lockUnavailable)
  openTransfer(text)
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
  const key=await lessonKey(pass,salt)
  const data=new TextEncoder().encode(text)
  try{
    if(data.length>4500000)throw Error('Remove some pictures or sounds and try again.')
    const out=await crypto.subtle.encrypt(lessonParams(iv),key,data)
    const packed=new Uint8Array(28+out.byteLength)
    packed.set(salt);packed.set(iv,16);packed.set(new Uint8Array(out),28)
    return lockHeader+lesson64(packed)
  }finally{data.fill(0)}
}
export async function unlockCopy(text,pass){
  if(!canLock())throw Error(lockUnavailable)
  if(typeof text!=='string'||!text.startsWith(lockHeader)||text.length>6000200)throw Error(badFile)
  const body=text.slice(lockHeader.length)
  if(!body||body.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(body))throw Error(badFile)
  let packed
  try{
    const binary=atob(body)
    packed=new Uint8Array(binary.length)
    for(let i=0;i<binary.length;i++)packed[i]=binary.charCodeAt(i)
  }catch{throw Error(badFile)}
  if(packed.length<=44||packed.length>4500044)throw Error(badFile)
  const key=await lessonKey(pass,packed.subarray(0,16))
  let bytes
  try{
    bytes=new Uint8Array(await crypto.subtle.decrypt(lessonParams(packed.subarray(16,28)),key,packed.subarray(28)))
  }catch{throw Error('Could not unlock this lesson. Check the passphrase and the file. Nothing was saved.')}
  try{
    return openTransfer(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  }finally{bytes.fill(0)}
}
const passwordInput=(name,label)=>`<label>${label}<input type="password" name="${name}" required maxlength="512" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`
function showPassword(root){
  $('#showPhrase',root).onchange=e=>{
    for(const box of root.querySelectorAll('[name=secret],[name=repeat]'))box.type=e.target.checked?'text':'password'
  }
}
const visiblePhrase='<label class="check"><input type="checkbox" id="showPhrase">Show passphrase on this screen</label>'
export function lockForm(d,makeText){
  if(!canLock())return errorAt($('.error',d),lockUnavailable)
  const first=$('#shareOptions',d)
  const box=$('#lockPanel',d)
  const text=makeText()
  box.hidden=false;first.hidden=true
  box.innerHTML=`<form class="stack" id="makeLock" autocomplete="off">
    <p>Use a long, unique passphrase, such as several unrelated random words. Keep it somewhere separate. Without it there’s no recovery.</p>
    ${passwordInput('secret','Passphrase · at least 16 characters')}
    ${passwordInput('repeat','Type the same passphrase again')}
    ${visiblePhrase}${panelError}
    <button type="submit" class="primary">Lock and download</button>
    <p class="small" role="status"></p>
    <p class="small">Use Open a lesson to test your copy before relying on it. The notebook stays readable. Give the passphrase separately to someone you trust.</p>
    ${btn('Back to sharing options','backSelections','link','back')}</form>`
  const form=$('#makeLock',box),secret=$('[name=secret]',form),repeat=$('[name=repeat]',form)
  showPassword(form)
  d.scrollTop=0;secret.focus()
  const clear=()=>{secret.value='';repeat.value='';box.replaceChildren()}
  d.addEventListener('close',clear,{once:true})
  bind({backSelections:()=>{clear();first.hidden=false;box.hidden=true;$('[data-act=lock]',d).focus()}},form)
  form.onsubmit=async e=>{
    e.preventDefault()
    const submit=$('button[type=submit]',form),error=$('.error',form)
    if(submit.disabled)return
    if(secret.value.normalize('NFC')!==repeat.value.normalize('NFC'))return errorAt(error,'The two passphrases differ. Type them again.')
    try{
      secretValue(secret.value)
      error.hidden=true;submit.disabled=true;secret.disabled=true;repeat.disabled=true
      $('[role=status]',form).textContent='Locking the copy on this device…'
      const result=await lockCopy(text,secret.value)
      if(!d.open||!form.isConnected)return
      download('BY FEEL · Private lesson.byfeel',result,'application/octet-stream')
      clear();d.close()
    }catch(err){
      if(form.isConnected)errorAt(error,err.message||'Could not protect the lesson. Nothing was downloaded.')
    }finally{
      submit.disabled=false;secret.disabled=false;repeat.disabled=false
      if(form.isConnected)$('[role=status]',form).textContent=''
    }
  }
}
export function unlockForm(root,text,receive){
  if(!canLock())throw Error(lockUnavailable)
  if(!text.startsWith(lockHeader))throw Error(badFile)
  root.innerHTML=`<form id="readLock" class="stack" autocomplete="off">
    <h2>Protected lesson</h2><p>Opening it shows a temporary preview. Saving in the notebook or printing makes a readable copy.</p>
    ${passwordInput('secret','Passphrase for this lesson')}${visiblePhrase}${panelError}
    <button class="primary" type="submit">Unlock on this device</button><p role="status" class="small"></p></form>`
  const form=$('#readLock',root),secret=$('[name=secret]',form)
  showPassword(form);secret.focus()
  form.onsubmit=async e=>{
    e.preventDefault()
    const submit=$('button[type=submit]',form)
    if(submit.disabled)return
    submit.disabled=true;secret.disabled=true
    $('.error',form).hidden=true
    $('[role=status]',form).textContent='Opening on this device…'
    try{
      const lesson=await unlockCopy(text,secret.value)
      if(form.isConnected)receive(lesson)
    }catch(err){
      if(form.isConnected)errorAt($('.error',form),err.message)
    }finally{
      secret.value='';secret.disabled=false;submit.disabled=false
      if(form.isConnected)$('[role=status]',form).textContent=''
    }
  }
}
