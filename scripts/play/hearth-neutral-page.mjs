import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';

// Older reference manifests already commit to the ordered set of PNGs.
// Recover each digest without changing the study ID or moving any feedback.
export function reviewFrames(site,{ids,reference,angles,framing,frames}){
 if(!reference){
   // The original Hearth fitting predates per-frame hashes. Its mesh IDs
   // cannot distinguish two lighting passes. Only recognize the 36 PNGs
   // checked against the original review, in manifest order.
   const legacy=frames===undefined,verified={};
   for(const role of Object.keys(ids))for(const angle of Object.keys(angles))for(const crop of Object.keys(framing)){
     const file='still-'+role+'-'+angle+'-'+crop+'.png';
     if(legacy)verified[file]=digest(readFileSync(join(site,file)));
     else if(!/^[0-9a-f]{64}$/.test(frames?.[file]))throw Error('Missing render digest for '+file);
   }
   if(!legacy)return frames;
   if(digest(JSON.stringify(verified))!=='741803416b8259d3e823d6be31f52708fde4e27b2d659648972bdc494e0177b8')
     throw Error('Unknown or altered pre-hash fitting. Generate a separate study.');
   return verified;
 }
 const sheets={};
 for(const crop of Object.keys(framing)){
   const file='still-'+reference+'-sheet-'+crop+'.png';
   sheets[file]=digest(readFileSync(join(site,file)));
 }
 if(digest(Object.values(sheets).join(''))!==ids[reference])throw Error('Review images have changed. Generate a separate study.');
 return sheets;
}

export function writeFittingPage(site,art){
 const manifest=readFileSync(join(site,'neutral.json'));
 const hashes=reviewFrames(site,JSON.parse(manifest));
 const output=join(site,'neutral.html');
 writeFileSync(output,fittingHTML(manifest,hashes,art));
 console.log('Wrote',output);
}

