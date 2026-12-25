// Offline shoulder fitting. Use the existing 33-section wrist rig and
// measure its deformed surfaces through the same lens as the rehearsal.
import {fitSilhouette} from './motor-posture.mjs';
import {fitNormals} from './motor-face-fit.mjs';
import {fitYoke,seatedRoll,shapeCrown} from './motor-yoke.mjs';
import {fitArms} from './motor-arms.mjs';
import {fitArmhole} from './motor-armhole.mjs';
import {gather,sleeveFlex} from './motor-flex.mjs';
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';

const bound=x=>Math.max(0,Math.min(1,x)),ease=x=>bound(x)**2*(3-2*bound(x));
// Shared translation (metres) from all four ear and piercing guides.
// Reflect the lateral offset on the unobserved side. The extra 2 mm
// puts the stud through the lobe above its thin lower rim.
export const earSeat=[.00042,-.00688,.016];
const prepared=new WeakMap();
function register(m,file,portrait=false,guards=null){
 if(prepared.has(m))return prepared.get(m);
 const {meta,xyz,first,second,weight,role}=m;
 if(role==='kade'&&!meta.labels.includes('arm')||role==='rook'&&!meta.support?.fist)
  throw Error('Rebuild both turned cuffs and the listening fist for the cloth study');
 const bytes=readFileSync(file),offset=8+bytes.readUInt32LE(4);
 const part=i=>meta.labels[bytes[offset+10*i+9]];
 const groups=[{},{}],sleeve=[];
 const shell=new Map(),paint=[[],[]];
 m.capShadow=new Float32Array(meta.vertices);
 const skin=portrait&&meta.fine?new Uint8Array(meta.vertices):null;
 if(skin)m.oral=new Uint8Array(meta.vertices);
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,x=xyz[j],y=xyz[j+1],side=+(x>0),arm=side?8:2,slot=arm+1;
  const name=part(i);
  // The left liner has two long slivers against the subdivided skin.
  // Relax their shared interior point toward its neighbors. Identify
  // the bind-space position on Kade 19, independent of batch order.
  if(skin&&role==='kade'&&name==='liner'&&
     Math.hypot(x+.0531,y-1.4447,xyz[j+2]-.0268)<.00005){
   for(const p of [xyz,m.press.rest,m.press.end]){
    p[j]-=.002;p[j+1]+=.001;p[j+2]-=.002;
   }
  }
  // Identify the liner point above in its original bind coordinates.
  if(m.posture)fitSilhouette(m,name,j,ease);
  if(skin&&(name==='stud'||name==='ear'||m.finish[i]===1)){
   const rook=role==='rook',hair=m.finish[i]===1;
   let dx=0,dy=0,dz=0;
   if(!rook){
    const z=xyz[j+2];
    const blend=hair?ease((Math.abs(x)-.038)/.023)*ease((.068-z)/.044)*ease((z+.083)/.047)*
     ease((1.671-y)/.047)*ease((y-1.516)/.048):1;
    const sweep=hair?ease((z-.004)/.027)*ease((1.65-y)/.064):0;
    dx=-Math.sign(x)*earSeat[0]*blend;
    dy=(earSeat[1]+.013*sweep+(name==='stud'?.002:0))*blend;
    dz=(earSeat[2]+.002*sweep)*blend;
   }
   if(hair){
    // Tuck the base away from the cartilage. Sweep the tips up
    // over the temple to leave the concha visible in profile.
    const z=xyz[j+2]+dz;
    const top=ease((1.654-y)/.036)*ease((y-1.534)/.045);
    const tuck=top*ease((.057-z)/.032)*ease((z+.045)/.041)*ease((Math.abs(x)-.047)/.02);
    const end=top*ease((z-.007)/.021)*ease((.073-z)/.026)*ease((Math.abs(x)-.054)/.02);
    const temple=ease((Math.abs(x)-.04)/.026)*ease((1.645-y)/.046)*ease((y-1.54)/.042)*
     ease((.06-z)/.024)*ease((z+.006)/.020);
    dx-=Math.sign(x)*(tuck*(rook?.005:.012)+temple*(rook?.001:.014));
    dy+=(rook?.011:.018)*end+.003*tuck+(rook?0:.013)*temple;
    dz+=(rook?.008:.010)*end-.006*tuck;
   }
   for(const p of [xyz,m.press.rest,m.press.end]){
    p[j]+=dx;p[j+1]+=dy;p[j+2]+=dz;
   }
  }
  if(skin&&name==='head'){
   skin[i]=1;
   if(role==='kade'){
    // Fit the commissures around the measured seam. Preserve the
    // central seal and fade into the cheeks below the nose.
    const [cx,cy,cz]=meta.joints['face-13'],u=x-cx;
    const lip=ease((xyz[j+2]-cz+.045)/.020)*ease((.025-Math.abs(y-cy+.003))/.016)*
     ease((.047-Math.abs(u))/.023)*ease((Math.abs(u)-.004)/.010);
    if(lip){
     for(const p of [xyz,m.press.rest,m.press.end])p[j]-=.09*u*lip;
     m.expression[j]*=1-.36*lip;
    }
   }
  }
  if(m.oral&&name.startsWith('mouth')){
   m.oral[i]=name==='mouth'?1:name==='mouth-tongue'?2:3;
   if(role==='kade'&&m.oral[i]===3){
    // Seat each arch and its gum together. The lower cutting edge
    // rests behind the upper incisors and follows the mandible.
    const lower=name==='mouth-lower';
    for(const p of [xyz,m.press.rest,m.press.end]){
     p[j+1]+=lower?.00265:.0018;
     p[j+2]-=.002;
    }
    const gum=bytes[offset+10*i+7]<.6*bytes[offset+10*i+6];
    if(gum)m.oral[i]=1;
    else if(lower)m.oral[i]=4;
   }
   if(name==='mouth'&&role==='kade'){
    // Recess the front of the cheek lining inside the lip. Its lower
    // edge travels with the jaw. Keep the posterior attachment fixed.
    const lip=meta.joints['face-13'];
    const front=ease((xyz[j+2]-lip[2]+.032)/.021);
    const lower=ease((lip[1]-y+.001)/.016);
    for(const p of [xyz,m.press.rest,m.press.end])p[j+2]-=.009*front;
    m.mouth[i]=.68*lower*front;
   }
  }
  // The braced side of the throat presses into the turned-up knit.
  // Keep the shared skin and liner boundary together under the facing.
  // The support fades to zero before the jaw and the sternum.
  if(skin&&role==='kade'&&(name==='head'||name==='liner')){
   const z=xyz[j+2];
   const tuck=ease((y-1.46)/.023)*ease((1.515-y)/.025)*ease((z+.014)/.042)*
    ease((.075-z)/.025)*ease((.056-Math.abs(x-.017))/.037);
   if(tuck)for(const p of [xyz,m.press.rest,m.press.end])p[j+2]-=tuck*.016;
  }
  if(first[i]===slot||second[i]===slot)throw Error('Forearm section not remapped');
  // The upper sleeve is on the rotating yoke. Blend into the clavicle
  // across the shoulder seam. Keep the neck and centre zip on the spine.
  if(first[i]===65&&second[i]===arm&&name!=='liner'&&name!=='body')first[i]=slot;
  else if(first[i]===65&&second[i]===65&&/^(jacket|shirt|equipment)$/.test(name)){
   second[i]=slot;
   weight[i]=ease((Math.abs(x)-.048)/.091)*ease((y-1.28)/.12);
  }
  // Hold the base of the throat in the shirt. Fade the correction
  // out in front of the chin, where the jaw must follow the skull.
  if(first[i]>=16&&first[i]<48&&y<1.503){
   const normal=(first[i]-16+weight[i])/32;
   const jaw=ease((xyz[j+2]-.009)/.051)*ease((y-1.445)/.042);
   const stage=normal*(jaw+(1-jaw)*ease((y-1.453)/.050));
   const slice=stage*32;
   first[i]=16+Math.floor(slice);second[i]=first[i]+1;weight[i]=slice%1;
  }
  // Spread the twist down to the base of the neck and up the nape.
  // The lower jaw still rides on the skull. A short, twice-eased
  // transition buckled the back of the neck when she looked across.
  if(skin&&role==='kade'&&(name==='head'||name==='liner')&&y<1.544&&y>1.397){
   const rear=ease((.050-xyz[j+2])/.051)*ease((.114-Math.abs(x))/.056);
   if(Math.abs(x)<.095&&xyz[j+2]<=.052&&y>=1.4)skin[i]=2;
   if(rear&&((first[i]>=16&&first[i]<=48)||(first[i]===65&&second[i]===1))){
    const t=first[i]===65?weight[i]:(first[i]-16+weight[i])/32;
    const u=ease((y-1.405)/.138);
    const jnt=32*(t+rear*(u-t));
    first[i]=16+Math.min(31,Math.floor(jnt));second[i]=first[i]+1;weight[i]=jnt-(first[i]-16);
   }
  }
  if(portrait&&meta.fine&&role==='kade'&&name==='shirt'){
   // Raise the knit over the raw jacket edge. The braced shoulder
   // draws one side of the V forward. Move the binding, ribs and
   // reverse together, with no displacement at the chest seam.
   const facing=ease((xyz[j+2]+.005)/.043);
   const lift=ease((y-1.392)/.055)*facing;
   const brace=ease((x+.025)/.05);
   // Give the far side of the neckline room for the moving throat.
   // Carry binding, facing and backing together, fading toward the
   // centre of the V, the chest seam and the back of the collar.
   // Seat the opposite edge over the small fold under the jaw.
   const edge=ease((x-.028)/.026)*ease((y-1.44)/.045)*
    ease((.031-xyz[j+2])/.021)*ease((xyz[j+2]+.045)/.03);
   const seam=ease((-x-.009)/.034)*ease((x+.095)/.031)*
    ease((y-1.419)/.055)*ease((xyz[j+2]+.023)/.044);
   for(const p of [xyz,m.press.rest,m.press.end]){
    p[j+1]+=lift*((m.posture?.018:.014)-.005*brace);
    p[j+2]+=lift*((m.posture?.002:-.004)+.010*brace);
    p[j]-=lift*x*(.104-.165*brace)+.009*seam;
    p[j+2]+=.004*seam+.00175*edge;
   }
   first[i]=second[i]=65;weight[i]=0;
   continue;
  }
  // Loft the work coat and its standing collar in bind space. Keep
  // the stitched trim on the fabric and leave the shoulder bones,
  // ceramic shells and the fitted lower sleeves untouched.
  if(portrait&&y>1.32&&/^(shirt|jacket|sleeve)$/.test(name)){
   const outer=ease((Math.abs(x)-.081)/.075);
   const high=ease((y-1.32)/.128);
   // Raise the collar inside the harness. Extending this rise all the
   // way to the shoulder would pull the back lining out of the sleeve.
   const neck=m.posture?.010*ease((.11-Math.abs(x))/.036):0;
   const height=role==='rook'?(.057-.015*outer):(.022+neck)*(1-outer);
   const collar=high*height;
   for(const p of [xyz,m.press.rest,m.press.end]){
    p[j+1]+=collar;
    p[j+2]+=(.68+.09*outer)*collar;
    p[j]+=x*collar*(.85+.31*outer);
   }
  }
  // The separately cut harness is already in chest coordinates.
  // Only the padded cloth underneath it needs loft.
  if(skin&&role==='kade'&&name==='jacket'){
   const rear=ease((-xyz[j+2]-.028)/.043)*ease((y-1.401)/.051)*
    ease((Math.abs(x)-.046)/.027)*ease((.133-Math.abs(x))/.032);
   if(rear)for(const p of [xyz,m.press.rest,m.press.end]){
    p[j+1]+=.004*rear;
    p[j+2]-=.004*rear;
   }
  }
  // The short fringe throws shade across the roots above Kade's
  // brow. The other locks still receive the full apron key light.
  if(role==='kade'&&name==='hair'){
   const shade=ease((xyz[j+2]-.04)/.052)*ease((1.705-y)/.05);
   m.capShadow[i]=shade;
   m.mesh.e[i]*=1-.69*shade;
  }
  if(name==='body'&&role==='rook'&&y>1.22)m.finish[i]=2;
  if(guards&&role==='kade'&&name==='pauldron'){
   (m.guardVertices??=[[],[]])[side].push(j);
   (m.guardShells??=[[],[]])[side].push([x*1000,y*1000,xyz[j+2]*1000]);
  }
  // Save the unposed garment once. Seeking back to the opening
  // should never accumulate the previous frame's rotation.
  if(guards&&meta.fine&&role==='kade'&&name.startsWith('pauldron')){
   const plate=groups[side].plate??=[];
   if(name==='pauldron')shell.set(i,[side,plate.length]);
   if(name==='pauldron-ink')paint[side].push(plate.length);
   if(name==='pauldron-twill')plate.push(j,...seatedRoll(x,y,xyz[j+2]));
   else plate.push(j,x,y,xyz[j+2]);
  }
  const add=k=>(groups[side][k]??=[]).push(j);
  if(role==='rook'&&!side&&name==='sleeve'&&y<1.055){
   // Retract the resting sleeve along the actual forearm. Preserve
   // the turned edge and distribute the extra cloth up to the elbow.
   const {w,e}=m.bones[0],drift=.19*(1-ease((y-.89)/.165));
   const along=(y-w[1])/(e[1]-w[1]);
   for(let k=0;k<3;k++){
    const radial=xyz[j+k]-(w[k]+along*(e[k]-w[k]));
    const delta=drift*(e[k]-w[k]+.38*radial);
    for(const points of [xyz,m.press.rest,m.press.end])points[j+k]+=delta;
   }
  }
  if(/^(body|shirt|jacket|equipment)$/.test(name)&&y<1.32)add('chest');
  if(guards&&role==='kade'&&name==='jacket'){
   m.albedo[j+1]*=1.06;
   m.albedo[j+2]*=1.18;
  }
  if(name==='sleeve'){
   if(portrait&&role==='kade')sleeve.push(i);
   if(role==='rook'&&y>1.27)add('cap');
   if(y>1.09&&y<1.17)add('elbow');
   if(y<(role==='rook'?(side?1.122:.918):(side?1.035:.921)))add('cuff');
  }
  if(name==='pauldron')add('cap');
  if(name==='hand')add('hand');
  if(role==='rook'&&!side&&(name==='hand'||name==='arm'&&y<.935))add('heel');
  if(name==='band')add('bracelet');
  if(/^(sleeve|band|arm|hand)$/.test(name)&&y<1.27)add('all');
 }
 if(shell.size){
  const idx=m.mesh.castIndex;
  const faces=[[],[]];
  for(let i=0;i<idx.length;i+=3){
   const v=shell.get(idx[i]);
   if(!v)continue;
   faces[v[0]].push(v[1],shell.get(idx[i+1])[1],shell.get(idx[i+2])[1]);
  }
  for(let side=0;side<2;side++){
   const {plate}=groups[side];
   shapeCrown(plate,side,part);
   seatInk(plate,faces[side],paint[side],side);
  }
 }
 // Only the close-up cast uses these index buffers. Keep the scalp,
 // replace the broad stock strips with the fitted individual locks,
 // and use the same triangles in the matte, lighting and film.
 if(skin&&role==='kade'){
  const omit=meta.labels.map(name=>name==='locks'||name==='wisps');
  const idx=m.mesh.castIndex;
  m.mesh.castIndex=idx.filter((_,i)=>!omit[bytes[offset+10*idx[i-i%3]+9]]);
 }
 if(skin)m.faceNormals=fitNormals(m,skin);
 // Reapply the shared anatomical weights after remapping the yoke.
 for(let k=0;k<m.joins.length;k+=2){
  const a=m.joins[k],b=m.joins[k+1];
  first[b]=first[a];second[b]=second[a];weight[b]=weight[a];
 }
 if(guards&&sleeve.length){
  gather(m,sleeve);
  const cloth=sleeveFlex(m,sleeve),forearm=[];
  for(let i=0;i<meta.vertices;i++){
   const name=part(i);
   if((name==='arm'||name==='liner')&&first[i]===8&&second[i]>=101&&second[i]<=133)forearm.push(i);
  }
  const tissue=sleeveFlex(m,forearm,{skin:true});
  m.flexSleeve=(p,f)=>{cloth(p,f);tissue(p,f)};
 }
 if(skin&&guards){
  fitArms(m,part,sleeve);
  if(role==='kade'){
   fitYoke(m,part);
   fitArmhole(m,part,sleeve);
  }
 }
 prepared.set(m,groups);
 return groups;
}

