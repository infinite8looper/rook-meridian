import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fatherArt} from './father-measure.mjs';
import {prepareFatherStance} from './father-stance-review.mjs';
import {fatherHandsRig} from './father-hands-render.mjs';
import {standingHelpers,fatherDisplay,finishFatherStanding} from './father-standing-material.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {exportStudy} from './review-cast.mjs';

export const switches={coat:'Raincoat',shirt:'Checks',trousers:'Jeans',boots:'Boots',nails:'Nails',
 mass:'Hair volume',hair:'Waves',ends:'Loose ends',brows:'Brows & stubble'};

export function assembleFather(fit,portrait){
 const {model,colors,sheets}=fatherHandsRig(fit,portrait);
 model[0].fingers=sheets.fatherFingers;
 model[0].digits=fit.skin.digits;
 const page=readFileSync(join(portrait,'index.html'),'utf8');
 const {views:head}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const views={};
 for(const [id,v] of Object.entries(fit.data.views)){
  if(id.startsWith('face-')){
   views[id]={...head[id],collar:[0,1444,32]};
  }else{
   const {camera,center,sin,cos,level,scale,rollCos,rollSin}=fit.original[id];
   views[id]={...v,previous:{camera,center,sin,cos,level,scale,rollCos,rollSin},
    fitNote:'Previous cameras restores the earlier registration. Watch the nearer hand and boot. In the rear paintings the head turns independently.'};
  }
 }
 return {model,colors,data:{...fit.data,joints:fit.joints,views}};
}

export function exportFatherStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a fresh standing folder');
 const {data,model,colors}=assembleFather(prepareFatherStance(donor),portrait);
 exportStudy(fatherArt,out,data,model,finishFatherStanding,'Father · Standing 08',standingHelpers);
 const path=join(out,'index.html');
 writeFileSync(path,standingPage(readFileSync(path,'utf8'),{colors,switches,display:fatherDisplay,finish:finishFatherStanding,
  instructions:'Check the throat and folded collar, then both hands, cuffs and boots. Removing a garment reveals the covered form in blue.'}));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR FATHER_03 NEW_SITE');
 exportFatherStanding(...process.argv.slice(2));
}
