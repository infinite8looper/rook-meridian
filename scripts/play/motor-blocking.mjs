// Offline rehearsal. A fresh game VM owns each set so calibration never
// mutates gameplay geometry, the neutral archives or another review frame.
import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {releaseKey} from './motor-release.mjs';
import {fitPosture} from './motor-posture.mjs';
import {gripCheck} from './motor-grip-check.mjs';
import {fitGrip,enamel} from './motor-grip.mjs';
import {fittedHair} from './motor-fringe.mjs';
import {filmLight} from './motor-fibres.mjs';
import {effortClock,slideTravel,reachLift,headTravel,headLean} from './motor-reach.mjs';
import {fitAudit,listenerAudit} from './motor-constraints.mjs';
import {faceAudit} from './motor-folds.mjs';
import {headMattes,backgroundGaps,diagonalOpenings,collarPatches,armCoverage,armholeCoverage,visibleEyes} from './motor-matte.mjs';
import {sourceSurface} from './motor-surface.mjs';
import {fitPortrait,lidCentres,lipGap} from './motor-portrait.mjs';
import {drape,probe,earSeat} from './motor-drape.mjs';
import {sleeveSections} from './motor-flex.mjs';
import {guardCheck,sleeveCheck,cuffCheck,liningCheck,elbowCheck} from './motor-guard-check.mjs';
import {crossings} from './cast-crossings.mjs';
import {game} from '../game-vm.mjs';
import {benchRenderer} from './airframe-review.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {Worker,parentPort,workerData} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';

