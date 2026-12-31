import {noticeAgain} from './notice.mjs'

// A changed pair stays separate. Only explicit choices about the same
// two items may enter it. An absent maker cannot confirm a local example.
export function recheckContrast(pair,replies,alone=false){
  if(!pair)return {state:'open'}
  const given=v=>v===pair.i||v===pair.j
  if(!Array.isArray(replies)||replies.length!==2||!given(replies[1]))return {state:'open'}
  if(alone)return {state:replies[1]===pair.choices[1]?'observerAgain':'observerChanged'}
  if(!given(replies[0]))return {state:'open'}
  const state=noticeAgain(pair,replies)
  return {state,choices:replies.slice(),same:replies[0]===replies[1]}
}
