import test from 'node:test'
import assert from 'node:assert/strict'
import {bracket} from '../app/bracket.mjs'
test('zero explanation needed for a single visible threshold',()=>{
  for(let i=1;i<=200;i++){
    const edge=i/100
    const replies=[]
    let current=bracket(0,2,replies)
    while(current.state==='ask'){
      replies.push(current.at>=edge)
      current=bracket(0,2,replies)
    }
    assert.equal(current.state,'complete')
    assert.ok(current.early<edge && current.ready>=edge && current.ready-current.early<=.25)
    assert.ok(replies.length<=5)
  }
})
test('a bad interval or an uncertain maker cannot generate a labeled pair',()=>{
  assert.equal(bracket(2,4,[true,true]).state,'earlier')
  assert.equal(bracket(2,4,[false]).state,'move')
  assert.equal(bracket(2,4,[true,false,null]).state,'unknown')
  assert.throws(()=>bracket(1,1))
})
