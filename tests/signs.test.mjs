import test from 'node:test'
import assert from 'node:assert/strict'
import {signPlan,signRepair,signRules,signResult,signFollow} from '../research/signs.mjs'

const ids=[0,1,2,3], edges=ids.flatMap(i=>ids.filter(j=>j>i).map(j=>[i,j]))
const four=[0,1,2,3]
const ranks=ids.flatMap(a=>ids.flatMap(b=>ids.flatMap(c=>ids.map(d=>[a,b,c,d]))))
  .filter(row=>new Set(row).size===Math.max(...row)+1)
const gap=(row,i,j)=>Math.sign(row[i]-row[j])
const who=(row,direction,q)=>gap(row,q.i,q.j)===direction?q.i:q.j

// Test by deleting each single example and checking for a surviving
// distinction of every pair of possible rules, without calling the planner.
function independentlySafe(orders){
  const outcomes=orders.flatMap(row=>[row,row.map(n=>-n)])
  const available=edges.filter(([i,j])=>orders.every(o=>o[i]!==o[j]))
  return ids.every(exclude=>edges.every(([a,b])=>
    available.some(([i,j])=>i!==exclude&&j!==exclude&&
      gap(outcomes[a],i,j)!==gap(outcomes[b],i,j))))
}
function sameOn(orders,other,kept){
  return edges.every(([i,j])=>!kept.includes(i)||!kept.includes(j)||
    orders.every((row,k)=>gap(row,i,j)===gap(other[k],i,j)))
}
test('every weak order of four examples, whole-example errors, missing votes and minimal repairs',()=>{
  assert.equal(ranks.length,75)
  const cases=ranks.flatMap(a=>ranks.map(b=>[a,b]))
  const all=cases.filter(independentlySafe)
  // Three pairs forming a triangle survive the deletion of any vertex,
  // but their complement is a star. Requiring both kinds rules this out.
  let strict=0
  const hist=[0,0,0,0]
  for(const orders of cases){
    const plan=signPlan(orders)
    assert.equal(!!plan,independentlySafe(orders))
    if(plan){
      assert.equal(plan.length,4)
      for(const same of [false,true]){
        assert.deepEqual(plan.filter(q=>q.same===same).flatMap(q=>[q.i,q.j]).sort(),ids)
      }
      if(orders[0].join()==='0,1,2,3'&&new Set(orders[1]).size===4)strict++
      for(const axis of [0,1])for(const direction of [-1,1]){
        const answers=plan.map(q=>who(orders[axis],direction,q))
        const solved=signResult(plan,answers)
        assert.deepEqual(solved,{state:'possible',axis,direction})
        for(const id of ids)for(const mask of [1,2,3]){
          let nth=0
          const damaged=answers.map((v,k)=>{
            const {i,j}=plan[k]
            if((i===id||j===id)&&(mask&(1<<nth++)))return i+j-v
            return v
          })
          assert.equal(signResult(plan,damaged).state,'conflict')
        }
        for(const i of ids)assert.equal(signResult(plan,answers.with(i,null)).state,'open')
      }
    }
    const fix=signRepair(orders)
    assert.ok(signPlan(fix.ranks))
    const retained=ids.filter(i=>!fix.replace.includes(i))
    assert.ok(sameOn(orders,fix.ranks,retained))
    hist[fix.replace.length]++
    if(!plan&&fix.replace.length>1){
      // Rule out any strictly cheaper repair, even one introducing ties.
      const keeps=fix.replace.length===3?edges:ids.map(i=>ids.filter(j=>j!==i))
      assert.ok(!all.some(other=>keeps.some(keep=>sameOn(orders,other,keep))))
    }
  }
  assert.equal(strict,4)
  assert.equal(hist.reduce((a,b)=>a+b),5625)
  assert.equal(hist[0],all.length)
})

test('use all examples to seek a challenge. Ignore scalar units and never reverse a missing choice',()=>{
  const a=[1,2,3,4,5,6],b=[1,3,2,4,6,5]
  assert.equal(signPlan([a.slice(0,4),b.slice(0,4)]),null)
  const plan=signPlan([a,b])
  assert.deepEqual(plan,signPlan([a.map(n=>n*n),b.map(n=>n*2+99)]))
  const answers=plan.map(q=>who(b,-1,q))
  assert.equal(signRules(plan.slice(0,2),answers.slice(0,2)).length,2)
  assert.deepEqual(signResult(plan.slice(0,2),answers.slice(0,2)),{state:'open'})
  const rule=signResult(plan,answers)
  assert.deepEqual(rule,{state:'possible',axis:1,direction:-1})
  for(const i of [0,1]){
    assert.equal(signFollow(rule,i,1-i),'agreed')
    assert.equal(signFollow(rule,i,i),'opposite')
    assert.equal(signFollow(rule,null,i),'open')
    assert.equal(signFollow(rule,i,null),'open')
    assert.equal(signFollow({state:'open'},i,i),'open')
  }
  for(const broken of [[a,b.slice(0,3)],[a,b.with(0,NaN)],[[1,2],[1,2]],[],[a,b,[]]])
    assert.throws(()=>signPlan(broken))
  assert.throws(()=>signRules(plan,[-1]))
  assert.throws(()=>signRepair([a,b]))
})
