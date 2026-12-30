import {cueNames,responseNames,judgmentNames,openTransfer,sampleMethod} from './book.mjs'
import {placeRecord} from './place-view.mjs'
import {esc,stamp,frames,caution} from './ui.mjs'
import {situation} from './rules.mjs'
import {audible} from './ear.mjs'
import {showPalette} from './color.mjs'
import {strokeView,surface} from './trace.mjs'
import {twoGlasses,glassSummary,ruleText,checkWording} from './glass-view.mjs'
import {passRecord,passStyle} from './pass-view.mjs'
import {clipCredit} from './example.mjs'
import {detailSummary} from './two-ways.mjs'
import {callCss,callRecord} from './decision.mjs'
import {clipLicense} from './credit.mjs'

const paperStyle=`
:root{color-scheme:light;--teal:#10574f;--soft:#e8eee7;font:17px/1.52 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#202d29;background:#f2f1e8}
*{box-sizing:border-box}body,h1,h2,p,figure,blockquote,dl,dd{margin:0}
body{max-width:49rem;margin:1.4rem auto;overflow-wrap:anywhere;padding:clamp(1.1rem,5vw,3.9rem);background:#fffef9;border-radius:1rem}
header,footer,.line{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;justify-content:space-between}
header{padding-bottom:1.1rem;border-bottom:2px solid var(--teal);margin-bottom:1.4rem}
header strong{font:1.64rem/1 Georgia,serif;letter-spacing:-.06em;color:var(--teal)}
h1,blockquote,.cue{font-family:Georgia,serif;font-weight:400;line-height:1.13;letter-spacing:-.025em}
h1{font-size:clamp(2.2rem,7.5vw,3.2rem)}blockquote,.cue{font-size:clamp(1.5rem,5vw,2.1rem)}
blockquote{color:var(--teal);margin:.8rem 0}h2{font-size:1.03rem}
h3{font-size:1rem;margin:1rem 0 .2rem}article,section{margin-top:1.6rem;padding-top:1.5rem;border-top:1px solid #c5cfc3}
article>*+*,section>*+*,figure+figure{margin-top:.9rem}
p,dd,blockquote,figcaption{white-space:pre-wrap}
.sub,figcaption,small,footer{font-size:.87rem;color:#505d58}h1+p,.by+p{margin-top:.55rem}
.by{font-weight:600;color:var(--teal)}dt{margin-top:.65rem;font-weight:600}
.frames,.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}
.frames figure,.tiles figure{margin:0}img,.glassPicture{display:block;width:100%;height:auto;border-radius:.65rem}
.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}.tiles .mark img{outline:3px solid var(--teal)}
.tiles figcaption{text-align:center;font-size:.76rem}
figcaption{padding-top:.26rem}audio{width:100%}
.motionPad{width:10rem;max-width:100%;height:auto}.guidePath{stroke:var(--teal);stroke-width:5;fill:none;stroke-linecap:round}
.firstDot{fill:#944222}.finishDot{fill:white;stroke:#944222;stroke-width:3}
.glassPicture{max-width:25rem;margin-inline:auto;background:#f1f1e9}
.actions{display:flex;align-items:flex-end;gap:1rem;flex-wrap:wrap}.colorSample{display:flex;gap:.6rem;align-items:center}.swatch{width:2.6rem;height:2.6rem;border-radius:50%}small{display:block}
details{margin-top:1rem}summary{color:var(--teal);cursor:pointer;padding-block:.6rem}
pre{font:13px/1.5 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
footer{margin-top:2rem;padding-top:1rem;border-top:1px solid var(--teal)}.emphasis{background:var(--soft);border-radius:.8rem;padding:.85rem 1rem}
@media(max-width:600px){body{margin:0;border-radius:0}.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media print{body{max-width:none;margin:0;padding:0}body,:root{background:white;font-size:11pt}article,section,figure,.frames,.tiles,.emphasis{break-inside:avoid}.swatch{print-color-adjust:exact}audio,details{display:none}.tiles{grid-template-columns:repeat(6,minmax(0,1fr))}img{max-height:42mm;object-fit:contain}h1{font-size:24pt}blockquote{font-size:16pt}.glassPicture{max-height:55mm}}
`