const source='docs/reference/motor-pool',read=name=>JSON.parse(readFileSync(join(source,name)));
const groom=read('groom.json');
const grip=read('grip.json'),targets=read('targets.json'),width=1672,height=941;
const run=game(),V=run('V'),shift=5.82,origin=[93+shift,0,3],world=p=>V.add(origin,p);
run('const Math=globalThis.Math');
// Travel along the installed cross rail before building the gantry.
// Measure the bottom of the hook, not the overhead pivot.
run('hearthTacklePivot[0]=-2.21;hearthTacklePivot[2]=4.33');
const berth=[0,0,.77];
const runMount=run('mountToWorld'),ears={rook:[.076,1.585,.014],kade:[-.071,1.596,-.007]};
const profiles=read('profiles.json'),handGuide=profiles.hand,reachCheck=read('reach.json');
function measure(){
 const cast=run('motorCast'),skeletons={};
 for(const role of ['rook','kade']){
  const m=cast.install(role,readFileSync(cast.path(role)));
  const {bones,meta,orbits,xyz,press}=m;
  let i=1;
  for(let j=1;j<xyz.length;j+=3)if(xyz[j]>xyz[i])i=j;
  // End of Kade's press in bind space. The pressed fingers have a
  // different shape and contact point than the open neutral hand.
  const [across,up,along]=V.basis(0,...profiles.press);
  const grasp=role==='kade'?{
   index:V.sub(V.add(V.mul(meta.digits['right-index'][3],.001),[.018,-.013,0]),bones[1].w),
   height:.0096-Math.min(...press.pads.map(j=>{
    const d=V.sub([press.end[j],press.end[j+1],xyz[j+2]],bones[1].w);
    return d[0]*up[1]-d[1]*along[1]-d[2]*across[1];
   }))
  }:undefined;
  const lip=meta.joints['face-13'];
  skeletons[role]={file:cast.path(role),bones,grasp,lip,chin:meta.joints['face-152'],
   ear:ears[role],nose:meta.joints['face-1'],neck:[lip[0],lip[1]-.052,.01],
   eyeR:orbits[0].center,eyeL:orbits[1].center,hair:[...xyz.slice(i-1,i+2)]};
  if(process.argv.includes('--heads')){
   // Read the actual skull pivot after the foot solver has lowered
   // the pelvis. The rig can shorten the stance on either side.
   const fitted=read('fit.json');
   const start=fitted[role],end=role==='rook'?start:fitted.slide.kade;
   const midway=key=>V.mix(start[key],end[key],phase(reachCheck.seconds,1.13,2.5));
   const reach={chest:midway('chest'),belt:midway('belt'),head:start.head};
   skeletons[role].pivots=[start,reach,end].map(({chest,belt,head})=>{
    belt=V.add(belt,profiles.stance[role]);
    const pos=[belt[0],0,belt[2]],yaw=chest[0];
    cast.draw({role,pos,yaw,restHands:true,marks:{chest,belt,head,arms:[]},look:[1,1,1]},0,{mesh(){}});
    const f=m.frames[1],pivot=skeletons[role].neck;
    return runMount([0,4,8].map(k=>V.dot(f.slice(k,k+3),pivot)+f[k+3]),pos,V.basis(yaw),1);
   });
  }
 }
 run("p=newPilot('classic');spawnLocal()");
 const room=run('parkedLoaner()');
 room.pos=V.add(room.pos,berth);
 const marks=background(room);
 for(const v of Object.values(marks))v[0]-=shift;
 for(const [id,p] of Object.entries(fixturePoints()))marks[id]=V.sub(p,[shift,0,0]);
 return {skeletons,marks};
}
function background(room){
 const hull=run('shipMesh(ship().model)');
 let i=2;
 for(let j=2;j<hull.p.length;j+=3)if(hull.p[j]>hull.p[i])i=j;
 const nose=run('mountToWorld')(hull.p.slice(i-2,i+1),room.pos,room.direction,run('pilotHullScale'));
 return {nose,ladder:run('hearthLadderPose')(hull,room).origin,hook:run('V.add(V.add(motorPoolOrigin,hearthTacklePivot),[0,-1.55,.038])')};
}
// Bench-local pivot, size relative to the study and translation in metres.
// Scale on the seat plane so each base stays on the metal. The guards
// have separate world-space emitters which must follow their bulbs.
const fixtures={
 case:[[4.274,.9785,2.331],.93,[-.135,0,.203]],
 bearing:[[4.301,.9785,2.764],.83,[-.245,0,.06]],
 cup:[[4.019,.9785,3.849],.85,[-.018,0,-.274]],
 tray:[[4.21,.9785,4.027],.68,[-.121,0,-.293]],
 left:[[3.76,1.927,2.137],.68,[0,-.328,.457]],
 right:[[3.76,1.751,4.178],.64,[0,-.21,-.3]]
};
function fixturePoints(){
 const marks={};
 for(const [key,id,dy] of [['cup','cup',.1365],['tray','torch',.2355],['case','case',.2115],['bearing','bearing',.0165]]){
  const [p,scale,delta]=fixtures[key];
  // The visible point on the case is the lid strap above the right
  // latch. Its centre is outside the picture. The case turns by .61 rad.
  const mark=V.add(V.add([90+shift,dy*scale,0],p),delta);
  if(id==='case'){
   mark[0]+=scale*(.157*Math.cos(.61)-.113*Math.sin(.61));
   mark[2]+=scale*(.157*Math.sin(.61)+.113*Math.cos(.61));
  }
  marks[id]=mark;
 }
 return marks;
}
const placed=new WeakSet();
function dress(room){
 const m=run('Landmarks.hearthMotorPool().bench'),keys=Object.keys(m.fixtures);
 room.benchShift=shift;
 room.lamps=room.lamps.map((lamp,i)=>[...V.add([lamp[0]+shift,lamp[1],lamp[2]],fixtures[i?'right':'left'][2]),lamp[3]]);
 if(placed.has(m))return;
 placed.add(m);
 for(const [i,key] of keys.entries()){
  const start=m.fixtures[key],end=m.fixtures[keys[i+1]]??m.p.length;
  const [pivot,scale,delta]=fixtures[key];
  for(let j=start;j<end;j++){
   const axis=j%3;
   m.p[j]+=(1-scale)*(pivot[axis]-m.p[j])+delta[axis];
  }
 }
 for(let j=0;j<m.p.length;j+=3)m.p[j]+=shift;
}
// Interpolate small rotations about the anatomical axes, in radians.
// The eyes precede the neck and Rook follows Kade. Keep the plate,
// camera, feet and four elbow guides locked during this first beat.
function phase(t,a,b){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*u*(10+u*(-15+6*u));
}
// A shape-preserving cubic through the reaching pose. Match angular
// velocity on both sides of the key. Only stop at a change of direction.
function through(start,mid,end,t,a,b,c){
 if(t<=a)return start;
 if(t>=c)return end;
 const l=(mid-start)/(b-a),r=(end-mid)/(c-b);
 const speed=l*r<=0?0:2*l*r/(l+r);
 const [p,q,dt,u,m,n]=t<b?[start,mid,b-a,(t-a)/(b-a),0,speed]:[mid,end,c-b,(t-b)/(c-b),speed,0];
 return p+(q-p)*u*u*(3-2*u)+dt*u*(1-u)*(m*(1-u)-n*u);
}
// Handovers@RPL outbound hand midpoint, measured by measure-handover.py.
// A restrained timing shift for the supported slide. Preserve the
// guide at 2.20 and the speed and acceleration at either endpoint.
// The solver samples the unwarped trajectory in its original clock.
function reachClock(time,mid,end,halfFrame){
 const start=1.29;
 if(time<=start||time>=end)return time;
 const u=(time-start)/(end-start),key=(mid-start)/(end-start);
 const half=.5+.32*(halfFrame/213-.5);
 const shape=x=>(x*(1-x))**3*(key-x);
 return time+(end-start)*(.5-half)*shape(u)/shape(half);
}
function pose(room,fit,time){
 // The performance clock drives only articulated motion. Speech and
 // blinks are sampled by the cast at the original recording time.
 if(armFit&&!measuringGuards&&!process.argv.includes('--unloaded'))time=effortClock(time);
 const shoulderTime=armFit?reachClock(time,reachCheck.seconds,fit.slide.seconds,96):time;
 const {eye,yaw,pitch,focal}=fit.camera,from=world(eye);
 room.camera=run('lookAt')(from,V.add(from,V.basis(yaw-Math.PI/2,pitch)[2]),2*Math.atan(.5*height/focal));
 const end=fit.slide;
 const along=(time-1.29)/(end.seconds-1.29);
 const push=armFit?slideTravel(along):phase(time,1.29,end.seconds);
 const lift=armFit?reachLift(along,(reachCheck.seconds-1.29)/(end.seconds-1.29)):0;
 // Preserve the proportion of the lean already present at the reach
 // guide. Solve for the duration with the chest midpoint after the arm.
 const centre=1.29+(end.seconds-1.29)*(.5+.32*(126/213-.5));
 const duration=(reachCheck.seconds-centre)/((reachCheck.seconds-1.13)/(2.5-1.13)-.5);
 const lean=armFit?phase(time,centre-duration/2,centre+duration/2):phase(time,1.13,2.5);
 const shrug=phase(shoulderTime,1.29,end.seconds);
 room.tag=world(V.mix(fit.plate,end.plate,push));
 if(inspection&&!shoulder){
  const centre=listener?world([.93,1.047,-.116]):V.add(room.tag,[-.046,.041,.022]);
  room.camera=run('lookAt')(V.add(centre,inspection),centre,listener?.485:.345);
 }
 room.pos=V.add(room.pos,berth);
 for(const actor of room.cast.filter(a=>a.restHands)){
  const rook=actor.role==='rook',{chest,belt,head,left,right}=fit[actor.role];
  const reach=end.kade,fist=rook&&models.rook.meta.support?.fist;
  const [aim,wristPitch,roll]=fist?grip.rotation:[.31,-.207,-.478];
  const guide=(arm,dest)=>world(rook?arm.elbow:V.mix(arm.elbow,dest.elbow,push));
  const arms=[
   {aim:rook?3.21:3.15,...(rook?{pitch:.073,roll:.015}:{}),elbow:guide(left,reach.left),wrist:world(left.wrist)},
   {elbow:guide(fist?grip:right,reach.right),...(rook?
    {aim,pitch:wristPitch,roll,rest:true,wrist:world(fist?grip.wrist:right.wrist)}:{aim:2.20+(end.aim-2.20)*push,pitch:profiles.press[0],roll:profiles.press[1]})}
  ];
  // The elbow moves around the rim, not along the chord between
  // its endpoints. Lift the bend guide at mid-pass without lifting
  // the fingers. The hinge still enforces both measured bone lengths.
  if(!rook)arms[1].elbow[1]+=(.08-.05*push)*4*push*(1-push);
  const turn=phase(time,rook?.41:.21,rook?fit.attention.seconds:.94);
  const eyes=phase(time,rook?.34:.15,rook?.59:.4);
  // Kade turns her head toward Rook as he follows the moving key.
  // Keep the root on its opening mark. Only the pelvis moves over it.
  const down=V.mix(head,fit.attention[actor.role],turn);
  actor.marks={chest:rook?chest:V.mix(chest,reach.chest,lean),
   belt:world(rook?belt:V.mix(belt,reach.belt,lean)),
   head:V.mix(down,rook?end.rook:reach.head,phase(time,rook?1.38:1.92,rook?2.64:2.55)),arms};
  if(armFit){
   const mid=reachCheck.seconds;
   if(posture)models[actor.role].posture=true;
   drape(actor,models,wardrobe,armFit,push,lift,shrug,lift,guards,phase(time,1.29,mid));
   // In all four recorded giver sessions the proximal forearm
   // reached half-travel after the hand. Let the elbow trail the
   // supported slide by rotating about the shoulder-to-wrist axis.
   // The correction and two derivatives vanish at both painted keys.
   if(!measuringGuards&&!rook&&time>1.29&&time<mid){
    const u=(time-1.29)/(mid-1.29);
    arms[1].swivel-=.06*(u/.625)**5*((1-u)/.375)**3;
   }
   fitPortrait(models[actor.role],groom[actor.role],rook?shadeFace:null);
   const keys=portraits[actor.role];
   const follow=phase(time,rook?1.38:1.92,rook?2.64:2.55);
   const neck=keys.opening.map((x,i)=>{
    const lowered=x+(keys.attention[i]-x)*turn;
    if(!rook&&registered)
     return headTravel(lowered,keys.reach[i],keys.slide[i],time,reachCheck.seconds,slide.seconds,i<3);
    return through(lowered,keys.reach[i],keys.slide[i],time,rook?1.48:1.59,reachCheck.seconds,slide.seconds);
   });
   actor.marks.head=neck.slice(0,3);
   actor.marks.neck=neck.slice(3);
   if(!rook&&registered){
    const lean=headLean(time);
    actor.marks.neck=V.add(actor.marks.neck,lean.offset);
    actor.marks.head=V.add(actor.marks.head,lean.angles);
   }
   if(!rook)models.kade.rounding=0;
   if(!rook&&actor.speech){
    // The painting shows a parted lip on the intake of breath.
    // Keep the recorded consonant closures and line timing intact.
    actor.brow=.54-.32*turn+.21*follow;
    const seal=Math.min(1,(actor.speech.press||0)/.7);
    // Contract the orbicularis around an open vowel. Leave the
    // existing bilabial closures and the recorded controls intact.
    models.kade.rounding=Math.min(.5,actor.speech.round||0)*(1-seal);
    // Kade's rest lip surfaces already touch. Allow the soft tissue
    // to close before the teeth meet. At full pressure the 1.6 mm
    // clearance offsets compression on both sides of her lip seam.
    actor.jaw=Math.min(.92,actor.jaw*1.67+.075+.049*seal);
   }
  }
  // Keep the pelvis and feet behind the bench. The portraits and
  // arm trials must use the same stance as the final deformation.
  const offset=armFit||fitting?profiles.stance[actor.role]:[0,0,0];
  actor.marks.belt=V.add(actor.marks.belt,offset);
  actor.fold=actor.settle=0;
  actor.pos=V.add(world([belt[0],0,belt[2]]),offset);
  actor.yaw=chest[0];actor.sight=null;
  if(armFit&&!rook){
   const axes=V.basis(actor.yaw);
   models.kade.bench={x:axes[0][0],z:axes[2][0],edge:93.705+shift-actor.pos[0],top:.9785};
  }
  actor.look=armFit?world(portraits[rook?'kade':'rook'].eyes):
   rook?world([.81,1.423,.536]):world([.883,1.471,-.104]);
  // Kade's hand is controlled by the contact on the plate.
  actor.look=V.mix(actor.look,room.tag,eyes);
  actor.press=rook?0:1;
  if(!rook){
   actor.pad=V.add(room.tag,profiles.contact);
   if(wardrobe?.kade){
    const grip=fitGrip(models.kade,V,profiles.press,!!loadedGrip);
    grip.followClasp?.(push);
    arms[1].contactPad=grip.anchor;
    const [x,z]=loadedGrip?.indexMM||[-19.6,7.6];
    actor.pad=V.add(room.tag,[x*.001,.00895,z*.001]);
    if(loadedGrip)arms[1].aim+=loadedGrip.heading;
    if(release)releaseKey(actor,arms[1],time);
   }
  }
 }
 dress(room);
 if(inspection&&shoulder){
  const actor=room.cast.find(a=>a.role==='kade');
  run('motorCast').draw({...actor},room.age,{mesh(){}});
  const world=q=>runMount(q,actor.pos,V.basis(actor.yaw),1);
  const plate=models.kade.mesh.p;
  const side=working?1:0;
  const surface=models.kade.guardShells[side];
  const corners=guardIndices(surface);
  const points=corners.map(i=>models.kade.guardVertices[side][i]);
  const target=[0,1,2].map(k=>points.reduce((s,j)=>s+plate[j+k],0)/points.length);
  room.camera=run('lookAt')(world(V.add(target,inspection)),world(target),inspection[2]<0?.88:.52);
 }
}
if(process.argv[2]==='--measure'){
 console.log(JSON.stringify(measure()));
 process.exit(0);
}

