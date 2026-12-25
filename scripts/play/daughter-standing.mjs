import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {prepareDaughterStance} from './daughter-stance.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';
import {daughterShirtMaps} from './daughter-shirt-pigment.mjs';
import {daughterKnit} from './daughter-knit.mjs';
import {daughterCoat} from './daughter-coat.mjs';
import {daughterJeans} from './daughter-jeans.mjs';
import {daughterBoots} from './daughter-boots.mjs';
import {jeanDetails} from './daughter-jean-details.mjs';
import {lowerMaps} from './daughter-lower-pigment.mjs';
import {daughterNails} from './daughter-nails.mjs';
import {palmField} from './daughter-palm.mjs';
import {daughterHandMaps} from './daughter-hands-pigment.mjs';
import {palette,dependencies} from './daughter-portrait.mjs';
import {daughterFinish} from './daughter-pigment.mjs';
import {patternRow} from './cast-pattern.mjs';
import {daughterDisplay,standingFinish,restoreField} from './daughter-standing-finish.mjs';

export const switches={knit:'Knit',coat:'Raincoat',trim:'Hood & fasteners',jeans:'Jeans',boots:'Boots',detail:'Pockets & laces',
 mass:'Curl volume',hair:'Ringlets',ends:'Flyaways',brows:'Brows & lashes'};

function section(skin,accept){
 const vertices=[],triangles=[],order=new Map();
 for(const t of skin.triangles)if(accept(t)){
  triangles.push(t.map(i=>{
   if(!order.has(i))order.set(i,vertices.push(skin.vertices[i])-1);
   return order.get(i);
  }));
 }
 return {layer:'base',vertices,triangles};
}
function compactMaps(maps){
 return Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{w:m.w,h:m.h,
  rgb:Array.from(m.rgb),distance:Array.from(m.distance),base:m.base}]));
}
function compactField(field){
 return field.bins.map(a=>{
  const values=[];
  if(a.length!==70*114*76)throw Error('Changed 07 grid');
  for(let i=0;i<a.length;i++)if(a[i])values.push(i,a[i]);
  return values;
 });
}
export function daughterStanding(donor,portrait,stance,shirt,lower,hands){
 const prior=daughterReport('hands-07');
 for(const [key,folder] of Object.entries({stance,shirt,jeans:lower,page:hands})){
  if(digest(readFileSync(join(folder,'index.html')))!==prior[key])throw Error('Unexpected input '+key);
 }
 const {skin,views,data,joints,portrait:head}=prepareDaughterStance(donor,portrait);
 const upper=[daughterKnit(skin),...daughterCoat(skin)],pants=daughterJeans(skin);
 const bottoms=[pants,...daughterBoots(),...jeanDetails(pants)],nails=daughterNails(skin);
 for(const [key,mesh] of Object.entries({shape:[skin.vertices,skin.triangles],upper,lower:bottoms,mesh:nails})){
  if(digest(JSON.stringify(mesh))!==prior[key])throw Error('Changed daughter '+key);
 }
 const materials={upper:compactMaps(daughterShirtMaps()),lower:compactMaps(lowerMaps()),hand:compactMaps(daughterHandMaps())};
 const fields=[upper,[upper[0]]].map(set=>compactField(palmField(skin,set,bottoms)));
 const face=section(skin,t=>t.every(i=>skin.vertices[i][1]>1320));
 const wrists=section(skin,t=>t.every(i=>skin.areas[i].endsWith('arm')&&skin.vertices[i][1]<887));
 const model=[{...face,kind:'skin',name:'Head and neck',digits:skin.digits,materials,fields},
  ...head.details,{...wrists,kind:'hand',name:'Hands and wrists',group:'hand'},
  ...nails.map(m=>({...m,group:'hand',layer:'base'}))];
 for(const m of upper){
  const required=m.kind==='knit',outer=m.kind==='coat';
  model.push({...m,name:m.name||m.kind,group:'upper',control:required?'knit':outer?'coat':'trim',
   required,parent:required||outer?undefined:'coat',layer:required?'base':m.layer});
 }
 for(const m of bottoms){
  const required=m.kind==='denim'||m.kind==='leather';
  const control=m.layer==='jeans'?'jeans':'boots';
  model.push({...m,group:'lower',required,fabric:m.layer,layer:required?'base':m.layer,control:required?control:'detail',parent:required?undefined:control});
 }
 for(const m of model){
  if(m.control&&!Object.hasOwn(switches,m.control))throw Error('Unmapped switch '+m.control);
  if(!m.vertices.every(p=>p.every(Number.isFinite)))throw Error('Invalid mesh '+m.name);
 }
 const {views:portraits,joints:features}=JSON.parse(readFileSync(join(portrait,'index.html'),'utf8').match(/joints\}=(.+);\n/)[1]);
 for(const [id,v] of Object.entries(views)){
  const {camera,sin,cos,center,level,scale,rollCos,rollSin}=data.views[id];
  data.views[id]={...v,previous:{camera,sin,cos,center,level,scale,rollCos,rollSin},
   fitNote:'Previous cameras restores the first standing registration. The neutral stance stays fixed.'};
 }
 for(const [id,v] of Object.entries(portraits))data.views[id]={...v,collar:[0,1410,8]};
 data.joints={...joints,...features};
 return {model,data};
}

export function standingColors(model){
 const colors={...palette,technical:'#a0a0a0',sole:'#a0a0a0'};
 for(const m of model)colors[m.kind]??='#a0a0a0';
 return colors;
}

