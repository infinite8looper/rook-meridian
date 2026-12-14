import fs from 'node:fs';
import path from 'node:path';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const source = (out,file) => path.relative(out,file).split(path.sep).map(encodeURIComponent).join('/');

// The reference can be kept between flights. Only pair it with a screenshot
// that this invocation actually finished writing.
function compare(out,frames,study,n=0){
  if(!study)return '';
  const index=frames.findIndex(frame=>frame.label===study.label);
  if(index<0)return '';
  const earlier=study.referenceLabel&&frames.find(frame=>frame.label===study.referenceLabel);
  if(study.referenceLabel&&(!earlier||earlier.file===frames[index].file))return '';
  const reference=source(out,earlier?earlier.file:study.reference),live=source(out,frames[index].file);
  const left=earlier?'Earlier capture':'Reference painting',right=earlier?'Revised capture':'Live flight';
  // Keep the original painting intact. Register its CSS cover box to the
  // captured viewport before applying the same magnifier to both layers.
  const box=!earlier&&study.camera;
  let style='';
  if(box){
    const {x,y,width,height,focusX,focusY}=box;
    if(![x,y,width,height,focusX,focusY].every(Number.isFinite)||width<=0||height<=0)
      throw Error('Invalid reference camera for '+study.label);
    style=` style="position:absolute;left:${x}%;top:${y}%;width:${width}%;height:${height}%;object-position:${focusX}% ${focusY}%"`;
  }
  return `<section class="study" id="compare${n?'-'+(n+1):''}">
  <b>${escape(study.title)} · Frame ${index+1}</b>
  <button class="comparison" type="button" aria-label="Magnify detail in both frames" aria-pressed="false">
    <img src="${live}" alt="Current game capture">
    <span><span><img src="${reference}" alt="${left}"${style}></span></span>
  </button>
  <div class="controls"><a href="${reference}">${left}</a>
    <input type="range" min="0" max="100" value="50" aria-label="${escape(study.title)} comparison">
    <a href="${live}">${right}</a></div>
  <div class="views"><button data-view="100">Show ${left}</button><button data-view="0">Show ${right}</button><button data-view="split">Restore split</button></div>
  <p>Click a detail to magnify both frames. Press B with a control focused to switch views. ${escape(frames[index].note||'')}</p>
  <script>
  (function(section){
    const slider=section.querySelector('input'),pair=section.querySelector('.comparison');
    // Keep a portrait capture and its controls visible together on desktop.
    const live=pair.querySelector('img');
    const fit=()=>{if(live.naturalHeight)pair.style.setProperty('--ratio',live.naturalWidth/live.naturalHeight)};
    live.addEventListener('load',fit,{once:true});fit();
    let split=50;
    function show(value){
      slider.value=value;
      if(value>0&&value<100)split=value;
      section.style.setProperty('--split',value+'%');
    }
    slider.oninput=()=>show(slider.valueAsNumber);
    for(const button of section.querySelectorAll('[data-view]')){
      button.onclick=()=>show(button.dataset.view==='split'?split:Number(button.dataset.view));
    }
    section.onkeydown=event=>{
      if(!event.repeat&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&event.key.toLowerCase()==='b'){
        event.preventDefault();show(slider.valueAsNumber===0?100:0);
      }
    };
    pair.onclick=event=>{
      const rect=pair.getBoundingClientRect();
      const x=event.detail?(event.clientX-rect.left)/rect.width:.5;
      const y=event.detail?(event.clientY-rect.top)/rect.height:.5;
      pair.style.setProperty('--detail',100*x+'% '+100*y+'%');
      pair.setAttribute('aria-pressed',String(pair.getAttribute('aria-pressed')!=='true'));
    };
  })(document.currentScript.parentElement);
  </script>
</section>`;
}

// Only the screenshots the browser just wrote belong to this flight. Never
// enumerate the shots directory, which may still contain an earlier run.
export function writeFlightReview(out, frames, title = 'Campaign flight', study = null) {
  const cards = frames.map(({file, label, note}, i) => {
    const src = source(out,file);
    const number = String(i + 1).padStart(2, '0');
    return `<figure id="frame-${number}">
      <a href="${src}"><img loading="lazy" alt="${escape(label)}" src="${src}"></a>
      <figcaption><a href="#frame-${number}">${number}</a> ${escape(label)}
      <small>${escape(note || '')}</small></figcaption></figure>`;
  });
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>Rook Meridian · ${escape(title)}</title>
<style>
  *{box-sizing:border-box}body{margin:4vw auto;background:#060f17;color:#effafa;font:16px/1.5 system-ui;width:min(94%,1580px)}
  header{margin:0 0 2rem}b,figcaption a{letter-spacing:.1em;text-transform:uppercase;color:#f3bf70;font:600 14px monospace}
  h1{margin:.25em 0;font-size:clamp(26px,4vw,46px)}p,small{color:#aac9d2}p{margin:0}
  main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,540px),1fr));gap:2rem}
  figure{margin:0;background:#10202c;border:1px solid #244252;scroll-margin:1rem}
  figure:target,a:focus-visible{outline:2px solid #f3bf70}img{display:block;width:100%}
  figcaption{padding:1rem}figcaption a{margin-right:.4em}small{display:block;margin-top:.4em}
  .study{--split:50%;margin:0 auto 3rem;max-width:1240px;max-width:min(1240px,max(420px,calc(160svh - 302px)))}
  .comparison{display:block;position:relative;margin:.8rem auto 0;width:100%;max-width:max(230px,calc((100svh - 192px)*var(--ratio,1.6)));background:none;border:0;padding:0;overflow:hidden;cursor:zoom-in}
  .comparison span{position:absolute;inset:0}
  .comparison>span{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
  .comparison span img{height:100%;object-fit:cover}
  .comparison[aria-pressed=true]{cursor:zoom-out}
  .comparison[aria-pressed=true]>img,.comparison[aria-pressed=true]>span>span{transform:scale(2);transform-origin:var(--detail)}
  .views{display:flex;gap:.5rem;flex-wrap:wrap;margin:.5rem 0}
  .views button{cursor:pointer;background:#10202c;color:inherit;border:1px solid #456272;padding:.6rem}
  .views button:hover,button:focus-visible{outline:2px solid #f3bf70}
  .comparison:after{content:"";position:absolute;top:0;bottom:0;left:var(--split);border-left:1px solid #f3bf70}
  .controls{display:flex;justify-content:space-between;gap:1rem;align-items:center;margin:.5rem 0}
  .controls input{flex:auto;min-width:4rem;accent-color:#f3bf70;height:2rem}.controls a{color:#c6e9ee}
</style>
<header><b>Rook Meridian / Flight recorder</b><h1>${escape(title)}</h1>
<p>Open a frame at full size. Include its number when reporting a problem.</p></header>
${(Array.isArray(study)?study:[study]).map((item,i)=>compare(out,frames,item,i)).join('\n')}
<main>${cards.join('\n')}</main></html>`;
  fs.writeFileSync(path.join(out, 'review.html'), html);
}
