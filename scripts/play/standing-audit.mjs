// Localise standing errors before changing anatomy. Never fit a camera
// or move a joint here. Survey the original, fully dressed export.
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {measure,project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {reviewRenderer} from './score-layers.mjs';

// Bands in mm on the plane through the centre of the subject. They are
// image regions, not material IDs. This also counts absent geometry, for
// which there is no rendered surface from which to recover depth.
const bands={feet:153,shins:500,thighs:900,waist:1140,chest:1440,head:Infinity};
export function standingBands(v,rgba){
 const {mask,width,height,level,scale,rollCos,rollSin}=v;
 if(mask.length!==width*height||rgba.length!==4*mask.length)throw Error('Wrong standing crop');
 const rows=Object.entries(bands).map(([name,limit])=>({name,limit,shared:0,missing:0,extra:0}));
 for(let i=0;i<mask.length;i++){
  const art=mask[i],render=rgba[4*i+3];
  if(!art&&!render)continue;
  const x=i%width+.5-width/2,y=Math.floor(i/width)+.5-height/2;
  const mm=level-(rollCos*y-rollSin*x)/scale;
  const row=rows.find(r=>mm<r.limit);
  if(!art)row.extra++;
  else if(!render)row.missing++;
  else row.shared++;
 }
 return Object.fromEntries(rows.map(({name,extra,missing,shared})=>[name,{extra,missing,shared}]));
}

// Average only paired detections. A large common offset suggests checking
// camera or posture. A large left-right difference can flag occlusion.
export function pairedOffsets(rows,scale){
 const points=new Map(rows.map(r=>[r.name,r]));
 const pairs={};
 for(const joint of ['shoulder','elbow','wrist','hip','knee','ankle']){
  const a=points.get('left '+joint),b=points.get('right '+joint);
  if(!a||!b)continue;
  const mm=px=>Math.round(10*px/scale)/10;
  pairs[joint]={right:mm((a.dx+b.dx)/2),down:mm((a.dy+b.dy)/2),
    heightDifference:mm(a.dy-b.dy)};
 }
 return pairs;
}

function audit(art,site){
 const {page,views,render,detections,joints}=reviewRenderer(art,site);
 const frames={};
 for(const v of Object.values(measure(art).views)){
  if(v.name.startsWith('face-'))continue;
  const {mask,...camera}=v;
  if(JSON.stringify(camera)!==JSON.stringify(views[v.name]))throw Error('Camera mismatch for '+v.name);
  const rows=standingResiduals(v,detections[v.name].body,joints,project);
  frames[v.name]={pairs:pairedOffsets(rows,v.scale),bands:standingBands(v,render(v))};
 }
 return {page,limitsMm:{...bands,head:null},frames};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected ART_FOLDER EXPORTED_REVIEW');
 console.log(JSON.stringify(audit(...process.argv.slice(2)),null,2));
}
