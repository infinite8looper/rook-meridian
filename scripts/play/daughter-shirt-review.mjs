import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {png} from './cast-png.mjs';
import {auditDaughterShirt,daughterReport} from './daughter-shirt-audit.mjs';
import {renderParts,renderShirt,turnCamera} from './daughter-shirt-render.mjs';

export function shirtControls(doc){
 const el=id=>doc.getElementById(id);
 function update(){
  const inner=el('knit').checked;
  doc.body.classList.toggle('inner',inner);
  el('mix').disabled=!el('overlay').checked;
  doc.body.classList.toggle('overlay',el('overlay').checked);
  el('amount').textContent=el('mix').value+'%';
  doc.body.style.setProperty('--mix',el('mix').value/100);
 }
 for(const id of ['knit','overlay','mix'])el(id).oninput=update;
 for(const tile of doc.querySelectorAll('button.tile'))tile.onclick=()=>{
  el('detail').replaceChildren(tile.querySelector('.pair').cloneNode(true));
  el('caption').textContent=tile.querySelector('strong').textContent;
  el('zoom').showModal();
 };
 el('close').onclick=()=>el('zoom').close();
 update();
}
function crop(sheet,v,{w,h,scale,top}){
 const W=w/scale,H=h/scale,b=Buffer.alloc(W*H*4);
 for(let y=0;y<H;y++){
  const i=(v.cell[0]+sheet.w*(v.cell[1]+top+y))*4;
  sheet.pixels.copy(b,y*4*W,i,i+4*W);
 }
 return png(b,W,H);
}
const image=(data,kind,label)=>'<img class="'+kind+'" alt="'+label+'" src="data:image/png;base64,'+data.toString('base64')+'">';
function tile(label,{inner,full},art){
 const ref=art?image(art,'art','Painted reference'):'';
 return '<button class="tile"><strong>'+label+'</strong><span class="pair">'+ref+
  '<span class="model">'+image(full,'raincoat','Raincoat over knit')+image(inner,'sweater','Yellow knit')+'</span></span></button>';
}
function comparison(cards,turns){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daughter · Raincoat and knit 05</title><style>
*{box-sizing:border-box}body{background:#111d29;color:#e3eef9;margin:0 auto;max-width:1500px;padding:22px;font:16px/1.5 system-ui,sans-serif}
h1,h2,p{margin:.5em 0}h1{font-size:1.65rem}p{color:#bed1e0;max-width:100ch}a{color:#a3dfff}
nav{padding:13px 16px;display:flex;gap:10px 26px;flex-wrap:wrap;align-items:center;background:#223d51;position:sticky;top:0;z-index:2;border-radius:8px}
input{vertical-align:middle;accent-color:#f1c763}output{display:inline-block;width:3.4em}
section{scroll-margin-top:130px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
#angles .grid{grid-template-columns:repeat(4,minmax(0,1fr))}
button{font:inherit;border:0;border-radius:8px;color:inherit;background:#203649;cursor:pointer;overflow:hidden;padding:9px 13px}
.tile{cursor:zoom-in;padding:0;text-align:left}button:focus-visible,button:hover{outline:2px solid #8ccbea}
strong{display:block;font-size:.95rem;font-weight:500;padding:9px 13px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;background:#8c898d}
img,.model{display:block;width:100%}.sweater,body.inner .raincoat{display:none}body.inner .sweater{display:block}
.pair:has(.model:only-child),.overlay .pair{grid-template-columns:1fr}
.overlay .art,.overlay .art+.model{grid-area:1/1}.overlay .art+.model{opacity:var(--mix)}
dialog{padding:12px;background:#101f2c;color:inherit;border:1px solid #6186a1;width:min(97vw,1280px)}
dialog::backdrop{background:#081322db}dialog .pair{max-height:80vh}dialog img{object-fit:contain;max-height:80vh}
#caption{margin-left:12px}@media(max-width:840px){body{padding:10px}.grid{grid-template-columns:1fr}#angles .grid{grid-template-columns:repeat(2,minmax(0,1fr))}nav{font-size:14px;gap:8px 16px}}
</style><body>
<header><h1>Arrivals daughter · Raincoat and knit 05</h1>
<p>Compare the painted reference on the left with the fitted garments on the blue form. Select any pair to enlarge it. The blue strip below the sweater marks the future jeans waist.</p></header>
<nav><a href="#views">Eight views</a><a href="#angles">Full turn</a>
<label><input type="checkbox" id="knit"> Knit only</label><label><input type="checkbox" id="overlay"> Overlay</label>
<label>Opacity <input type="range" min="0" max="100" value="60" id="mix"> <output id="amount">60%</output></label></nav>
<section id="views"><h2>Standing comparisons</h2>
<p>Measurements give the mean distance between outer coat edges in native pixels. The two rear paintings have more pixels and a different head turn. The sweater sleeves and back are inferred under the coat.</p>
<div class="grid">${cards.join('')}</div></section>
<section id="angles"><h2>Inspect every 15°</h2><p>Check the hood folds, raised pocket edges, cuff gathers and open front. Switch to the knit to inspect the underlying layer.</p><div class="grid">${turns.join('')}</div></section>
<dialog id="zoom"><button id="close">Close</button><span id="caption"></span><div id="detail"></div></dialog>
<script>(${shirtControls.toString()})(document)</script></body></html>`;
}
const titles=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
export function exportDaughterShirt(donor,portrait,standing,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a new 05 destination and report');
 const fit=auditDaughterShirt(donor,portrait,standing),{report,views,data}=fit;
 const model=renderParts(fit),sheets=readShirtArt(daughterArt);
 const cards=[],turns=[];
 for(const [id,v] of Object.entries(views)){
  const render=renderShirt(model,v,data.detections[id].contours);
  report.views[id]={camera:v.camera,...render.summary};
  const label=titles[cards.length]+' · '+render.summary.edges.meanPx.toFixed(2)+' px';
  cards.push(tile(label,render,crop(sheets[id.split('-')[0]],v,render)));
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const render=renderShirt(model,turnCamera(views['body-1'],yaw));
  report.turns.push({yaw,...render.summary});
  turns.push(tile(yaw+'°',render));
 }
 const html=comparison(cards,turns);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export const serveDaughterShirt=site=>stanceServer(site,daughterReport('shirt-05'));
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,portrait,standing,site,file]=process.argv.slice(2);
 if(donor==='serve')serveDaughterShirt(portrait).listen(9141,'127.0.0.1',()=>console.log('Daughter 05 at http://127.0.0.1:9141/'));
 else if(file)console.log(exportDaughterShirt(donor,portrait,standing,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 NEW_SITE NEW_REPORT or serve SITE');
}
