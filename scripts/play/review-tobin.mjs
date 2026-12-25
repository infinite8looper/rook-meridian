import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {neckCut,portraitViews,portraitControls} from './cast-portrait.mjs';
import {prepareTobin,tobinArt} from './tobin-measure.mjs';
import {tobinSkin} from './tobin-skin.mjs';
import {tobinHair} from './tobin-hair.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandLight,strandAxes} from './cast-strands.mjs';
import {senetContact} from './senet-pigment.mjs';
import {tobinCharts,tobinFlesh,tobinRoots,tobinCrown,tobinStrand,tobinTangent,tobinEye,tobinFinish} from './tobin-pigment.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const helpers=[pigmentIsland,pigmentAt,strandLight,strandAxes,senetContact,tobinCharts,tobinFlesh,
 tobinRoots,tobinCrown,tobinStrand,tobinTangent,tobinEye,resolveCoverage];
export const tobinPalette={lash:'#4b3225',stubble:'#806553',roots:'#808080',curl:'#7a513b',
 brow:'#7c6959',skin:'#808080',eye:'#e2daca',limbus:'#3b3935',iris:'#666352',irisCore:'#483422',pupil:'#191814'};

export function tobinPortrait(data){
 const [body,...eyes]=tobinSkin(data);
 const model=[neckCut(body,1445),...eyes,...tobinHair(body)];
 for(const m of model){
  if(!tobinPalette[m.kind])throw Error('Missing '+m.kind);
  m.vertices=m.vertices.map(p=>p.map(x=>{
   if(!Number.isFinite(x))throw Error('Invalid '+m.name);
   return +x.toFixed(3);
  }));
 }
 return model;
}

export function exportTobin(donor,out){
 if(existsSync(out))throw Error('Choose a new review folder');
 const data=prepareTobin(donor);
 const model=tobinPortrait(data);
 portraitViews(data);
 exportStudy(tobinArt,out,data,model,tobinFinish,'Tobin · Portrait 03',helpers);
 portraitControls(out,tobinPalette,tobinFinish,{center:205,caption:'Brows, lashes & stubble'});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportTobin(...process.argv.slice(2));
}