// The printed unit marks and the ceramic are sampled at different
// resolutions. Seat each ink vertex on the actual triangle beneath it
// before mounting the entire rigid plate. Units here are metres.
export function seatInk(plate,indices,ink,side){
 if(!ink.length)return;
 const ox=side ? .130 : -.130,oy=1.335,oz=-.025;
 for(const k of ink){
  const x=plate[k+1]-ox,y=plate[k+2]-oy,z=plate[k+3]-oz;
  let best=0;
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   const ax=plate[a+1],ay=plate[a+2],az=plate[a+3];
   const ux=plate[b+1]-ax,uy=plate[b+2]-ay,uz=plate[b+3]-az;
   const vx=plate[c+1]-ax,vy=plate[c+2]-ay,vz=plate[c+3]-az;
   const px=y*vz-z*vy,py=z*vx-x*vz,pz=x*vy-y*vx;
   const det=ux*px+uy*py+uz*pz;
   if(Math.abs(det)<1e-14)continue;
   const dx=ox-ax,dy=oy-ay,dz=oz-az;
   const u=(dx*px+dy*py+dz*pz)/det;
   if(u<0||u>1)continue;
   const qx=dy*uz-dz*uy,qy=dz*ux-dx*uz,qz=dx*uy-dy*ux;
   const v=(x*qx+y*qy+z*qz)/det;
   if(v<0||v+u>1)continue;
   best=Math.max(best,(vx*qx+vy*qy+vz*qz)/det);
  }
  if(!best)throw Error('Unit marking missed ceramic surface');
  const t=best+.00015/Math.hypot(x,y,z);
  plate[k+1]=ox+x*t;plate[k+2]=oy+y*t;plate[k+3]=oz+z*t;
 }
}