function illustratedRule(d){
  const g=d.source,q=d.check?.answer??d.answers.at(-1)
  return `<div class="emphasis">
    <strong>${d.confirmed?ruleText(d.confirmed):'The maker left the rule open'}</strong>
    ${q?twoGlasses(g,q,q.stop):''}
    <p>Original glass. ${glassSummary(g)}</p>
    ${d.answers.map((v,i)=>`<p>Picture ${i+1}. ${glassSummary(v)}</p>`).join('')}
    ${d.check?`<p>Check glass. ${glassSummary(d.check.answer)}</p>`:''}
    ${d.check||d.preview?`<p>${esc(checkWording(d))}</p>`:''}
    <p class="sub">The gold band marks the starting liquid. The changed glasses are imagined. Check your own glass with cool water.</p>
  </div>`
}
function cardMoment(m,i,illustration=false){
  const row=(term,s)=>s?`<dt>${term}</dt><dd>${esc(s)}</dd>`:''
  return `<article>
    <div class="line"><h2>${i+1} · ${cueNames[m.sense]}</h2>${m.at===null?'':`<small>${stamp(m.at)} in the recording</small>`}</div>
    ${frames(m)}
    ${m.sense==='show'&&!m.stills.length&&!m.replay&&!m.approach?'<p class="sub">The pictures were left out. Ask the maker to show you the change.</p>':''}
    ${m.replay?`<div class="tiles">${m.replay.images.map((src,j)=>`<figure class="${j===m.replay.mark?'mark':''}">
       <img alt="Silent replay frame ${j+1}" src="${esc(src)}"><figcaption>${j===m.replay.mark?'Cue':j+1}</figcaption></figure>`).join('')}</div>`:''}
    ${m.approach?passRecord(m.approach,illustration):''}
    ${m.place?placeRecord(m.place):''}
    ${m.replay?.calls?callRecord(m.replay,null,true):''}
    ${audible(m)}
    ${showPalette(m)}
    ${m.moves?.length?`<div class="actions">${m.moves.map((move,j)=>`<figure>${surface(strokeView(move),'Path '+(j+1)+'. '+m.action)}<figcaption>Solid dot to open circle${move.seconds?' · '+move.seconds+' s':''}</figcaption></figure>`).join('')}</div>`:''}
    <blockquote>${esc(m.cue)}</blockquote>
    <p>${esc(m.action)}</p>
    ${m.glass?illustratedRule(m.glass):''}
    <dl>${row('Also look for',m.second)}${row('Too soon',m.early)}${row('Too far',m.late)}
    ${m.rise!==undefined?row('On replay','About '+m.rise+'% of the tracked rise. Check the visible water line. This does not tell you how full the glass is.') : ''}
    ${m.change==='unknown'||m.glass?row('When the setting changes',m.adapt):row('If the usual time passes first',[responseNames[m.change],m.adapt].filter(Boolean).join(' · '))}</dl>
    ${m.replies?.length?`<h3>When the signs disagree</h3>${m.replies.map(r=>`<p>${esc(situation(m,r.mask))} <strong>${r.doIt?'Act now':'Wait'}</strong></p>`).join('')}`:''}
  </article>`
}

// Deliberately script-free. The only data in the document are the approved
// words, visible diagrams and measurements, selected images, and audio.
export function kitchenCard(text){
  const l=openTransfer(text)
  const status=l.credit?'Real footage · Illustrative cues':l.example?'Illustrative example':'Kitchen card'
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="referrer" content="no-referrer">
<title>${esc(l.title)} · BY FEEL</title><style>${paperStyle}${l.moments.some(m=>m.approach)?passStyle:''}${l.moments.some(m=>m.replay?.calls)?callCss:''}</style></head>
<body><header><strong>BY FEEL</strong><small>${status}</small></header>
<main>
<h1>${esc(l.title)}</h1>
${l.by?`<p class="by">${esc(l.by)}’s way</p>`:''}
<p>${esc(l.instruction)}</p>
${l.twoWays?`<section class="emphasis"><h2>Two versions of the same move</h2>
  <p>${l.moments.every(m=>m.moves)?esc(detailSummary(l.moments.map(m=>m.moves))):'This copy leaves out movement data.'}</p></section>`:''}
${l.moments.map((m,i)=>cardMoment(m,i,!!l.credit)).join('')}
${l.kind==='yogurt'?`<section><h2>The spoon test</h2><p>${sampleMethod}</p>
  ${l.samples.map(t=>`<p>${t.a} × ${t.b} mm · <strong>${judgmentNames[t.y+1]}</strong></p>`).join('')}
  <p class="sub">${l.example?'These sample values are illustrative. ':''}${caution}</p></section>`:''}
${l.credit?`<section><p class="sub">${esc(clipCredit)}</p><details><summary>Source and license</summary><pre>${esc(clipLicense)}</pre></details></section>`:''}
</main>
<footer>Keep the sign in mind. Next time, make your own call before you look back.</footer>
</body></html>`
}
