import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {png} from './cast-png.mjs';
import {shirtSkin} from './kez-shirt-audit.mjs';
import {cuff} from './kez-shirt.mjs';
import {assemble} from './kez-lower-render.mjs';
import {head04} from './kez-stance-audit.mjs';
import {kezColors} from './kez-finish.mjs';
import {kezPolish} from './kez-detail.mjs';
import {skinCharts} from './kez-hands-pigment.mjs';
import {handFrames,finishHand} from './kez-hands.mjs';
import {pigmentAt} from './cast-islands.mjs';

const {sin,abs,max,min,hypot,exp}=Math;
const clamp=t=>max(0,min(1,t));
const gaussian=t=>exp(-t*t);
function crop(meshes,lo,hi){
 const out=[];
 for(const m of meshes){
  const subset=m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>lo)&&t.some(i=>m.vertices[i][1]<hi));
  if(subset.length)out.push({...m,triangles:subset});
 }
 return out;
}
export function prepareHands(fit,portrait){
 const {model,proof}=head04(fit,portrait),outfit=assemble(fit),charts=skinCharts();
 const neck=shirtSkin(fit,model)[0];
 const upper=crop([neck,...model],1250,1630);
 // The frozen cuff is an open textile shell. Draw its inside faces
 // too, so the folded edge hides the outside stitches on the far side.
 const inside=outfit.hem.filter(m=>m.kind==='canvas'||m.name.startsWith('Cuff ')).map(m=>({
  ...m,inside:true,triangles:m.triangles.map(([a,b,c])=>[c,b,a])
 }));
 const hand=crop([...outfit.blue,...outfit.hem,...inside,...outfit.lower],575,950);
 const frames=handFrames(fit.skin);
 return {fit,proof,outfit,charts,frames,upperCount:upper.length,
  upper:[...upper,...crop(outfit.coat,1250,1630)],hand,skin:finishHand(charts,frames)};
}

// Preserve field of view. Cropping and enlargement happen after projection.
export function framing(v,side,spin=false){
 const neck=side==='neck',x=side==='right'?230:-230;
 if(v.name?.startsWith('face-')){
  // Include the original chin, throat and chest swatches.
  return {width:526,height:370,scale:1.76,left:v.center-149,top:297};
 }
 const center=project(v,neck?[0,1451,0]:[x,770,46]);
 const width=spin?283:neck?526:366,height=spin?391:neck?370:487;
 const scale=(spin?1.75:neck?1.68:2.14)/v.scale;
 return {width,height,scale,left:center[0]-width/(2*scale),top:center[1]-height/(2*scale)};
}

function occlusion(depth,i,width,pixelsPerMM){
 const radius=Math.round(pixelsPerMM*5.2),step=Math.round(pixelsPerMM*2.1);
 const z=8000-1/depth[i];
 let total=0;
 for(const d of [radius,step]){
  const a=d*width,k=Math.round(d*.72);
  for(const j of [d,-d,a,-a,k*width+k,k*width-k,-k*width+k,-k*width-k]){
   const v=depth[i+j];
   if(!v)continue;
   const delta=8000-1/v-z;
   if(delta>1&&delta<53)total+=clamp((delta-1)/4.5)*clamp((53-delta)/18);
  }
 }
 return 1-.52*total/16;
}
function chest(charts,x,y,z,pixels,i,shade){
 const weight=clamp((1464-y)/32);
 if(weight===0)return;
 const rgb=[0,0,0],v=421+(1464-y)*.78;
 const s=1.25*x,edge=clamp((y-1370)/70);
 const u=284-s*(.38+.62*edge);
 const maps=charts.chest??=pigmentMap(charts);
 const distance=pigmentAt(maps,u-197,v-378,rgb);
 const valid=clamp(1-distance/14)*clamp((z+8)/40);
 const scratch=sin(x*97.17+y*51.06+z*16.31)*7801;
 const grain=(scratch-Math.floor(scratch)-.5)*12;
 const wisps=gaussian((sin(x*.39+y*.15+.8*sin(.18*y)+.14*z)+sin(x*.77-y*.28)-1.9)/.14);
 const coarse=14*gaussian((y-1386)/19)*wisps;
 const fold=sin(1.2*y+.1*z+.01*x*x+sin(.66*x)+1.45*Math.cos(.42*x+.55*z));
 const pit=gaussian((x-2)/12)*gaussian((y-1414)/12);
 const clavicle=gaussian((y-1394-.32*abs(x))/6.1);
 for(let k=0;k<3;k++){
  const root=charts.mean.throat[k]+(charts.mean.chest[k]-charts.mean.throat[k])*clamp((1430-y)/43);
  const tint=root+(rgb[k]-root)*valid;
  const lit=(tint+1.9*fold-coarse)*(1-.105*pit+.045*clavicle)*shade+grain;
  pixels[i+k]+=weight*(lit-pixels[i+k]);
 }
}
function pigmentMap(charts){
 const {w,pixels}=charts.sheets.face;
 const rgb=new Uint8Array(180*130*3),distance=new Uint16Array(180*130);
 for(let i=0;i<180*130;i++){
  const x=i%180,y=Math.floor(i/180),q=4*(197+x+w*(378+y));
  const border=83-.49*y;
  distance[i]=max(0,abs(x-85)-border,pixels[q]-pixels[q+1]<14?20:0);
  for(let k=0;k<3;k++)rgb[i*3+k]=pixels[q+k];
 }
 return {w:180,h:130,rgb,distance};
}

