import {writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {doctorShirtControls} from './doctor-shirt-review.mjs';
import {doctorHandsAudit} from './doctor-hands-audit.mjs';
import {doctorHandStudy,handCards,handRender,isolatedHand} from './doctor-hands-render.mjs';

const headings=['Front','Right oblique','Right profile','Back','Left profile','Left oblique'];
const modes={finished:'Finished',bare:'Hide nail colour',initial:'05 hands and 04 neck',plain:'Plain geometry'};

function page(report){
 function cards(neck){
  return Object.entries(report.views).filter(([,v])=>!v.marks===neck).map(([key,v])=>{
   const [source,i,side]=key.split('-');
   const name=source==='rear'?(i==='1'?'Rear right':'Rear left'):headings[i-1];
   const title=name+(side?' · '+side+' hand':'');
   const art='<img src="'+key+'-art.png" alt="'+title+' painting">';
   const fit='<img class="fit" src="'+key+'-finished.png" alt="'+title+' study">';
   return '<button type="button" data-view="'+key+'"><span class="pair">'+art+'<span class="mix">'+art+fit+
    '</span></span><strong>'+title+'</strong>'+(side?' · '+v.tips.toFixed(2)+' px at fingertips':'')+'</button>';
  }).join('');
 }
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals doctor · Hands and neck 08</title><style>
:root{color-scheme:dark;font:16px/1.45 system-ui,sans-serif;background:#111c26;color:#e6eff6}
body{max-width:1380px;margin:auto;padding:18px;--opacity:1}a{color:#92dff3}
header,nav,.angles{display:flex;gap:12px 22px;align-items:center;flex-wrap:wrap}
h1,h2,p{margin:.45rem 0}h1{font-size:1.65rem}p{color:#bdd3df}
nav{position:sticky;top:0;z-index:1;padding:10px 14px;background:#233b4c;border-radius:6px}
button,select{font:inherit;color:inherit;background:#1c2d3c;border:1px solid #415d70;border-radius:7px;padding:7px}
button:hover,button:focus-visible{outline:2px solid #92dff3}button[data-view]{cursor:zoom-in}
input{accent-color:#92dff3;vertical-align:middle}output{display:inline-block;min-width:3.3em}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
.pair{display:flex;justify-content:center;align-items:center;background:#727073;margin:0 auto 8px}
.pair>img,.mix{display:block;width:50%}.mix{position:relative}.mix img{display:block;width:100%}
.fit{position:absolute;inset:0;background:#727073;opacity:var(--opacity)}
dialog{width:min(94vw,1250px);border:1px solid #557489;color:inherit;background:#192c3c}
dialog::backdrop{background:#08111bdf}#close{display:block;margin:0 0 .5em auto}
#detail .pair>img,#detail .mix{max-width:75vh}
section{scroll-margin-top:145px}#rotation{display:block;background:#727073;width:min(100%,900px);margin:1em auto}
#turn{width:min(54vw,460px)}.angles{justify-content:center}
@media(max-width:850px){.grid{grid-template-columns:1fr}body{padding:8px;font-size:14px}nav{gap:6px}}
</style><body>
<header><h1>Arrivals doctor · Hands and neck 08</h1><a href="#hands">Hands</a><a href="#neck">Collar</a><a href="#angles">24 angles</a><a href="audit.json">Measurements</a></header>
<p>The painting is on the left. Fade the fitted study into the same crop on the right or select a pair to enlarge it. The cuff, jacket, boots and trousers keep their previous fit.</p>
<nav><label>Comparison <select id="finish">${Object.entries(modes).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')}</select></label>
<label>Overlay <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label></nav>
<main><section id="hands"><h2>Wrist and fingers</h2>
<p>Each distance averages the offsets to the five detected tips in original pixels. Check the hidden fingers against the pocket. The rear paintings use a larger scale and place the far hands differently.</p>
<div class="grid">${cards(false)}</div></section>
<section id="neck"><h2>Jaw to collar</h2>
<p>Follow the throat into the shadow of the open collar. The earlier material keeps the 04 portrait finish on the same dressed shoulders.</p>
<div class="grid">${cards(true)}</div></section>
<section id="angles"><h2>Both hands in isolation</h2><p>The doctor’s right hand appears first, then her left. This turn always shows the finished material and retains the shadow at each cuff.</p>
<div class="angles"><label>Angle <input id="turn" type="range" min="0" max="345" step="15" value="0"></label><output id="angle">0°</output></div>
<img id="rotation" src="turn-0.png" alt="Right and left hands at the selected angle"></section></main>
<dialog id="zoom"><button type="button" id="close">Close</button><div id="detail"></div></dialog>
<script>(${doctorShirtControls.toString()})(document)</script></body></html>\n`;
}

function pair(study,yaw,plates){
 const count=(_,x,y,z,key)=>{if(key)plates[key]=(plates[key]||0)+1};
 const right=isolatedHand(study,'right',yaw,count),left=isolatedHand(study,'left',yaw,count);
 const {w,h}=right,pixels=Buffer.alloc(w*h*8);
 for(let y=0;y<h;y++)for(const [j,img] of [right,left].entries()){
  const row=img.pixels.subarray(4*w*y,4*w*(y+1));
  if(row[3]||row.at(-1)||y===h-1&&row.some((v,i)=>i%4===3&&v))throw Error('Clipped hand at '+yaw);
  pixels.set(row,4*w*(2*y+j));
 }
 return {pixels,w:2*w,h};
}

export function exportDoctorHands(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new directory for doctor 08');
 const study=doctorHandStudy(donor),report=doctorHandsAudit(study);
 if(Object.values(report.contact.cuts).some(Boolean))throw Error('Doctor hand or collar crossings');
 mkdirSync(out);
 const save=(key,{pixels,w,h})=>writeFileSync(join(out,key+'.png'),png(pixels,w,h));
 const plates={};
 for(let yaw=0;yaw<360;yaw+=15)save('turn-'+yaw,pair(study,yaw,plates));
 for(const key of Object.keys(report.plates))if(!plates[key])throw Error('Missing plate '+key);
 report.nailSamples=plates;
 for(const card of handCards(study)){
  const [,,w,h]=card.crop;
  save(card.id+'-art',{pixels:paint(study.sheets[card.source],card.v,card.crop),w,h});
  const fit=handRender(study,card);
  save(card.id+'-finished',fit);
  for(const mode of ['bare','initial','plain']){
   save(card.id+'-'+mode,card.group==='neck'&&mode==='bare'?fit:handRender(study,card,mode));
  }
 }
 writeFileSync(join(out,'index.html'),page(report));
 writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,out]=process.argv.slice(2);
 if(!donor||!out)throw Error('Expected DONOR NEW_DIRECTORY');
 exportDoctorHands(donor,out);
}
