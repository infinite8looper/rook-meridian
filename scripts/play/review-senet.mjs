import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {neckCut,portraitViews,portraitControls} from './cast-portrait.mjs';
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
 portraitViews(data);
 exportStudy(senetArt,out,data,portrait,senetFinish,'Mara Senet · Portrait 03',helpers);
 portraitControls(out,senetPalette,senetFinish,{recordFine:false});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportSenet(...process.argv.slice(2));
}