function report(room,models,reference){
 const {basis,eye,fov}=room.camera,f=height/(2*Math.tan(fov/2));
 const measured={},contacts={};
 function pin(id,point){
  const [x,y,z]=basis.map(b=>V.dot(V.sub(point,eye),b));
  if(z<=0)throw Error('Behind camera '+id);
  const actual=[Math.round(width/2+x*f/z),Math.round(height/2-y*f/z)];
  const [u,v]=reference[id],error=Math.hypot(actual[0]-u,actual[1]-v);
  if(!Number.isFinite(error))throw Error('Missing coordinate '+id);
  measured[id]={target:[u,v],actual,error:Math.round(error)};
 }
 for(const a of room.cast.filter(a=>a.restHands)){
  const {role}=a,{frames,bones,xyz,mesh:{p},meta,palm,orbits}=models[role];
  const axes=V.basis(a.yaw),toWorld=q=>run('mountToWorld')(q,a.pos,axes,1);
  const at=(id,q)=>toWorld([0,4,8].map(i=>frames[id].slice(i,i+3).reduce((s,b,k)=>s+b*q[k],frames[id][i+3])));
  let top=1;
  for(const {side,s,w,e} of bones){
   const arm=side<0?2:8,key=role+(side<0?'L':'R');
   pin(key+'shoulder',at(arm,s));pin(key+'wrist',at(arm+2,w));pin(key+'elbow',at(arm,e));
   // Surface clearance in mm after IK and skinning. Fit targets alone
   // cannot tell us where the relaxed fingers or a wide cuff will land.
   const low=[Infinity,Infinity];
   for(let j=0;j<p.length;j+=3){
    if(p[j+1]>p[top])top=j+1;
    if(xyz[j]*side<.12||p[j+1]<.84||p[j+1]>1.3)continue;
    const x=a.pos[0]+axes[0][0]*p[j]+axes[2][0]*p[j+2];
    if(x<93.705+shift||x>94.535+shift)continue;
    const i=+palm[j/3];
    low[i]=Math.min(low[i],p[j+1]*1000-978.5);
   }
   contacts[key]=low.map(x=>Math.round(10*x)/10);
  }
  if(role==='kade'&&reference.kadeRindex){
   const {fingers}=fitGrip(models.kade,V,profiles.press,!!loadedGrip);
   for(const [i,name] of ['thumb','index','middle'].entries()){
    const j=fingers[i].reduce((a,b)=>p[a+1]<p[b+1]?a:b);
    pin('kadeR'+name,toWorld(p.subarray(j,j+3)));
   }
  }
  pin(role+'hair',toWorld(p.subarray(top-1,top+2)));
  pin(role+'lip',at(1,meta.joints['face-13']));pin(role+'nose',at(1,meta.joints['face-1']));
  orbits.forEach((o,i)=>pin(role+(i?'eyeL':'eyeR'),at(1,o.center)));
 }
 pin('plate',room.tag);pin('bench',[93.705+shift,.9785,eye[2]]);
 for(const [key,value] of Object.entries(background(room)))pin(key,value);
 room.lamps.forEach((p,i)=>pin('light'+i,p.slice(0,3)));
 for(const [id,mark] of Object.entries(fixturePoints()))pin(id,mark);
 return {measured,contacts};
}
const out=process.argv[2];
if(!out||resolve(out)===resolve(source))throw Error('Specify a separate review directory');
mkdirSync(out,{recursive:true});
let room,models,time,inspection;
const listener=process.argv.includes('--inspect-rook');
const auditArmhole=process.argv.includes('--audit-armhole');
const working=auditArmhole||process.argv.includes('--inspect-reaching');
const shoulder=working||process.argv.includes('--inspect-shoulder');
const costume=process.argv.slice(3).find(v=>!v.startsWith('--'));
const wardrobe=costume?{rook:join(costume,'rook-17.bin')}:undefined;
const overrides=costume?{'art/motor-rook-17.webp':join(costume,'motor-rook-17.webp')}:undefined;
if(costume&&existsSync(join(costume,'kade-19.bin'))){
 wardrobe.kade=join(costume,'kade-19.bin');
 overrides['art/motor-kade-19.webp']=join(costume,'motor-kade-19.webp');
}
const fitting=process.argv.includes('--fit-arms');
const armFit=wardrobe?.kade&&!fitting&&existsSync(join(source,'shoulders.json'))?read('shoulders.json'):null;
const shadeFace=wardrobe?sourceSurface(wardrobe.rook):null;
const sleeveCuts=read('sleeve-cuts.json');
const contours=read('guard-contours.json'),guardDetails=read('guard-details.json');
// Kade 19, mm in bind space. Four points from the front corner
// around the cut-back edge, then the centre of the unit stripe.
// Re-identify the actual vertices if the exporter reorders faces.
function guardIndices(shell){
 return [[109.3,1422.7,46.8],[143.4,1396.7,63.5],[179.6,1368.4,55.3],
  [217.7,1339.4,2.6],[198.2,1417.5,-23.3]].map(([x,y,z])=>{
  const i=shell.findIndex(([a,b,c])=>Math.hypot(Math.abs(a)-x,b-y,c-z)<.09);
  if(i<0)throw Error('Mark the ceramic plate again for this costume');
  return i;
 });
}
const measuringGuards=process.argv.includes('--measure-guards');
// Preserve the registration poses for the arm and guard fitters. For
// the finished rig, use the grip measured against all three paintings.
const registered=armFit&&!process.argv.includes('--prior-heads');
const portraits=read(registered?'registered-portraits.json':'portraits.json');
if(registered)portraits.kade.slide=read('push-head.json');
const loadedGrip=armFit&&!measuringGuards&&!process.argv.includes('--measure-press')?read('press.json'):null;
if(loadedGrip)profiles.press=loadedGrip.tilt;
const guards=armFit&&!measuringGuards?read('guards.json'):null;
const assets=studyAssets('.',{fromSource:true,overrides}),cache=new Map(),fit=read('fit.json');
const release=process.argv.includes('--release');
const posture=release||process.argv.includes('--posture');
const releaseGuide=release?read('release.json'):null;
const lastFrame=Math.ceil(60*(releaseGuide?.seconds??fit.slide.seconds));
if(posture){
 if(!registered)throw Error('Posture requires the registered heads and close-up wardrobe');
 const c=fit.camera,eye=world(c.eye);
 const {basis}=run('lookAt')(eye,V.add(eye,V.basis(c.yaw-Math.PI/2,c.pitch)[2]));
 fitPosture(c,basis,portraits,groom);
}
// Double the actual raster resolution, retaining the same sensor,
// projection, camera and native pixel coordinates for all measurements.
const samples=process.argv.includes('--supersample')?2:1;
const rasterSize=width*samples+'x'+height*samples;
const resolveFrame=samples===2?['scale='+width+':'+height+':flags=area']:[];
const auditGaps=process.argv.includes('--audit-gaps');
const mattes=auditArmhole||auditGaps||process.argv.includes('--head-mattes');
if(mattes&&(!armFit||samples!==1))throw Error('Use the close-up wardrobe at native resolution for material IDs');
const lighting=mattes?headMattes(wardrobe,auditGaps||auditArmhole):armFit?filmLight(samples):{};
const frame=benchRenderer(run,file=>{
 if(!cache.has(file))cache.set(file,assets.decode(file));
 return cache.get(file);
},width*samples,height*samples,{wardrobe,...lighting,adjust(r,m){room=r;models=m;pose(room,fit,time)}});
const attention=read('attention.json'),slide=read('slide.json');
function take(t){
 time=t;
 return frame('pair',time,4.2+time);
}
if(process.argv.includes('--bake-seated')){
 if(!release||!wardrobe?.kade)throw Error('Supply the release wardrobe');
 const {bakeSeatedTake}=await import('./bake-seated-take.mjs');
 take(0);
 const suite=run("age=>motorPoolParty(p.recruitment,{clock:age+4.2,age})");
 bakeSeatedTake(out,models,fixtures,t=>{const r=suite(t);pose(r,fit,t);return r});
 process.exit(0);
}
if(process.argv.includes('--audit-bones')){
 const {anchoredCastTrace}=await import('./cast-bone-audit.mjs');
 take(0);
 const cast=run('motorCast');
 const suite=run("age=>motorPoolParty(p.recruitment,{clock:age+4.2,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine})");
 const body=['kade','rook'].map(name=>anchoredCastTrace(models[name],name,60));
 for(let i=0;i<=lastFrame;i++){
  const age=i/60,r=suite(age);
  time=age;pose(r,fit,age);cast.handLight(r);
  for(const trace of body)trace.sample(i);
 }
 for(const {trace,result} of body){
  const report=result();
  writeFileSync(join(out,trace.name+'-skeleton.json'),JSON.stringify(trace));
  writeFileSync(join(out,trace.name+'-lengths.json'),JSON.stringify(report,null,2));
  console.log(trace.name,report.frameCount,report.segments.length,report.maxError,report.maxGap);
 }
 process.exit(0);
}
const rearShoulder=[-.23,.08,-.226];
if(auditArmhole){
 inspection=[-rearShoulder[0],rearShoulder[1],rearShoulder[2]];
 const frames=process.argv.includes('--sweep')?Array.from({length:lastFrame+1},(_,i)=>i):[0,110,113,114,115,125,132,141,147,159];
 const rows=frames.map(n=>({frame:n,...armholeCoverage(take(n/60),width)}));
 writeFileSync(join(out,'armhole.json'),JSON.stringify(rows,null,2));
 process.exit(0);
}
if(process.argv.includes('--inspect-speech')){
 if(!armFit)throw Error('Supply the close-up wardrobe for the speech study');
 const folder=join(out,'speech'),cast=run('motorCast'),look=run('lookAt');
 mkdirSync(folder,{recursive:true});
 const angles={front:[0,0,.39],profile:[-.39,0,.013]};
 const sizes=[576,360];
 let offset;
 const view=benchRenderer(run,file=>{
  if(!cache.has(file))cache.set(file,assets.decode(file));
  return cache.get(file);
 },sizes[0]*samples,sizes[1]*samples,{wardrobe,...lighting,adjust(r,m){
  room=r;models=m;pose(r,fit,time);
  const actor=r.cast.find(a=>a.role==='kade');
  // Lock the inspection camera to the skull, not the jaw. Recompute
  // lighting on the actual draw once the camera is in place.
  cast.draw({...actor},r.age,{mesh(){}});
  const f=m.kade.frames[1];
  const world=q=>runMount([0,4,8].map(i=>V.dot(f.slice(i,i+3),q)+f[i+3]),actor.pos,V.basis(actor.yaw),1);
  const centre=V.add(m.kade.meta.joints['face-13'],[0,-.006,-.015]);
  r.camera=look(world(V.add(centre,offset)),world(centre),.252);
 }});
 const studies=[],links=[],rows=[];
 const cues=[[155,'Rounded vowel'],[159,'Release'],[28,'Lip seal'],[73,'Light closure'],[103,'Open vowel'],[110,'Tongue lift']];
 for(const [sample,title] of cues){
  time=sample/60;
  for(const [name,eye] of Object.entries(angles)){
   offset=eye;
   const pixels=view('pair',time,4.2+time);
   const gap=lipGap(models.kade);
   if(name==='profile'&&Math.abs(studies.at(-1).gap-gap)>.001)throw Error('Inspection camera changed the jaw');
   studies.push({sample,name,gap});
   execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba',
    '-video_size',sizes.map(x=>x*samples).join('x'),'-i','pipe:0','-vf','scale=576:360:flags=area',
    '-frames:v','1','-y',join(folder,sample+'-'+name+'.png')],{input:pixels});
  }
  const gap=studies.at(-1).gap;
  const images=Object.keys(angles).map(angle=>
   '<img width="576" height="360" alt="'+title+', '+angle+' view" src="'+sample+'-'+angle+'.png">').join('');
  links.push('<a href="#f'+sample+'">'+title+'</a>');
  rows.push('<section id="f'+sample+'"><h2>'+title+'<span>Frame '+sample+' · '+gap.toFixed(2)+
   ' mm clearance</span></h2><div>'+images+'</div></section>');
 }
 const html=readFileSync('scripts/play/motor-speech.html.in','utf8');
 writeFileSync(join(folder,'index.html'),html.replace('__NAV__',links.join('')).replace('__ROWS__',rows.join('')));
 writeFileSync(join(folder,'samples.json'),JSON.stringify(studies));
 process.exit(0);
}
if(process.argv.includes('--sample-heads')){
 if(!armFit)throw Error('Use the close-up wardrobe for crown measurements');
 // The combed strands are in the same rest frame as the skull landmarks.
 take(0);
 for(const role of ['rook','kade']){
  const m=models[role],{xyz,meta}=m,bytes=readFileSync(wardrobe[role]),start=8+bytes.readUInt32LE(4);
  const pts=[];
  for(let i=0;i<meta.vertices;i++){
   const label=meta.labels[bytes[start+10*i+9]];
   if((label==='hair'||label==='locks')&&xyz[3*i+1]>meta.joints['face-13'][1]+.012)
    pts.push(...xyz.subarray(3*i,3*i+3));
  }
  writeFileSync(join(out,role+'.f32'),Buffer.from(new Float32Array(pts).buffer));
 }
 process.exit(0);
}
if(auditGaps){
 const rows=[];
 for(let i=0;i<=lastFrame;i++){
  const pixels=take(i/60);
  const gaps=box=>backgroundGaps(pixels,width,height,box);
  const box=[1020,0,490,505],kade=gaps(box);
  const diagonal=diagonalOpenings(pixels,width,height,box,kade);
  const collar=collarPatches(pixels,width,height,[1100,300,330,260]);
  // Keep glimpses through the hair for visual review, separate from
  // patches enclosed by the clothing alone.
  const hairEdge=({parts})=>parts.some(p=>['hair','locks','wisps'].includes(p));
  rows.push({frame:i,arms:armCoverage(pixels,width),rook:gaps([170,0,575,505]),kade,diagonal,eyes:visibleEyes(pixels,width,box),
   rookEyes:visibleEyes(pixels,width,[355,125,300,280]),
   collar:collar.filter(p=>!hairEdge(p)),fringe:collar.filter(hairEdge)});
 }
 writeFileSync(join(out,'gaps.json'),JSON.stringify(rows));
 process.exit(0);
}
if(mattes){
 for(const t of [0,attention.seconds,reachCheck.seconds,slide.seconds]){
  const pixels=take(t);
  execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',rasterSize,
   '-i','pipe:0','-frames:v','1','-y',join(out,Math.round(t*60)+'.png')],{input:pixels});
 }
 process.exit(0);
}
function tagBounds(){
 const plate=run('Landmarks.loanerTag().p'),turn=V.basis(.22);
 let edge=Infinity;
 for(let j=0;j<plate.length;j+=3)edge=Math.min(edge,turn[0][2]*plate[j]+turn[2][2]*plate[j+2]);
 return {plate,turn,edge};
}
// Fit offline against the original wrist pose, or audit the final posed
// mesh after the thumb and contact corrections. The solver needs both
// the rigid transform and the actual projection of the deformed skin.
if(process.argv.includes('--measure-press')||process.argv.includes('--check-press')){
 if(!armFit)throw Error('Provide the close-up wardrobe for the grip');
 take(0);
 const m=models.kade,{meta,xyz,mesh:{p,castIndex}}=m;
 const bytes=readFileSync(wardrobe.kade),off=8+bytes.readUInt32LE(4);
 const data={wrist:V.mul(m.bones[1].w,1000),knuckle:meta.digits['right-middle'][0],
  rest:[],end:[],tri:[],plate:[],frames:[]},ids=new Map();
 for(let i=0;i<meta.vertices;i++){
  const j=3*i,part=meta.labels[bytes[off+i*10+9]];
  if(xyz[j]<0||!['hand','arm'].includes(part))continue;
  ids.set(i,ids.size);
  data.end.push(Array.from(m.press.end.subarray(j,j+3),v=>1000*v));
  data.rest.push(Array.from(xyz.subarray(j,j+3),v=>1000*v));
 }
 for(let k=0;k<castIndex.length;k+=3)if(ids.has(castIndex[k])){
  const face=[0,1,2].map(j=>ids.get(castIndex[k+j]));
  if(face.every(i=>i!==undefined))data.tri.push(face);
 }
 const gr=fitGrip(m,V,profiles.press,!!loadedGrip);
 data.index=ids.get(gr.index/3);data.angle=gr.angle;
 data.fingers=gr.fingers.map(g=>g.map(j=>ids.get(j/3)));
 const {plate,turn}=tagBounds();
 for(let i=0;i<plate.length;i+=3)data.plate.push(runMount(plate.slice(i,i+3),[0,0,0],turn,1000));
 const suite=run("age=>motorPoolParty(p.recruitment,{clock:age+4.2,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine})");
 for(const age of [0,reachCheck.seconds,slide.seconds]){
  const r=suite(age);
  pose(r,fit,age);
  run('motorCast').handLight(r);
  const a=r.cast.find(a=>a.role==='kade'),axes=V.basis(a.yaw),mat=m.frames[10];
  const {basis,eye,fov}=r.camera,f=height/(2*Math.tan(fov/2));
  const project=q=>{
   const d=V.sub(q,eye),w=V.dot(basis[2],d);
   return [width*w/2+f*V.dot(basis[0],d),height*w/2-f*V.dot(basis[1],d),w];
  };
  const base=project(r.tag);
  const frame={base,project:V.basis().map(b=>V.sub(project(V.add(r.tag,V.mul(b,.001))),base)),
   axes:[0,1,2].map(i=>V.basis().map((_,k)=>axes.reduce((sum,b,j)=>sum+b[k]*mat[j*4+i],0))),
   posed:Array.from(ids.keys(),i=>V.mul(V.sub(runMount(p.subarray(i*3,i*3+3),a.pos,axes,1),r.tag),1000))};
  data.frames.push(frame);
 }
 writeFileSync(join(out,'press-samples.json'),JSON.stringify(data));
 process.exit(0);
}
if(fitting){
 if(!wardrobe?.kade)throw Error('Supply both rolled sleeves');
 take(0);
 const suite=run(`age=>motorPoolParty(p.recruitment,{clock:age+4.2,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine})`);
 await probe({cast:run('motorCast'),models,wardrobe,V,width,height,
  cup:fixturePoints().cup,bench:[93.705+shift,94.535+shift,.9785],endpoint:world(fit.slide.plate),edge:tagBounds().edge,roomAt(age){
  const room=suite(age);pose(room,fit,age);return room;
 }});
 process.exit(0);
}
// Sample the existing solved movement. Keep points in the local frame
// of each rigid plate, in mm. Compute a projective map from that frame
// to sensor coordinates using the same lens as the renderer.
if(measuringGuards){
 if(!armFit)throw Error('Supply the fitted sleeves');
 take(0);
 const cast=run('motorCast'),suite=run("age=>motorPoolParty(p.recruitment,{clock:age+4.2,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine})");
 const {meta,xyz,mesh:{p}}=models.kade;
 const bytes=readFileSync(wardrobe.kade),off=8+bytes.readUInt32LE(4);
 const samples={};
 for(const [index,key] of ['kadeL','kadeR'].entries()){
  const ceramic=[],fabric=[];
  const sign=index?1:-1;
  for(let i=0;i<meta.vertices;i++){
   const j=3*i,across=sign*xyz[j],name=meta.labels[bytes[off+i*10+9]];
   if(across>0&&name==='pauldron')ceramic.push(j);
   if(across>.087&&xyz[j+1]>1.24&&/^(sleeve|jacket|equipment)$/.test(name))fabric.push(j);
  }
  const shell=ceramic.map(j=>Array.from(xyz.subarray(j,j+3),x=>1000*x));
  const poses=[];
  for(const frame of [0,100,120,132,144,159]){
   const age=frame/60,r=suite(age);
   pose(r,fit,age);cast.handLight(r);
   const a=r.cast.find(a=>a.role==='kade'),axes=V.basis(a.yaw);
   const {basis,eye,fov}=r.camera,f=height/(2*Math.tan(fov/2)),m=models.kade.frames[14+index];
   function sensor(x,y,z){
    const q=[0,4,8].map(i=>m[i+3]+.001*(x*m[i]+y*m[i+1]+z*m[i+2]));
    const d=V.sub(runMount(q,a.pos,axes,1),eye),w=V.dot(basis[2],d);
    return [width*w/2+f*V.dot(basis[0],d),height*w/2-f*V.dot(basis[1],d),w];
   }
   const base=sensor(0,0,0);
   const map=[sensor(1,0,0),sensor(0,1,0),sensor(0,0,1)].map(v=>V.sub(v,base));
   const cloth=fabric.map(j=>{
    const x=p[j]-m[3],y=p[j+1]-m[7],z=p[j+2]-m[11];
    return [0,1,2].map(k=>1000*(x*m[k]+y*m[4+k]+z*m[8+k]));
   });
   poses.push({frame,rock:phase(age,1.29,reachCheck.seconds),map:[...map,base],cloth});
  }
  samples[key]={shell,poses,detailIndices:guardIndices(shell)};
 }
 writeFileSync(join(out,'samples.json'),JSON.stringify(samples));
 process.exit(0);
}
const keys=[['','Opening',0],['attention/','Looking down',attention.seconds],['reach/','Mid-reach',reachCheck.seconds],['slide/','Sliding the key',slide.seconds]];
// Read the actual skinned surfaces again. These checks intentionally
// bypass the optimizer's rest-pose approximation and convex hull.
if(release)keys.push(['release/','Letting go',releaseGuide.seconds]);
function surfaceErrors(name,reference){
 const guide=profiles[name],results={};
 const {basis,eye,fov}=room.camera,f=height/(2*Math.tan(fov/2));
 for(const a of room.cast.filter(a=>a.restHands)){
  const {role}=a,{meta,xyz,frames,mesh:{p}}=models[role],axes=V.basis(a.yaw);
  const bytes=readFileSync(wardrobe?.[role]||run('motorCast').path(role)),start=8+bytes.readUInt32LE(4);
  const project=q=>{
   const d=V.sub(runMount(q,a.pos,axes,1),eye),depth=V.dot(basis[2],d);
   return [width/2+f*V.dot(basis[0],d)/depth,height/2-f*V.dot(basis[1],d)/depth];
  };
  const face=q=>project([0,4,8].map(i=>frames[1][i]*q[0]+frames[1][i+1]*q[1]+frames[1][i+2]*q[2]+frames[1][i+3]));
  const heel=profiles.heel.map(()=>Infinity);
  const shells=[[],[]],sleeve=new Map();
  const crown=[Infinity,Infinity,-Infinity,Infinity,-Infinity],tips=crown.slice();
  const fringe=fittedHair(models[role]);
  function extend(bounds,[u,v]){
   bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v);bounds[2]=Math.max(bounds[2],u);
   bounds[3]=Math.min(bounds[3],u+v);bounds[4]=Math.max(bounds[4],u-v);
  }
  if(fringe?.volume){
   const {mesh,volume}=fringe;
   for(let i=0;i<volume.length;i++){
    const q=project(mesh.p.subarray(3*i,3*i+3));
    if(volume[i])extend(crown,q);
    extend(tips,q);
   }
  }
  const rim=[-Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<meta.vertices;i++){
   const label=meta.labels[bytes[start+i*10+9]],j=3*i;
   if(guards&&role==='kade'&&label==='sleeve'&&xyz[j]>0)sleeve.set(i,project(p.subarray(j,j+3)));
   if(role==='kade'&&label==='pauldron')shells[+(xyz[j]>0)].push(project(p.subarray(j,j+3)));
   if((label==='hair'||label==='locks'&&!fringe?.volume)&&xyz[j+1]>meta.joints['face-13'][1]+.012){
    extend(crown,project(p.subarray(j,j+3)));
   }else if(role==='rook'&&xyz[j]<0&&(label==='hand'||label==='arm'&&xyz[j+1]<.935)){
    const [u,v]=project(p.subarray(j,j+3));
    for(let k=0;k<heel.length;k++)heel[k]=Math.min(heel[k],v+1.6*Math.abs(u-(300+36*k)));
   }else if(role==='rook'&&label==='hand'&&xyz[j]>0&&xyz[j+1]<models.rook.bones[1].w[1]+.004){
    const [u,v]=project(p.subarray(j,j+3));
    rim[0]=Math.max(rim[0],u);rim[1]=Math.min(rim[1],v);rim[2]=Math.max(rim[2],v);
    rim[3]=Math.max(rim[3],u-v);rim[4]=Math.max(rim[4],u+v);
   }
  }
  function compare(id,points,target){
   const actual=points.map(Math.round);
   results[role+id]={actual,target,delta:actual.map((v,i)=>v-target[i])};
  }
  if(role==='kade'){
   // Measure all projected ceramic vertices independently of the
   // optimizer's convex hull and the joint-space lens approximation.
   const frame=name==='slide'?159:name==='reach'?132:0;
   if(guards){
    const {bones,mesh}=models.kade;
    results.kadeSleeve=sleeveSections(sleeve,mesh.castIndex,sleeveCuts[frame]);
    // The painted cuts miss the hollow directly under the plate.
    // Sample perpendicular to the actual upper arm from 30 to 80
    // percent of its projected length, including the pocket seam.
    const {s,e}=bones[1],f=frames[8];
    const centre=q=>project([0,4,8].map(k=>f[k]*q[0]+f[k+1]*q[1]+f[k+2]*q[2]+f[k+3]));
    const [x,y]=centre(s),[u,v]=centre(e),dx=u-x,dy=v-y;
    const lines=Array.from({length:6},(_,i)=>{
     const a=x+dx*(i+3)/10,b=y+dy*(i+3)/10;
     return [a,b,a+dy,b-dx];
    });
    results.kadeUpperArm=sleeveSections(sleeve,mesh.castIndex,lines).map(c=>c.width);
   }
   const extent=points=>Array.from({length:16},(_,k)=>{
    const u=Math.cos(k*Math.PI/8),v=Math.sin(k*Math.PI/8);
    return Math.max(...points.map(([x,y])=>x*u+y*v));
   });
   for(const [i,side] of ['L','R'].entries()){
    const target=extent(contours[role+side][frame]);
    compare('Guard'+side,extent(shells[i]),target.map(Math.round));
    if(guards){
     const points=guardIndices(models.kade.guardShells[i]).flatMap(j=>shells[i][j]);
     compare('GuardDetails'+side,points,guardDetails[role+side][frame].flat());
    }
   }
  }
  compare('Crown',crown,guide[role].rim);
  if(fringe?.volume)compare('Tips',tips,guide[role].rim);
  lidCentres(models[role]).forEach((point,i)=>{
   const side=i?'L':'R';
   compare('Lids'+side,project(point),reference[role+'eye'+side].slice(0,2));
  });
  if(role==='kade'&&armFit&&meta.fine){
   // The guide marks the centre of cartilage. Measure the piercing
   // independently using the actual moving mesh, including the bezel.
   const stud=[0,0,0],rest=[0,0,0];
   let count=0;
   for(let i=0;i<meta.vertices;i++){
    const k=start+10*i;
    if(meta.labels[bytes[k+9]]!=='stud'||xyz[i*3]>0)continue;
    count++;
    for(let j=0;j<3;j++){
     rest[j]+=bytes.readInt16LE(k+j*2)/200+(j===1?1600:0);
     stud[j]+=p[3*i+j];
    }
   }
   if(!count)throw Error('Missing left stud');
   compare('Stud',project(V.mul(stud,1/count)),guide.kade.stud);
   compare('Ear',face(V.add(ears.kade,earSeat)),guide.kade.ear);
   // Exact perspective for arbitrary millimetre offsets at this key.
   function camera(q){
    const point=[0,4,8].map(i=>frames[1][i]*q[0]+frames[1][i+1]*q[1]+frames[1][i+2]*q[2]+frames[1][i+3]);
    const depth=V.dot(basis[2],V.sub(runMount(point,a.pos,axes,1),eye));
    return [...project(point).map(x=>depth*x),depth];
   }
   const origin=camera([0,0,0]);
   results.earFit={ear:V.mul(ears.kade,1000),stud:V.mul(rest,1/count),origin,
    axes:V.basis().map(axis=>V.sub(camera(V.mul(axis,.001)),origin))};
  }else compare('Ear',face(ears[role]),guide[role].ear);
  compare('Chin',face(meta.joints['face-152']),guide[role].chin);
  if(role==='rook'){compare('Hand',rim,handGuide);compare('Heel',heel,profiles.heel)}
 }
 return results;
}
// Compare the visible mesh against the neutral file after applying
// only the rigid skull transform. Exclude the soft tissues that the
// performance drives (lid, brow, cheek, chin and lip controls).
function skullDrift(){
 const results={};
 for(const role of ['rook','kade']){
  const {meta,mesh:{p,n},blink,mouth,expression,frames,finish}=models[role];
  const bytes=readFileSync(wardrobe[role]),start=8+bytes.readUInt32LE(4),f=frames[1];
  let count=0,peak=0,hair=0,normalError=0;
  for(let i=0;i<meta.vertices;i++){
   const j=3*i,k=start+10*i;
   if(finish[i]===1){
    hair++;
    normalError=Math.max(normalError,Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1));
   }
   if(meta.labels[bytes[k+9]]!=='head'||blink[i]||mouth[i]||
    expression[j]||expression[j+1]||expression[j+2])continue;
   const x=bytes.readInt16LE(k)*.0001,y=bytes.readInt16LE(k+2)*.0001,z=bytes.readInt16LE(k+4)*.0001;
   if(y<1.55)continue;
   const dx=p[j]-(f[0]*x+f[1]*y+f[2]*z+f[3]);
   const dy=p[j+1]-(f[4]*x+f[5]*y+f[6]*z+f[7]);
   const dz=p[j+2]-(f[8]*x+f[9]*y+f[10]*z+f[11]);
   peak=Math.max(peak,1000*Math.hypot(dx,dy,dz));
   count++;
  }
  const layer=fittedHair(models[role]);
  if(layer){
   const normals=layer.mesh.n;
   for(let j=0;j<normals.length;j+=3){
    normalError=Math.max(normalError,Math.abs(Math.hypot(normals[j],normals[j+1],normals[j+2])-1));
   }
  }
  results[role]={count,peak,hair,normalError,fibres:layer?.mesh.p.length/3};
 }
 return results;
}

