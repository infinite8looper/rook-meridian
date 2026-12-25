import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {porterArt} from './porter-measure.mjs';
import {preparePorterStance} from './porter-stance.mjs';
import {porterHeadCut} from './porter-stance-review.mjs';
import {prepareLower} from './porter-lower-review.mjs';
import {fitHands} from './porter-hands.mjs';
import {handsCheck} from './porter-hands-audit.mjs';
import {handSamples,fingerFields} from './porter-hands-pigment.mjs';
import {handStage,handRender,cells} from './porter-hands-render.mjs';

const archive=id=>JSON.parse(readFileSync(join(porterArt,'../porter-'+id+'.json')));
export function prepareHands(donor,portrait,shirt,lower){
 const previous=archive('lower-06');
 if(digest(readFileSync(join(lower,'index.html')))!==previous.page)throw Error('Expected Medical porter 06');
 const fit=prepareLower(donor,shirt);
 if(digest(JSON.stringify(fit.parts))!==previous.mesh||JSON.stringify(fit.atlas.swatches)!==JSON.stringify(previous.pigment))
  throw Error('Lower clothing changed');
 const {model:head,proof}=porterHeadCut(preparePorterStance(donor),portrait);
 if(proof.page!==fit.inputs.portrait)throw Error('Unexpected head source');
 const {surface,nails}=fitHands(fit.skin);
 const sheets=readShirtArt(porterArt,['face','body','rear']);
 const material={...handSamples(sheets,fit.data.views),digits:surface.digits,chains:fingerFields(surface.digits)};
 return {...fit,head,surface,nails,sheets,material,inputs:{...fit.inputs,lower:previous.page}};
}

function page(groups){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Medical porter · Hand study 07</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{background:#10161f;color:#f3ede5;font:16px/1.55 system-ui;margin:auto;max-width:1530px;padding:2vw}
nav{background:#1b2b3a;position:sticky;z-index:1;top:0;padding:12px;display:flex;gap:18px;flex-wrap:wrap}a{color:#b1e3e9}
small,summary{letter-spacing:.06em;color:#b7d0da}h1,h2{margin:10px 0 5px}p{max-width:84ch;color:#cddbe4;margin-top:0}
section{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}h2{scroll-margin-top:86px}
details{background:#1b2734;padding:10px}summary{cursor:zoom-in}details[open]{grid-column:1/-1}details[open] summary{cursor:zoom-out}
span{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;margin-top:8px;background:#6d6b6a}
img{display:block;width:100%;max-width:720px;margin:auto}#collar+section{grid-template-columns:1fr 1fr}
@media(max-width:920px){section{grid-template-columns:1fr 1fr}}@media(max-width:650px){section,#collar+section{grid-template-columns:1fr}}
</style><small>ROOK MERIDIAN / PATTERN ROOM</small><h1>Medical porter · Hand study 07</h1>
<p>Compare her hands under the medical jacket. Select a tile to enlarge. Each pair shows the painting on the left and the fitted hand on the right. The original wrist and finger poses remain fixed.</p>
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
  for(const [side,x] of Object.entries({right,left}))if(x!==null)render('pairs',{view,side,x},view+' · '+side);
 }
 for(const [side,s] of [['right',1],['left',-1]]){
  for(const yaw of [0,38,68,90,113,141,178])render('detail',{side,yaw:s*yaw},side+' · '+yaw+'°');
  for(const yaw of [22,64])render('detail',{side,yaw:s*yaw,pitch:-50},side+' · nail view '+yaw+'°');
 }
 for(const [view] of cells.slice(0,6))render('collar',{view,neck:true},view+' · collar');
 const html=page(groups);
 const report={actor:'Medical porter',revision:7,inputs:study.inputs,geometry,pigment:study.material.audit,views,page:digest(html)};
 mkdirSync(site);
 writeFileSync(join(site,'index.html'),html,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,shirt,lower,site,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('hands-07')).listen(9182,'127.0.0.1',()=>console.log('Medical porter 07 on 9182'));
 else if(file)console.log(exportHands(arg,portrait,shirt,lower,site,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 SHIRT_05 LOWER_06 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
