// Read-only illustration of the 05 measurements. The only full-length
// render passed to this page is a two-colour silhouette.
import {copyFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {doctorArt} from './doctor-measure.mjs';
import {doctorHand,doctorStanceAudit} from './doctor-stance-audit.mjs';

function savePng(path,pixels,w,h){
 execFileSync('ffmpeg',['-v','error','-s',w+'x'+h,'-pix_fmt','rgba','-f','rawvideo',
  '-i','pipe:0','-frames:v','1','-c:v','png','-n',path],{input:pixels});
}

const titles={'body-1':'Front','body-2':'Right oblique','body-3':'Right profile','body-4':'Back',
 'body-5':'Left profile','body-6':'Left oblique','rear-1':'Rear · right','rear-2':'Rear · left'};
const mode=(current,registered)=>(current?'fit':'initial')+(registered?'-current':'-prior');
function dots(list,r){
 const pt=p=>p.slice(0,2).map(x=>x.toFixed(2));
 return '<g class="marks">'+list.map(({point,mark})=>{
  const [a,b]=pt(point),[x,y]=pt(mark);
  return '<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="#fff" stroke-width="'+r*.35+'"/>'+
   '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffbe52" stroke="#592918" stroke-width=".6"/>'+
   '<circle cx="'+a+'" cy="'+b+'" r="'+r*.8+'" fill="#7af6ff" stroke="#062b43" stroke-width=".6"/>';
 }).join('')+'</g>';
}

function makeCards(out,{id,v,obs,marks,body,current,registered,pixels,record}){
 const name=mode(current,registered)+'-'+id,label=titles[id];
 const [l,t,w,h]=v.cell,source=id.startsWith('rear')?'rear':'body';
 const dimensions=source==='rear'?'width="1086" height="1448"':'width="1774" height="887"';
 const art='<image href="'+source+'.png" x="'+(-l)+'" y="'+(-t)+'" '+dimensions+'/>';
 const image=(file,x,y,w,h)=>'<image class="model" href="'+file+'.png" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
 const svg=(x,y,w,h,content)=>'<svg viewBox="'+[x,y,w,h].join(' ')+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const card=(id,title,content,text)=>'<button type="button" data-key="'+id+'" aria-label="Enlarge '+title+'"><strong>'+title+'</strong>'+content+'<small>'+text+'</small></button>';
 savePng(join(out,name+'.png'),pixels,w,h);
 const head=label+' · '+v.camera[0]+'°';
 const scale=h/887;
 const full=svg(0,0,w,h,art+image(name,0,0,w,h)+dots(marks.points,3*scale)+dots(marks.tips,1.8*scale));
 const standing=card(id,head,full,'Joints '+record.points.toFixed(2)+' · Tips '+record.tips.toFixed(2)+' px');
 const hands=[];
 for(const [side,hand] of Object.entries(obs.hands)){
  const fingers=marks.fingers.filter(q=>q.name.startsWith(side));
  if(!fingers.length)continue;
  const {x,y,size,width,rgba}=doctorHand(body,v,side,hand);
  const file=name+'-'+side;
  savePng(join(out,file+'.png'),rgba,width,width);
  const front=svg(x,y,size,size,art+image(file,x,y,size,size)+dots(fingers,1.3*scale));
  const isolated='<img src="'+file+'.png" alt="Isolated '+side+' hand">';
  const uncertain=id==='rear-1'&&side==='left'||id==='rear-2'&&side==='right';
  const text=uncertain?'Far thumb hidden by thigh':'Mean error '+(fingers.reduce((n,f)=>n+f.error,0)/fingers.length).toFixed(2)+' px';
  hands.push(card(id+'-'+side,label+' · '+side+' hand','<span class="pair">'+front+isolated+'</span>',text));
 }
 return {standing,hands:hands.join('')};
}

export function doctorControls(){
 const get=id=>document.getElementById(id);
 const dialog=get('enlarge');
 let active,selected;
 function update(){
  const id=(get('initial').checked?'initial':'fit')+(get('prior').checked?'-prior':'-current');
  for(const el of document.querySelectorAll('main')){
   el.hidden=el.id!==id;
   if(!el.hidden)active=el;
  }
  document.body.style.setProperty('--blend',get('blend').value/100);
  document.body.classList.toggle('clean',!get('marks').checked);
  if(dialog.open)show(selected);
 }
 function show(id){
  selected=id;
  const item=active.querySelector('[data-key="'+id+'"]');
  get('detail').innerHTML=item.innerHTML;
  if(!dialog.open)dialog.showModal();
 }
 document.querySelector('nav').addEventListener('input',update);
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-key]');
  if(button)show(button.dataset.key);
 });
 get('close').onclick=()=>dialog.close();
 dialog.onclick=event=>{if(event.target===dialog)dialog.close()};
 update();
}

