// Standalone, offline. Recompute public score summaries from the underlying
// records. Also check which exact application builds the host exercised.
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {join,dirname,resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lessonFromFile} from '../app/pass.mjs'
import {checkedReel} from '../app/film.mjs'
import {openTransfer} from '../app/book.mjs'
import {paperModel} from '../paper/folds.mjs'
import {kitchenCard} from '../app/card.mjs'
import {callFrames,nextCall,compareCalls} from '../app/calls.mjs'

const read=path=>readFileSync(path,'utf8')
const report=name=>JSON.parse(read('reports/'+name+'.json'))
const hash=(data,encoding='hex')=>createHash('sha256').update(data).digest(encoding)
const digest=path=>hash(readFileSync(path))
const ok=(item)=>console.log('OK',item)
const sum=a=>a.reduce((s,x)=>s+x,0)
const mean=a=>sum(a)/a.length
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} differs from ${b}`)
const sorted=a=>[...a].sort()
const plain=read('dist/BY FEEL.html')
const compiled=html=>html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
const script=compiled(plain)
const sourceHash=hash(script,'base64')
const approvedFiles=['BY FEEL','Your moment','Four moments','One spoon','Just right','Two passes','Folding the corn','Mira’s dip','Two rhythms','One pour','One fold','Two kitchens','Toast','Corn kitchen card']
assert.deepEqual(sorted(readdirSync('dist').filter(s=>s.endsWith('.html'))),sorted(approvedFiles.map(x=>x+'.html')))
const policy=html=>html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1]?.replaceAll('&#39;',"'")
const checkPolicy=(html,local=false)=>{
  const p=policy(html)
  assert.ok(p?.includes("default-src 'none'")&&p.includes("connect-src 'none'")&&p.includes("form-action 'none'"))
  const required="script-src "+(local?"'wasm-unsafe-eval' ":"")+"'sha256-"+sourceHash+"'"
  assert.ok(p.split(/;\s*/).includes(required))
  assert.equal(p.includes('worker-src blob:'),local)
  assert.doesNotMatch(p,/unsafe-eval' 'unsafe-eval|https?:|unsafe-inline'\s+['"]/)
  assert.equal((html.match(/<script>/g)||[]).length,1+(script.match(/<script>/g)||[]).length)
  assert.equal(compiled(html),script)
  assert.equal(html.includes('<script type="application/json" id="localDecoder">'),local)
  assert.doesNotMatch(html,/\b(?:src|href)=['"](?:https?:)?\/\//i)
}
function inert(html,id){
  const marker='<script type="application/json" id="'+id+'">'
  const start=html.indexOf(marker)
  if(start<0||start>html.indexOf('<script>'))return null
  const offset=start+marker.length
  return html.slice(offset,html.indexOf('</script>',offset))
}
const corn=read('examples/Folding the corn.json')
const fixture=JSON.parse(inert(plain,'kitchenExample'))
assert.deepEqual(checkedReel(fixture.reel),JSON.parse(read('examples/mix.byfeelclip')))
assert.equal(fixture.reel.images.length,40)
assert.equal(fixture.lesson,corn)
assert.deepEqual(fixture.passes,JSON.parse(read('examples/passes.json')))
assert.equal(new Set(fixture.passes).size,4)
assert.ok(!fixture.reel.pcm16)
for(const name of approvedFiles){
  const html=read('dist/'+name+'.html')
  if(name==='Corn kitchen card'){
    assert.equal(html,kitchenCard(corn))
    assert.equal((html.match(/<img\b/g)||[]).length,14)
    assert.doesNotMatch(html,/<(?:script|form|iframe|object)\b|src="https?:/i)
    assert.ok(policy(html).includes("script-src 'none'"))
    continue
  }
  checkPolicy(html)
  assert.ok(!html.includes('data:video/'))
  const example=['BY FEEL','One pour','One fold','Four moments','Two kitchens','Your moment'].includes(name)
  assert.equal(!!inert(html,'kitchenExample'),example)
  const extra=inert(html,'laterScoop')
  if(name==='Two passes')assert.deepEqual(JSON.parse(extra),[35,36,25,26].map(i=>fixture.reel.images[i]))
  else assert.equal(extra,null)
  assert.equal(html.includes('<span hidden id="startFold"></span>'),name==='One fold')
  assert.equal(html.includes('<span hidden id="startFour"></span>'),name==='Four moments')
  if(example)continue
  const l=lessonFromFile(html)
  assert.ok(l.example)
  if(name==='Folding the corn')assert.deepEqual(l,openTransfer(corn))
  if(name==='Just right')assert.equal(l.moments[0].replay.calls.v,2)
  if(name==='One spoon'){
    const r=l.moments[0].replay
    assert.equal(callFrames(r.images).length,12)
    assert.equal(r.calls.sets.length,2)
    assert.equal(compareCalls(12,...r.calls.sets.map(s=>s.answers)).focus.i,8)
  }
  if(name==='Mira’s dip')assert.ok(l.moments.some(m=>m.moves?.length))
  if(name==='Two passes'){
    const a=l.moments[0].approach
    assert.equal(a.rule,'direction')
    assert.deepEqual(a.passes.flatMap(p=>p.images),fixture.passes)
  }
  if(name==='Two rhythms')assert.ok(l.twoWays&&l.moments.every(m=>m.moves?.length===3))
  if(name==='Toast')assert.ok(l.moments[0].shade)
}
ok('Portable app, twelve interactive entry points or lessons, script-free card, embedded licenses and resource policy')

const digestGroup=(set,prefix=true)=>{
  for(const [k,h] of Object.entries(set)){
    const path=prefix?'app/'+k+'.mjs':k
    if(path.startsWith('work/')&&!existsSync(path))continue
    assert.equal(digest(path),h,'File digest differs from evidence for '+path)
  }
}
for(const name of ['questions','glass','missing-rules','mixed-rules','lines']){
  const r=report(name)
  digestGroup(r.digests||r.sha256)
}
for(const name of ['speeds','coach','windows','window-test','return'])digestGroup(report(name).digests,false)
for(const name of ['WATER','LINES']){
  const pinned=[...read('research/'+name+'.md').matchAll(/^\s*([a-f\d]{64})  (\S+)$/gm)]
  assert.ok(pinned.length>=2)
  for(const [,h,p]of pinned)assert.equal(digest(p),h,'Recorded development choice '+p)
}
// Check both the observations the camera rule depends on and its refusals.
// Replaying the integer implementation is optional on systems without C++17.
for(const name of ['views','grip','grip-color','objects','next-objects','boards','board-audit'])
  digestGroup(report(name).sha256,false)
const boards=report('boards'),audit=report('board-audit')
const boardRows=Object.values(boards.photos)
assert.equal(boardRows.length,26)
assert.deepEqual(sorted(Object.keys(boards.photos)),sorted(Object.keys(audit.rows)))
for(const [photo,{between,same}] of Object.entries(boards.photos)){
  const {right,wrong,open}=between.parallel
  assert.deepEqual(audit.rows[photo],[right,wrong,open,same.parallel.wrong,same.n])
}
for(const [name,group] of Object.entries(boards.totals)){
  assert.equal(group.n,sum(boardRows.map(r=>r[name].n)))
  for(const [key,counts] of Object.entries(group)){
    if(key==='n')continue
    for(const field of ['right','wrong','open']){
      assert.equal(counts[field],sum(boardRows.map(r=>r[name][key][field])))
      if(name==='same')assert.equal(counts.right,0)
    }
    assert.equal(counts.right+counts.wrong+counts.open,group.n)
  }
}
const {between,same}=boards.totals
assert.deepEqual([between.n,between.parallel.right,between.parallel.wrong,between.parallel.open],[64584,64184,0,400])
assert.deepEqual([same.n,same.parallel.wrong,same.ratio.wrong,same.edge.wrong],[12948,0,12946,937])
const views=report('views')
for(const [key,count,calls] of [['HH',840,319],['HR',210,90]]){
  const panel=views.panels[key],tasks=Object.values(panel.tasks)
  const {shared}=panel.summary.fifth.policies
  assert.equal(sum(tasks.map(t=>t.segments)),panel.raw)
  assert.equal(sum(tasks.map(t=>t.eligible)),count)
  assert.equal(panel.count,count)
  assert.equal(sum(tasks.map(t=>t.sharedCalls)),calls)
  assert.equal(sum(tasks.map(t=>t.sharedWrong)),shared.wrong)
  assert.deepEqual([shared.correct,shared.wrong],[calls,0])
  for(const {projected,policies} of Object.values(panel.summary)){
    assert.equal(projected,count*views.settings.projections)
    for(const stats of Object.values(policies))assert.equal(sum(Object.values(stats)),projected)
  }
}
for(const [key,returned,verified,complete] of [['grip',2,2,0],['grip-color',8,7,6]]){
  const tasks=Object.values(report(key).tasks)
  const counts=['opportunities','returned','verified','endToEnd'].map(k=>sum(tasks.map(t=>t[k])))
  assert.deepEqual(counts,[7,returned,verified,complete])
}
const moves=report('next-objects'),baseline=report('objects').tasks
for(const [task,row] of Object.entries(moves.original)){
  const start=baseline[task]
  assert.equal(row.eligible,start.eligible)
  assert.equal(row.first.offered,start.rows.earlier.suggested)
  assert.equal(row.first.joint9,start.rows.earlier.joint9)
}
for(const [group,eligible,previous,offered,hits] of [['original',35,9,27,23],['additional',19,5,9,5]]){
  const cases=Object.values(moves[group])
  for(const {eligible,queries,first,expanded,correction} of cases){
    assert.equal(eligible,queries.length)
    assert.equal(first.joint9,queries.filter(q=>q.earlier).length)
    assert.equal(expanded.joint9,queries.filter(q=>q.updated).length)
    assert.equal(expanded.offered,queries.filter(q=>q.source!=='ask').length)
    assert.equal(correction.oneOfThree,queries.filter(q=>q.options).length)
    assert.ok(correction.earliest<=correction.oneOfThree)
    assert.ok(queries.every(q=>!q.earlier||q.updated))
  }
  assert.equal(sum(cases.map(t=>t.eligible)),eligible)
  assert.equal(sum(cases.map(t=>t.first.joint9)),previous)
  assert.equal(sum(cases.map(t=>t.expanded.offered)),offered)
  assert.equal(sum(cases.map(t=>t.expanded.joint9)),hits)
}
for(const [key,count] of [['earliest',11],['oneOfThree',16]])
  assert.equal(sum(Object.values(moves.additional).map(t=>t.correction[key])),count)
ok('Per-view board audit, angle checks, independent grayscale run and follow-up object results')
const locations=report('placement'),exact=report('placement-audit')
digestGroup(locations.sha256,false)
digestGroup(exact.sha256,false)
const entries=Object.entries(locations.photos)
assert.equal(entries.length,31)
assert.equal(exact.rows,3416)
assert.equal(exact.computed,exact.rows)
for(const [name,fresh,n] of [['development',false,1456],['newViews',true,1960]]){
  const g=locations[name]
  const photos=entries.filter(([key])=>key.startsWith('data')===fresh).map(([,v])=>v)
  assert.equal(photos.length,fresh?5:26)
  assert.equal(sum(photos.map(v=>v.n)),n)
  assert.equal(g.n,n)
  for(const k of ['center','ratio','midpoint']){
    close(sum(photos.map(v=>v[k].mean*v.n))/n,g[k].mean)
    close(Math.max(...photos.map(v=>v[k].max)),g[k].max)
  }
  for(const k of fresh?['box','corner','pointAgain','chosen']:['box']){
    for(const f of ['usable','computed','missed','outside'])assert.equal(sum(photos.map(v=>v[k][f])),g[k][f])
    close(sum(photos.map(v=>v[k].width*v[k].computed))/g[k].computed,g[k].width)
    close(sum(photos.map(v=>v[k].usedWidth*v[k].usable))/g[k].usable,g[k].usedWidth)
  }
  const controlled=locations[fresh?'sameNew':'sameDevelopment']
  const total=n*(photos.length-1)
  for(const counts of Object.values(controlled.scores))assert.equal(sum(Object.values(counts)),total)
  assert.equal(controlled.draw.offered+controlled.draw.open,total)
  assert.ok(controlled.draw.withinThree<=controlled.draw.offered)
  close(controlled.draw.meanPx/288,controlled.draw.meanFraction)
  assert.equal(controlled.scores.guard.wrong,exact.falseEqual[Number(fresh)])
}
assert.deepEqual([locations.development.box.usable,locations.newViews.box.usable],[1099,1960])
assert.deepEqual([locations.sameNew.draw.withinThree,locations.sameDevelopment.scores.fivePoints.wrong],[7840,76])
assert.deepEqual(exact.falseEqual,[0,0])
for(const [k,comp] of Object.entries(locations.between)){
  const n=sum(Object.values(exact.between[k]))
  assert.deepEqual(comp.guard,exact.between[k])
  for(const stats of Object.values(comp))assert.equal(sum(Object.values(stats)),n)
}
const {guard,fivePoints}=locations.between.all
assert.deepEqual([guard.right,guard.wrong,guard.open,fivePoints.right,fivePoints.wrong],[811596,0,615284,1269300,0])
for(const q of Object.values(locations.questions)){
  assert.equal(q.used,locations.development.box.usable+locations.newViews.box.usable)
  assert.equal(q.answers,q.used*99)
  assert.equal(q.covered+q.ambiguous+q.uncovered,q.answers)
  assert.equal(q.wrong,0)
  assert.equal(q.used,sum(Object.values(q.scales)))
}
assert.deepEqual([locations.questions.planned.separated,locations.questions.double.separated],[2041,1549])
const camera=report('line-camera')
assert.equal(camera.sha256,hash(plain))
for(const [name,h]of Object.entries(camera.inputs)){
  assert.ok(['left02.jpg','right04.jpg'].includes(name))
  const path='work/boards/'+name
  if(existsSync(path))assert.equal(digest(path),h)
}
for(const w of [320,390,1024]){
  const {screens,linedepth:m,placeruler,linetry}=camera.runs[w]
  assert.equal(screens.length,22)
  assert.ok(['linephoto','placeruler','linetry','linecompare','lineexact','pairpaper','pairreads','pairpaperend'].every(s=>screens.includes(s)))
  assert.ok(m.low<=4000&&m.high>=4000&&m.rule==='start'&&m.answer===20)
  assert.equal(+linetry.guide,Math.round(m.mark*2/300))
  assert.equal(+placeruler.ruler,Number((m.mark*20/25400).toFixed(1)))
}
ok('Placement ranges, corrections, size questions and photographic browser trials')
const folds=report('fold-replay'),foldAudit=report('fold-audit'),forms=report('print')
for(const r of [folds,foldAudit,forms])digestGroup(r.sha256,false)
const foldTotals=folds.all
for(const rows of [folds.sources,folds.contrasts]){
  for(const [key,value] of Object.entries(foldTotals))
    assert.equal(sum(Object.values(rows).map(r=>r[key])),value)
}
assert.equal(foldTotals.pairs,3*exact.rows)
assert.equal(foldTotals.invalid,3*folds.byInput.invalid)
assert.equal(foldTotals.eligible+foldTotals.uncertain+foldTotals.invalid,foldTotals.pairs)
assert.equal(folds.byInput.unique+folds.byInput.none+folds.byInput.ambiguous+folds.byInput.wrong,3*folds.byInput.usable)
assert.deepEqual([foldTotals.pairs,foldTotals.eligible,foldTotals.fixed,folds.bestFixed.count,foldTotals.offered],
                 [10248,8236,3373,6540,7451])
assert.deepEqual(folds.bestFixed.first,[33,80])
assert.equal(foldTotals.ideal,foldTotals.offered)
assert.equal(sum(Object.values(folds.first)),foldTotals.offered)
assert.equal(sum(Object.values(folds.second)),foldTotals.offered)
assert.equal(foldTotals.wrongChecks,4*foldTotals.offered)
assert.equal(foldTotals.duplicateChecks,2*foldTotals.offered)
assert.deepEqual([foldTotals.wrongPass,foldTotals.duplicatePass,foldTotals.swappedPass],[0,0,0])
assert.deepEqual([foldAudit.plans,foldAudit.integerComparisons],[foldTotals.offered,35071062])
const handout=paperModel()
assert.deepEqual(handout.plan.map(p=>p.n),[130,220])
const totalsPerMaker=handout.tables.map(rows=>sum(rows.map(([,lo,hi])=>hi-lo+1)))
assert.deepEqual(totalsPerMaker,[40,84])
for(const name of ['A4','Letter']){
  const m=forms.files[name]
  assert.equal(m.sha256,digest('paper/Paper-folds-'+name+'.pdf'))
  assert.deepEqual([m.verifiedTicks,m.pages,m.rulerPairsChecked],[704,4,56502])
  assert.deepEqual(m.compatiblePerMaker,totalsPerMaker)
}
ok('Four-mark tests, incompatible continuations and two fixed-size paper keys')
const crossover=report('crossover'),replication=report('crossover-check'),background=report('history')
digestGroup(crossover.digests,false)
digestGroup(background.digests,false)
assert.equal(replication.verifier,digest('research/check-crossover.mjs'))
assert.equal(replication.result,digest('reports/crossover.json'))
assert.deepEqual([crossover.normal,crossover.repeatedCookRecipe],[164,47])
for(const mode of ['shared','different']){
  const c=crossover[mode],r=replication[mode]
  assert.equal(c.comparisons,r.n)
  assert.equal(c.groups,r.groups)
  assert.equal(c.counts.guarded.robust,r.win)
  assert.equal(c.counts.guarded.reversed,r.reversed)
  assert.equal(c.context.samePast,r.matchingHistory.n)
  assert.equal(r.matchingHistory.win+r.differentHistory.win,r.win)
  assert.equal(r.matchingHistory.reversed+r.differentHistory.reversed,r.reversed)
  close(c.groupMeans.guarded.robust,r.mean)
  assert.ok(c.leaveOneGroupOut[0]<=r.mean&&r.mean<=c.leaveOneGroupOut[1])
}
assert.deepEqual([replication.shared.win,replication.shared.reversed,replication.shared.n],[14,2,22])
for(const group of [background.all,background.otherRecipes]){
  assert.equal(group.comparisons,group.groups*4)
  assert.equal(group.stepListMismatch,0)
  for(const r of Object.values(group.methods)){
    for(const field of [r.selected,r.unrestrictedHere])assert.equal(sum(Object.values(field)),r.offered)
    close(r.coverage,r.offered/group.comparisons)
    close(r.winYield,r.selected.robust/group.comparisons)
    close(r.reversalDifference,(r.selected.reversed-r.unrestrictedHere.reversed)/r.offered)
  }
}
const past=background.all.methods.history
assert.deepEqual([background.all.groups,past.offered,past.selected.reversed,past.unrestrictedHere.reversed],[72,234,44,65])
ok('Cross-kitchen timing and history comparisons, independent counts and coverage')
const marks=report('mark-first')
digestGroup(marks.digests,false)
for(const conditions of Object.values(marks.results))for(const [kind,group]of Object.entries(conditions)){
  const control=group.methods.noCheck
  assert.equal(group.cases,kind==='inside'?660:480)
  assert.equal(group.cases,control.candidates+group.initialRefusals+group.notUnique)
  for(const m of Object.values(group.methods)){
    assert.equal(m.suggested,m.close+m.far+m.impossible)
    assert.equal(m.close+m.closeLost,control.close)
    assert.equal(m.far+m.impossible+m.mistakesPrevented,control.far+control.impossible)
  }
}
assert.equal(marks.results[2].outside.methods.chosen4.mistakesPrevented,34)
assert.equal(marks.results[2].outside.methods.chosen4.closeLost,116)
const closeups=report('zoom')
digestGroup(closeups.source,false)
assert.deepEqual([closeups.files.reserved,closeups.files.kept,closeups.primary],[96,96,2])
for(const t of [1,2,5]){
  const c=closeups.results[t]
  assert.equal(c.cases,closeups.files.kept*3)
  assert.equal(c.hit,c.first+c.half+c.quarter)
  assert.equal(c.questions,c.cost+c.extra)
  assert.equal(c.hit-c.binary,c.gainOverBinary-c.lossToBinary)
  assert.equal(c.hit-c.matched,c.gainOverMatched-c.lossToMatched)
  assert.ok(c.hit<=c.full&&c.full<=c.cases)
}
const primary=closeups.results[2]
assert.deepEqual([primary.full,primary.first,primary.hit,primary.grid,primary.binary,primary.matched],[169,80,168,43,169,152])
const blood=report('windows'),independent=report('window-audit'),trial=report('window-test')
assert.equal(independent.sha256,blood.tableSHA256)
assert.equal(independent.rows,2912)
assert.equal(trial.ordered.runs,91)
assert.equal(trial.ordered.hit,78)
assert.equal(trial.ordered.exactlyOne,49)
assert.equal(trial.water.hit,66)
assert.equal(trial.mistakes.runs,trial.mistakes.priorConflict+trial.mistakes.caughtByCheck+trial.mistakes.misleadingAgreement)
const returns=report('return')
for(const r of returns.table){
  assert.equal(r.clean.interviews,(r.n+1)*(r.n+2)/2)
  assert.equal(r.replies,3*r.paths)
  assert.ok(r.max<=7&&r.replies<=999)
  for(const totals of [r.clean,r.mistakes]){
    assert.equal(totals.choices,totals.interviews*r.n)
    assert.equal(totals.direct+totals.inferred+totals.abstain,totals.choices)
    assert.equal(totals.inferredErrors,0)
  }
}
assert.equal(returns.table.at(-1).replies,705)
assert.deepEqual([returns.sensory.all.interviews,returns.sensory.all.inferred,returns.sensory.all.inferredErrors],[1118,1713,446])
ok('Blood and independent search, missed moments and hidden choice interviews')
const calls=report('calls'),table=report('call-design')
assert.equal(calls.design,digest('reports/call-design.json'))
assert.equal(calls.source,digest('app/calls.mjs'))
assert.equal(table.digest,digest('app/call-paths.mjs'))
for(const {n,clean,direct,ordered,atPicture}of calls.tests){
  const answers=Array.from({length:n+1},(_,t)=>{
    const v=[]
    while(v.length<5){
      const i=nextCall(n,v)
      if(i===null)break
      assert.ok(!v.some(([j])=>i===j))
      v.push([i,i>=t])
    }
    return v
  })
  let seen=0,robust=0,here=0
  for(let t=0;t<n;t++)for(let u=t+1;u<=n;u++){
    const r=compareCalls(n,answers[t],answers[u])
    if(r.focus)seen++
    if(r.atPicture)here++
    if(r.earlier===1)robust++
    assert.equal(Boolean(r.earlier),u-t>=3)
  }
  assert.deepEqual([n*(n+1)/2,seen,robust,here],[clean,direct,ordered,atPicture])
}
assert.equal(calls.tests.at(-1).atPicture,52)
assert.equal(calls.panels[0].methods.adaptive.direct,3400)
assert.equal(calls.panels[0].methods.adaptive.oppositeElsewhere,74)
const questions=report('questions')
assert.equal(questions.source_count,questions.counts.checked_sources+questions.counts.unseparated)
assert.equal(questions.counts.valid_answer_pairs,302374)
const policies=report('glass').perGroup
for(const [key,r] of Object.entries(policies)){
  assert.equal(r.canFit+r.impossible,r.cases,key)
  assert.ok(r.hits<=r.offered&&r.overflows<=r.impossible)
}
assert.deepEqual(['uniform','adaptive','bounded'].map(p=>policies[p+'/0.05/2'].hits),[370,382,743])
const photos=report('lines').results.test
for(const [k,v] of Object.entries(photos.report)){
  const err=photos.rows.map(row=>row[k]).map((x,i)=>x===null||x===undefined?null:
    Math.min(...[x].flat().map(y=>Math.abs(y-photos.rows[i].truth)))).filter(Number.isFinite)
  assert.equal(err.length,v.n,'Photographs, '+k)
  close(mean(err),v.mean)
  assert.equal(err.filter(x=>x<=.05).length,v.within5)
}
ok('Exact question branches, model digests, simulated trials and real photograph scores')
const water=report('water-test')
const usable=water.results.filter(s=>s.checks)
const totals=[]
for(const clip of usable){
  assert.equal(clip.checks.length,9)
  const points=clip.checks.filter(p=>p.estimate!==null)
  const score=k=>mean(points.map(p=>Math.abs(p[k]-p.truth)))
  close(clip.error,score('estimate'),.00002)
  close(clip.clockError,score('clock'),.00002)
  close(clip.pitchError,score('pitch'),.00002)
  totals.push({error:score('estimate'),clock:score('clock'),pitch:score('pitch'),n:points.length})
}
assert.deepEqual([water.results.length,usable.length,sum(totals.map(r=>r.n)),totals.filter(r=>r.error<r.clock).length],[30,21,167,17])
close(mean(totals.map(r=>r.error)),water.summary.meanAbsoluteError,.00002)
close(mean(totals.map(r=>r.clock)),water.summary.meanAbsoluteClockError,.00002)
close(mean(totals.map(r=>r.pitch)),water.summary.meanPitchOnlyError,.00002)
const g=report('gestures')
for(const r of g.symbols) {
  assert.equal(r.queries,r.pairs*4)
  if(!r.queries)assert.deepEqual(r.correct,{})
  else assert.deepEqual(sorted(Object.keys(r.correct)),sorted(Object.keys(g.correct)))
}
for(const k of Object.keys(g.correct))assert.equal(g.correct[k],sum(g.symbols.map(r=>r.queries?r.correct[k]:0)))
assert.equal(sum(g.symbols.map(r=>r.queries)),5384)
assert.equal(g.correct.full3,4897)
const speed=report('speeds'),change=report('variation'),coach=report('coach')
assert.equal(change.source,digest('reports/speeds.json'))
assert.equal(change.script,digest('research/variation.mjs'))
for(const [condition,section] of Object.entries(speed.rates)){
  const speeds=condition==='changed'?['fast','slow']:[condition]
  for(const [key,stats] of Object.entries(section)){
    const rows=speed.tasks.flatMap(t=>speeds.map(s=>t.results[s][key]))
    assert.equal(sum(rows.map(r=>r.pairs)),stats.pairs*speeds.length)
    for(const k of ['n','detail','center','ends','full','gaveSide','rightSide'])assert.equal(sum(rows.map(p=>p[k]||0)),stats[k])
  }
}
for(const c of Object.values(coach.speed)){
  assert.equal(sum(Object.values(c.tasks).map(p=>p.labels)),c.feedback)
  assert.equal(sum(Object.values(c.tasks).map(p=>p.failures)),c.incorrect)
  assert.equal(c.incorrect+c.correct,c.feedback)
  assert.equal(sum(Object.values(c.other))+c.feedback,c.cases)
}
assert.deepEqual([coach.speed.changed.cases,coach.speed.changed.feedback,coach.speed.changed.correct],[3200,704,655])
ok('Public sound and stroke measurements recomputed from saved rows')

const docs=['README.md','NOTICE.md','BRIEF.md',...['examples','study','research','docs'].flatMap(dir=>readdirSync(dir).filter(n=>n.endsWith('.md')).map(n=>join(dir,n)))]
for(const file of docs){
  const txt=read(file)
  const links=[...txt.matchAll(/\]\(([^)\n]+)\)/g),...txt.matchAll(/<img [^>]*src="([^"]+)"/g)]
  for(const [,href]of links){
    if(/^(?:#|https?:)/.test(href))continue
    const p=resolve(dirname(file),decodeURIComponent(href.split('#')[0]))
    assert.ok(!relative(process.cwd(),p).startsWith('..')&&existsSync(p)&&statSync(p).isFile(),'Local link '+file+' to '+p)
  }
}
ok('Local documentation links')
const inventory=report('release'),firstUse=report('first-use')
assert.equal(inventory.version,JSON.parse(read('package.json')).version)
assert.equal(firstUse.manifest,digest('reports/release.json'))
assert.deepEqual(sorted(firstUse.pages.map(x=>x.file)),sorted(approvedFiles.map(f=>f+'.html')))
assert.ok(firstUse.pages.every(p=>p.steps.length>0))
for(const [name,steps] of [
  ['BY FEEL.html',['replyboth','boardstart','boardview','boardside','foldreveal','foldspecial']],
  ['One fold.html',['guidefold','guidehands']],
  ['Four moments.html',['fourcompare','fourdemo','fourfirst','fourquiz','fourtrap','foursolo']],
  ['Two passes.html',['backbeat','passanswer','mirrored','mirrortest','mirrorback']]
])assert.ok(steps.every(s=>firstUse.pages.find(p=>p.file===name).steps.includes(s)))
for(const file of approvedFiles){
  const name=file+'.html'
  assert.equal(inventory.sha256[name],digest('dist/'+name),'Release changed '+name)
}
assert.equal(inventory.sha256['Start here.txt'],digest('docs/START.txt'))
assert.equal(inventory.sha256['BY FEEL.html'],hash(plain))
ok('First-use examples and approved standalone checksums')
assert.equal(Object.keys(inventory.sha256).length,22)
for(const name of ['A4','Letter'])assert.equal(inventory.sha256['Paper-folds-'+name+'.pdf'],forms.files[name].sha256)
for(const name of ['other-sign','notice','display','display-other','recent']){
  const data=report(name)
  for(const [path,h] of Object.entries(data.hashes)){
    assert.match(path,/^(app|research|reports)\/[a-zA-Z0-9-]+\.(mjs|py|md|json)$/)
    assert.equal(digest(path),h,'Recheck '+name+' after changing '+path)
  }
}
const perception=report('other-sign').primary
assert.deepEqual(perception.counts,{cases:12180,noDesign:11648,tiedReply:242,conflict:175,rule:115})
assert.equal(perception.repeat.fourAgain,3)
assert.deepEqual([perception.all.four.correct,perception.all.four.wrong],[39,37])
const observed=report('notice')
for(const [key,n,kept,one] of [['chocolate',4872,2404,2185],['bottles',288,222,208],
  ['pictures',672,580,529],['changed',1344,242,229]]){
  const data=observed[key].each
  assert.deepEqual([data.cases,data.shared.again,data.maker.again],[n,kept,one])
  assert.equal(sum(Object.values(data.shared)),n)
}
assert.equal(report('display-other').opportunities,209664)
assert.equal(report('display-other').scores.retry.again,64914)
const indexCheck=report('recent')
for(const [key,n,middle,moved] of [['original',896,467,489],['other',800,490,465],['grip',6207,4950,4758]]){
  const {parts,total}=indexCheck[key]
  assert.deepEqual([total.opportunities,total.middle.nine,total.recent.nine],[n,middle,moved])
  for(const k of ['recent','middle','ends','largest','strict','visual']){
    for(const m of ['six','nine','twelve','exact'])assert.equal(sum(Object.values(parts).map(p=>p[k][m])),total[k][m])
    assert.ok(total[k].exact<=total[k].six&&total[k].six<=total[k].nine&&total[k].nine<=total[k].twelve&&total[k].twelve<=n)
  }
}
assert.ok(!script.includes('function recentMinimax')&&!script.includes('function signRepair'))
assert.ok(script.includes('function lastSections')&&script.includes('function fourPairs'))
ok('Panel replays, reconsidered alternatives, time index and evidence digests')
const keys=report('keyboard')
assert.equal(keys.sha256,digest('dist/Four moments.html'))
for(const w of [320,390,1024]){
  const k=keys.runs[w]
  assert.ok(k.space===12&&k.clicks===12&&k.tab>=12&&k.untrusted===0&&k.notes&&k.order)
}
ok('Scripted native keyboard path through Four moments')
const dom=report('dom')
assert.equal(dom.sha256,hash(plain),'Repeat tests/dom.mjs with the current build')
assert.ok(dom.checks.length>=15)
const engine=report('engine')
assert.equal(engine.sha256,hash(plain),'Repeat tests/views.mjs with the current build')
const names=read('tests/engine.m').match(/SCREENS"\] \?: @"([^"]+)"/)[1].split(',')
for(const s of ['ownmark','pairproof','pairredact','freshblind','freshrevise','freshexception','boardview','edgecheck','edgedone','foldreveal','foldspecial','lineshare','linewithout','foldtest','foldfour','foldchange','foldcopy',
  'fourtrap','fourchanged','fourreader','cupshidden','cupsreveal','lastchoose','camerabuffer','cameraimage',
  'cameradiscard','cupsguide','cupsaccept','cupsadapt','cupssecond','cupsmemory','cupsswitch','cupsclear'])
  assert.ok(names.includes(s))
for(const w of [320,390,768,1024,1440]){
  const states=engine.runs[w]
  assert.deepEqual(states.map(v=>v.screen),names)
  assert.ok(states.every(x=>x.width===w&&x.heading))
  assert.ok(engine.covers[w].colored>.05*engine.covers[w].checked)
  assert.ok(states.find(s=>s.screen==='cameraimage').sample.equalCrop)
}
assert.equal(engine.screenChecks,names.length*5)
ok(engine.screenChecks+' WebKit screen records and '+dom.checks.length+' DOM journeys on this digest')
const media=report('movies')
assert.deepEqual(media.cases.map(c=>c.sample),['mp4','phone','pour'])
for(const c of media.cases){
  if(existsSync(c.source))assert.equal(digest(c.source),c.sourceSHA256)
  assert.ok(c.checks.every(t=>t.pass&&!t.errors.length))
  assert.ok(c.checks[1].result.picks&&c.checks[1].result.duration)
}
for(const c of media.cases.slice(0,2)){
  const start=c.checks.find(s=>s.name==='fourallow').result
  const choice=c.checks.find(s=>s.name==='fourfrommovie').result
  assert.ok(start.equalCrop&&choice.selected.length===4&&new Set(choice.selected).size===4)
  assert.equal(choice.selected[choice.mark],start.selected)
  assert.ok(c.checks.find(s=>s.name==='fourresume').pass)
}
assert.equal(media.cases[1].checks.at(-1).name,'fastclean')
for(const name of ['phonebegin','phonedots','phoneproof','trytiming','tryresume','tryinside','midpoint','quarter','tryback'])assert.ok(media.cases[1].checks.some(t=>t.name===name))
assert.equal(media.cases[2].checks.at(-1).name,'glassdone')
assert.ok(media.cases[2].checks.some(t=>t.name==='markfirst'))
assert.ok(media.cases[2].checks.some(t=>t.name==='soundcheck'))
assert.match(media.cases[2].checks[1].result.scan,/Picture and sound/)
if(existsSync('BY FEEL.html')){
  assert.equal(media.sha256,digest('BY FEEL.html'),'Repeat tests/movies.mjs with the current local installation')
  checkPolicy(read('BY FEEL.html'),true)
  ok('Movie report matches the local installation')
}else ok('Movie records present. Optional local decoder is outside this copy.')
console.log('Consistency verified. These checks do not measure human learning.')
