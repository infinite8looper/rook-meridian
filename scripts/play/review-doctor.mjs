import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {doctorArt,prepareDoctor} from './doctor-measure.mjs';
import {doctorSkin,doctorMouth} from './doctor-skin.mjs';
import {doctorHair} from './doctor-hair.mjs';
import {doctorBrows} from './doctor-brows.mjs';
import {doctorIslands,doctorFinish,doctorFinish04} from './doctor-pigment.mjs';
import {plainPalette} from './doctor-measure-audit.mjs';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';

export const doctorPalette={...plainPalette,hair:'#27242b',brow:'#261910'};
export const dependencies=[resolveCoverage,pigmentIsland,pigmentAt,strandLight,strandAxes,doctorIslands];

export function doctorPortrait(data,revised=false){
 const [skin,...eyes]=doctorSkin(data,revised);
 const model=[skin,...eyes,doctorMouth(),...doctorBrows(skin,revised),...doctorHair(skin,revised)];
 const map=new Map(),vertices=[];
 const triangles=skin.triangles.filter(t=>t.every(i=>skin.vertices[i][1]>=1415)).map(t=>t.map(i=>{
  if(!map.has(i))map.set(i,vertices.push(skin.vertices[i])-1);
  return map.get(i);
 }));
 model[0]={name:skin.name,kind:'skin',layer:'base',eyes:skin.eyes,vertices,triangles};
 for(const m of model){
  if(!doctorPalette[m.kind])throw Error('Missing palette entry for '+m.name);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid vertex on '+m.name);
   return +x.toFixed(3);
  }));
 }
 return model;
}

function viewer(html,revised){
 const edits=[
  [/const colors=\{.*?\};/,'const colors='+JSON.stringify(doctorPalette)+';'],
  [/const layers=\{.*?\};/,"const layers={mass:'Scalp & bun',hair:'Silver waves',ends:'Loose strands',brows:'Brows & lashes'};"],
  ['const meshes=model.filter(m=>enabled(m.layer));',
   'const meshes=model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||!m.fibre||m.control==="brows"||m.control==="ends"||i%5===0));'],
  ['data-flags="11"','data-flags="9" data-portrait-only'],
  [/<option value="torso">.*?<\/select>/,'</select>'],
  [/<a href="wardrobe.obj".*?<\/a>/,''],
  ['Body OBJ','Head OBJ'],['>Body</label>','>Head</label>'],
  ['Body only','Hide hair'],['Dress all','All layers'],['>Skin</label>','>Materials</label>'],
  ["if(k!=='rear'){","if(k==='face'){"],["for(const k of ['face','body','rear'])","for(const k of ['face'])"],
  ["outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');","outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');"],
  ['}else if(d.face?.length){','}else if(v.picks){path(v.picks,false,true)}else if(d.face?.length){'],
  ['const home=[v.width/2,v.height/2];','const home=[v.width/2,198];'],
  ['Math.min(W/v.width,H/v.height)','Math.min(W/480,H/405)'],
  ['Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Inspect the head and neck with the collar removed. Switch off Materials for the underlying anatomy.']
 ];
 for(const [pattern,value] of edits){
  const next=html.replace(pattern,value);
  if(next===html)throw Error('Changed cast template at '+pattern);
  html=next;
 }
 if(revised){
  html=html.replace('data-flags="9"','data-flags="10"')
   .replace("'edge','skin'];","'edge','skin','fine'];");
  if(!html.includes("'edge','skin','fine'];"))throw Error('Missing sampling flag');
 }
 return fineViewer(html,{finish:revised?doctorFinish04:doctorFinish,portrait:true,locks:true});
}

export function exportDoctor(donor,out,revision='03'){
 if(!['03','04'].includes(revision))throw Error('Expected portrait 03 or 04');
 const revised=revision==='04';
 if(existsSync(out))throw Error('Choose a fresh output folder');
 const data=prepareDoctor(donor),model=doctorPortrait(data,revised);
 for(const [id,v] of Object.entries(data.views)){
  if(!id.startsWith('face-')){
   delete data.views[id];delete data.detections[id];continue;
  }
  if(id==='face-4')continue;
  const direction=v.sin<0?-1:1;
  v.ear=[direction*68,1570,14];
  v.jaw=[0,1532,110];
  v.gaze=[direction*30*Math.abs(v.sin),1607,98];
  if(id==='face-3'||id==='face-5')v.picks=Object.values(data.joints).flatMap(j=>j.marks?.[id]?[j.marks[id]]:[]);
 }
 exportStudy(doctorArt,out,data,model,revised?doctorFinish04:doctorFinish,
  'Arrivals doctor · Portrait '+revision,revised?[...dependencies,doctorFinish]:dependencies);
 const file=join(out,'index.html');
 writeFileSync(file,viewer(readFileSync(file,'utf8'),revised));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(![4,5].includes(process.argv.length))throw Error('Expected DONOR NEW_STUDY_FOLDER [03|04]');
 exportDoctor(...process.argv.slice(2));
}
