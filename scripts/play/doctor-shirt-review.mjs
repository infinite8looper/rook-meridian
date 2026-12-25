// The static review contains only clothed source crops and rendered
// comparisons. There is no mannequin mesh, pin log or application state.
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {doctorShirtAudit,doctorShirtSheets,uniformRender} from './doctor-shirt-audit.mjs';

const titles=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
const modes=['finished','noStuds','plain','shell'];

export function doctorShirtControls(doc){
 const el=id=>doc.getElementById(id);
 const dialog=el('zoom'),cards=doc.querySelectorAll('[data-view]');
 function update(){
  const mode=el('finish').value,k=el('mix').value;
  doc.body.style.setProperty('--opacity',k/100);
  el('amount').textContent=k+'%';
  for(const card of cards){
   const url=card.dataset.view+'-'+mode+'.png';
   const img=card.querySelector('.fit');
   if(img.getAttribute('src')!==url)img.src=url;
  }
 }
 function turn(){
  const yaw=Number(el('turn').value);
  el('angle').textContent=yaw+'°';
  el('rotation').src='turn-'+yaw+'.png';
 }
 for(const card of cards)card.onclick=()=>{
  el('detail').innerHTML=card.innerHTML;
  dialog.showModal();
 };
 el('close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 el('mix').oninput=update;
 el('finish').onchange=update;
 el('turn').oninput=turn;
 update();turn();
}

function page(report){
 const rows=Object.entries(report.views).map(([id,row],i)=>{
  const art='<img src="'+id+'-art.png" alt="'+titles[i]+' reference">';
  const fit='<img class="fit" src="'+id+'-finished.png" alt="'+titles[i]+' on the mannequin">';
  return '<button type="button" data-view="'+id+'" aria-label="Enlarge '+titles[i]+'">'+
   '<span class="pair">'+art+'<span class="mix">'+art+fit+'</span></span><strong>'+titles[i]+
   '</strong><small>Mean edge error '+row.mean.toFixed(2)+' px</small></button>';
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals doctor · Uniform 06</title><style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:0 auto;padding:18px;max-width:1440px;
 background:#111c26;color:#e6eff6;font:16px/1.5 system-ui,sans-serif;--opacity:1}
a{color:#9ddaff}h1,h2,p{margin:.5rem 0}h1{font-size:1.6rem}p,small{color:#b9cfdd}
header,nav,.adjust{display:flex;align-items:center;gap:12px 22px;flex-wrap:wrap}
nav{padding:12px;position:sticky;top:0;z-index:1;border-radius:8px;background:#233b4c}
select,button{font:inherit;border:1px solid #415d70;background:#203547;border-radius:7px;color:inherit;padding:5px 10px}
input{accent-color:#92dff3;vertical-align:middle}output{display:inline-block;min-width:3.4em;font-variant-numeric:tabular-nums}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:16px 0 32px}
button[data-view]{cursor:zoom-in;padding:10px}button:hover,button:focus-visible{outline:2px solid #9ddaff}
.pair{display:flex;align-items:center;background:#727073;margin:0 auto 8px;justify-content:center}
.pair>img,.mix{width:50%;display:block}.mix{position:relative}
.mix img{display:block;width:100%}.fit{position:absolute;inset:0;background:#727073;opacity:var(--opacity)}
strong{margin-right:10px}small{font-variant-numeric:tabular-nums}
dialog{width:min(96vw,1160px);border:1px solid #557489;color:inherit;background:#192c3c;border-radius:10px}
dialog::backdrop{background:#08111bdf}#close{display:block;margin:0 0 10px auto;cursor:pointer}
#detail .pair>img,#detail .mix{max-width:58vh}
section{scroll-margin-top:140px}#rotation{display:block;background:#727073;width:min(100%,560px);margin:10px auto;border-radius:8px}
#turn{width:min(55vw,460px)}.adjust{justify-content:center}
@media(max-width:850px){main{grid-template-columns:1fr}body{padding:10px;font-size:14px}nav{gap:5px 12px}}
</style><body><header><h1>Arrivals doctor · Uniform 06</h1><a href="#angles">24 angles</a><a href="audit.json">Measurements</a></header>
<p>Her standing reference is on the left. Adjust the overlay on the right to check the jacket against the same crop. Select a pair to enlarge it.</p>
<nav><label>Construction <select id="finish"><option value="finished">Finished</option><option value="noStuds">Hide studs</option>
<option value="plain">Plain geometry</option><option value="shell">Shell only</option></select></label>
<label>Overlay <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label></nav>
<p>Check the standing collar, pocket gussets and shoulder tape. Edge errors compare the outside of the sleeves and torso. The two rear paintings use a larger pixel scale.</p>
<main>${rows}</main>
<section id="angles"><h2>Full turn</h2><p>Inspect the finished jacket every 15°. The two rear paintings disagree with the standing fit at the shoulders and cuffs.</p>
<div class="adjust"><label>Angle <input id="turn" type="range" min="0" max="345" step="15" value="0"></label><output id="angle">0°</output></div>
<img id="rotation" src="turn-0.png" alt="Finished jacket from the selected angle"></section>
<dialog id="zoom"><button type="button" id="close">Close</button><div id="detail"></div></dialog>
<script>(${doctorShirtControls.toString()})(document)</script></body></html>\n`;
}

export function exportDoctorShirt(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new directory for doctor uniform 06');
 const {model,views,report}=doctorShirtAudit(donor);
 const {structure,coverage}=report;
 if(Object.values(structure.cuts).some(Boolean)||structure.openings.length!==4||
  structure.euler!==-2||coverage.some(row=>row.visible))throw Error('Doctor uniform failed clearance');
 const sheets=doctorShirtSheets();
 mkdirSync(out,{recursive:true});
 const save=(name,{pixels,w,h})=>writeFileSync(join(out,name+'.png'),png(pixels,w,h));
 for(const [id,v] of Object.entries(views)){
  const sheet=id.split('-')[0],w=v.width,h=Math.round(v.height*.41);
  const crop=[0,Math.round(v.height*.122),w,h];
  save(id+'-art',{pixels:paint(sheets[sheet],v,crop),w,h});
  for(const mode of modes)save(id+'-'+mode,uniformRender(model,v,crop,sheet==='body'?2:1,mode));
 }
 for(const {yaw} of coverage){
  const a=yaw*Math.PI/180;
  const v={width:580,height:732,level:1172,scale:1,center:290,sin:Math.sin(a),cos:Math.cos(a),rollSin:0,rollCos:1};
  save('turn-'+yaw,uniformRender(model,v,[0,0,v.width,v.height],1));
 }
 writeFileSync(join(out,'index.html'),page(report));
 writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,out]=process.argv.slice(2);
 if(!donor||!out)throw Error('Expected DONOR NEW_DIRECTORY');
 exportDoctorShirt(donor,out);
}
