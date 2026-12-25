import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {digest} from './reference-set.mjs';
import {exportStudy} from './review-cast.mjs';
import {standingPage} from './cast-standing-page.mjs';
import {lookoutArt} from './lookout-measure.mjs';
import {lookoutColors} from './lookout-pigment.mjs';
import {prepareLookoutStance,crown} from './lookout-stance.mjs';
import {handBase} from './lookout-hand-review.mjs';
import {lookoutNails} from './lookout-nails.mjs';
import {lookoutRoll} from './lookout-standing-collar.mjs';
import {outerCurls} from './lookout-standing-curls.mjs';
import {lookoutDisplay,standingHelpers,finishLookoutStanding} from './lookout-standing-material.mjs';

export const switches={jacket:'Flight jacket',pens:'Pens',trousers:'Trousers',boots:'Boots',nails:'Nails',
 mass:'Hair volume',hair:'Curls',brows:'Brows',ends:'Flyaways'};
export const previous=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/lookout-hands-07.json',import.meta.url)));

export function assembleLookout(fit,portrait){
 const {head,upper,lower,base}=handBase(fit,portrait);
 const nails=lookoutNails(fit.skin);
 if(JSON.stringify(base)!==JSON.stringify(previous.base)||digest(JSON.stringify(nails))!==previous.checks.geometry)
  throw Error('Lookout 07 changed');
 // handBase checks the exact 1470 mm cut against the archived portrait.
 // Preserve the full continuous surface and distinguish its two draw groups.
 const {areas,...body}=fit.skin;
 body.handFaces=[];
 for(const [i,t] of body.triangles.entries())
  if(t.every(j=>areas[j].endsWith('arm')&&body.vertices[j][1]<967))body.handFaces.push(i);
 const model=[body,...head.slice(1),...outerCurls(head[0]),...upper,...lookoutRoll(upper),...lower,...nails];
 const colors={...lookoutColors,lining:'#808080',reverse:'#808080',nail:'#979797',hand:'#979797'};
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
   views[id]={...v,collar:[0,1469,19]};
  }
 }
 // The viewer uses the 04 frame. Apply the measured crown scale to all
 // downloaded coordinates, including the eye apices, exactly once.
 const meta={...fit.data.meta,height:1743*fit.data.meta.height/crown};
 // The 04 review rejected the inferred left chain behind the rear
 // pocket. Omit that overlay here, keeping 01 observations intact.
 const detections=structuredClone(fit.data.detections);
 detections['rear-1'].hands.left=[];
 return {data:{...fit.data,meta,joints:fit.joints,views,detections},model,colors};
}

export function exportLookoutStanding(donor,portrait,out){
 if(!out||existsSync(out))throw Error('Choose a fresh standing folder');
 const {data,model,colors}=assembleLookout(prepareLookoutStance(donor),portrait);
 exportStudy(lookoutArt,out,data,model,finishLookoutStanding,'Lantern lookout · Standing 08',standingHelpers);
 const records=join(out,'joints.json'),joints=JSON.parse(readFileSync(records));
 for(const j of Object.values(joints))if(j.apex)j.apex=j.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(records,JSON.stringify(joints,null,2)+'\n');
 const path=join(out,'index.html');
 writeFileSync(path,standingPage(readFileSync(path,'utf8'),{colors,switches,display:lookoutDisplay,finish:finishLookoutStanding,
  instructions:'Covered surfaces stay blue. Inspect the knit neckline, cuffs, hand positions and boot tread. Pens follow the jacket. <a href="check.html">Compare views and details</a>.'}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected DONOR LOOKOUT_03 NEW_SITE');
 exportLookoutStanding(...process.argv.slice(2));
}