// Test the final triangles, including the finger webs. The index pad
// can stay on the key even as two adjacent digits pass through each other.
function handCrossings(){
 const result={};
 for(const role of ['rook','kade']){
  const {meta,mesh:{p,castIndex},xyz}=models[role];
  const bytes=readFileSync(wardrobe[role]),start=8+bytes.readUInt32LE(4);
  const vertices=[],hands=[[],[]],parts=[],arms=[],waist=[],torso=[],upper=[];
  for(let i=0;i<meta.vertices;i++){
   const part=meta.labels[bytes[start+10*i+9]];
   torso[i]=/^(shirt|jacket|body|equipment)$/.test(part);
   if(!torso[i]&&!/^(hand|band|arm|sleeve|pauldron)$/.test(part))continue;
   parts[i]=part;
   vertices[i]=[0,1,2].map(k=>1000*p[i*3+k]);
  }
  for(let i=0;i<castIndex.length;i+=3){
   const a=castIndex[i];
   if(!vertices[a])continue;
   const triangle=[a,castIndex[i+1],castIndex[i+2]];
   if(role==='kade'&&xyz[3*a+1]>1.22&&/^(jacket|equipment|sleeve|pauldron)$/.test(parts[a]))upper.push(triangle);
   if(parts[a]==='hand')hands[+(xyz[3*a]>0)].push(triangle);
   if(!torso[a]&&role==='rook')arms.push(triangle);
   // Test the forearms against the front of the costume below
   // the ribcage. Upper sleeve seams join the jacket intentionally.
   if(triangle.some(i=>vertices[i][1]<1120)&&triangle.some(i=>vertices[i][1]>960))waist.push(triangle);
  }
  hands.forEach((triangles,k)=>{
   const {count,hits}=crossings({vertices,triangles},()=>true);
   result[role+(k?'R':'L')]={count,hits:hits.length};
  });
  const {hits:cloth}=crossings({vertices,triangles:waist},()=>true,
   (a,b)=>torso[a.t[0]]!==torso[b.t[0]]);
  result[role+'L'].torsoCrossings=cloth.length;
  if(role==='kade'){
   const ceramic=t=>parts[t.t[0]]==='pauldron';
   for(const [side,sign] of [['L',-1],['R',1]]){
    const {hits}=crossings({vertices,triangles:upper},t=>sign*xyz[t.t[0]*3]>.055,
     (a,b)=>ceramic(a)!==ceramic(b));
    result['kade'+side].guardCrossings=hits.length;
   }
  }
  if(role==='rook'){
   // The forearm and hand share a split material seam. Treat them
   // as one skin, and test opposite arms and separate garments.
   const layers=parts.map(part=>part==='arm'?'hand':part);
   const {hits}=crossings({vertices,triangles:arms},()=>true,(a,b)=>{
    const i=a.t[0],j=b.t[0];
    return layers[i]!==layers[j]||xyz[3*i]*xyz[3*j]<0;
   });
   result.rookR.bandVertices=parts.filter(x=>x==='band').length;
   result.rookR.armCrossings=hits.length;
  }
 }
 return result;
}
function compare(folder,name,t,reference){
 mkdirSync(folder,{recursive:true});
 const pixels=take(t);
 const png=execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',rasterSize,
  '-i','pipe:0',...(resolveFrame.length?['-vf',resolveFrame[0]]:[]),'-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],{input:pixels,maxBuffer:12e6});
 const result=report(room,models,reference);
 if(armFit){result.hands=handCrossings();result.skull=skullDrift()}
 writeFileSync(join(folder,'render.png'),png);
 copyFileSync(join(source,name+'.png'),join(folder,'reference.png'));
 writeFileSync(join(folder,'marks.json'),JSON.stringify({...result,...(posture?{study:release?'release':'posture',camera:fit.camera}:{}),surfaces:name==='release'?{}:surfaceErrors(name,reference),time:t,keys},null,2));
 copyFileSync('scripts/play/motor-blocking.html.in',join(folder,'index.html'));
 console.log(name,'clearance above counter in mm [cloth, hand]',result.contacts);
 return result;
}
// One private game VM per worker. Only the parent writes comparison
// files or touches the encoder. The rasterizer reuses its framebuffer.
if(workerData?.motorFrame){
 parentPort.on('message',t=>{
  const rgba=Uint8Array.from(take(t));
  parentPort.postMessage(rgba,[rgba.buffer]);
 });
 await new Promise(resolve=>parentPort.once('close',resolve));
 process.exit(0);
}
// Inspect the actual posed hand and prop together, without moving
// the arm. The extra views are never used as the scene camera.
if(shoulder||listener||process.argv.includes('--inspect-grip')){
 if(!armFit)throw Error('Supply the turned cuffs and fitted hand for the inspection');
 const folder=join(out,working?'reaching':shoulder?'shoulder':listener?'rook':'grip');
 mkdirSync(folder,{recursive:true});
 for(const [id,eye] of Object.entries(shoulder?{
  front:[-.13,.04,.54],above:[-.13,.52,.12],thumb:[-.49,.014,.18],edge:rearShoulder
 }:listener?{front:[.54,.135,0],above:[.19,.465,0],
  thumb:[.07,.13,.51],edge:[.47,.013,.21]}:{front:[.45,.11,0],above:[.04,.48,0],
  thumb:[.092,.076,.45],edge:[.41,.013,-.24]})){
  inspection=working?[-eye[0],eye[1],eye[2]]:eye;
  const pixels=take(reachCheck.seconds);
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',rasterSize,
   '-i','pipe:0','-frames:v','1',join(folder,id+'.png')],{input:pixels});
 }
 const sheet=readFileSync('scripts/play/motor-grip.html.in','utf8');
 const [title,caption,...views]=shoulder?[
  working?'Kade’s reaching shoulder':'Kade’s left shoulder',
  working?'This is Kade’s right arm, on the left of the full shot. Check where the guard meets the sleeve as she moves the key.':'Follow the ceramic rim, the padding underneath it and the inner edge of the harness.',
  'Front · Harness','Overhead · Shoulder roll','Outside · Sleeve cap','Rear · Lower edge'
 ]:listener?[
  'Rook’s resting hands','Check the exposed wrist behind the forearm, the wristband and the curl of the fingers.',
  'Front · Folded arms','Overhead · Wristband and fingers','Profile · Thumb and index','Table height · Knuckle contact'
 ]:[
  'Kade’s grip on the ignition key','Look for both fingertips resting on the enamel and the thumb clearing the brass loop.',
  'Front · Wrist and cuff','Overhead · Finger spacing','Profile · Thumb and clasp','Table height · Contact with the enamel'
 ];
 writeFileSync(join(folder,'index.html'),sheet.replaceAll('{title}',title).replace('{caption}',caption)
  .replace(/\{view(\d)\}/g,(_,i)=>views[i]));
 process.exit(0);
}
if(release&&process.argv.includes('--release-check')){
 take(slide.seconds);
 checkReach();
 process.exit(0);
}
const first=compare(out,'opening',0,targets);
const next=compare(join(out,'attention'),'attention',attention.seconds,{...targets,...attention});
for(const id in first.measured){
 if(!Object.hasOwn(attention,id)&&first.measured[id].actual.join()!==next.measured[id].actual.join())
  throw Error(id+' drifted between key poses');
}

