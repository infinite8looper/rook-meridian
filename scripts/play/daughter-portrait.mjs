import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {daughterArt,prepareDaughter} from './daughter-measure.mjs';
import {daughterSkin,bell,smooth,innerMouth} from './daughter-skin.mjs';
import {daughterHair} from './daughter-hair.mjs';
import {daughterBrows} from './daughter-brows.mjs';
import {daughterIslands,daughterFinish} from './daughter-pigment.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';

export const palette={skin:'#82b2c9',eye:'#fff4e3',pupil:'#131110',iris:'#442417',irisCore:'#714534',limbus:'#221210',mouth:'#3a191c',hair:'#241d1c',brow:'#201517'};
export const dependencies=[resolveCoverage,pigmentIsland,pigmentAt,strandLight,strandAxes,bell,smooth,daughterIslands];

export function daughterPortrait(data,donor){
 const [skin,...eyes]=daughterSkin(data,donor);
 const parts=[skin,...eyes,innerMouth(),...daughterBrows(skin),...daughterHair()];
 for(const m of parts){
  if(!palette[m.kind])throw Error('No material for '+m.name);
  for(const p of m.vertices)for(let k=0;k<3;k++){
   if(!Number.isFinite(p[k]))throw Error('Check vertex on '+m.name);
   p[k]=+p[k].toFixed(3);
  }
 }
 return parts;
}

function viewer(page){
 const colours=Object.entries(palette).map(([k,v])=>k+":'"+v+"'").join(',');
 const edits=[
  [/const colors=\{.*?\};/,'const colors={'+colours+'};'],
  [/const layers=\{.*?\};/,"const layers={mass:'Curl volume',hair:'Ringlets',ends:'Flyaways',brows:'Brows & lashes'};"],
  ['const meshes=model.filter(m=>enabled(m.layer));',
   'const meshes=model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||!m.fibre||m.control==="brows"||i%4===0));'],
  ['data-flags="11"','data-flags="10" data-portrait-only'],
  ["'edge','skin'];","'edge','skin','fine'];"],
  [/<option value="torso">.*?<\/select>/,'</select>'],
  [/<a href="wardrobe.obj".*?<\/a>/,''],
  ['Body OBJ','Head OBJ'],['>Body</label>','>Head</label>'],
  ['Body only','Hide hair'],['Dress all','All layers'],['>Skin</label>','>Materials</label>'],
  ["if(k!=='rear'){","if(k==='face'){"],["for(const k of ['face','body','rear'])","for(const k of ['face'])"],
  ["outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');","outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');"],
  ['}else if(d.face?.length){','}else if(v.picks){for(const p of v.picks)path([p],false,true)}else if(d.face?.length){'],
  ['const home=[v.width/2,v.height/2];','const home=[v.width/2,211];'],
  ['Math.min(W/v.width,H/v.height)','Math.min(W/512,H/433)'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Inspect the daughter’s head and neck. Turn off Materials for a blue surface. Clothing is visible only in the reference.']
 ];
 for(const [pattern,value] of edits){
  const next=page.replace(pattern,value);
  if(next===page)throw Error('Changed cast template at '+pattern);
  page=next;
 }
 return fineViewer(page,{finish:daughterFinish,portrait:true,locks:true});
}

export function exportDaughter(donor,out){
 if(existsSync(out))throw Error('Choose a fresh output folder');
 const data=prepareDaughter(donor),model=daughterPortrait(data,donor);
 for(const key of ['views','detections','joints']){
  for(const id of Object.keys(data[key]))if(!id.startsWith('face-'))delete data[key][id];
 }
 // Store the final centres in the scaled rest field. The measured
 // cornea and the fitted eye insert are different positions.
 for(const [i,n] of [468,473].entries()){
  const p=data.joints['face-'+n];
  p.rest=model[0].eyes[i];
  delete p.centre;
 }
 for(const [id,v] of Object.entries(data.views)){
  if(id==='face-4')continue;
  const sign=v.sin<0?-1:1;
  v.ear=[sign*90,1539,1];
  v.jaw=[0,1480,134];
  v.gaze=[41*v.sin,1583,114];
  v.fitNote=id==='face-2'||id==='face-6'?
   'The two irises and bridge set the viewing angle. Other visible points here check the fit.':
   'The dots show observations on the painting. Only visible features were measured.';
  v.picks=Object.values(data.joints).flatMap(j=>j.marks?.[id]?[j.marks[id]]:[]);
 }
 exportStudy(daughterArt,out,data,model,daughterFinish,'Arrivals daughter · Portrait 03',dependencies);
 const file=join(out,'index.html');
 writeFileSync(file,viewer(readFileSync(file,'utf8')));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_STUDY_FOLDER');
 exportDaughter(...process.argv.slice(2));
}
