import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {prepareGuard,guardArt} from './guard-measure.mjs';
import {guardNeck,guardSkin,guardFeatures} from './guard-skin.mjs';
import {guardHair} from './guard-hair.mjs';
import {guardHelmet} from './guard-helmet.mjs';
import {guardFinish,guardHelpers} from './guard-pigment.mjs';

export const guardColors={skin:'#808080',eye:'#b3927a',pupil:'#101011',iris:'#674129',irisCore:'#352115',limbus:'#37271f',
 recess:'#261116',beard:'#808080',brow:'#808080',lash:'#808080',roots:'#808080',curl:'#808080',
 ...Object.fromEntries(['navy','band','foam','binding','rubber','pile','plate','welt','thread','rivet','slot'].map(k=>[k,'#808080']))};
export const portraitHelpers=[...guardHelpers,resolveCoverage];
export function guardPortrait(data){
 const [skin,...eyes]=guardSkin(data),portrait=guardNeck(skin);
 const model=[portrait,...eyes,...guardFeatures(portrait),...guardHair(portrait),...guardHelmet(portrait)];
 for(const m of model){
  if(!Object.hasOwn(guardColors,m.kind))throw Error('Missing material '+m.name);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid geometry '+m.name);
   return +x.toFixed(3);
  }));
 }
 return model;
}
export function exportGuard(donor,out){
 if(!out||existsSync(out))throw Error('Choose a fresh Guard directory');
 const data=prepareGuard(donor),model=guardPortrait(data);
 portraitViews(data);
 data.joints=Object.fromEntries(Object.entries(data.joints).filter(([k])=>k.startsWith('face-')));
 const notes=[
  'Check the heavy brows and close curls under the bound opening.',
  'Compare the far eye and raised temple plate.',
  'Check the gap above the ear, the mouth and the stubble along the jaw.',
  'Look at the lower hem against the curled nape.',
  'Compare the left ear, nasal bridge and chin with the hand marks.',
  'Check the brow angle and the bound helmet edge.'
 ];
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.ear=[v.sin<0?-74:74,1598,9];v.jaw=[19*v.sin,1553,118];v.gaze=[30*v.sin,1619,99];
  }
  v.fitNote=notes[Number(id.slice(-1))-1];
 }
 exportStudy(guardArt,out,data,model,guardFinish,'Guard · Portrait 03',portraitHelpers);
 const jf=join(out,'joints.json'),records=JSON.parse(readFileSync(jf));
 for(const j of Object.values(records))if(j.pupil)j.pupil=j.pupil.map(t=>+(t*data.meta.height/1743).toFixed(4));
 writeFileSync(jf,JSON.stringify(records,null,2)+'\n');
 portraitControls(out,guardColors,guardFinish,{center:207,caption:'Brows, lashes & beard'});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8')
  .replace("ends:'Loose locks'","ends:'Helmet'")
  .replace('>Hide hair<','>Head only<').replace('>Fine hair<','>Fine detail<')
  .replace('Clothing and equipment are in progress.', 'Hide the helmet to see the hairline.')
  .replace('<a href="hair.obj"', '<a href="wardrobe.obj" download>Helmet OBJ</a> <a href="hair.obj"')
  .replace("if(query.has('hair'))el('hair').checked=true;sync();","el('fine').checked=!query.has('fast');sync();");
 if(!html.includes("!query.has('fast')")||!html.includes("ends:'Helmet'")||!html.includes('Helmet OBJ'))throw Error('Check the portrait template');
 writeFileSync(path,html);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportGuard(...process.argv.slice(2));
}