// The fourth guide is registered to frame 132 by the projected plate.
compare(join(out,'reach'),'reach',reachCheck.seconds,{...targets,...reachCheck});
const last=compare(join(out,'slide'),'slide',slide.seconds,{...targets,...attention,...slide});
for(const id in first.measured){
 if(!Object.hasOwn(slide,id)&&next.measured[id].actual.join()!==last.measured[id].actual.join())
  throw Error(id+' drifted during the push');
}

if(release)compare(join(out,'release'),'release',releaseGuide.seconds,{...targets,...attention,...releaseGuide});

// Check the raised rim, swivel, loop and enamel against the hand's
// triangles as well as measuring the distance to the flat surface.
function tagCheck(plate,turn,model){
 const vertices=[],triangles=[],hand=[],index=model.mesh.castIndex;
 let high=0;
 for(let j=0;j<plate.length;j+=3){
  const q=runMount(plate.slice(j,j+3),[0,0,0],turn,1000);
  high=Math.max(high,q[1]);vertices.push(q);
 }
 const count=vertices.length;
 // Include every raised facet, even the thin rolled lip of the plate.
 for(let j=0;j<count;j+=3){
  if(Math.max(vertices[j][1],vertices[j+1][1],vertices[j+2][1])>8.8)triangles.push([j,j+1,j+2]);
 }
 for(let j=0;j<index.length;j+=3){
  if(model.palm[index[j]]||model.palm[index[j+1]]||model.palm[index[j+2]])
   hand.push([index[j],index[j+1],index[j+2]]);
 }
 const n=triangles.length,remap=new Map();
 return (p,point)=>{
  vertices.length=count;triangles.length=n;remap.clear();
  const vertex=i=>{
   if(remap.has(i))return remap.get(i);
   const id=vertices.length;
   vertices.push([point(3*i,0),point(3*i,1),point(3*i,2)]);
   remap.set(i,id);
   return id;
  };
  for(const face of hand){
   if(!face.some(i=>p[3*i+1]*1000<=980+high))continue;
   const a=vertex(face[0]);
   if(Math.abs(vertices[a][0])<160&&Math.abs(vertices[a][2])<270)
    triangles.push([a,vertex(face[1]),vertex(face[2])]);
  }
  const test=crossings({vertices,triangles},()=>true,(a,b)=>(a.t[0]<count)!==(b.t[0]<count));
  return test.hits.length;
 };
}