function page(groups,audit){
 const panels=Object.entries(groups).map(([key,rows])=>{
  const entry=key==='fit-current'?audit.fitted:key==='fit-prior'?audit.shapeOnly:key==='initial-current'?audit.camerasOnly:audit.initial;
  const label=key.replace('fit-','Fitted shape · ').replace('initial-','Initial shape · ')+' cameras';
  const metrics=(s,name)=>name+' · '+s.points.mean.toFixed(2)+' joints · '+s.fingers.mean.toFixed(2)+' fingers · '+s.tips.mean.toFixed(2)+' tips';
  return '<main id="'+key+'" hidden><h2>'+label+'</h2><p>'+metrics(entry.body,'Standing')+'<br>'+metrics(entry.rear,'Rear')+'</p>'+
   '<section>'+rows.map(x=>x.standing).join('')+'</section>'+
   '<h2>Hands</h2><p>Left and right follow the doctor. Each crop pairs the overlay with the isolated hand. Pocket edges hide the far thumbs.</p>'+
   '<section class="hands">'+rows.map(x=>x.hands).join('')+'</section></main>';
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Arrivals doctor · Standing 05</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:auto;padding:18px;max-width:1410px;background:#101b26;color:#ebf3fa;font:16px/1.5 system-ui,sans-serif}
header{display:flex;gap:18px;align-items:center;flex-wrap:wrap}a{color:#93d5f7}h1,h2,p{margin:.4em 0}h1{font-size:1.5rem}h2{font-size:1.15rem}
p,small{color:#b7cada}nav{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:10px 20px;padding:12px;background:#1d3446;align-items:center;border-radius:8px}
input{accent-color:#79dbf1;vertical-align:middle}section{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:16px 0 24px}
button{background:#203446;color:inherit;border:1px solid #395064;border-radius:8px;padding:9px;font:inherit;cursor:pointer}button:hover{border-color:#92e4fe}
button[data-key]{cursor:zoom-in}small,strong{display:block;text-align:center;font-variant-numeric:tabular-nums}
svg{display:block;margin:6px auto;width:100%;height:min(57vh,47vw);overflow:hidden}.model{opacity:var(--blend,.5)}.clean .marks{display:none}
.hands{grid-template-columns:repeat(3,minmax(0,1fr))}.pair{display:flex;margin:6px 0}.pair svg,.pair img{width:50%;height:auto;aspect-ratio:1;margin:0}
dialog{background:#152638;color:inherit;border:1px solid #6a849b;border-radius:10px;max-width:97vw;padding:12px}dialog::backdrop{background:#06111bce}
#detail>svg{height:76vh;width:min(54vh,85vw)}#detail .pair{width:min(85vw,140vh)}#close{display:block;margin-left:auto;padding:5px 14px}
@media(max-width:960px){section,.hands{grid-template-columns:repeat(2,minmax(0,1fr))}svg{height:min(56vh,86vw)}}
@media(max-width:620px){body{font-size:14px;padding:8px}nav{gap:6px 12px}.hands{grid-template-columns:1fr}section{gap:6px}button{padding:5px}small{font-size:.8rem}}
</style>
<header><h1>Arrivals doctor · Standing 05</h1><a href="audit.json">Measurements</a></header>
<p>Blue shows the mannequin outline. Coral marks pixels beyond the painted clothing below the neck. Gold dots show detected landmarks and cyan dots show the fit. Select any view to enlarge.</p>
<nav><label><input id="initial" type="checkbox"> Initial shape</label><label><input id="prior" type="checkbox"> Prior cameras</label>
<label><input id="marks" type="checkbox" checked> Landmarks</label><label>Overlay <input type="range" min="0" max="100" value="52" id="blend"></label></nav>
<p>Mean errors use native pixels. Rear views have a larger scale. Check both shoulders, the hidden fingers and the rear left ankle.</p>
${panels}<dialog id="enlarge"><button id="close" type="button">Close</button><div id="detail"></div></dialog>
<script>(${doctorControls.toString()})();</script></html>\n`;
}

export function exportDoctorStance(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new directory for doctor 05');
 mkdirSync(out,{recursive:true});
 const groups={};
 const {audit}=doctorStanceAudit(donor,row=>{
  const key=mode(row.current,row.registered);
  (groups[key]??=[]).push(makeCards(out,row));
 });
 for(const sheet of ['body.png','rear.png'])copyFileSync(join(doctorArt,sheet),join(out,sheet));
 writeFileSync(join(out,'audit.json'),JSON.stringify(audit,null,2)+'\n');
 writeFileSync(join(out,'index.html'),page(groups,audit));
 return audit;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,out]=process.argv.slice(2);
 if(!donor||!out)throw Error('Expected DONOR NEW_REVIEW_DIRECTORY');
 exportDoctorStance(donor,out);
}
