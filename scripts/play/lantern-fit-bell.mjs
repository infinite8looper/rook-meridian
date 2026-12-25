// Mair's 08 pigment sheets are sampled in rest space. Skinning each
// position only at projection preserves the original source coordinates.
import {contact} from './lantern-fit-contact.mjs';
import {loadMairStanding} from './mair-standing-audit.mjs';
import {mairStandingFinish} from './mair-standing-portrait.mjs';
import {shadeConstruction} from './tailor-render.mjs';
const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function bell(path,fit,n,scene,project,measure,V,mount,tool){
 const s=tool.fitted||loadMairStanding(path);
 const joint=id=>V.mul(s.joints[id].rest||s.joints[id].xyz,.001);
 const {belt,head,chest,neck}=fit,lip=joint('face-13'),pivot=[lip[0],lip[1]-.052,.01];
 const torso=V.basis(...chest),gaze=V.basis(...head);
 const body=p=>mount(V.sub(p,[0,.93,0]),belt,torso,1);
 const base=V.add(body(pivot),neck);
 const skull=p=>mount(V.sub(p,pivot),base,gaze,1);
 const {dot,cross,mul,sub,unit,add,mix}=V;
 function limb(a,b,start,end){
  const from=unit(sub(b,a)),to=unit(sub(end,start)),spin=cross(from,to);
  const scale=1/(1+dot(from,to));
  return p=>{
   const v=sub(p,a),d=cross(spin,v);
   return add(start,add(add(v,d),mul(cross(spin,d),scale)));
  };
 }
 const shaft=V.basis(tool.angle)[0];
 let nearest=Infinity,inside=0,total=0,travel=0;
 function grip(q){
  const o=sub(sub(q,tool.pivot),[0,.031,0]),t=dot(o,shaft);
  if(t<.14||t>.325)return q;
  const v=sub(o,mul(shaft,t)),d=Math.hypot(...v);
  // The forged handle swells from its steel web into an oval grip.
  const radius=.011+.0055*fade((t-.156)/.04);
  const delta=(radius-d+Math.hypot(radius-d,.001))*.5;
  const correction=delta*fade((t-.14)/.02)*fade((.325-t)/.04);
  nearest=Math.min(nearest,1000*(d+correction-radius));
  if(d+correction-radius<.002)inside++;
  total++;travel=Math.max(travel,1000*correction);
  return add(q,mul(v,correction/Math.max(.00001,d)));
 }
 const arms=['left','right'].map((key,i)=>{
  const side=i?1:-1;
  const [a,b,c]=['shoulder','elbow','wrist'].map(k=>joint(key+'-'+k));
  const {elbow,wrist,angles}=fit[key],start=fit[key].shoulder||body(a);
  const upper=limb(a,b,start,elbow),lower=limb(b,c,elbow,wrist);
  const [right,up,ahead]=V.basis(...angles),orient=[mul(up,side),mul(ahead,-1),mul(right,-side)];
  const hand=p=>{
   if(i&&tool.rig)return mount(sub(tool.rig.hand(p),c),wrist,orient,1);
   if(!i)return mount(sub(p,c),wrist,orient,1);
   const [x,y,z]=sub(p,c);
   const bend=fade((-.045-y)/.036)*(1-fade((-x-.008)/.017)*fade((z-.03)/.014));
   if(!bend)return grip(mount([x,y,z],wrist,orient,1));
   const t=Math.max(0,-y-.074)/.032,r=.032+.34*(x-.009);
   // The palm lays over a horizontal ratchet. The four proximal
   // knuckles start above the web and curl around its far shoulder.
   const curved=[r*Math.cos(t)-.03,-.074-r*Math.sin(t),z];
   return grip(mount(mix([x,y,z],curved,bend),wrist,orient,1));
  };
  return {joints:[start,elbow,wrist],pose:p=>{
   const blend=fade((a[1]+.035-p[1])/.14);
   const f=fade((b[1]+.056-p[1])/.112);
   const g=fade((c[1]+.047-p[1])/.068);
   const q=f===0?upper(p):f===1?lower(p):mix(upper(p),lower(p),f);
   if(g>0){
    const h=hand(p),blended=mix(q,h,g);
    if(!i){
     // Preserve wrist volume on the pronated supporting palm.
     const axis=unit(sub(wrist,elbow)),d=sub(blended,wrist),r=sub(d,mul(axis,dot(d,axis)));
     return add(blended,mul(r,.55*4*g*(1-g)));
    }
    return blended;
   }
   return blend<1?mix(body(p),q,blend):q;
  }};
 });
 const W=1672*n,H=941*n,{pixels,depth}=scene;
 const group=new WeakMap(),[skin]=s.model;
 for(const [i,tag] of skin.areas.entries())if(tag.endsWith('arm'))group.set(skin.vertices[i],'arm');
 s.colors.form='#593d28';
 const meshes=s.display(()=>true,()=>[0,0],W,H);
 meshes.push(lining(-1),lining(1));
 if(tool.underfold)meshes.push(tool.underfold(meshes.at(-1)));
 for(const m of meshes){
  if(m.layer==='base')continue;
  const which=['cuffBuff','sleeveKnit','mairNail'].includes(m.kind)?'arm':
   ['eye','mouth','gold','brow','lash','roots','curl'].includes(m.kind)?'head':'body';
  for(const p of m.vertices){
   if(m.name==='Cardigan sleeve lining')group.set(p,'arm');
   else if(m.name.includes('ribbed long cardigan')&&p[1]>=1180&&Math.abs(p[0])>161){
    group.set(p,'upper');
   }else group.set(p,which);
  }
 }
 function show(v){
  const p=mul(v,.001),mode=group.get(v);
  let q;
  if(mode==='upper'){
   const weight=fade((Math.abs(v[0])-146)/42);
   q=mix(body(p),arms[+(v[0]>0)].pose(p),Math.max(weight,fade((1250-v[1])/61)));
  }else if(mode==='head')q=skull(p);
  else if(mode==='arm')q=arms[+(v[0]>0)].pose(p);
  else if(mode==='body'||v[1]<1340)q=body(p);
  else q=mix(body(p),skull(p),fade((v[1]-1360)/108));
  const [x,y,z]=project(q);
  return [x*n,y*n,z];
 }
 const check=contact();
 check.staticPart(tool.p,q=>mount(q,tool.pivot,V.basis(tool.angle),1),q=>true);
 const hand=meshes.find(m=>m.kind==='hand');
 for(const face of hand.triangles)if(hand.vertices[face[0]][0]>0){
  check.insert('mair',face,i=>arms[1].pose(mul(hand.vertices[i],.001)),1);
 }
 const support=contact();
 if(scene.supportPoints){
  const p=scene.supportPoints;
  for(let j=0;j<p.length;j+=9)if(p[j+1]>.90)support.insert('pad',[j,j+3,j+6],i=>p.slice(i,i+3),0);
 }
 support.staticPart(scene.shopPoints,q=>q,([x,y,z])=>Math.abs(x+.54)<.07&&y>.88&&y<1.002&&z>.01&&z<.247);
 for(const face of hand.triangles)if(hand.vertices[face[0]][0]<0){
  support.insert('mair',face,i=>arms[0].pose(mul(hand.vertices[i],.001)),1);
 }
 tool.trace?.(meshes,arms,body,mul);
 const result={...check.result(),support:support.result(),nearEnvelope:inside,measured:total,maxShift:travel,nearest};
 if(tool.rig){
  result.selfIntersections=tool.rig.selfCrossings;
  delete result.nearEnvelope;delete result.nearest;delete result.measured;
 }
 if(tool.probe)return result;

 const S=Math.sin(head[0]),C=Math.cos(head[0]);
 shadeConstruction(meshes,show,s.colors,W,H,S,C,(meshes,rgba,idx,xyz,d,w,h)=>{
  mairStandingFinish(meshes,rgba,idx,xyz,d,w,h,s.sheets,s.views,true,S,C);
  const paint=tool.attend?.(meshes,xyz,fit,skull,gaze,V,tool.pivot,tool.look);
  for(let j=0;j<d.length;j++){
   if(1000*d[j]<=depth[j]||!d[j])continue;
   const k=4*j;
   if(paint&&meshes[idx[j]].kind==='eye')paint(meshes[idx[j]],rgba,j);
   if(xyz[3*j]<0&&xyz[3*j+1]<1010&&['hand','mairNail'].includes(meshes[idx[j]].kind)){
    rgba[k]*=1.28;rgba[k+1]*=1.22;rgba[k+2]*=1.13;
   }
   pixels[k]=rgba[k]*.97;pixels[k+1]=rgba[k+1]*.89;pixels[k+2]=rgba[k+2]*.81;pixels[k+3]=255;
   depth[j]=1000*d[j];
  }
 });
 measure('mair',id=>skull(joint('face-'+id)),arms.map(a=>a.joints));
 return result;
}

// The cardigan in the standing fit is knitted across a closed armpit.
// Insert its hidden sleeve lining when the shoulder rotates forward.
function lining(s){
 const vertices=[],triangles=[],cols=48;
 for(let j=0;j<=38;j++){
  const t=j/38,y=1173+222*t;
  const cx=217-44*t,cz=(s>0?-29:-40)-11*t;
  for(let i=0;i<cols;i++){
   const a=i*Math.PI*2/cols,r=65+8*Math.sin(Math.PI*t)+2.3*Math.sin(29*t+4*a)+1.3*Math.cos(a*7-8*t);
   vertices.push([s*(cx+r*Math.sin(a)),y,cz+(r+5)*Math.cos(a)]);
   if(!j)continue;
   const p=(j-1)*cols+i,q=(j-1)*cols+(i+1)%cols;
   for(const f of [[p,q,p+cols],[q,q+cols,p+cols]])triangles.push(s>0?f:f.reverse());
  }
 }
 return {name:'Cardigan sleeve lining',kind:'wool',layer:'coat',vertices,triangles};
}
