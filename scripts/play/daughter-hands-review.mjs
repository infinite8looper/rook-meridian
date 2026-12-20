import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';
import {lowerControls} from './daughter-lower-review.mjs';
import {handAudit} from './daughter-hands-audit.mjs';
import {handRender,handStage,handCards,detailCards} from './daughter-hands-render.mjs';

function crop(sheet,[x,y,w,h]){
 const b=Buffer.alloc(w*h*4);
 for(let j=0;j<h;j++){
  const i=(x+sheet.w*(y+j))*4;
  sheet.pixels.copy(b,j*4*w,i,i+4*w);
 }
 return png(b,w,h);
}
function tile(label,{image,plain},painting){
 const img=(title,bytes)=>'<img alt="'+title+'" src="data:image/png;base64,'+bytes.toString('base64')+'">';
 return '<button class="tile"><strong>'+label+'</strong><span class="images">'+
  (painting?img('Painting',painting):'')+'<span class="fit">'+img('Contact shade',image)+img('Without contact shade',plain)+'</span></span></button>';
}
function contactControl(doc){
 const check=doc.getElementById('shade');
 check.oninput=()=>doc.body.classList.toggle('plain',!check.checked);
 check.oninput();
}
function page(matches,details){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arrivals daughter · Hands 07</title><style>
*{box-sizing:border-box}body{background:#101e2b;color:#e5f0fa;margin:0 auto;max-width:1480px;padding:22px;font:16px/1.5 system-ui,sans-serif}
h1,h2,p{margin:.5em 0}h1{font-size:1.65rem}p{color:#bed1e0;max-width:100ch}a{color:#a3dfff}
nav{padding:13px 16px;display:flex;gap:10px 24px;flex-wrap:wrap;align-items:center;background:#223d51;position:sticky;top:0;z-index:2;border-radius:8px}
input{vertical-align:middle;accent-color:#f1c763}output{display:inline-block;width:3.4em}
section{scroll-margin-top:155px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
#details .grid{grid-template-columns:repeat(4,minmax(0,1fr))}
button{font:inherit;border:0;border-radius:8px;color:inherit;background:#203649;cursor:pointer;overflow:hidden;padding:9px 13px}
.tile{cursor:zoom-in;padding:0;text-align:left}button:focus-visible,button:hover{outline:2px solid #8ccbea}
strong{display:block;font-size:.95rem;font-weight:500;padding:9px 13px}
.images{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;background:#999698}
img{display:block;width:100%}.fit{display:block}.fit:only-child{grid-column:1/-1}
body:not(.plain) .fit img+img,.plain .fit img:first-child{display:none}
.overlay .images{grid-template-columns:1fr}.overlay .images>*{grid-area:1/1}.overlay img+.fit{opacity:var(--mix)}
dialog{padding:12px;background:#101f2c;color:inherit;border:1px solid #6186a1;width:min(97vw,1100px)}
dialog .images{max-height:80vh}dialog img{object-fit:contain;max-height:80vh}
#caption{margin-left:12px}@media(max-width:840px){body{padding:10px}.grid{grid-template-columns:1fr}#details .grid{grid-template-columns:repeat(2,minmax(0,1fr))}nav{font-size:14px;gap:8px 16px}}
</style><body>
<header><h1>Arrivals daughter · Hands 07</h1>
<p>The painting is on the left. Compare the fixed standing fit on the right. Select any image to enlarge it. Switch contact shade off to inspect the skin and nail colours under the same light.</p></header>
<nav><a href="#views">Paintings</a><a href="#details">Close views</a>
<label><input type="checkbox" id="shade" checked> Contact shade</label>
<label><input type="checkbox" id="overlay"> Overlay</label>
<label>Opacity <input type="range" min="0" max="100" value="60" id="mix"> <output id="amount">60%</output></label></nav>
<section id="views"><h2>Hands in the eight standing views</h2>
<p>The side names are hers. Each error is the mean distance from the detected finger marks in original pixels. The rear paintings have twice the image height. Their far hands are more visible than in the model.</p>
<div class="grid">${matches.join('')}</div></section>
<section id="details"><h2>Cuffs, palms and nails</h2><p>Each hand turns from the front around its outer edge. The last two angles per hand look up toward the palm and nail plates. Fine creases and nail highlights are inferred from a small number of painted pixels.</p>
<div class="grid">${details.join('')}</div></section>
<dialog id="zoom"><button id="close">Close</button><span id="caption"></span><div id="detail"></div></dialog>
<script>(${lowerControls.toString()})(document);(${contactControl.toString()})(document)</script></body></html>`;
}
const titles={'body-1':'Front','body-2':'Right oblique','body-3':'Right profile','body-4':'Back',
 'body-5':'Left profile','body-6':'Left oblique','rear-1':'Rear right','rear-2':'Rear left'};
export function exportDaughterHands(donor,portrait,standing,shirt,lower,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose fresh 07 destinations');
 const study=handAudit(donor,portrait,standing,shirt,lower),{report}=study;
 const stage=handStage(study),art=readShirtArt(daughterArt);
 const matches=[],details=[];
 for(const card of [...handCards,...detailCards()]){
  const render=handRender(stage,card),{id,view,side}=card;
  const {blue,hand,contact}=render.pixels;
  if(blue||!hand||!contact||render.image.equals(render.plain))throw Error('Invalid hand render '+id);
  if(view){
   const row=report.views[id];
   row.samples=render.pixels;
   const error=row.marks?row.meanPx.toFixed(2)+' px':'No finger marks';
   const painting=crop(art[view.split('-')[0]],row.rectangle);
   matches.push(tile(titles[view]+' · '+side+' hand · '+error,render,painting));
  }else{
   report.details[id]={yaw:card.yaw,samples:render.pixels};
   const label=side==='right'?'Right':'Left';
   details.push(tile(label+' · '+(card.tip?'Fingertips':Math.abs(card.yaw)+'°'),render));
  }
 }
 const html=page(matches,details);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export const serveDaughterHands=site=>stanceServer(site,daughterReport('hands-07'));
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args[0]==='serve')serveDaughterHands(args[1]).listen(9147,'127.0.0.1',()=>console.log('Daughter 07 at http://127.0.0.1:9147/'));
 else if(args.length===7)console.log(exportDaughterHands(...args).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 NEW_SITE NEW_REPORT or serve SITE');
}
