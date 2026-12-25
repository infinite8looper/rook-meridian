import {writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {doctorShirtControls} from './doctor-shirt-review.mjs';
import {doctorLowerAudit} from './doctor-lower-audit.mjs';
import {lowerRender,turnView} from './doctor-lower-pigment.mjs';

const headings=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
const modes={finished:'Finished',plain:'Plain geometry',unlaced:'Hide laces and eyelets',base:'Trousers, uppers and soles'};

function page(report){
 const cards=Object.entries(report.views).map(([key,view],i)=>{
  const source='<img src="'+key+'-art.png" alt="'+headings[i]+' painting">';
  const fit='<img class="fit" src="'+key+'-finished.png" alt="'+headings[i]+' study">';
  return '<button type="button" data-view="'+key+'"><span class="pair">'+source+
   '<span class="mix">'+source+fit+'</span></span><strong>'+headings[i]+'</strong> · '+
   view.mean.toFixed(2)+' px mean edge error · '+Math.round(100*view.overlap.boots)+'% boot overlap</button>';
 }).join('');
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals doctor · Trousers and boots 07</title><style>
:root{color-scheme:dark;font:16px/1.45 system-ui,sans-serif;background:#111c26;color:#e6eff6}
body{max-width:1370px;margin:auto;padding:18px;--opacity:1}a{color:#92dff3}
header,nav,.angles{display:flex;gap:12px 22px;align-items:center;flex-wrap:wrap}
h1,h2,p{margin:.45rem 0}h1{font-size:1.65rem}p{color:#bdd3df}
nav{position:sticky;top:0;z-index:1;padding:10px 14px;background:#233b4c;border-radius:6px}
button,select{font:inherit;color:inherit;background:#1c2d3c;border:1px solid #415d70;border-radius:7px;padding:7px}
button:hover,button:focus-visible{outline:2px solid #92dff3}button[data-view]{cursor:zoom-in}
input{accent-color:#92dff3;vertical-align:middle}output{display:inline-block;min-width:3.3em}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0}
.pair{display:flex;justify-content:center;align-items:center;background:#727073;margin:0 auto 8px}
.pair>img,.mix{display:block;width:50%}.mix{position:relative}.mix img{display:block;width:100%}
.fit{position:absolute;inset:0;background:#727073;opacity:var(--opacity)}
dialog{width:min(95vw,1040px);border:1px solid #557489;color:inherit;background:#192c3c}
dialog::backdrop{background:#08111bdf}#close{display:block;margin:0 0 .5em auto}
#detail .pair>img,#detail .mix{max-width:55vh}
section{scroll-margin-top:145px}#rotation{display:block;background:#727073;width:min(100%,560px);margin:.6em auto}
#turn{width:min(54vw,460px)}.angles{justify-content:center}
@media(max-width:850px){main{grid-template-columns:1fr}body{padding:8px;font-size:14px}nav{gap:6px}}
</style><body>
<header><h1>Arrivals doctor · Trousers and boots 07</h1><a href="#angles">24 angles</a><a href="audit.json">Measurements</a></header>
<p>Each painting is on the left. Fade the fitted uniform into the same crop on the right or select a pair to enlarge it. Blue shows the standing hand fit. The jacket and stance are fixed.</p>
<nav><label>Comparison <select id="finish">${Object.entries(modes).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')}</select></label>
<label>Overlay <input id="mix" type="range" min="0" max="100" value="100"> <output id="amount">100%</output></label></nav>
<p>Check the pockets under the fingers, folds behind the knees and room over the boot shafts. Boot overlap compares silhouettes below the hems. Both rear paintings show different toe angles.</p>
<main>${cards}</main>
<section id="angles"><h2>Full turn</h2><p>The lower uniform stays fully dressed here. Inspect the heels and cargo flaps in profile.</p>
<div class="angles"><label>Angle <input id="turn" type="range" min="0" max="345" step="15" value="0"></label><output id="angle">0°</output></div>
<img id="rotation" src="turn-0.png" alt="Complete lower uniform at the selected angle"></section>
<dialog id="zoom"><button type="button" id="close">Close</button><div id="detail"></div></dialog>
<script>(${doctorShirtControls.toString()})(document)</script></body></html>\n`;
}

export function exportDoctorLower(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new directory for doctor 07');
 const {report,model,sheets,views}=doctorLowerAudit(donor);
 const {structure,turn,clearance}=report;
 if(Object.values(structure.cuts).some(Boolean)||structure.pinches||structure.disconnected.length||
    turn.some(r=>r.visible||r.missing)||Object.values(clearance).some(x=>x<0))throw Error('Doctor lower garment failed clearance');
 mkdirSync(out);
 const save=(name,{pixels,w,h})=>writeFileSync(join(out,name+'.png'),png(pixels,w,h));
 for(const [id,v] of Object.entries(views)){
  const sheet=id.split('-')[0],w=v.width,h=Math.round(v.height*.57),crop=[0,v.height-h,w,h];
  save(id+'-art',{pixels:paint(sheets[sheet],v,crop),w,h});
  for(const mode of Object.keys(modes))save(id+'-'+mode,lowerRender(model,v,crop,sheet==='body'?2:1,mode));
 }
 for(const {yaw} of turn){
  const view=turnView(yaw);
  save('turn-'+yaw,lowerRender(model,view,[0,0,view.width,view.height],1));
 }
 writeFileSync(join(out,'index.html'),page(report));
 writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,out]=process.argv.slice(2);
 if(!donor||!out)throw Error('Expected DONOR NEW_DIRECTORY');
 exportDoctorLower(donor,out);
}
