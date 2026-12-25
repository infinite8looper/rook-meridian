// One intact body. Apply only the local 04 eyelid refinement to the
// complete 05 stance, then attach the exact eyes, hair and garments.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {roundPart} from './kez-skin.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {kezArt} from './kez-measure.mjs';
import {prepareKezStance} from './kez-stance.mjs';
import {head04} from './kez-stance-audit.mjs';
import {kezExpression} from './kez-expression.mjs';
import {kezShirt} from './kez-shirt-detail.mjs';
import {kezLower} from './kez-lower-detail.mjs';
import {fixedGeometry} from './kez-hands-audit.mjs';
import {helpers} from './review-kez.mjs';
import {detailHelpers} from './review-kez-detail.mjs';
import {kezFinish,kezColors} from './kez-finish.mjs';
import {finishKez,kezDisplay,kezWear,standingMaterials} from './kez-standing-materials.mjs';

export const switches={shirt:'Work jacket',stitch:'Stitches & snaps',trousers:'Trousers',boots:'Boots',
 laces:'Laces',bed:'Hair volume',curls:'Curls',brows:'Brows',moustache:'Moustache & tuft'};
export const standingHelpers=[...helpers,kezFinish,...detailHelpers,standingMaterials(),kezDisplay,kezWear];
export const prior=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-hands-08.json',import.meta.url)));

export function standingKez(fit,portrait){
 const {model:head,proof}=head04(fit,portrait);
 const coat=kezShirt(),lower=kezLower();
 const fixed=fixedGeometry({fit,proof,outfit:{coat,lower}});
 if(JSON.stringify(fixed)!==JSON.stringify(prior.fixed))throw Error('Changed Kez 04–08 inputs');
 const [{areas,...body}]=kezExpression([fit.skin]);
 // Subdividing before clipping changes vertex numbering. Check all
 // oriented triangles in order, including those split by the cut plane.
 const key=m=>digest(JSON.stringify(m.triangles.map(t=>t.map(i=>m.vertices[i]))));
 const cap=roundPart(trimPanel(body,(_,y)=>y-1464));
 if(key(cap)!==key(head[0]))throw Error('Assembled face changed');
 body.handFaces=[];
 for(const [i,t] of body.triangles.entries()){
  if(t.every(j=>areas[j].endsWith('arm')&&body.vertices[j][1]<875))body.handFaces.push(i);
 }
 const model=[body,...head.slice(1),...coat,...lower];
 const colors={...kezColors,palm:kezColors.body};
 for(const m of model){
  const key=m.control||m.layer;
  if(key!=='base'&&!Object.hasOwn(switches,key))throw Error('Missing control '+key);
  if(!m.vertices.every(v=>v.every(Number.isFinite)))throw Error('Invalid vertex in '+m.name);
  colors[m.kind]??='#969696';
 }
 const views={...fit.data.views,...fit.views};
 for(const [id,v] of Object.entries(views)){
  if(fit.original[id]){
   const {camera,center,sin,cos,level}=fit.original[id];
   views[id]={...v,previous:{camera,center,sin,cos,level},
    fitNote:'Previous cameras restores the original framing. Both use the same 05 stance.'};
  }else{
   views[id]={...v,collar:[0,1454,12]};
   if(id==='face-3'||id==='face-5')views[id].picks=Object.values(fit.data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
 return {model,data:{...fit.data,views,joints:fit.joints},colors};
}

function viewer(html,colors){
 const edits=[
  [/const colors=\{.*?\};/,'const colors='+JSON.stringify(colors)+';\nconst display=kezDisplay(model);'],
  [/const layers=\{.*?\};/,'const layers='+JSON.stringify(switches)+';'],
  ['data-flags="11"','data-flags="16"'],['>Skin</label>','>Materials</label>'],
  ['>Match camera</button>','>Match camera</button><label><input type="checkbox" id="previous">Previous cameras</label>'],
  ['const portraits={',"if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={"],
  ['v=views[id],d=detections[id]',"v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]"],
  ["v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key"],
  ['start?.length?1:2','start ? .62 : 2'],
  ["joints[focus+'-hand-9'].xyz","joints[focus+'-hand-9'].rest"],
  ['hand?[260,340]','hand?[166,222]'],
  ["if(k!=='rear'){","{"],
  ['if(!W||!H)return;', "if(!W||!H||enabled('skin')&&!['face','body','rear'].every(k=>images[k]?.ready))return;"],
  ['  refresh();\n };\n im.src=',"  im.ready=true;refresh();\n };\n im.onerror=()=>{im.ready=true;el('info').textContent='Missing painting '+k;refresh()};\n im.src="],
  [/outfit\(query.get\('outfit'\).*?sync\(\);/,"outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');el('fine').checked=!query.has('fast');el('previous').checked=query.has('previous');el('previous').oninput=refresh;sync();"],
  ["'trace','marks','edge','skin'];","'trace','marks','edge','skin','previous','fine'];"],
  ["}else if(d.face?.length){","}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){"],
  ["if(v.fitNote)note=v.fitNote;","if(!hand&&v.fitNote)note=v.fitNote;"],
  ["else if(group==='rear'||id==='face-6')note+=' This angle was excluded from the landmark fit.';",""],
  [' Rear joints were excluded from the pose fit.',' Obscured fingers are estimates.'],
  ['const meshes=model.filter(m=>enabled(m.layer));','const meshes=display(enabled,show,W,H,!!start);'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Covered surfaces stay blue under removable clothes. Use the hand frames for cuffs and nails. Try Neck &amp; collar in a portrait.']
 ];
 for(const [pattern,value] of edits){
  const next=html.replace(pattern,()=>value);
  if(next===html)throw Error('Changed viewer template at '+pattern);
  html=next;
 }
 const fine=fineViewer(html,{finish:finishKez,portrait:true,locks:true,tailored:true});
 const call="finishKez(...args,sheets,views,enabled('skin'),S,C)";
 if(!fine.includes(call))throw Error('Missing shader call');
 return fine.replace(call,call.slice(0,-1)+',n*scale*v.scale,model[0])');
}

export function exportKezStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a new study directory');
 const {data,model,colors}=standingKez(prepareKezStance(donor),portrait);
 exportStudy(kezArt,out,data,model,finishKez,'Kez · Standing 09',standingHelpers);
 const path=join(out,'index.html');
 writeFileSync(path,viewer(readFileSync(path,'utf8'),colors));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR PORTRAIT_04 NEW_FOLDER');
 exportKezStanding(...process.argv.slice(2));
}
