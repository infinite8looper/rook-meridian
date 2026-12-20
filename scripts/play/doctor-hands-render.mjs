import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {project} from './reference-tailor.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {doctorArt,prepareDoctor} from './doctor-measure.mjs';
import {doctorPortrait,doctorPalette} from './review-doctor.mjs';
import {doctorStance} from './doctor-stance.mjs';
import {doctorShirt} from './doctor-shirt-details.mjs';
import {doctorShirtMaps} from './doctor-shirt-pigment.mjs';
import {doctorLower} from './doctor-lower-details.mjs';
import {lowerFinish,lowerMaps,lined} from './doctor-lower-pigment.mjs';
import {doctorFinish04} from './doctor-pigment.mjs';
import {doctorHands} from './doctor-hands.mjs';
import {handMaps,shadeHand,shadeNeck} from './doctor-hands-pigment.mjs';

function region(parts,lo,hi){
 return parts.map(m=>({...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>=lo&&m.vertices[i][1]<=hi))})).filter(m=>m.triangles.length);
}

export function doctorHandStudy(donor){
 const data=prepareDoctor(donor);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const {body,views,joints}=doctorStance(data,weights);
 const portrait=doctorPortrait(data,true);
 const shirt=doctorShirt(body),lower=doctorLower(body),skin=doctorHands(body);
 const sheets=readShirtArt(doctorArt,['body','rear','face']);
 const hands=region([skin,...lined(shirt)],590,988),ankles=region(lined(lower),590,988);
 const neck=region([skin,...shirt],1320,1750);
 // Preserve the 06 pattern and show the inside of the standing collar
 // through the opening behind the neck. Keep its light off the outside.
 for(const m of neck.slice(1)){
  if(m.layer!=='shell'&&m.name!=='Stand collar')continue;
  const triangles=m.triangles.filter(t=>m.vertices[t[0]][1]>1410).map(([a,b,c])=>[a,c,b]);
  neck.push({...m,triangles,inside:true});
 }
 const parts={hands:[...hands,...ankles],neck:[...neck,...portrait.slice(1)]};
 const finishes={maps:lowerMaps(sheets),jacketMaps:doctorShirtMaps(sheets)};
 const cut={neck:neck.length,hands:hands.length};
 return {data,body,skin,views,joints,portrait,shirt,lower,parts,cut,sheets,finishes,maps:handMaps(sheets)};
}

// All cards keep the actual source camera and the same crop for both
// layers. Include the two far hands in each rear painting.
export function handCards(study){
 const cards=[];
 for(const [key,v] of Object.entries(study.views)){
  const source=key.split('-')[0];
  const size=source==='rear'?166:108;
  for(const [side,marks] of Object.entries(study.data.detections[key].hands)){
   const [x,y]=marks[9];
   const left=Math.max(0,Math.min(v.width-size,Math.round(x-size/2)));
   const crop=[left,Math.round(y-size/2),size,size];
   cards.push({id:key+'-'+side,side,key,v,crop,source,group:'hands',zoom:source==='rear'?3:5});
  }
 }
 for(let i=1;i<=6;i++){
  const key='face-'+i,v=study.data.views[key];
  cards.push({id:key,key,v,crop:[94,269,328,188],source:'face',group:'neck',zoom:2});
 }
 return cards;
}

export function handFinish(study,mode,scale,group,s,c,capture){
 const {skin,parts,cut,maps,sheets}=study;
 const start=cut[group],neck=group==='neck';
 const plain=mode==='plain',initial=mode==='initial';
 const garment=lowerFinish(study.finishes,neck?parts.neck.length:start,scale,plain);
 return (meshes,pixels,ids,xyz,depth,w,h)=>{
  const raw=pixels.slice(),mask=depth.slice();
  if(group!=='isolated'){
   if(neck)for(let i=0;i<ids.length;i++)if(ids[i]>=start)mask[i]=0;
   garment(meshes,pixels,ids,xyz,mask,w,h);
  }
  if(neck){
   for(let i=0;i<ids.length;i++){
    const id=ids[i],active=!id||id>=start;
    mask[i]=active?depth[i]:0;
    if(active)for(let k=0;k<3;k++)pixels[4*i+k]=raw[4*i+k];
    else if(meshes[id].inside)for(let k=0;k<3;k++)pixels[4*i+k]*=.44;
   }
   if(!plain)doctorFinish04(meshes,pixels,ids,xyz,mask,w,h,sheets,study.data.views,true,s,c);
  }
  const rgb=[0,0,0],tmp=[0,0,0];
  for(let i=0;i<ids.length;i++){
   if(ids[i]||!depth[i])continue;
   const j=i*4,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],light=raw[j]/(neck?132:176);
   let plate;
   if(plain)for(let k=0;k<3;k++)rgb[k]=[155,173,183][k]*light;
   else if(neck){
    for(let k=0;k<3;k++)rgb[k]=pixels[j+k];
    if(!initial)shadeNeck(maps,x,y,z,light,rgb,tmp);
   }else if(initial){rgb[0]=56;rgb[1]=149;rgb[2]=208}
   else plate=shadeHand(maps,skin,x,y,z,light,mode!=='bare',rgb,tmp);
   for(let k=0;k<3;k++)pixels[j+k]=rgb[k];
   capture?.(i,x,y,z,plate);
  }
 };
}

export function handRender(study,card,mode='finished',capture){
 const {v,crop:[left,top,width,height],group,zoom}=card;
 const {sin:s,cos:c}=v,w=width*zoom,h=height*zoom,k=zoom*2;
 const show=p=>{
  const [x,y]=project(v,p);
  return [(x-left)*k,(y-top)*k,p[0]*s+p[2]*c];
 };
 const meshes=study.parts[group].slice();
 if(mode==='initial'&&group==='hands')meshes[0]=region([study.body],590,988)[0];
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,group==='neck'&&doctorPalette[m.kind]||'#b0b0b0']));
 const finish=handFinish(study,mode,k*v.scale,group,s,c,capture);
 const raw=shadeConstruction(meshes,show,colors,w*2,h*2,s,c,finish);
 return {w,h,pixels:resolveCoverage(raw,w,h,2)};
}

export function isolatedHand(study,side,yaw,capture){
 const s=Math.sin(yaw*Math.PI/180),c=Math.cos(yaw*Math.PI/180);
 const {skin}=study,arm=side[0]+'arm',right=side==='right';
 const hand={...skin,triangles:skin.triangles.filter(t=>skin.areas[t[0]]===arm&&skin.vertices[t[0]][1]<935)};
 const w=450,h=510,k=6;
 const show=([x,y,z])=>{
  const a=x-(right?215:-223),b=z-(right?44:28);
  return [w+k*(s*b-c*a),h+k*(782-y),s*a+c*b];
 };
 const finish=handFinish(study,'finished',k,'isolated',s,c,capture);
 const raw=shadeConstruction([hand],show,{skin:'#b0b0b0'},2*w,2*h,s,c,finish);
 return {w,h,pixels:resolveCoverage(raw,w,h,2)};
}