export function fittingHTML(manifest,hashes,art){
 const {ids,framing,reference}=JSON.parse(manifest);
 const cast=reference?{[reference]:art.title}:{rook:'Elias Rook',kade:'Kade',bartender:'Olin Marr'};
 const title=art?.model?art.title:reference?cast[reference]+' · Reference art':'Neutral fittings';
 return `<!doctype html>
<html lang="en" data-store="browser"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Rook Meridian</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#10161d;color:#e9edef;font:15px/1.45 system-ui,sans-serif}
main{max-width:1600px;margin:auto;padding:18px 3vw}
header,nav,section,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,footer{justify-content:space-between}
small,figcaption{font:12px/1.5 ui-monospace,monospace;color:#bdc9d1}
small{letter-spacing:.14em;text-transform:uppercase;color:#ebbd7a}
h1{margin:0;font-size:25px;font-weight:540}
a{color:#f7cc8b}nav{margin:12px 0;gap:6px}
nav a{padding:.38em .77em;text-decoration:none;font-weight:500;color:#c6d1da;background:#1e2a36;border-radius:5px}
nav a[aria-current=true]{background:#f0c585;color:#121a21}
nav a:hover{box-shadow:0 0 0 1px #f0c585}
section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px}
figure{margin:0;min-width:0}
figcaption{padding:6px 0;display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap}
b{color:white;font:500 15px system-ui,sans-serif}
.stage{display:grid;place-items:center;position:relative;overflow:hidden;
 background:repeating-linear-gradient(0deg,#daeaff0c 0 1px,transparent 1px 10%),
 radial-gradient(ellipse at 50% 41%,#69737c,#434e59 64%,#303942)}
.stage img{display:block;position:relative;z-index:1;object-fit:contain;width:100%}
.body img{height:clamp(390px,calc(100svh - 226px),1060px)}
.body:before{content:"";position:absolute;bottom:1.8%;width:63%;height:4%;
 background:radial-gradient(ellipse,#0b101695,transparent 68%)}
.face img{aspect-ratio:1}
footer,details{margin-top:14px;color:#afbdc9;font-size:14px}
summary{cursor:pointer;color:#f7cc8b}
svg{display:block;width:100%}
aside{display:grid;grid-template-columns:1fr 1fr;gap:1px}
@media(max-width:760px){main{padding:10px}body{font-size:13px}section{min-width:690px}nav a{padding:.28em .5em}#scroll{display:block;min-width:0;overflow-x:auto}.body img{height:480px}}

.surface{position:relative;max-width:100%;width:fit-content}
.stage img{cursor:crosshair;width:auto;height:auto;max-width:100%;max-height:clamp(385px,calc(100svh - 255px),1060px)}
#tools{font-size:14px;margin-bottom:5px;color:#c2d6e3}
#status{margin-left:auto;font:12px ui-monospace,monospace}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:#2b3d4d;padding:.45em .86em;border:1px solid #445867;border-radius:6px}
button:hover{border-color:#f7cc8b}
.pin{position:absolute;z-index:3;border:2px solid white;transform:translate(-50%,-50%);border-radius:50%;padding:0;
 width:23px;height:23px;font:bold 12px system-ui;color:#141c24;box-shadow:0 1px 6px #000a}
.hidden-pins .pin{display:none}
.change{background:#ff966d}.keep{background:#61e1b6}.question{background:#d2b4ff}
dialog{background:#18232e;color:#f3f5f6;border:1px solid #5c6b78;border-radius:12px;width:min(460px,96vw);padding:18px}
dialog::backdrop{background:#060c14af}
fieldset{border:none;padding:0;margin:0;min-width:0}
#detail{margin-top:12px;height:min(24vh,235px);background:#47535f no-repeat;cursor:crosshair;position:relative}
#detail:after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:13px;height:13px;border-radius:50%;border:2px solid #ffe191;box-shadow:0 0 2px #111, inset 0 0 2px #111}
.kinds{margin:14px 0}
label{cursor:pointer}
dialog p{font-size:13px;color:#c2d6e3;margin:6px 0}
#part,textarea{box-sizing:border-box;width:100%;padding:8px;border-radius:6px;background:#0f171d;border:1px solid #485968;margin:4px 0}
.save{background:#f0c585;color:#121a21}
#warning,#remove{color:#ffad87}
#list{margin-top:12px}
#list button{display:block;white-space:pre-wrap;width:100%;text-align:left;overflow-wrap:anywhere;margin-top:7px}
.sheets #rack{display:block;min-width:0}
.sheets .stage img{aspect-ratio:auto;max-height:calc(100svh - 182px)}
.sheets .stage{background:#151d25}
.sheets .body:before{display:none}
.sheets nav:empty{display:none}
.sheets .stage .surface{margin:auto}
@media(max-width:760px){.sheets .stage img{max-width:none;max-height:76svh}.sheets .stage,.sheets .surface{width:max-content;max-width:none}}
</style>
<main class="${reference?'sheets':''}">
<header><div><small>Rook Meridian &nbsp; / &nbsp; ${art?.model?"Model review":reference?"Art review":"Hearth"}</small><h1>${title}</h1></div><nav id="size" aria-label="Framing"></nav></header>
<nav id="who" aria-label="Cast"></nav>
<nav id="angle" aria-label="Camera"></nav>
<header id="tools"><span>Click ${reference&&!art.model?'the reference':'a model'} to pin feedback.${art?.model?' <a id="compare" href="inspect.html" target="_blank">Compare with artwork ↗</a>':''}</span><span id="status" role="status">Loading notes…</span><button id="count">Notes</button><button id="toggle" aria-pressed="false">Hide pins</button></header>
<div id="scroll"><section id="rack"></section></div>
${art?.model?'<footer>Neutral model · feedback stays with these renders · use ↗ for the original size</footer>':reference?'<footer>Imagegen references · use ↗ for the original image · angles are approximate</footer>':`<footer><span>Fixed pose · shared scale and lights · use ↗ for full resolution</span><span>Fitting IDs appear above each view.</span></footer>
<details><summary>Illustrated references</summary>
<p>These are the character drawings. Clothing hides some features, and the drawings have different lighting and lenses.</p>
<section>${Object.entries(cast).map(([role,name])=>`<figure><figcaption>${name}</figcaption><aside>${[0,512].map(y=>`<svg viewBox="${role==='bartender'?512:0} ${y} 512 512" role="img" aria-label="${name} ${y?'profile':'front'}"><image width="1024" height="1024" href="assets/art/${role==='rook'?'arrival-faces':'hearth-bar-cast'}.webp"/></svg>`).join('')}</aside></figure>`).join('')}</section>
</details>`}
</main>
<dialog id="note" aria-labelledby="which">
<form id="editor"><fieldset id="fields">
<header><b id="which"></b><button type="button" id="zoom">1× / 2×</button></header>
<div id="detail" title="Click to refine the pin"></div>
<p>Click inside the detail view to move the pin. Notes stay with this render.</p>
<header class="kinds">
<label><input type="radio" name="kind" value="keep"> Keep</label>
<label><input type="radio" name="kind" value="change"> Change</label>
<label><input type="radio" name="kind" value="question"> Unsure</label>
</header>
<input id="part" maxlength="90" placeholder="Part (optional)" aria-label="Part">
<textarea id="comment" required maxlength="3000" rows="3" aria-label="Feedback" placeholder="What should stay or change?"></textarea>
<p id="warning" role="alert"></p>
<header><button type="button" id="dismiss">Cancel</button><button type="button" id="remove">Delete</button><button class="save">Save note</button></header>
</fieldset></form></dialog>
<dialog id="notebook" aria-label="All notes"><form method="dialog">
<header><b>All notes</b><button type="button" id="export">Export JSON</button><button>Close</button></header>
<div id="list"></div>
</form></dialog>
<script>
const reference=${JSON.stringify(reference||null)},framing=${JSON.stringify(framing)},ids=${JSON.stringify(ids)},cast=${JSON.stringify(cast)};
const who={all:'All three',...cast},sizes=${JSON.stringify(art?.sheets||{body:'Full body',face:'Head & shoulders'})};
const angles=reference?{sheet:'${art?.model?'Model':'Reference art'}'}:{front:'Front',quarter:'40°',profile:'90°',back:'Back',reverse:'−90°',other:'−40°'};
const el=id=>document.getElementById(id);
const disk=document.documentElement.dataset.store==='disk',key='rook.fittings.'+Object.values(ids).join('.')+'${!reference?'.'+Object.values(hashes).join('.'):''}';
const study='${digest(manifest).slice(0,16)}',hashes=${JSON.stringify(hashes)};
const labels={keep:'Keep',change:'Change',question:'Unsure'};
const describe=n=>cast[n.role]+' · '+sizes[n.crop]+' · '+angles[n.angle];
const fileFor=n=>'still-'+n.role+'-'+n.angle+'-'+n.crop+'.png';
const imageURL=file=>hashes[file]?file+'?render='+hashes[file]:file;
let review=null,draft=null,zoom=1;

async function init(){
 try{
   if(disk){
     const reply=await fetch('notes');
     if(!reply.ok)throw Error();
     review=await reply.json();
     if(review.study!==study||Object.keys(ids).some(role=>review.ids[role]!==ids[role]))throw Error();
   }else review=JSON.parse(localStorage.getItem(key)||'null')||{notes:[],ids};
   if(review.notes.some(n=>n.render&&n.render!==hashes[fileFor(n)]))throw Error();
   refresh();
 }catch{
   review=null;
   el('status').textContent='Notes unavailable. Reload the local review.';
 }
}
function refresh(){
 el('status').textContent=disk?(review.notes.length?'Saved on this Mac':'Saves on this Mac'):'Browser only · export notes to share';
 el('count').textContent='Notes ('+review.notes.length+')';
 el('list').replaceChildren();
 if(!review.notes.length)el('list').textContent='Click the image to leave a note.';
 review.notes.forEach((n,i)=>{
   const button=document.createElement('button');
   button.type='button';
   button.textContent=(i+1)+' · '+describe(n)+' · '+labels[n.kind]+(n.part?' · '+n.part:'')+'\\n'+n.text;
   button.onclick=()=>{
     el('notebook').close();
     location.hash='all/'+n.crop+'/'+n.angle;
     edit(n);
   };
   el('list').append(button);
 });
 pins();
}
function pins(){
 for(const frame of document.querySelectorAll('.surface')){
   frame.querySelectorAll('.pin').forEach(b=>b.remove());
   if(!review||!frame.querySelector('img').naturalWidth)continue;
   review.notes.forEach((n,i)=>{
     if(frame.dataset.file!==fileFor(n))return;
     const pin=document.createElement('button');
     pin.className='pin '+n.kind;
     pin.textContent=i+1;
     pin.title=labels[n.kind]+' · '+n.part+' '+n.text;
     pin.style.left=(n.x*100)+'%';pin.style.top=(n.y*100)+'%';
     pin.onclick=()=>edit(n);
     frame.append(pin);
   });
 }
}
function magnify(){
 const frame=el('detail'),[w,h]=framing[draft.crop];
 frame.style.backgroundImage='url("'+imageURL(fileFor(draft))+'")';
 frame.style.backgroundSize=w*zoom+'px '+h*zoom+'px';
 frame.style.backgroundPosition='calc(50% + '+((.5-draft.x)*w*zoom)+'px) calc(50% + '+((.5-draft.y)*h*zoom)+'px)';
}
function edit(note){
 if(!review)return;
 draft={...note};zoom=1;
 el('which').textContent=describe(note);
 el('comment').value=note.text||'';
 el('part').value=note.part||'';
 el('editor').elements.kind.value=note.kind||'change';
 el('remove').hidden=!note.id;
 el('warning').textContent='';
 el('note').showModal();
 magnify();
 el('comment').focus();
}
el('detail').onclick=e=>{
 const box=e.currentTarget.getBoundingClientRect(),[w,h]=framing[draft.crop];
 const unit=x=>Math.min(1,Math.max(0,x));
 draft.x=unit(draft.x+(e.clientX-box.left-box.width/2)/(w*zoom));
 draft.y=unit(draft.y+(e.clientY-box.top-box.height/2)/(h*zoom));
 magnify();
};
el('zoom').onclick=()=>{zoom=zoom===1?2:1;magnify()};
async function save(remove){
 const n={...draft,render:draft.id?draft.render:hashes[fileFor(draft)],id:draft.id||crypto.randomUUID(),kind:el('editor').elements.kind.value,
   part:el('part').value.trim(),text:el('comment').value.trim()};
 if(!remove&&!n.text){el('warning').textContent='Write a note first.';return}
 const notes=review.notes.slice(),i=notes.findIndex(x=>x.id===n.id);
 if(remove)notes.splice(i,1);
 else if(i<0)notes.push(n);
 else notes[i]=n;
 const next={...review,study,notes};
 el('fields').disabled=true;
 try{
   if(disk){
     const reply=await fetch('notes',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
     if(reply.status===409)throw Error('The review changed. Copy your text and reload before saving.');
     if(!reply.ok)throw Error('Could not save. Keep the editor open and retry.');
     review=await reply.json();
   }else{
     localStorage.setItem(key,JSON.stringify(next));review=next;
   }
   refresh();el('note').close();
 }catch(e){el('warning').textContent='Unsaved · '+e.message}
 finally{el('fields').disabled=false}
}
el('editor').onsubmit=e=>{e.preventDefault();save(false)};
el('remove').onclick=()=>{if(confirm('Remove this note?'))save(true)};
el('dismiss').onclick=()=>el('note').close();
el('toggle').onclick=()=>{
 const hidden=el('rack').classList.toggle('hidden-pins');
 el('toggle').textContent=hidden?'Show pins':'Hide pins';
 el('toggle').setAttribute('aria-pressed',String(hidden));
};
el('count').onclick=()=>{if(review)el('notebook').showModal()};
el('export').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(review,null,2)],{type:'application/json'}));
 link.download='hearth-notes-'+study+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};

function show(){
 const [person,crop,view]=location.hash.slice(1).split('/');
 const role=reference||(Object.hasOwn(who,person)?person:'all'),size=Object.hasOwn(sizes,crop)?crop:Object.keys(sizes)[0];
 const single=role!=='all',options=reference?angles:single?{near:'Front to 90°',far:'Front to −90°',rear:'Back and sides'}:angles;
 const angle=Object.hasOwn(options,view)?view:Object.keys(options)[0];
 const url=(p,c,a)=>'#'+p+'/'+c+'/'+a;
 function nav(id,items,selected,link){
   document.getElementById(id).innerHTML=Object.entries(items).map(([key,text])=>
     '<a href="'+link(key)+'" aria-current="'+(selected===key)+'">'+text+'</a>').join('');
 }
 if(!reference)nav('who',who,role,x=>url(x,size,single===(x!=='all')?angle:''));
 nav('size',sizes,size,x=>url(role,x,angle));
 if(el('compare'))el('compare').href='inspect.html#'+size;
 if(!reference)nav('angle',options,angle,x=>url(role,size,x));
 const set={near:['front','quarter','profile'],far:['front','other','reverse'],rear:['reverse','back','profile']};
 const panels=reference?[[reference,'sheet']]:single?set[angle].map(a=>[role,a]):Object.keys(cast).map(p=>[p,angle]);
 document.getElementById('rack').innerHTML=panels.map(([p,a])=>{
   const file='still-'+p+'-'+a+'-'+size+'.png',label=cast[p]+' · '+(reference?sizes[size]:angles[a]);
   const src=imageURL(file);
   return '<figure><figcaption><b>'+label+'</b><a target="_blank" rel="noopener" href="'+src+'">'+(hashes[file]||ids[p]).slice(0,10)+' ↗</a></figcaption><div class="stage '+size+'"><div class="surface" data-file="'+file+'"><img tabindex="0" role="button" data-role="'+p+'" data-angle="'+a+'" src="'+src+'" draggable="false" alt="Add a note · '+label+' · '+sizes[size]+'"></div></div></figure>';
 }).join('');
 for(const image of document.querySelectorAll('.surface img')){
   const add=(x,y)=>{
     if(!image.complete||!image.naturalWidth)return;
     edit({role:image.dataset.role,angle:image.dataset.angle,crop:size,fit:ids[image.dataset.role],x,y});
   };
   image.onload=pins;
   image.onerror=()=>{
     image.alt='Image unavailable. Reopen the original review.';
     image.parentElement.querySelectorAll('.pin').forEach(b=>b.remove());
   };
   image.onclick=e=>{
     const box=image.getBoundingClientRect();
     add((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
   };
   image.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();add(.5,.5)}};
 }
 pins();
}
addEventListener('hashchange',show);
show();init();
</script>
</html>`;
}
