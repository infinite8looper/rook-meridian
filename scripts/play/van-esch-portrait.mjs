import {vanWaves,vanCollar,vanWhiskers} from './van-esch-groom.mjs';
import {vanSkin,vanLip,glaze,fade} from './van-esch-skin.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareVan,vanArt} from './van-esch-measure.mjs';
import {vanFinish,vanIslands} from './van-esch-pigment.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';

export const palette={skin:'#82b2c9',eye:'#fff4e3',pupil:'#131110',iris:'#442417',irisCore:'#714534',limbus:'#221210',mouth:'#3a191c',hair:'#808080',brow:'#808080',scarf:'#808080'};
export function vanPortrait(data){
 const [skin,...eyes]=vanSkin(data);
 const parts=[skin,...eyes,vanLip(),...vanWaves(skin),...vanCollar(),...vanWhiskers(skin)];
 for(const m of parts){
  if(!palette[m.kind])throw Error('Missing material for '+m.name);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Check vertex on '+m.name);
   p[k]=+p[k].toFixed(3);
  }
 }
 return parts;
}

export const dependencies=[resolveCoverage,pigmentIsland,pigmentAt,strandLight,strandAxes,glaze,fade,vanIslands];
function viewer(page){
 const colours=Object.entries(palette).map(([k,v])=>k+":'"+v+"'").join(',');
 const edits=[
  [/const colors=\{.*?\};/,'const colors={'+colours+'};'],
  [/const layers=\{.*?\};/,"const layers={mass:'Wave volumes',hair:'Combed silver',ends:'Flyaways',brows:'Brows & lashes',beard:'Beard & moustache',scarf:'Paisley scarf'};"],
  ['const meshes=model.filter(m=>enabled(m.layer));',
   'const meshes=model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||!m.fibre||m.control==="brows"||i%4===0));'],
  ['data-flags="11"','data-flags="11" data-portrait-only'],
  ["const toggles=['base',...Object.keys(layers),'trace','marks','edge','skin'];","const toggles=[...Object.keys(layers),'trace','marks','edge','skin','fine'];"],
  [/<option value="torso">.*?<\/select>/,'</select>'],
  ['Body OBJ','Head OBJ'],['Clothing OBJ','Scarf OBJ'],
  ['<label><input type="checkbox" id="base" checked>Body</label>','<input hidden type="checkbox" id="base" checked>'],
  ['Body only','Head only'],['Dress all','All layers'],['>Skin</label>','>Materials</label>'],
  ["if(k!=='rear'){","if(k==='face'){"],["for(const k of ['face','body','rear'])","for(const k of ['face'])"],
  ["outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');","outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');"],
  ['}else if(d.face?.length){','}else if(v.picks){for(const p of v.picks)path([p],false,true)}else if(d.face?.length){'],
  ['const home=[v.width/2,v.height/2];','const home=[v.width/2,213];'],
  ['Math.min(W/v.width,H/v.height)','Math.min(W/512,H/435)'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Inspect the portrait, whiskers and upper scarf folds. Turn off Materials for construction colours. Shoulders remain blue.']
 ];
 for(const [pattern,value] of edits){
  const next=page.replace(pattern,value);
  if(next===page)throw Error('Changed cast template at '+pattern);
  page=next;
 }
 return fineViewer(page,{finish:vanFinish,portrait:true,locks:true});
}

export function exportVan(donor,out){
 if(existsSync(out))throw Error('Choose a fresh output folder');
 const data=prepareVan(donor),model=vanPortrait(data);
 for(const key of ['views','detections','joints']){
  for(const id of Object.keys(data[key]))if(!id.startsWith('face-'))delete data[key][id];
 }
 for(const [i,n] of [468,473].entries()){
  const p=data.joints['face-'+n];
  p.xyz=p.surface;
  delete p.surface;
  p.rest=model[0].eyes[i];
 }
 for(const [id,v] of Object.entries(data.views)){
  if(id==='face-4')continue;
  const side=v.sin<0?'left':'right';
  v.ear=data.joints['face-'+side+'Ear'].xyz;
  v.jaw=[-1,1546,120];
  v.gaze=[33*v.sin,1619,103];
  v.fitNote=id==='face-2'||id==='face-6'?
   'The pupils and glabella register this camera. Other visible points check the fit.':
   'Dots show painted features. The chin beneath the beard is estimated.';
  v.picks=Object.values(data.joints).flatMap(j=>j.marks?.[id]?[j.marks[id]]:[]);
 }
 exportStudy(vanArt,out,data,model,vanFinish,'Van Esch · Portrait 03',dependencies);
 const file=join(out,'index.html');
 writeFileSync(file,viewer(readFileSync(file,'utf8')));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_STUDY_FOLDER');
 exportVan(...process.argv.slice(2));
}