function adjust(arm,controls){
 const [protraction,elevation,swivel,x=0,z=0,pitch=0,roll=0,aim=0]=controls;
 arm.clavicle=[protraction,elevation];arm.swivel=swivel;
 if(arm.wrist){
  arm.wrist[0]+=x;arm.wrist[2]+=z;
  arm.pitch=(arm.pitch??-.45)+pitch;
  arm.roll=(arm.roll??.183)+roll;
  arm.aim+=aim;
 }else{
  // The moving hand has just one extra parameter, its heading.
  arm.aim+=controls[3];
 }
}
// Rotate a single rigid plate on the padded shoulder. The rotation
// vector and strap travel are in radians and mm relative to the yoke.
export function guardMount({mount,pivot,turn,travel},amount){
 const length=Math.hypot(...turn),angle=amount*length;
 const [x,y,z]=turn.map(v=>v/(length||1));
 const c=Math.cos(angle),s=Math.sin(angle),d=1-c;
 const r=[[c+d*x*x,d*x*y-s*z,d*x*z+s*y],
  [d*y*x+s*z,c+d*y*y,d*y*z-s*x],
  [d*z*x-s*y,d*z*y+s*x,c+d*z*z]];
 return mount.map((row,i)=>{
  const rot=r[0].map((_,k)=>r.reduce((total,a,j)=>total+a[k]*row[j],0));
  const t=rot.reduce((total,v,k)=>total+(row[k]-v)*pivot[k],row[3]+amount*travel[i]);
  return [...rot,t*.001];
 });
}

