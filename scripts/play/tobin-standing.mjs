import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {tobinArt} from './tobin-measure.mjs';
import {prepareTobinStance,head03} from './tobin-stance-review.mjs';
import {tobinPalette} from './review-tobin.mjs';
import {tobinTailoring} from './tobin-tailoring.mjs';
import {roundedParts,tobinLower} from './tobin-lower-audit.mjs';
import {tobinGear} from './tobin-apron-details.mjs';
import {verifyHandArt} from './tobin-hands-pigment.mjs';
import {standingHelpers,finishTobinStanding,tobinDisplay} from './tobin-standing-finish.mjs';

export const switches={shirt:'Work shirt',trousers:'Trousers',boots:'Boots',apron:'Apron & straps',
 tools:'Calipers',mass:'Crown',hair:'Curls',ends:'Loose strands',brows:'Brows, lashes & stubble'};
export const prior=JSON.parse(readFileSync(join(tobinArt,'../tobin-hands-08.json')));
const hash=o=>digest(JSON.stringify(o));

export function standingTobin(fit,portrait){
 const {proof}=head03(fit,portrait);
 const shirt=roundedParts(tobinTailoring()),{parts:lower}=tobinLower(),gear=roundedParts(tobinGear());
 const fixed=prior.fixed;
 if(hash(verifyHandArt())!==hash(fixed.art)||hash(proof)!==hash(fixed.portrait))throw Error('Changed Tobin art or portrait');
 for(const [k,m] of Object.entries({body:fit.skin,digits:fit.skin.digits,shirt,lower,gear})){
  if(hash(m)!==fixed[k])throw Error('Changed Tobin 08 '+k);
 }
 // Restore the exact eyes and hair. The stance preview recoloured the
 // archived fibre materials for its blue construction comparison.
 const source=readFileSync(join(portrait,'index.html'),'utf8');
 const {model:[,...head]}=JSON.parse(source.match(/joints\}=(.+);\n/)[1]);
 const model=[fit.skin,...head,...shirt,...lower,...gear];
 const colors={...tobinPalette};
 for(const m of model){
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid vertex in '+m.name);
  colors[m.kind]??='#808080';
 }
 const keys=new Set();
 tobinDisplay(model)(k=>{keys.add(k);return true},()=>[1,1,0],2,2);
 if(keys.size!==1+Object.keys(switches).length||[...keys].some(k=>k!=='base'&&!Object.hasOwn(switches,k)))throw Error('Unexpected controls '+[...keys]);
 const views={...fit.data.views,...fit.views};
 for(const [id,v] of Object.entries(views)){
  if(fit.original[id]){
   const {camera,center,sin,cos,level,scale,rollSin,rollCos}=fit.original[id];
   views[id]={...v,previous:{camera,center,sin,cos,level,scale,rollSin,rollCos},
    fitNote:'Previous cameras restores the original standing projection. The 04 pose stays fixed.'};
  }else{
   views[id]={...v,collar:[0,1453,0]};
   if(id==='face-3'||id==='face-5')views[id].picks=Object.values(fit.data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
 return {model,data:{...fit.data,views,joints:fit.joints},colors};
}

function viewer(html,colors){
 const edits=[
  ['<title>Tobin · Neutral fit</title>','<title>Tobin · Standing 09</title>'],
  ['&nbsp; Neutral fit</h1>','&nbsp; Standing 09</h1>'],
  ['<span>Construction</span>','<span>Fitted model</span>'],
  [/const colors=\{.*?\};/,'const colors='+JSON.stringify(colors)+';\nconst display=tobinDisplay(model);'],
  [/const layers=\{.*?\};/,'const layers='+JSON.stringify(switches)+';'],
  ['data-flags="11"','data-flags="16"'],['>Skin</label>','>Materials</label>'],
  ['>Match camera</button>','>Match camera</button><label><input type="checkbox" id="previous">Previous cameras</label>'],
  ['const portraits={',"if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={"],
  ['v=views[id],d=detections[id]',"v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]"],
  ["v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key"],
  ["Math.round(yaw)+'°  ·  '+(turn?'Free turn':'Matched')","Math.round(yaw*10)/10+'°  ·  '+(turn?'Free turn':enabled('previous')&&v.previous?'Previous':'Matched')"],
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
 const fine=fineViewer(html,{finish:finishTobinStanding,portrait:true,locks:true,tailored:true});
 const call="finishTobinStanding(...args,sheets,views,enabled('skin'),S,C)";
 if(!fine.includes(call))throw Error('Missing shader call');
 return fine.replace(call,call.slice(0,-1)+',n*scale*v.scale,model[0])');
}

export function exportTobinStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a new study directory');
 const {data,model,colors}=standingTobin(prepareTobinStance(donor),portrait);
 exportStudy(tobinArt,out,data,model,finishTobinStanding,'Tobin · Standing 09',standingHelpers);
 const path=join(out,'index.html');
 writeFileSync(path,viewer(readFileSync(path,'utf8'),colors));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR PORTRAIT_03 NEW_FOLDER');
 exportTobinStanding(...process.argv.slice(2));
}