// Sample the actual posed meshes, without rasterizing the entire hall for
// every diagnostic frame. Work in millimetres relative to the moving key.
function checkReach(){
 const cast=run('motorCast'),take=run(`age=>motorPoolParty(p.recruitment,
  {clock:age+4.2,age,speaker:'Kade',line:hearthConcerns.lonner.returnLine})`);
 const {plate,turn,edge}=tagBounds();
 const supports=enamel(plate,turn);
 const sleeve=armFit?sleeveCheck(models.kade,wardrobe.kade):null;
 const hand=armFit?gripCheck(models.kade,wardrobe.kade,plate,turn):null;
 const lining=armFit?liningCheck(models.kade,wardrobe.kade):null;
 const cuff=armFit?cuffCheck(models.kade,wardrobe.kade):null;
 const crossed=armFit?guardCheck(models.kade,wardrobe.kade):null;
 const audit=armFit?['rook','kade'].map(role=>faceAudit(models[role],wardrobe[role])):null;
 const folds=[],measurements=[];
 let auditFit,auditListener,auditElbow;
 const stats=[],intersections=tagCheck(plate,turn,models.kade);
 const firstFrame=release&&process.argv.includes('--release-check')?Math.round(60*slide.seconds):0;
 for(let i=firstFrame;i<=lastFrame;i++){
  const age=i/60,r=take(age);
  pose(r,fit,age);
  cast.handLight(r);
  if(audit){
   models.rook.faceNormals?.();models.kade.faceNormals?.();
   folds.push({age,rook:audit[0](),kade:audit[1]()});
   auditFit??=fitAudit(models.kade,wardrobe.kade);
   auditListener??=listenerAudit(models.rook,wardrobe.rook);
   auditElbow??=elbowCheck(models.kade);
   measurements.push({age,elbow:auditElbow(),armhole:models.kade.armholeCheck(),cuffHit:cuff(),liningHit:lining(),...auditFit(),rook:auditListener()});
  }
  const {contacts,measured}=report(r,models,{...targets,...attention,...slide});
  let pad,hits,grasp,rook=-Infinity,kade=Infinity;
  for(const actor of r.cast.filter(a=>a.restHands)){
   const {mesh:{p},press,handPoints}=models[actor.role],basis=V.basis(actor.yaw);
   const rel=V.sub(actor.pos,r.tag);
   const point=(j,k)=>1000*(rel[k]+p[j]*basis[0][k]+p[j+1]*basis[1][k]+p[j+2]*basis[2][k]);
   for(const j of handPoints){
    const x=point(j,0),y=point(j,1),z=point(j,2);
    if(actor.role==='rook'){
     if(y<42&&x> -100)rook=Math.max(rook,z);
    }else kade=Math.min(kade,z);
   }
   if(actor.role==='kade'){
    hits=intersections(p,point);
    let j=press.pads[0];
    for(const q of press.pads)if(p[q+1]<p[j+1])j=q;
    pad=[point(j,0),point(j,1)-8.8,point(j,2)];
    if(armFit){
     const {index,middle,angle,fingers}=fitGrip(models.kade,V,profiles.press,!!loadedGrip);
     Object.assign(measurements.at(-1),hand(point,fingers[0]));
     const measure=id=>{
      const q=[point(id,0),point(id,1)-8.8,point(id,2)];
      return {point:q,supported:supports(q)};
     };
     grasp={index:measure(index),middle:measure(middle),angle};
     if(release){
      const {eye,basis:axes,fov}=r.camera,scale=height/(2*Math.tan(fov/2));
      const project=j=>{
       const q=V.sub(runMount(p.subarray(j,j+3),actor.pos,basis,1),eye);
       return [width/2+scale*V.dot(q,axes[0])/V.dot(q,axes[2]),height/2-scale*V.dot(q,axes[1])/V.dot(q,axes[2])];
      };
      grasp.tips=fingers.map(group=>project(group.reduce((a,b)=>p[a+1]<p[b+1]?a:b)));
     }
    }
   }
  }
  const {seam,mesh:{p}}=models.kade;
  let wristGap=0,skinGap=0,armDrift=0,reachMarkers;
  if(armFit){
   for(const {joins,mesh,bones,frames} of [models.rook,models.kade]){
    // Measure the final runtime transforms. A plausible silhouette
    // alone cannot establish that the original bones kept their length.
    const point=(f,q)=>[0,4,8].map(i=>V.dot(f.slice(i,i+3),q)+f[i+3]);
    const length=(a,b)=>V.len(V.sub(a,b));
    for(const {side,s,e,w} of bones){
     const arm=side<0?2:8;
     const shoulder=point(frames[arm],s),elbow=point(frames[arm],e),hand=point(frames[arm+2],w);
     // Compare segment origins in fixed room coordinates, not the
     // moving prop or the projected screen. RFArm starts at the elbow.
     if(side>0&&frames===models.kade.frames){
      const a=r.cast.find(a=>a.role==='kade'),axes=V.basis(a.yaw);
      const marker=q=>runMount(q,a.pos,axes,1);
      reachMarkers={contact:Array.from(a.pad),RHand:marker(hand),RFArm:marker(elbow),RUArm:marker(shoulder),
       chest:marker(point(frames[65],[0,1.31,0])),head:marker(point(frames[1],[0,1.57,0]))};
     }
     armDrift=Math.max(armDrift,1000*Math.abs(length(shoulder,elbow)-length(s,e)),
      1000*Math.abs(length(elbow,hand)-length(e,w)));
    }
    if(!joins.length)throw Error('Missing collar or shoulder boundary');
    const v=mesh.p;
    for(let i=0;i<joins.length;i+=2){
     const a=3*joins[i],b=3*joins[i+1];
     skinGap=Math.max(skinGap,1000*Math.hypot(v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2]));
    }
   }
   if(seam.length!==160)throw Error('Missing pairs on Kade’s wrist');
   for(let j=0;j<seam.length;j+=2){
    const a=seam[j],b=seam[j+1];
    wristGap=Math.max(wristGap,1000*Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]));
   }
  }
  const speaker=r.cast.find(a=>a.role==='kade');
  const mouth=armFit?{...speaker.speech,gap:lipGap(models.kade),jaw:speaker.jaw}:null;
  // Record the continuous controls before pixel rounding so tests can
  // detect a one-frame stop or reversal at a new guide.
  const motion=armFit?[...r.cast.find(a=>a.role==='rook').marks.head,...speaker.marks.head,
   ...speaker.marks.arms[1].clavicle,speaker.marks.arms[1].swivel,speaker.marks.arms[1].aim]:null;
  stats.push({age,pad,hits,contacts,rook,edge:edge*1000,kade,plate:measured.plate.actual,...(armFit?{wristGap,skinGap,armDrift,reachMarkers,guardHit:crossed(),sleeveHit:sleeve(),speech:mouth,motion,grasp,thorax:speaker.marks.chest}:{})});
 }
 if(audit)writeFileSync(join(out,'mounts.json'),JSON.stringify(measurements));
 if(audit)writeFileSync(join(out,'folds.json'),JSON.stringify(folds));
 writeFileSync(join(out,'sweep.json'),JSON.stringify(stats));
}
if(process.argv.includes('--sweep'))checkReach();

