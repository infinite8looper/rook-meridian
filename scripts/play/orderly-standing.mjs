import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {orderlyArt} from './orderly-measure.mjs';
import {orderlyColors} from './orderly-pigment.mjs';
import {prepareOrderlyStance,crown} from './orderly-stance.mjs';
import {handBase} from './orderly-hand-review.mjs';
import {orderlyNails} from './orderly-nails.mjs';
import {orderlyRelief} from './orderly-standing-relief.mjs';
import {orderlyDisplay,standingHelpers,finishOrderlyStanding} from './orderly-standing-material.mjs';

export const switches={jacket:'Uniform',patches:'Cross patches',trousers:'Trousers',boots:'Boots',nails:'Nails',
 mass:'Hair volume',hair:'Short coils',brows:'Brows and lashes',ends:'Facial hair'};
export const previous=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/orderly-hands-07.json',import.meta.url)));

export function assembleOrderly(fit,portrait){
 const {head,upper,lower,base}=handBase(fit,portrait);
 const nails=orderlyNails(fit.skin);
 if(JSON.stringify(base)!==JSON.stringify(previous.base)||digest(JSON.stringify(nails))!==previous.checks.geometry)
  throw Error('Orderly 07 changed');
 // handBase checks the exact 1478 mm cut against the archived portrait.
 // Preserve the full continuous surface and distinguish its two draw groups.
 const {areas,...body}=fit.skin;
 body.handFaces=[];
 body.anchors=head[0].anchors;
 for(const [i,t] of body.triangles.entries())
  if(t.every(j=>areas[j].endsWith('arm')&&body.vertices[j][1]<1014))body.handFaces.push(i);
 const model=[body,...head.slice(1),...upper,...lower,...nails];
 orderlyRelief(model);
 const colors={...orderlyColors,eye:'#808080',lining:'#808080',reverse:'#808080',nail:'#979797',hand:'#979797'};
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
    fitNote:'The earlier cameras use the original registration. The stance stays fixed. In the rear paintings he turns his head independently.'};
  }else{
   views[id]={...v,collar:[0,1501,16]};
  }
 }
 // The viewer uses the 04 frame. Apply the measured crown scale to all
 // downloaded coordinates, including the eye apices, exactly once.
 // exportStudy scales from the common 1743 mm donor frame.
 const meta={...fit.data.meta,height:1743*fit.data.meta.height/crown};
 return {data:{...fit.data,meta,joints:fit.joints,views},model,colors};
}

export function exportOrderlyStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a fresh standing folder');
 const {data,model,colors}=assembleOrderly(prepareOrderlyStance(donor),portrait);
 exportStudy(orderlyArt,out,data,model,finishOrderlyStanding,'Arrivals orderly · Standing 08',standingHelpers);
 const records=join(out,'joints.json'),joints=JSON.parse(readFileSync(records));
 for(const j of Object.values(joints))if(j.apex)j.apex=j.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(records,JSON.stringify(joints,null,2)+'\n');
 const path=join(out,'index.html');
 writeFileSync(path,standingPage(readFileSync(path,'utf8'),{colors,switches,display:orderlyDisplay,finish:finishOrderlyStanding,
  instructions:'Covered surfaces stay blue. Inspect the turned collar, cuffs, hand positions and boot tread. The two medical patches follow the uniform. <a href="check.html">Compare views and details</a>.'}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR ORDERLY_03 NEW_SITE');
 exportOrderlyStanding(...process.argv.slice(2));
}
