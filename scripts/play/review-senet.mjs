import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {prepareSenet,senetArt} from './senet-measure.mjs';
import {senetSkin,senetMouth} from './senet-skin.mjs';
import {senetHair} from './senet-hair.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {senetIslands,senetEye,senetSkinLight,senetCurls,senetHairColor,senetContact,sectionAxes,senetFinish} from './senet-pigment.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const senetPalette={
 skin:'#80a7b7',eye:'#c19474',iris:'#68452a',pupil:'#221a13',limbus:'#2a211a',irisCore:'#51311f',
 throat:'#381c1b',hair:'#302827',brow:'#35251d'
};
export const helpers=[pigmentIsland,pigmentAt,strandLight,strandAxes,senetIslands,senetEye,senetSkinLight,
 senetCurls,senetHairColor,senetContact,sectionAxes,resolveCoverage];

// Restrict the early inspection to a portrait. The full connected body
// stays in the anatomical solve for later garment and joint checks.
function neckCut({kind,name,layer,eyes,triangles,vertices}){
 const remap=new Map(),points=[],faces=[];
 for(const face of triangles){
  if(face.some(i=>vertices[i][1]<1415))continue;
  faces.push(face.map(i=>{
   if(!remap.has(i))remap.set(i,points.push(vertices[i])-1);
   return remap.get(i);
  }));
 }
 return {kind,name,layer,eyes,vertices:points,triangles:faces};
}

export function senetPortrait(data){
 const [body,...eyes]=senetSkin(data);
 const hair=senetHair(body);
 const model=[neckCut(body),...eyes,senetMouth(),...hair];
 for(const m of model){
  if(!senetPalette[m.kind])throw Error('Missing '+m.kind);
  if(m.layer==='hair'){
   m.control=m.kind==='brow'?'brows':m.section?'mass':(m.name.includes('tendril')||m.name.includes('ear curl'))?'ends':'hair';
  }
  m.vertices=m.vertices.map(p=>p.map(n=>{
   if(!Number.isFinite(n))throw Error('Invalid '+m.name);
   return +n.toFixed(3);
  }));
 }
 return model;
}

export function exportSenet(donor,out){
 if(existsSync(out))throw Error('Choose a new review folder');
 const data=prepareSenet(donor);
 const portrait=senetPortrait(data);
 for(const [id,v] of Object.entries(data.views)){
  if(!id.startsWith('face-')){
   delete data.views[id];delete data.detections[id];continue;
  }
  delete v.collar;
  if(id==='face-3'||id==='face-5'){
   v.picks=Object.values(data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
 exportStudy(senetArt,out,data,portrait,senetFinish,'Mara Senet · Portrait 03',helpers);
 const path=join(out,'index.html');
 const palette=Object.entries(senetPalette).map(([k,v])=>k+":'"+v+"'").join(',');
 const html=readFileSync(path,'utf8')
  .replace(/const colors=\{.*?\};/,'const colors={'+palette+'};')
  .replace(/const layers=\{.*?\};/,"const layers={mass:'Hair volume',hair:'Curls & strands',ends:'Loose locks',brows:'Brows & lashes'};")
  .replace('const meshes=model.filter(m=>enabled(m.layer));',
   'const meshes=model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||!m.fibre||m.control==="ends"||m.control==="brows"||i%6===0));')
  .replace('data-flags="11"','data-flags="9" data-portrait-only')
  .replace(/<option value="torso">.*?<\/select>/,'</select>')
  .replace(/<a href="wardrobe.obj".*?<\/a>/,'')
  .replace('Body OBJ','Head OBJ').replace('>Body</label>','>Head</label>')
  .replace('Body only','Hide hair').replace('Dress all','All layers')
  .replace('>Skin</label>','>Materials</label>')
  .replace("if(k!=='rear'){","if(k==='face'){")
  .replace("for(const k of ['face','body','rear'])","for(const k of ['face'])")
  .replace("outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');","outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');")
  .replace('}else if(d.face?.length){','}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){')
  .replace('const home=[v.width/2,v.height/2];','const home=[v.width/2,201];')
  .replace('Math.min(W/v.width,H/v.height)','Math.min(W/478,H/414)')
  .replace('Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Portrait study through the neck. Clothing and equipment are in progress. Switch off Materials to inspect the shape.');
 if(!html.includes('data-portrait-only')||!html.includes('m.control||')||!html.includes('path(v.picks')||
    !html.includes('v.width/2,201')||html.includes('value="torso"'))throw Error('Portrait template changed');
 writeFileSync(path,fineViewer(html,{finish:senetFinish,portrait:true,locks:true}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportSenet(...process.argv.slice(2));
}