// Freeze just the fitted shading functions and their private profile
// tables. The viewer never loads another script or a geometry service.
function segment(file,start,end){
 const src=readFileSync(new URL('./daughter-'+file+'.mjs',import.meta.url),'utf8');
 const a=src.indexOf(start),b=end?src.indexOf(end,a+1):src.length;
 if(a<0||b<0)throw Error('Changed shader source '+file+' '+start);
 return src.slice(a,b).replace(/^export /gm,'');
}
function sampler(file,name,from){
 return 'const '+name+'=(()=>{\n'+segment(file+'-pigment',from)+'\nreturn '+name+';})();';
}
export function viewerHelpers(){
 return [...dependencies,daughterFinish,patternRow,
  segment('knit','export const ramp','const tau'),segment('knit','export function sleeveLine','export function shell'),
  segment('knit','export const knitNeck','function fold'),segment('knit','export function ribbing'),
  segment('coat','const arms','function folds'),segment('coat-details','export const hoodLow','\n'),
  segment('coat-details','export const hoodTop','\n'),segment('coat-details','export const slotAxis','\n'),
  segment('jeans','const leg=','const normals'),segment('jean-details','export const pocketLow','\n'),
  segment('boot-details','export const bootCentre','\n'),segment('nails','export const sub','function measure'),
  segment('nails','export function localPlate','function plate'),
  sampler('shirt','daughterDye','function noise'),sampler('lower','lowerDye','const tile'),
  sampler('hands','daughterHandDye','const repeat'),daughterDisplay,restoreField];
}

function viewer(html,colors){
 const edits=[
  [/const colors=\{.*?\};/,'const colors='+JSON.stringify(colors)+';\nconst display=daughterDisplay(model);'],
  [/const layers=\{.*?\};/,'const layers='+JSON.stringify(switches)+';'],
  ['data-flags="11"','data-flags="16"'],['>Skin</label>','>Materials</label>'],
  ['<label><input type="checkbox" id="base" checked>Body</label>',''],
  [" el('base').checked=true;",""],
  ["['base','trace'","['trace'"],
  ["['base',...Object.keys(layers),'trace','marks','edge','skin'];","[...Object.keys(layers),'trace','marks','edge','skin','previous','fine'];"],
  ["el('bare').onclick=()=>outfit(false);","el('bare').onclick=()=>{for(const id of ['knit','coat','trim','jeans','boots','detail'])el(id).checked=false;refresh()};"],
  ['Body only','Blue outfit'],['Dress all','All layers'],['Body OBJ','Clothed base OBJ'],
  ['>Match camera</button>','>Match camera</button><label><input type="checkbox" id="previous">Previous cameras</label>'],
  ['const portraits={',"if(!Object.hasOwn(views,query.get('view')))el('view').value='body-1';\nconst portraits={"],
  ['v=views[id],d=detections[id]',"v=enabled('previous')&&views[id].previous?{...views[id],...views[id].previous}:views[id],d=detections[id]"],
  ["v.camera[0]+'°',key","v.camera[0]+'°'+(v.previous?' / '+v.previous.camera[0]+'°':''),key"],
  ['start?.length?1:2','start ? .62 : 2'],
  ["joints[focus+'-hand-9'].xyz","joints[focus+'-hand-9'].rest"],
  ['hand?[260,340]','hand?[172,230]'],
  ["if(k!=='rear'){","{"],
  ["outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');if(query.has('hair'))el('hair').checked=true;sync();",
   "outfit(true);el('skin').checked=!query.has('plain');el('fine').checked=!query.has('fast');el('previous').checked=query.has('previous');el('previous').oninput=refresh;sync();"],
  ["}else if(d.face?.length){","}else if(v.picks){for(const p of v.picks)path([p],false,true);\n  }else if(d.face?.length){"],
  ["if(v.fitNote)note=v.fitNote;","if(!hand&&v.fitNote)note=v.fitNote;"],
  ["else if(group==='rear'||id==='face-6')note+=' This angle was excluded from the landmark fit.';",""],
  [' Rear joints were excluded from the pose fit.',' Concealed fingers are estimates.'],
  ['const meshes=model.filter(m=>enabled(m.layer));','const meshes=display(enabled,show,W,H,!!start);'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'The knit, jeans and boots always cover the model. Their switches show the fitted shells in opaque blue. Use Previous cameras to restore the first standing registration.']
 ];
 for(const [key,value] of edits){
  const next=html.replace(key,()=>value);
  if(next===html)throw Error('Changed viewer template at '+key);
  html=next;
 }
 return fineViewer(html,{finish:standingFinish,tailored:true,portrait:true,locks:true});
}
export function exportDaughterStanding(donor,portrait,stance,shirt,lower,hands,out){
 if(!out||existsSync(out))throw Error('Choose a fresh daughter 08 directory');
 const {model,data}=daughterStanding(donor,portrait,stance,shirt,lower,hands);
 exportStudy(daughterArt,out,data,model,standingFinish,'Arrivals daughter · Standing 08',viewerHelpers());
 const file=join(out,'index.html');
 const html=viewer(readFileSync(file,'utf8'),standingColors(model));
 writeFileSync(file,html);
 return digest(html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==9)throw Error('Expected DONOR PORTRAIT_03 STANCE_04 SHIRT_05 LOWER_06 HANDS_07 NEW_FOLDER');
 console.log(exportDaughterStanding(...process.argv.slice(2)));
}
