import {wisps} from './doctor-standing-wisps.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {doctorArt} from './doctor-measure.mjs';
import {doctorPalette,dependencies} from './review-doctor.mjs';
import {doctorFinish,doctorFinish04} from './doctor-pigment.mjs';
import {doctorHandStudy} from './doctor-hands-render.mjs';
import {step,bell,nailAt,handRelief} from './doctor-hands.mjs';
import {doctorDisplay,bodyRegion,standingFinish,dressLight} from './doctor-standing-finish.mjs';

export const doctorSwitches={jacket:'Jacket',trim:'Facing & studs',trousers:'Trousers',
 boots:'Boots',detail:'Pockets & laces',mass:'Scalp & bun',hair:'Silver waves',ends:'Loose strands',brows:'Brows & lashes'};

export function standingDoctor(donor){
 const {body,skin,data,views,joints,shirt,lower,portrait}=doctorHandStudy(donor);
 const prior=JSON.parse(readFileSync(join(doctorArt,'../doctor-hands-08.json')));
 for(const [k,value] of Object.entries({standing:{body,views},skin,portrait,jacket:shirt,lower})){
  if(digest(JSON.stringify(value))!==prior[k])throw Error('Doctor fit changed at '+k);
 }
 for(const [k,h] of Object.entries(prior.sheets))if(data.meta.hashes[k]!==h)throw Error('Different sheet '+k);
 const model=[skin,...portrait.slice(1),...wisps(portrait)];
 for(const m of shirt){
  const trim=m.layer!=='shell';
  model.push({...m,group:'upper',control:trim?'trim':'jacket',parent:trim?'jacket':undefined});
 }
 for(const m of lower){
  const trim=!['pants','sole','boot'].includes(m.layer);
  const layer=m.layer==='pants'||m.layer==='trouserTrim'?'trousers':'boots';
  model.push({...m,group:'lower',control:trim?'detail':layer,parent:trim?layer:undefined});
 }
 for(const m of model){
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid geometry '+m.name);
  const k=m.control||m.layer;
  if(k!=='base'&&!Object.hasOwn(doctorSwitches,k))throw Error('Missing switch '+k);
 }
 for(const [id,v] of Object.entries(data.views)){
  if(views[id]){
   const {camera,center,level,sin,cos}=v;
   data.views[id]={...views[id],previous:{camera,center,level,sin,cos},
    fitNote:'Previous cameras shows the original framing. Teal joints stay in the same standing pose.'};
  }else{
   v.collar=[0,1494,0];
   if(id==='face-4')continue;
   const direction=v.sin<0?-1:1;
   v.ear=[direction*68,1570,14];v.jaw=[0,1532,110];v.gaze=[direction*30*Math.abs(v.sin),1607,98];
   if(id==='face-3'||id==='face-5')v.picks=Object.values(joints).flatMap(j=>j.marks?.[id]?[j.marks[id]]:[]);
  }
 }
 data.joints=joints;
 return {model,data};
}

export function standingColors(model){
 const colors={...doctorPalette,hand08:doctorPalette.skin};
 for(const m of model)colors[m.kind]??='#b0b0b0';
 return colors;
}

// Preserve each fitted material's private sampler and constants in its
// own scope. Only include the browser-safe shading portion of 06–08.
function freeze(file,keys,end){
 const source=readFileSync(new URL('./doctor-'+file+'-pigment.mjs',import.meta.url),'utf8');
 const cut=end?source.indexOf(end):source.length;
 if(cut<0)throw Error('Missing endpoint in '+file);
 const code=source.slice(0,cut).replace(/^import .*;$/gm,'').replace(/^export /gm,'');
 for(const k of keys)if(!code.includes('function '+k+'('))throw Error('Missing shader '+k);
 return 'const {'+keys+'}=(()=>{\n'+code+'\nreturn {'+keys+'};})();';
}

function viewer(html,colors){
 const edits=[
  [/const colors=\{.*?\};/,'const colors='+JSON.stringify(colors)+';\nconst display=doctorDisplay(model);'],
  [/const layers=\{.*?\};/,'const layers='+JSON.stringify(doctorSwitches)+';'],
  ['data-flags="11"','data-flags="16"'],['>Skin</label>','>Materials</label>'],
  ['>Match camera</button>','>Match camera</button><label><input type="checkbox" id="previous">Previous cameras</label>'],
  ['const portraits={',"if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={"],
  ['v=views[id],d=detections[id]',"v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]"],
  ["v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key"],
  ['start?.length?1:2','start ? .62 : 2'],
  ["joints[focus+'-hand-9'].xyz","joints[focus+'-hand-9'].rest"],
  ['hand?[260,340]','hand?[172,230]'],
  ["if(k!=='rear'){","{"],
  ['if(!W||!H)return;', "if(!W||!H||enabled('skin')&&!['face','body','rear'].every(k=>images[k]?.ready))return;"],
  ['  refresh();\n };\n im.src=',"  im.ready=true;refresh();\n };\n im.onerror=()=>{im.ready=true;el('info').textContent='Missing painting '+k;refresh()};\n im.src="],
  ["outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');",
   "outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');el('fine').checked=!query.has('fast');el('previous').checked=query.has('previous');el('previous').oninput=refresh;"],
  ["'trace','marks','edge','skin'];","'trace','marks','edge','skin','previous','fine'];"],
  ["}else if(d.face?.length){","}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){"],
  ["if(v.fitNote)note=v.fitNote;","if(!hand&&v.fitNote)note=v.fitNote;"],
  ["else if(group==='rear'||id==='face-6')note+=' This angle was excluded from the landmark fit.';",""],
  [' Rear joints were excluded from the pose fit.',' Concealed fingers are estimates.'],
  ['const meshes=model.filter(m=>enabled(m.layer));','const meshes=display(enabled,show,W,H,!!start);'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Covered areas stay blue when undressed. Inspect the cuffs in each hand frame and the hairline in Neck &amp; collar. Previous cameras restores the original standing views.']
 ];
 for(const [key,value] of edits){
  const next=html.replace(key,()=>value);
  if(next===html)throw Error('Changed viewer template at '+key);
  html=next;
 }
 const fine=fineViewer(html,{finish:standingFinish,tailored:true,portrait:true,locks:true});
 const call="standingFinish(...args,sheets,views,enabled('skin'),S,C)";
 if(!fine.includes(call))throw Error('Missing shader call');
 return fine.replace(call,call.slice(0,-1)+',n*scale*v.scale)');
}

export function exportDoctorStanding(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new doctor study directory');
 const {data,model}=standingDoctor(donor);
 const helpers=[...dependencies,doctorFinish,doctorFinish04,bell,step,nailAt,handRelief,
  freeze('shirt',['doctorShirtFinish','doctorShirtMaps']),
  freeze('lower',['lowerMaps','lowerFinish','lined'],'export function lowerRender'),
  freeze('hands',['handMaps','shadeHand','shadeNeck']),doctorDisplay,bodyRegion,dressLight];
 exportStudy(doctorArt,out,data,model,standingFinish,'Arrivals doctor · Standing 09',helpers);
 const path=join(out,'index.html');
 writeFileSync(path,viewer(readFileSync(path,'utf8'),standingColors(model)));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_DIRECTORY');
 exportDoctorStanding(...process.argv.slice(2));
}
