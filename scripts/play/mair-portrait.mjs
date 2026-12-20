import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {exportStudy} from './review-cast.mjs';
import {neckCut,portraitViews,portraitControls} from './cast-portrait.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {mairArt,prepareMair} from './mair-measure.mjs';
import {mairSkin,mairMouth} from './mair-skin.mjs';
import {mairBrows,mairHoops} from './mair-details.mjs';
import {mairFinish,mairHelpers} from './mair-pigment.mjs';
import {mairHair} from './mair-hair.mjs';

export const portraitHelpers=[...mairHelpers,resolveCoverage];
export const mairColors={skin:'#808080',eye:'#e4d8cd',iris:'#764833',irisCore:'#563822',pupil:'#241610',
 limbus:'#482519',mouth:'#381c1b',gold:'#808080',roots:'#808080',curl:'#808080',lash:'#342119',brow:'#544132'};

export function mairPortrait(data){
 const [skin,...eyes]=mairSkin(data);
 const model=[neckCut(skin,1460),...eyes,mairMouth(),...mairHoops(skin),...mairBrows(skin),...mairHair(skin)];
 for(const m of model){
  if(!Object.hasOwn(mairColors,m.kind))throw Error('Missing Mair material '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid Mair geometry '+m.name);
   return +x.toFixed(3);
  }));
 }
 return model;
}

export function exportMair(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new Mair portrait folder');
 const data=prepareMair(donor);
 const model=mairPortrait(data);
 portraitViews(data);
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.ear=[v.sin<0?-65:65,1578,9];
   v.gaze=[29*v.sin,1606,98];
   v.jaw=[0,1531,109];
  }
  v.fitNote={
   'face-1':'Compare the eyelids, cheek marks and both hoops.',
   'face-2':'Check the near temple and the far corner of the mouth.',
   'face-3':'Check the nose, ear rim and jaw. Marks show only visible profile features.',
   'face-4':'Compare the knot, silver waves and nape.',
   'face-5':'Check the hoop against the left lobe and the curl in front of the ear.',
   'face-6':'Check the line of the cheek and angle of the jaw.'
  }[id];
 }
 exportStudy(mairArt,out,data,model,mairFinish,'Mair Bell · Portrait 03',portraitHelpers);
 portraitControls(out,mairColors,mairFinish,{center:201});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8').replace('data-flags="10"','data-flags="11"')
  .replace("const layers={mass:","const layers={jewellery:'Hoops',mass:")
  .replace("if(query.has('hair'))el('hair').checked=true;sync();","el('fine').checked=!query.has('fast');sync();")
  .replace('>Hide hair</button>','>Head only</button>')
  .replace('<a href="hair.obj"', '<a href="wardrobe.obj">Hoops OBJ</a><a href="hair.obj"');
 if(!html.includes('data-flags="11" data-portrait-only')||!html.includes("jewellery:'Hoops'")||
  !html.includes("!query.has('fast')"))throw Error('Changed portrait template');
 writeFileSync(path,html);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportMair(...process.argv.slice(2));
}
