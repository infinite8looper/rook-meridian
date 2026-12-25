import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {referenceSet} from './reference-set.mjs';
import {fitCameras,referenceViews} from './solve-neutral.mjs';
import {portraitRig} from './rook-facing.mjs';

// For a covered pixel, sweep its whole footprint between both depth
// limits. The opposite camera sees a line segment for each corner.
// Their bounding box contains every possible corresponding sample.
export function oppositeBox(x,y,a,b,depth){
 const [,,w,h]=a.cell,[,,W,H]=b.cell;
 const [angle,center,level,field]=a.camera,[turn,c,L,F]=b.camera;
 if(Math.abs(angle-turn)!==180||a.camera[4]||b.camera[4]||a.camera[5]||b.camera[5])throw Error('Expected opposite level views');
 const step=field/h;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const s of [-depth/8,depth/8]){
  const scale=H/F/(1+s);
  const u=W*.5+(c-W*.5)/(1+s)+scale*(center-w*.5)*step;
  const v=H*.5+scale*(L-level);
  const k=scale*(1-s)*step;
  left=Math.min(left,u-(x+1-w*.5)*k);
  right=Math.max(right,u-(x-w*.5)*k);
  top=Math.min(top,v+(y-h*.5)*k);
  bottom=Math.max(bottom,v+(y+1-h*.5)*k);
 }
 return [Math.floor(left),Math.floor(top),Math.ceil(right),Math.ceil(bottom)];
}

// A portrait and its standing counterpart can share the same azimuth
// while looking through two different windows at two different heights.
// Their horizontal and vertical offsets vary with inverse camera depth.
export function parallelBox(x,y,a,b,depth){
 const [,,w,h]=a.cell,[,,W,H]=b.cell;
 const [angle,center,level,field]=a.camera,[turn,c,L,F]=b.camera;
 if(angle!==turn||a.camera[4]||b.camera[4]||a.camera[5]||b.camera[5])throw Error('Expected parallel level views');
 if(!(depth>=0&&depth<8))throw Error('Invalid depth interval');
 const k=field/h*H/F;
 const u=W*.5+(x-w*.5)*k,v=H*.5+(y-h*.5)*k;
 const du=c-W*.5-(center-w*.5)*k,dv=(L-level)*H/F;
 const lo=1/(1+depth/8),hi=1/(1-depth/8);
 return [Math.floor(u+Math.min(du*lo,du*hi)),Math.floor(v+Math.min(dv*lo,dv*hi)),
  Math.ceil(u+k+Math.max(du*lo,du*hi)),Math.ceil(v+k+Math.max(dv*lo,dv*hi))];
}

export function conflictRows(a,b,depth,box=oppositeBox){
 const [,,w,h]=a.cell,[,,W,H]=b.cell;
 const sum=new Int32Array((W+1)*(H+1));
 for(let y=0;y<H;y++){
  let row=0;
  for(let x=0;x<W;x++){
   row+=b.mask[y*W+x];
   sum[(y+1)*(W+1)+x+1]=sum[y*(W+1)+x+1]+row;
  }
 }
 const at=(u,v)=>sum[v*(W+1)+u];
 let foreground=0,conflicts=0;
 const rows=[];
 for(let y=0;y<h;y++){
  let bad=0;
  for(let x=0;x<w;x++){
   if(!a.mask[y*w+x])continue;
   foreground++;
   const [l,t,r,d]=box(x,y,a,b,depth);
   if(l<0||t<0||r>W||d>H||at(r,d)-at(r,t)-at(l,d)+at(l,t))continue;
   bad++;
  }
  rows.push(bad);
  conflicts+=bad;
 }
 return {foreground,conflicts,rows};
}

export function portraitConflicts(folder,register){
 const cameras=fitCameras(JSON.parse(readFileSync(join(folder,'reference.json'))).camera,true);
 if(register)register(cameras);
 const targets=referenceViews(referenceSet(folder),cameras,folder);
 const pairs=[];
 for(const index of [1,3,4,5]){
  const body=targets.find(v=>v.name==='body-'+index),face=targets.find(v=>v.name==='face-'+index);
  const depth=(index===1||index===4) ? .24 : .36;
  for(const [a,b] of [[body,face],[face,body]]){
   const {foreground,conflicts}=conflictRows(a,b,depth,parallelBox);
   pairs.push({from:a.name,to:b.name,depth,foreground,conflicts});
  }
 }
 return pairs;
}

export function study(folder,refined){
 const cameras=fitCameras(JSON.parse(readFileSync(join(folder,'reference.json'))).camera,refined);
 const pairs=[];
 const targets=referenceViews(referenceSet(folder),cameras,folder);
 for(const name of ['body','face']){
  const views=targets.filter(v=>v.name.startsWith(name+'-'));
  // Conservative depth bounds in metres. Include hair, boots and arms.
  for(const [a,b,depth] of [[0,3,.24],[3,0,.24],[2,4,.36],[4,2,.36]]){
   const {foreground,conflicts,rows}=conflictRows(views[a],views[b],depth);
   const bands=Array.from({length:8},(_,j)=>rows.slice(j*rows.length/8,(j+1)*rows.length/8).reduce((p,v)=>p+v,0));
   pairs.push({from:name+'-'+(a+1),to:name+'-'+(b+1),depth,foreground,conflicts,bands});
  }
 }
 return pairs;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const folder='docs/art-reference/hearth/rook-01';
 console.log(JSON.stringify({before:study(folder,false),after:study(folder,true),
  parallel:portraitConflicts(folder),registered:portraitConflicts(folder,portraitRig)},null,2));
}
