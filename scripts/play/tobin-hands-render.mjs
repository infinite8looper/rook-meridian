import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {tobinArt} from './tobin-measure.mjs';
import {head03} from './tobin-stance-review.mjs';
import {tobinPalette} from './review-tobin.mjs';
import {tobinTailoring} from './tobin-tailoring.mjs';
import {finishTobinShirt} from './tobin-denim.mjs';
import {roundedParts,tobinLower} from './tobin-lower-audit.mjs';
import {finishTobinLower} from './tobin-lower-pigment.mjs';
import {finishTobinLeather} from './tobin-leather.mjs';
import {tobinGear} from './tobin-apron-details.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {project} from './reference-tailor.mjs';
import {png} from './cast-png.mjs';
import {verifyHandArt,handMaps} from './tobin-hands-pigment.mjs';
import {tobinHandFrames,finishTobinHands,finishTobinPortrait} from './tobin-hands.mjs';

const hash=value=>digest(JSON.stringify(value));
const archive=key=>JSON.parse(readFileSync(join(tobinArt,'../tobin-'+key+'.json')));

// Discard distant faces only for rasterization. Leave a margin outside
// each frame so the boundary does not change visible vertex normals.
function crop(meshes,lo,hi){
 const out=[];
 for(const m of meshes){
  if(!m.vertices.some(p=>p[1]>=lo)||!m.vertices.some(p=>p[1]<=hi))continue;
  if(m.kind==='roots'||m.fibre){out.push(m);continue}
  const triangles=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>lo)&&t.some(i=>m.vertices[i][1]<hi));
  if(triangles.length)out.push({...m,triangles});
 }
 return out;
}

export function tobinHandStudy(fit,site){
 const art=verifyHandArt(),sheets=readShirtArt(tobinArt,['body','rear','face']);
 const {proof}=head03(fit,site);
 // The standing audit uses blue construction materials. Restore the
 // indices and original material kinds of the archived eyes and hair.
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {model:[,...detail]}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const maps=sheets.tobinHands=handMaps(sheets,fit.data.views);
 const frames=tobinHandFrames(fit.skin);
 const shirt=roundedParts(tobinTailoring()),{parts:lower}=tobinLower();
 const gear=roundedParts(tobinGear());
 const fixed={art,portrait:proof,body:hash(fit.skin),digits:hash(fit.skin.digits),
  stance:archive('stance-04').page,shirt:hash(shirt),lower:hash(lower),gear:hash(gear)};
 if(hash(proof)!==hash(archive('stance-04').head)||fixed.shirt!==archive('shirt-05').mesh||
  fixed.lower!==archive('lower-06').mesh)throw Error('Unexpected Tobin portrait or garment');
 const hands=crop([fit.skin,...shirt,...lower,...gear],560,1230);
 const neck=crop([fit.skin,...detail,...shirt,...gear],1240,1640);
 const colors={...Object.fromEntries([...hands,...neck].map(m=>[m.kind,'#808080'])),...tobinPalette};
 return {fit,fixed,sheets,maps,frames,colors,hands,neck};
}

export function handCamera(v,side,spin=false){
 const neck=side==='neck',face=v.name.startsWith('face-');
 const [x,y]=project(v,neck?[0,1460,3]:[side==='right'?235:-235,889,8]);
 const width=spin?270:neck?472:370,height=spin?570:neck?313:758;
 const scale=(spin?1.14:neck?1.63:1.56)/v.scale;
 // Keep the crop in one cell, even for the off-centre standing strip.
 const left=Math.min(v.width-width/scale,Math.max(0,x-width/(2*scale)));
 const top=face?v.height-height/scale:Math.max(0,y-height/(2*scale));
 return {width,height,left:spin?x-width/(2*scale):left,top,scale};
}

export function renderTobinHand(study,v,side,spin=false,ss=2){
 const {fit,sheets,colors,frames}=study;
 const neck=side==='neck',rig=neck?study.neck:study.hands;
 const frame=handCamera(v,side,spin),{width,height,left,top,scale}=frame;
 const ppm=scale*ss*v.scale;
 const show=p=>{
  const [x,y]=project(v,p);
  return [(x-left)*scale*ss,(y-top)*scale*ss,p[0]*v.sin+p[2]*v.cos];
 };
 let plain;
 const nails={},total=[0,0,0],range=[Infinity,-Infinity];
 let count=0,above=0,offRegion=0,belowWrist=0;
 const encode=rgba=>png(resolveCoverage(rgba,width,height,ss),width,height).toString('base64');
 const mask=!neck&&!spin?new Uint8Array(width*ss*height*ss):null;
 const raw=shadeConstruction(rig,show,colors,width*ss,height*ss,v.sin,v.cos,(m,p,ids,xyz,depth,w,h)=>{
  const views=fit.data.views;
  finishTobinShirt(m,p,ids,xyz,depth,w,h,sheets,views,true);
  finishTobinLower(m,p,ids,xyz,depth,w,h,sheets,views,true);
  finishTobinLeather(m,p,ids,xyz,depth,w,h,sheets,views,true);
  if(!spin)plain=encode(p);
  finishTobinPortrait(m,p,ids,xyz,depth,w,h,sheets,views,true,v.sin,v.cos);
  const record=(i,area,plate)=>{
   const x=xyz[3*i],y=xyz[3*i+1];
   if(neck?area!=='neck':area!=='arm'||(x>0)!==(side==='right'))return;
   if(mask)mask[i]=1;
   if(y<835)belowWrist++;
   if(plate)nails[plate]=(nails[plate]||0)+1;
   count++;
   for(let j=0;j<3;j++)total[j]+=p[4*i+j];
   range[0]=Math.min(range[0],y);range[1]=Math.max(range[1],y);
  };
  const previous=p.slice();
  finishTobinHands(m,p,ids,xyz,depth,w,h,sheets,views,true,frames,ppm,record);
  const before=new Uint32Array(previous.buffer),after=new Uint32Array(p.buffer);
  for(let i=0;i<depth.length;i++){
   if(before[i]===after[i])continue;
   const mesh=m[ids[i]],a=Math.abs(xyz[3*i]),y=xyz[3*i+1];
   if(y>=1480)above++;
   if(!depth[i]||mesh.kind!=='skin'||mesh.layer!=='base'||p[4*i+3]!==previous[4*i+3]||
      !(a>(y<940?184.5:165)&&y>646&&y<1140||a<100&&y>1345&&y<1480))offRegion++;
  }
 });
 const n=ss*ss,r=x=>+x.toFixed(2);
 const stats={pixels:count/n,belowWrist:belowWrist/n,above,offRegion,range:count?range.map(r):null,mean:count?total.map(x=>r(x/count)):null,
  nails:Object.fromEntries(Object.entries(nails).map(([id,k])=>[id,k/n]))};
 return {image:encode(raw),plain,frame,stats,raw,mask,ss};
}
