import test from 'node:test'
import assert from 'node:assert/strict'
import {rulesFor,possibilities,nextQuestion,advice} from '../app/rules.mjs'
test('all monotone cases, no forced unobserved answer after three replies',()=>{
  for(const dims of [2,3]){
    const all=rulesFor(dims)
    assert.equal(all.length,dims===2?4:18)
    for(const hidden of all) {
      const m={second:dims===3?'shine':'',change:'unknown',replies:[]}
      for(let k=0;k<4;k++){
        const {fits,max}=possibilities(m)
        assert.ok(fits.includes(hidden))
        for(let mask=1;mask<max;mask++){
          const r=advice(m,mask)
          if(r.basis==='answer'||r.basis==='inferred')assert.equal(+r.doIt,hidden[mask])
          if(r.basis==='missing') assert.equal(new Set(fits.map(v=>v[mask])).size,2)
        }
        const q=nextQuestion(m)
        if(q.status!=='question')break
        assert.ok(k<3)
        m.replies.push({mask:q.mask,doIt:Boolean(hidden[q.mask])})
      }
      if(dims===2)assert.equal(nextQuestion(m).status,'covered')
    }
  }
})
test('clock and cue disagreement, contradiction, unresolved other cause',()=>{
  const m={change:'wait'}
  assert.equal(nextQuestion(m).mask,1)
  assert.deepEqual(advice(m,2),{basis:'answer',doIt:false})
  assert.equal(advice(m,1).basis,'missing')
  assert.equal(advice({change:'other'},2).basis,'another')
  const bad={second:'firm',replies:[{mask:1,doIt:true},{mask:3,doIt:false}]}
  assert.equal(nextQuestion(bad).status,'conflict')
  assert.equal(advice(bad,2).basis,'conflict')
})
