import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {clerkArt} from './clerk-measure.mjs';
import {prepareClerkStance} from './clerk-stance.mjs';
import {clerkHeadCut} from './clerk-stance-review.mjs';
import {prepareLower} from './clerk-lower-review.mjs';
import {fitHands} from './clerk-hands.mjs';
import {handsCheck} from './clerk-hands-audit.mjs';
import {handSamples,fingerFields} from './clerk-hands-pigment.mjs';
import {handStage,handRender,cells} from './clerk-hands-render.mjs';

const archive=id=>JSON.parse(readFileSync(join(clerkArt,'../clerk-'+id+'.json')));
export function prepareHands(donor,portrait,shirt,lower){
 const previous=archive('lower-06');
 if(digest(readFileSync(join(lower,'index.html')))!==previous.page)throw Error('Expected Motor pool clerk 06');
 const fit=prepareLower(donor,shirt);
 if(digest(JSON.stringify(fit.parts))!==previous.mesh||JSON.stringify(fit.atlas.swatches)!==JSON.stringify(previous.pigment))
  throw Error('Lower clothing changed');
 const {proof}=clerkHeadCut(prepareClerkStance(donor),portrait);
 // Use the exact 03 material tags and eye centres in the collar plates.
 const html=readFileSync(join(portrait,'index.html'),'utf8');
 const {model:head}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 if(proof.page!==fit.inputs.portrait)throw Error('Unexpected head source');
 const {surface,nails}=fitHands(fit.skin);
 const sheets=readShirtArt(clerkArt,['face','body','rear']);
 const material={...handSamples(sheets,fit.data.views),digits:surface.digits,chains:fingerFields(surface.digits)};
 return {...fit,head,surface,nails,sheets,material,inputs:{...fit.inputs,lower:previous.page}};
}

function page(groups){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Motor pool clerk · Hand study 07</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{background:#10161f;color:#f3ede5;font:16px/1.55 system-ui;margin:auto;max-width:1530px;padding:2vw}
nav{background:#1b2b3a;position:sticky;z-index:1;top:0;padding:12px;display:flex;gap:18px;flex-wrap:wrap}a{color:#b1e3e9}
small,summary{letter-spacing:.06em;color:#b7d0da}h1,h2{margin:10px 0 5px}p{max-width:84ch;color:#cddbe4;margin-top:0}
section{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}h2{scroll-margin-top:86px}
details{background:#1b2734;padding:10px}summary{cursor:zoom-in}details[open]{grid-column:1/-1}details[open] summary{cursor:zoom-out}
span{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;margin-top:8px;background:#6d6b6a}
img{display:block;width:100%;max-width:720px;margin:auto}#collar+section{grid-template-columns:1fr 1fr}
@media(max-width:920px){section{grid-template-columns:1fr 1fr}}@media(max-width:650px){section,#collar+section{grid-template-columns:1fr}}
</style><small>ROOK MERIDIAN / PATTERN ROOM</small><h1>Motor pool clerk · Hand study 07</h1>
<p>Compare his hands under the deck jacket. Select a tile to enlarge. Each pair shows the painting on the left and the fitted hand on the right. The original wrist and finger poses remain fixed. In the rear views his hip hides most of the far palm. The angled palm studies below show the same hand from beneath.</p>
<nav><a href="#pairs">Paintings</a><a href="#detail">Knuckles and nails</a><a href="#collar">Neck and collar</a></nav>
<h2 id="pairs">Standing views</h2><section>${groups.pairs.join('')}</section>
<h2 id="detail">Hand details</h2><section>${groups.detail.join('')}</section>
<h2 id="collar">Portrait join</h2><section>${groups.collar.join('')}</section>
</html>`;
}
export function exportHands(donor,portrait,shirt,lower,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a new folder and report');
 const study=prepareHands(donor,portrait,shirt,lower);
 const geometry=handsCheck(study),stage=handStage(study);
 const groups={pairs:[],detail:[],collar:[]},views=[];
 function render(group,card,label){
  const {ref,png,audit}=handRender(study,stage,card);
  const img=(kind,b)=>'<img alt="'+label+' '+kind+'" src="data:image/png;base64,'+b.toString('base64')+'">';
  groups[group].push('<details><summary>'+label+'<span>'+(ref?img('painting',ref):'')+img('model',png)+'</span></summary></details>');
  views.push({group,...audit});
 }
 for(const [view,right,left] of cells){
  for(const [side,x] of Object.entries({right,left}))if(x!==null)render('pairs',{view,side,x},view+' · '+side+
   (view==='rear-1'&&side==='left'||view==='rear-2'&&side==='right'?' (obscured)':''));
 }
 for(const [side,s] of [['right',1],['left',-1]]){
  for(const yaw of [0,38,68,90,113,141,178])render('detail',{side,yaw:s*yaw},side+' · '+yaw+'°');
  for(const yaw of [22,64])render('detail',{side,yaw:s*yaw,pitch:-50},side+' · nail view '+yaw+'°');
 }
 for(const [side,yaw] of [['right',-166],['left',166]])render('detail',{side,yaw,pitch:-34},side+' · palm from below');
 for(const [view] of cells.slice(0,6))render('collar',{view,neck:true},view+' · collar');
 const html=page(groups);
 const report={actor:'Motor pool clerk',revision:7,inputs:study.inputs,geometry,pigment:study.material.audit,views,page:digest(html)};
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,shirt,lower,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('hands-07')).listen(9200,'127.0.0.1',()=>console.log('Motor pool clerk 07 on 9200'));
 else if(file)console.log(exportHands(arg,portrait,shirt,lower,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 SHIRT_05 LOWER_06 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
