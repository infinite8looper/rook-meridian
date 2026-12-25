import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {medicArt} from './medic-measure.mjs';
import {medicColors} from './medic-pigment.mjs';
import {prepareMedicStance,crown} from './medic-stance.mjs';
import {handBase} from './medic-hand-review.mjs';
import {medicNails} from './medic-nails.mjs';
import {roundLobe,fittedZip} from './medic-standing-trim.mjs';
import {medicDisplay,standingHelpers,finishMedicStanding} from './medic-standing-material.mjs';

export const switches={jacket:'Uniform',patches:'Back badge',trousers:'Trousers',boots:'Boots',nails:'Nails',
 mass:'Scalp and bun',hair:'Braids',brows:'Brows and lashes',ends:'Loose hairs'};
export const previous=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/medic-hands-07.json',import.meta.url)));

export function assembleMedic(fit,portrait){
 const {head,upper,lower,base}=handBase(fit,portrait);
 const nails=medicNails(fit.skin);
 if(JSON.stringify(base)!==JSON.stringify(previous.base)||digest(JSON.stringify(nails))!==previous.checks.geometry)
  throw Error('Medic 07 changed');
 // handBase checks the exact 1472 mm cut against the archived portrait.
 // Preserve the full continuous surface and distinguish its two draw groups.
 const {areas,...body}=fit.skin;
 body.handFaces=[];
 body.anchors=head[0].anchors;
 for(const [i,t] of body.triangles.entries())
  if(t.every(j=>areas[j].endsWith('arm')&&body.vertices[j][1]<1006))body.handFaces.push(i);
 const model=[roundLobe(body),...head.slice(1),...fittedZip(upper),...lower,...nails];
 const colors={...medicColors,lining:'#808080',reverse:'#808080',nail:'#979797',hand:'#979797'};
 for(const m of model){
  const control=m.control||m.layer;
  if(control!=='base'&&!Object.hasOwn(switches,control))throw Error('Unknown layer '+control);
  colors[m.kind]??='#808080';
 }
 const page=readFileSync(join(portrait,'index.html'),'utf8');
 const {views:portraits}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const views={...portraits,...fit.views};
 for(const [id,v] of Object.entries(views)){
  if(Object.hasOwn(fit.original,id)){
   const {camera,center,sin,cos,level,scale,rollCos,rollSin}=fit.original[id];
   views[id]={...v,previous:{camera,center,sin,cos,level,scale,rollCos,rollSin},
    fitNote:'The earlier cameras use the original registration. The stance stays fixed. In the rear paintings she turns her head independently.'};
  }else{
   views[id]={...v,collar:[0,1494,17]};
  }
 }
 // The viewer uses the 04 frame. Apply the measured crown scale to all
 // downloaded coordinates, including the eye apices, exactly once.
 // exportStudy scales from the common 1743 mm donor frame.
 const meta={...fit.data.meta,height:1743*fit.data.meta.height/crown};
 return {data:{...fit.data,meta,joints:fit.joints,views},model,colors};
}

export function exportMedicStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a fresh standing folder');
 const {data,model,colors}=assembleMedic(prepareMedicStance(donor),portrait);
 exportStudy(medicArt,out,data,model,finishMedicStanding,'Slate medic · Standing 08',standingHelpers);
 const records=join(out,'joints.json'),joints=JSON.parse(readFileSync(records));
 for(const j of Object.values(joints))if(j.apex)j.apex=j.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(records,JSON.stringify(joints,null,2)+'\n');
 const path=join(out,'index.html');
 writeFileSync(path,standingPage(readFileSync(path,'utf8'),{colors,switches,display:medicDisplay,finish:finishMedicStanding,
  instructions:'Covered surfaces stay blue. Inspect the turned collar, cuffs, hand positions and boot tread. The cross on her back follows the uniform. <a href="check.html">Compare views and details</a>.'}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR MEDIC_03 NEW_SITE');
 exportMedicStanding(...process.argv.slice(2));
}
