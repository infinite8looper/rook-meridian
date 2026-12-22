import {shadeConstruction} from '../tailor-render.mjs';
import {vanStandingFinish} from '../van-esch-standing.mjs';
import {cameraPoint,rig} from '../beckford-fit-van.mjs';
import {speak,expression,hinge,attend} from './speech.mjs';
import {focus,highlights} from './closeup.mjs';
import {plates} from './nails.mjs';
const mouth={vault:'#210e11',gum:'#70312c',tongue:'#7c403b',ivory:'#ba9d7c'};

export function turnArtist(V,study,fit,state,n=1){
 const W=1672*n,H=941*n,{room,raster,f}=state,posture=fit.van;
 const meshes=speak(plates(V,study,study.display(()=>true,()=>[1,1],W,H)),posture.jaw);
 const {pose,joints}=rig(V.basis,study,posture);
 const project=cameraPoint(room.camera,f,W,H),points=new WeakMap();
 const head=p=>pose({layer:'hair'},p,0);
 const forward=V.basis(...posture.head)[2];
 const eyes=[],target=focus(fit.turn.stone);
 const orbits=study.model[0].eyes.map(o=>{
  const center=head(o);
  const previous=V.unit(V.mix(forward,V.unit(V.sub(fit.turn.stone,center)),.74));
  const ray=V.unit(V.mix(previous,V.unit(V.sub(target,center)),posture.gaze??1));
  const gaze=V.basis(...posture.head).map(axis=>V.dot(axis,ray));
  eyes.push({center,ray,target,elevation:Math.asin(gaze[1])*180/Math.PI,azimuth:Math.atan2(gaze[0],gaze[2])*180/Math.PI});
  const axis=V.cross(forward,ray),scale=1/(1+V.dot(forward,ray));
  return p=>{
   const delta=V.sub(head(p),center),u=V.cross(axis,delta);
   return V.add(center,V.add(V.add(delta,u),V.mul(V.cross(axis,u),scale)));
  };
 });
 for(const m of meshes){
  if(!m.triangles.length)continue;
  for(const [i,p] of m.vertices.entries())if(!points.has(p)){
   const lower=p[1]>1470&&p[1]<1572&&p[2]>20;
   const q=m.kind==='eye'?orbits[p[0]>0?0:1](p):m.oral?head(p):
    pose(m,lower&&(m.layer==='base'||m.control==='beard')?expression(p,posture.jaw):
     m.layer==='base'||m.control==='brows'?V.mix(p,attend(p),posture.gaze??1):p,i);
   points.set(p,q);
  }
 }
 for(const [k,v] of Object.entries(study.joints))if(k.startsWith('face-')){
  const fraction=k==='face-152'?1:k==='face-61'||k==='face-291'?.36:0;
  joints[k]=head(hinge(v.xyz,posture.jaw*fraction));
 }
 const S=Math.sin(posture.head[0]),C=Math.cos(posture.head[0]);
 const counts={},coverage={};
 const pixels=shadeConstruction(meshes,p=>project(points.get(p)),{...study.colors,...mouth},W,H,S,C,(...args)=>{
  vanStandingFinish(...args,study.sheets,study.views,true,S,C,1.2*n,study.model[0]);
  highlights(...args,study.model[0],f);
  const [,p,ids,,d]=args,rgba=raster.frame.data;
  for(let i=0;i<d.length;i++){
   const j=4*i;
   if(!d[i]||1000*d[i]<=raster.depth[i]){
    p[j]=rgba[j];p[j+1]=rgba[j+1];p[j+2]=rgba[j+2];
   }else{
    raster.depth[i]=d[i]*1000;
    const m=meshes[ids[i]],f=m.layer==='coat'?.78:m.kind==='skin'?.79:m.oral?.66:.96;
    if(m.oral)counts[m.kind]=(counts[m.kind]||0)+1;
    if(m.kind==='nail'||m.kind==='eye'){
     const name=m.kind==='nail'?m.name:'eye'+(args[3][3*i]>0?0:1);
     coverage[name]=(coverage[name]??0)+1;
    }
    p[j]*=f;p[j+1]*=f*.93;p[j+2]*=f*.88;
   }
   p[j+3]=255;
  }
 });
 return {pixels,joints,points,meshes,counts,eyes,coverage};
}