if(process.argv.includes('--movie')||process.argv.includes('--voice')){
 // Render each sample with the game's rasterizer. The reference images
 // are used only in the viewer. No screen-space image blending.
 const {spawn}=await import('node:child_process'),{once}=await import('node:events');
 const fps=60,n=lastFrame,file=join(out,'turn.mp4');
 const count=Number(process.argv.find(x=>x.startsWith('--workers='))?.split('=')[1]??1);
 if(!Number.isInteger(count)||count<1||count>8)throw Error('Use --workers=1 through --workers=8');
 const ff=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','rawvideo','-pixel_format','rgba',
  '-video_size',rasterSize,'-framerate',String(fps),'-i','pipe:0','-vf',[...resolveFrame,'pad=ceil(iw/2)*2:ceil(ih/2)*2'].join(','),
  '-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'close');
 const pool=[];
 try{
  // Bound the pending frame buffers and emit in order even if
  // independent shots finish in a different order.
  if(count>1)for(let i=0;i<count;i++){
   pool.push(new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:{motorFrame:true}}));
  }
  for(let i=0;i<=n;i+=count){
   const times=Array.from({length:Math.min(count,n+1-i)},(_,k)=>(i+k)/fps);
   const frames=pool.length?await Promise.all(times.map(async(t,k)=>{
    const ready=once(pool[k],'message');
    pool[k].postMessage(t);
    return (await ready)[0];
   })):[take(times[0])];
   for(const rgba of frames)if(!ff.stdin.write(Buffer.from(rgba)))await once(ff.stdin,'drain');
  }
 }finally{
  ff.stdin.end();
  await Promise.all(pool.map(w=>w.terminate()));
 }
 const [code]=await done;
 if(code)throw Error('Video encoder exited with '+code);
 console.log(file,n+1,'frames at',fps,'fps');
 if(process.argv.includes('--voice')){
  const line=run("VoiceBank.clips[VoiceBank.key(hearthConcerns.lonner.returnLine,'Kade')]");
  execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',file,'-i',line,'-map','0:v','-map','1:a',
   '-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',join(out,'voice.mp4')]);
 }
}