function seatGuards(model,groups,guards,amount){
 const {xyz,press}=model;
 for(const [side,key] of ['kadeL','kadeR'].entries()){
  const g=groups[side];
  if(g.seated===amount)continue;
  const [a,b,c]=guardMount(guards[key],amount);
  const {plate}=g;
  for(let i=0;i<plate.length;i+=4){
   const j=plate[i],x=plate[i+1],y=plate[i+2],z=plate[i+3];
   xyz[j]=press.rest[j]=press.end[j]=a[0]*x+a[1]*y+a[2]*z+a[3];
   xyz[j+1]=press.rest[j+1]=press.end[j+1]=b[0]*x+b[1]*y+b[2]*z+b[3];
   xyz[j+2]=press.rest[j+2]=press.end[j+2]=c[0]*x+c[1]*y+c[2]*z+c[3];
  }
  g.seated=amount;
 }
}

export function drape(actor,models,wardrobe,fit,t,blend,shrug=t,lift=blend,guards=null,rock=0){
 const {role}=actor;
 const groups=register(models[role],wardrobe[role],true,guards);
 if(guards&&role==='kade')seatGuards(models[role],groups,guards,rock);
 actor.marks.arms.forEach((arm,i)=>{
  const id=role+(i?'R':'L'),{start,end,reach}=fit[id];
  adjust(arm,end?start.map((v,k)=>v+(k<2?shrug:t)*(end[k]-v)+(k<2?lift:blend)*reach[k]):start);
 });
}