export function renderHands(s,v,side,spin=false,ss=2){
 const neck=side==='neck',frame=framing(v,side,spin);
 const {width,height,scale,left,top}=frame;
 const meshes=neck?s.upper:s.hand,count=neck?s.upperCount:2;
 const show=p=>{
  const [x,y]=project(v,p);
  return [(x-left)*scale*ss,(y-top)*scale*ss,p[0]*v.sin+p[2]*v.cos];
 };
 const colors={...Object.fromEntries(meshes.map(m=>[m.kind,'#969696'])),...kezColors};
 const details={skin:0,inside:0,offRegion:0,nails:{},rgb:[0,0,0],low:Infinity,high:-Infinity};
 const cover=neck||spin?null:new Uint8Array(width*height*ss*ss);
 const encode=buffer=>png(resolveCoverage(buffer,width,height,ss),width,height).toString('base64');
 const {jacket,dye}=s.outfit;
 let plain;
 const result=shadeConstruction(meshes,show,colors,width*ss,height*ss,v.sin,v.cos,(parts,rgba,ids,xyz,depth,w,h)=>{
  const head=neck?new Float32Array(depth.length):null;
  for(let i=0;i<depth.length;i++)if(depth[i]){
   const id=ids[i],p=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
   if(id<count){if(head)head[i]=depth[i];continue}
   if(parts[id].layer==='shirt'){
    jacket(parts[id].kind,x,y,z,rgba[p]/150,rgba,p);
    if(parts[id].inside){
     details.inside++;
     for(let k=0;k<3;k++)rgba[p+k]*=.53;
    }
   }
   else dye(parts[id],x,y,z,rgba[p]/150,rgba,p);
  }
  if(!spin)plain=encode(rgba);
  if(head)kezPolish(parts,rgba,ids,xyz,head,w,h,s.charts.sheets,s.fit.data.views,true,v.sin,v.cos);
  for(let i=0;i<depth.length;i++){
   if(!depth[i]||ids[i]>=count)continue;
   const id=ids[i],p=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
   if(neck&&id!==0)continue;
   if(!neck&&id!==1){details.offRegion++;continue}
   const shade=occlusion(depth,i,w,v.scale*ss*scale);
   if(neck)chest(s.charts,x,y,z,rgba,p,shade);
   else{
    const shadow=1-.37*gaussian((y-cuff(x,z)+1.6)/12);
    const finger=s.skin(x,y,z,rgba[p]/146,shade*shadow,rgba,p);
    if(finger){
     const key=(x>0?'right-':'left-')+finger;
     details.nails[key]=(details.nails[key]||0)+1;
    }
    if((x>0)!==(side==='right'))continue;
    if(cover)cover[i]=1;
   }
   details.skin++;
   details.low=min(details.low,y);details.high=max(details.high,y);
   for(let k=0;k<3;k++)details.rgb[k]+=rgba[p+k];
  }
 });
 const r=x=>+x.toFixed(2);
 const stats={pixels:details.skin/(ss*ss),inside:details.inside/(ss*ss),offRegion:details.offRegion/(ss*ss),
  range:[details.low,details.high].map(x=>Number.isFinite(x)?r(x):null),
  rgb:details.skin?details.rgb.map(x=>r(x/details.skin)):null,
  nails:Object.fromEntries(Object.entries(details.nails).map(([k,n])=>[k,n/(ss*ss)]))};
 return {frame,stats,plain,image:encode(result),cover,result};
}
