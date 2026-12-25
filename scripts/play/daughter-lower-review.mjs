import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';
import {png} from './cast-png.mjs';
import {lowerAudit,garmentEdges} from './daughter-lower-audit.mjs';
import {lowerStage,lowerCamera,lowerRender} from './daughter-lower-render.mjs';

export function lowerControls(doc){
 const el=id=>doc.getElementById(id);
 function update(){
  el('mix').disabled=!el('overlay').checked;
  doc.body.classList.toggle('overlay',el('overlay').checked);
  el('amount').textContent=el('mix').value+'%';
  doc.body.style.setProperty('--mix',el('mix').value/100);
 }
 el('overlay').oninput=el('mix').oninput=update;
 for(const tile of doc.querySelectorAll('.tile'))tile.onclick=()=>{
  el('detail').replaceChildren(tile.querySelector('.images').cloneNode(true));
  el('caption').textContent=tile.querySelector('strong').textContent;
  el('zoom').showModal();
 };
 el('close').onclick=()=>el('zoom').close();
 update();
}
function crop(sheet,v,top){
 const h=v.height-top,w=v.width,b=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++){
  const i=(v.cell[0]+sheet.w*(v.cell[1]+top+y))*4;
  sheet.pixels.copy(b,y*4*w,i,i+4*w);
 }
 return png(b,w,h);
}
function tile(label,data,art){
 const img=(bytes,alt)=>'<img alt="'+alt+'" src="data:image/png;base64,'+bytes.toString('base64')+'">';
 return '<button class="tile"><strong>'+label+'</strong><span class="images">'+
  (art?img(art,'Painting'):'')+img(data,label)+'</span></button>';
}
function comparison(cards,details,turns){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daughter · Jeans and boots 06</title><style>
*{box-sizing:border-box}body{background:#111d29;color:#e3eef9;margin:0 auto;max-width:1500px;padding:22px;font:16px/1.5 system-ui,sans-serif}
h1,h2,p{margin:.5em 0}h1{font-size:1.65rem}p{color:#bed1e0;max-width:100ch}a{color:#a3dfff}
nav{padding:13px 16px;display:flex;gap:10px 26px;flex-wrap:wrap;align-items:center;background:#223d51;position:sticky;top:0;z-index:2;border-radius:8px}
input{vertical-align:middle;accent-color:#f1c763}output{display:inline-block;width:3.4em}
section{scroll-margin-top:130px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
#angles .grid{grid-template-columns:repeat(4,minmax(0,1fr))}
button{font:inherit;border:0;border-radius:8px;color:inherit;background:#203649;cursor:pointer;overflow:hidden;padding:9px 13px}
.tile{cursor:zoom-in;padding:0;text-align:left}button:focus-visible,button:hover{outline:2px solid #8ccbea}
strong{display:block;font-size:.95rem;font-weight:500;padding:9px 13px}
.images{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;background:#999698}
img{display:block;width:100%}.images:has(:only-child),.overlay .images{grid-template-columns:1fr}
.overlay img{grid-area:1/1}.overlay img+img{opacity:var(--mix)}
dialog{padding:12px;background:#101f2c;color:inherit;border:1px solid #6186a1;width:min(97vw,1280px)}
dialog .images{max-height:80vh}dialog img{object-fit:contain;max-height:80vh}
#caption{margin-left:12px}@media(max-width:840px){body{padding:10px}.grid{grid-template-columns:1fr}#angles .grid{grid-template-columns:repeat(2,minmax(0,1fr))}nav{font-size:14px;gap:8px 16px}}
</style><body>
<header><h1>Arrivals daughter · Jeans and boots 06</h1>
<p>Compare each painting on the left with the clothed fit on the right. Select an image to enlarge it. The hands retain their blue engineering material.</p></header>
<nav><a href="#views">Eight views</a><a href="#details">Detail</a><a href="#angles">Full turn</a>
<label><input type="checkbox" id="overlay"> Overlay</label>
<label>Opacity <input type="range" min="0" max="100" value="60" id="mix"> <output id="amount">60%</output></label></nav>
<section id="views"><h2>Standing comparisons</h2>
<p>Each pair gives the mean outer edge error in native pixels for the jeans and boots. The rear paintings have more pixels and show a different stance.</p>
<div class="grid">${cards.join('')}</div></section>
<section id="details"><h2>Construction details</h2><p>The bare tread pattern and hidden waistband details are inferred. Check the quarter seams, lacing and heel counter against the side views.</p>
<div class="grid">${details.join('')}</div></section>
<section id="angles"><h2>Inspect every 15°</h2><p>The coat, knit, hands and standing cameras remain fixed from 04 and 05.</p><div class="grid">${turns.join('')}</div></section>
<dialog id="zoom"><button id="close">Close</button><span id="caption"></span><div id="detail"></div></dialog>
<script>(${lowerControls.toString()})(document)</script></body></html>`;
}
const titles=['Front','Right oblique','Right profile','Back','Left profile','Left oblique','Rear right','Rear left'];
const closeups=[
 ['Front fastening',0,854,1.52,860,292],['Rear pockets',180,774,1.52,860,292],
 ['Knees and seams',-15,466,1.65,800,472],['Back of knees',158,468,1.65,800,472],
 ['Laces and cuffs',0,112,1.87,860,463],['Heel counters',180,110,1.87,860,463],
 ['Right facing',79,113,1.75,860,464],['Left facing',-79,113,1.75,860,464],
 ['Toe wraps',38,113,1.61,930,443],['Treads',0,0,1.87,860,640,true]
];
export function exportDaughterLower(donor,portrait,standing,shirt,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose fresh 06 destinations');
 const fit=lowerAudit(donor,portrait,standing,shirt),{report,views,data}=fit;
 const model=lowerStage(fit),sheets=readShirtArt(daughterArt);
 const cards=[],details=[],turns=[];
 for(const [id,v] of Object.entries(views)){
  const top=318*v.height/724,zoom=v.height===724?2:1;
  const render=lowerRender(model,v,{top,zoom,height:v.height-top,samples:2});
  const edge=garmentEdges(v,data.detections[id].contours,render,top);
  report.views[id]={camera:v.camera,...render.counts,...edge};
  const label=titles[cards.length]+' · Jeans '+edge.jeans.meanPx.toFixed(2)+' px · Boots '+edge.boots.meanPx.toFixed(2)+' px';
  cards.push(tile(label,render.image,crop(sheets[id.split('-')[0]],v,top)));
 }
 report.details={};
 for(const [label,yaw,h,k,w,H,sole] of closeups){
  const render=lowerRender(model,lowerCamera(yaw,h,k,w,H),{samples:2,sole});
  report.details[label]=render.counts;
  details.push(tile(label,render.image));
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const render=lowerRender(model,lowerCamera(yaw),{samples:2});
  report.turns.push({yaw,...render.counts});
  turns.push(tile(yaw+'°',render.image));
 }
 if([...Object.values(report.views),...report.turns,...Object.values(report.details)].some(row=>row.blue))throw Error('Blue form visible beneath clothing');
 const html=comparison(cards,details,turns);
 report.page=digest(html);
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
export const serveDaughterLower=site=>stanceServer(site,daughterReport('lower-06'));
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,portrait,standing,shirt,site,file]=process.argv.slice(2);
 if(donor==='serve')serveDaughterLower(portrait).listen(9144,'127.0.0.1',()=>console.log('Daughter 06 at http://127.0.0.1:9144/'));
 else if(file)console.log(exportDaughterLower(donor,portrait,standing,shirt,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 NEW_SITE NEW_REPORT or serve SITE');
}
