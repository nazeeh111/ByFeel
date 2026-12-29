import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {kitchenCard} from '../app/card.mjs'
import {examples,transfer,openTransfer} from '../app/book.mjs'
import {lessonFromFile,pocketFile} from '../app/pass.mjs'
import {spiral} from '../app/move.mjs'

test('paper keeps the kitchen evidence visible with no executable content',()=>{
  const corn=readFileSync('examples/Folding the corn.json','utf8')
  const frame=openTransfer(corn).moments[0].stills[0]
  const html=kitchenCard(corn)
  assert.equal((html.match(/<img /g)||[]).length,14)
  assert.ok(html.includes(frame))
  assert.match(html,/Apache License/)
  assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|byfeel\.notebook|id="localDecoder"/i)
  assert.match(html,/script-src 'none'/)
  assert.throws(()=>lessonFromFile(html),/reading copy/)
})
test('a card has only approved material and cannot interpret words as markup',()=>{
  const l=structuredClone(examples[0])
  l.by='Private Aunt'
  l.title='Tea & <mint>'
  l.moments[0].moves=[spiral()]
  l.moments[0].cue='Keep this literal. <img src="hidden">'
  const card=kitchenCard(transfer(l))
  assert.doesNotMatch(card,/Private Aunt|<img|<svg/)
  assert.match(card,/&lt;mint&gt;/)
  const allowed=kitchenCard(transfer(l,{movements:true,author:true}))
  assert.match(allowed,/Private Aunt/)
  assert.match(allowed,/<polyline/)
  assert.doesNotMatch(allowed,/by-feel\/1|localStorage/)
})
test('recover a lesson from data or a playable copy while ignoring active HTML',()=>{
  const mike=readFileSync('dist/Mira’s dip.html','utf8')
  const l=lessonFromFile(mike)
  assert.ok(l.moments.some(m=>m.moves))
  const shared=pocketFile(transfer(l),'<!doctype html><noscript>%%FALLBACK%%</noscript>%%CONTENT%%',
    'throw new Error("sender code")',"connect-src 'none'")
  const next=lessonFromFile(shared)
  assert.equal(next.by,'')
  assert.equal(next.title,l.title)
  assert.deepEqual(lessonFromFile(transfer(l)),next)
  assert.throws(()=>lessonFromFile(mike.slice(0,mike.indexOf('id="fromMaker"')+80)))
  assert.throws(()=>lessonFromFile('<html><p>Missing</p></html>'))
  assert.throws(()=>lessonFromFile('<script type="application/json" id="fromMaker"><img></script>'))
})