// For each trial pose use the real rig to deform the selected vertices.
// No need for the full hall rasterizer and texture pass inside the solver.
export async function probe({cast,models,wardrobe,roomAt,V,width,height,bench,cup,endpoint,edge}){
 const trials=new Map(),device={castRig:true,mesh(){}};
 for(const role of ['rook','kade']){
  const m=models[role],groups=register(m,wardrobe[role]);
  const samples=new Set();
  for(const group of groups)for(const points of Object.values(group))for(const j of points)samples.add(j);
  m.shadowPoints=Uint32Array.from(samples);
 }
 // The front of the jacket slopes over the bench. Support planes
 // through the posed garment let the forearm wrap around its sides.
 const envelopes=new WeakMap();
 function envelope(actor,m){
  if(envelopes.has(actor))return envelopes.get(actor);
  const planes=[],p=m.mesh.p;
  for(const tilt of [0,.55,1.05])for(let k=-5;k<=5;k++){
   const x=Math.sin(k*.32),y=-tilt,z=Math.cos(k*.32);
   let d=-Infinity;
   for(const group of prepared.get(m))for(const j of group.chest){
    if(p[j+1]<.93||p[j+1]>1.15)continue;
    d=Math.max(d,p[j]*x+p[j+1]*y+p[j+2]*z);
   }
   planes.push({x,y,z,d});
  }
  envelopes.set(actor,planes);
  return planes;
 }
 function sample(id,t,params){
  const role=id.slice(0,4),right=id[4]==='R';
  if(!trials.has(t))trials.set(t,roomAt(t));
  const room=trials.get(t),a=room.cast.find(c=>c.role===role);
  const {camera:{basis,eye,fov}}=room,lens=height*.5/Math.tan(fov/2);
  const axes=V.basis(a.yaw),origin=V.sub(a.pos,eye);
  const m=models[role],group=prepared.get(m)[+right],p=m.mesh.p;
  const arms=a.marks.arms.map(arm=>({...arm,wrist:arm.wrist?.slice(),clavicle:[0,0]}));
  const target=arms[+right];
  adjust(target,params);
  cast.draw({...a,marks:{...a.marks,arms}},room.age,device);
  function pixel(q){
   const d=V.dot(basis[2],q);
   return [width*.5+lens*V.dot(basis[0],q)/d,height*.5-lens*V.dot(basis[1],q)/d];
  }
  const planes=envelope(a,m);
  const marks={keyGap:1000,handLow:1000,coat:1000,cup:1000};
  const heel=[Infinity,Infinity,Infinity];
  const rim=[-Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(const [name,indices] of Object.entries(group)){
   if(name==='chest')continue;
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,low=Infinity;
   for(const j of indices){
    const x=origin[0]+axes[0][0]*p[j]+axes[2][0]*p[j+2];
    if(name==='all'){
     if(p[j+1]<1.119){
      let outside=-Infinity;
      for(const n of planes){
       outside=Math.max(outside,n.x*p[j]+n.y*p[j+1]+n.z*p[j+2]-n.d);
       if(outside>.005)break;
      }
      marks.coat=Math.min(marks.coat,1000*outside);
      if(id==='kadeL'){
       const z=origin[2]+axes[0][2]*p[j]+axes[2][2]*p[j+2];
       marks.cup=Math.min(marks.cup,1000*Math.hypot(x+eye[0]-cup[0],z+eye[2]-cup[2]));
      }
     }
     if(x+eye[0]>bench[0]&&x+eye[0]<bench[1])low=Math.min(low,(p[j+1]-bench[2])*1000);
     continue;
    }
    const z=origin[2]+axes[0][2]*p[j]+axes[2][2]*p[j+2];
    if(name==='hand'){
     const X=x+eye[0],Y=p[j+1]+a.pos[1],Z=z+eye[2];
     if(X>bench[0]&&X<bench[1])marks.handLow=Math.min(marks.handLow,1000*(Y-bench[2]));
     if(Y<endpoint[1]+.042&&X>endpoint[0]-.1)marks.keyGap=Math.min(marks.keyGap,1000*(endpoint[2]+edge-Z));
    }
    const [u,v]=pixel([x,origin[1]+p[j+1],z]);
    // A buried fingertip can match the box while the heel remains
    // hidden. Probe the upper edge above the foreground arm instead.
    if(name==='heel'){
     for(let k=0;k<3;k++)heel[k]=Math.min(heel[k],v+1.6*Math.abs(u-(300+36*k)));
    }
    if(name==='hand'&&id==='rookR'&&m.xyz[j+1]<m.bones[1].w[1]+.004){
     rim[0]=Math.max(rim[0],u);rim[1]=Math.min(rim[1],v);rim[2]=Math.max(rim[2],v);
     rim[3]=Math.max(rim[3],u-v);rim[4]=Math.max(rim[4],u+v);
    }
    minX=Math.min(minX,u);minY=Math.min(minY,v);maxX=Math.max(maxX,u);maxY=Math.max(maxY,v);
   }
   if(name==='all')marks.low=low;
   else marks[name]=[minX,minY,maxX,maxY];
  }
  if(id==='rookR')marks.rim=rim;
  if(id==='rookL')marks.heel=heel;
  const {s,e,w}=m.bones[+right],arm=right?8:2;
  function joint(index,q){
   const f=m.frames[index];
   const local=[0,4,8].map(k=>f[k]*q[0]+f[k+1]*q[1]+f[k+2]*q[2]+f[k+3]);
   return V.add(origin,V.add(V.mul(axes[0],local[0]),V.add(V.mul(axes[1],local[1]),V.mul(axes[2],local[2]))));
  }
  const shoulder=joint(arm,s),elbow=joint(arm,e),wrist=joint(arm+2,w);
  marks.shoulder=pixel(shoulder);marks.bend=pixel(elbow);marks.wrist=pixel(wrist);
  const gap=(a,b)=>V.len(V.sub(a,b));
  marks.spare=(gap(s,e)+gap(e,w)-gap(shoulder,wrist))*1000;
  marks.deviation=Math.atan2(wrist[0]-elbow[0],wrist[2]-elbow[2])-target.aim;
  if(marks.deviation< -Math.PI)marks.deviation+=2*Math.PI;
  if(marks.deviation>Math.PI)marks.deviation-=2*Math.PI;
  return marks;
 }
 for await(const row of createInterface({input:process.stdin})){
  const requests=JSON.parse(row);
  process.stdout.write(JSON.stringify(requests.map(q=>sample(...q)))+'\n');
 }
}
