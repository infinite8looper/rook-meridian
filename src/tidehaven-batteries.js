'use strict';

// Osiris's eight occupied hardpoints, transformed through the CMP's fixed parent
// chain. Both unused missile mounts are omitted from the mission loadout.
const tidalCarrierBounds=[[-35.274,-47.814,-194.004],[34.757,53.602,232.574]];
const tidalGunModels=[
 {pivot:[.0184,10.0238,.2688],muzzles:[[.0155,.0722,28.7377]],width:10.38},
 {pivot:[.0310,8.5386,.2987],muzzles:[[-.0023,.0173,24.2831]],width:8.87},
 {pivot:[.0270,5.1477,.0733],muzzles:[[-.0098,-.0035,14.7065]],width:5.32},
 {pivot:[.0568,5.1349,.0345],muzzles:[[-4.4374,.0264,11.1309],[4.3603,.0264,11.1309]],width:6.15}
].map((part,i)=>({...part,name:'Night Ferry O'+(i+1)+' turret',kind:'laser',color:'#95dceb',hitPoints:4800,
 refire:.5,muzzle:1222.199951,lifetime:.9,turnRate:Math.PI/2,range:1222.199951*.9,...retailGunDamage(i===3?40.799999:81.5)}));
const tidalCarrierLayout={bounds:tidalCarrierBounds,mounts:[
 ['o101',1,'O1-01',[-.039,-47.811,-100.292],[0,-1,0],[0,0,-1],170],
 ['o201',2,'O2-01',[.008,26.147,-68.958],[0,1,0],[0,0,-1],145],
 ['o301',3,'O3-01',[.011,-44.562,124.558],[0,-1,0],[0,0,1],165],
 ['o302',3,'O3-02',[.011,27.886,124.336],[0,1,0],[0,0,1],140],
 ['o401',4,'O4-01',[29.835,-7.429,-100.353],[1,0,0],[0,0,-1],360],
 ['o402',4,'O4-02',[-10.098,-33.448,5.154],[0,-1,0],[-1,0,0],80],
 ['o403',4,'O4-03',[10.044,-33.448,5.156],[0,-1,0],[1,0,-.009],80],
 ['o404',4,'O4-04',[-29.843,-7.429,-100.353],[-1,0,0],[0,0,-1],360]
].map(([key,type,label,origin,up,forward,limit])=>({key,type,label,origin,up,forward,yaw:[-limit,limit],turret:true,spec:tidalGunModels[type-1]}))};

// First three cases share an open fork on the rotating ring; the twin case
// puts its pivot between two barrels on a narrower hexagonal neck. All barrel
// stations here are in metres from the moving journal, including the breech.
const ferryBarrelCases=[
 {back:-8.90,sleeve:7.2,neck:19.7,band:26.5,tip:28.82,bore:25.7,radius:2.175,pipe:1.22},
 {back:-7.88,sleeve:6.1,neck:16.7,band:22.7,tip:24.56,bore:22.0,radius:1.925,pipe:1.07},
 {back:-4.58,sleeve:3.7,neck:10.1,band:13.6,tip:14.77,bore:13.2,radius:1.19,pipe:.68},
 {back:-4.47,sleeve:3.3,neck:8.3,band:10.5,tip:11.42,bore:10.0,radius:1.19,pipe:.67}
];
function buildFerryGun(type,part,{mesh,tube,quad,cap},spec){
 const m=mesh(),[px,py,pz]=spec.pivot,w=spec.width,casework=ferryBarrelCases[type-1],twin=type===4;
 const enamel='#526973',edge='#879797',steel='#788887',recess='#394a4b';
 m.materialScale=.14;
 if(part==='stand'){
  if(twin){
   tube(m,[0,-.07,0],[0,1.48,0],7.12,6.35,enamel,6);
   tube(m,[0,1.48,0],[0,2.74,0],6.35,2.66,steel,6);
   tube(m,[0,2.74,0],[0,4.82,0],2.66,2.66,enamel,6);
   tube(m,[px-3.53,py,pz],[px+3.53,py,pz],.48,.48,edge,12);
  }else{
   tube(m,[0,0,0],[0,w*.19,0],w,w*.94,steel,16);
   // Curved, tapering cheeks flank the breech. Each outside wall is divided
   // at the bearing edge, and the central channel stays open down to the ring.
   for(const side of [-1,1]){
    const levels=[
     [.18,.34,.93,.80,.09],[.37,.34,.89,.74,.09],[.52,.34,.79,.23,.09],
     [.79,.20,.64,.21,.06],[1.06,.34,.50,.36,.065],[1.145,.21,.40,.10,.04]
    ];
    const sections=levels.map(([height,inner,outer,span,tip])=>{
     const x0=side*w*inner,x1=side*w*outer,xm=side*w*(outer*.78+inner*.22),y=height*w;
     return [[x0,y,pz-span*w],[xm,y,pz-span*w*.88],[x1,y,pz-tip*w],[x1,y,pz+tip*w],
      [xm,y,pz+span*w*.88],[x0,y,pz+span*w]];
    });
    const center=[side*w*.48,py*.61,pz];
    for(let k=1;k<sections.length;k++){
     const a=sections[k-1],b=sections[k],mid=V.mix(a[0],b[3],.5);
     for(let j=0;j<6;j++){const next=(j+1)%6;
      quad(m,a[j],a[next],b[next],b[j],j===5?recess:k===1?steel:j===2?edge:enamel,0,mid);
     }
    }
    cap(m,sections[0],recess,0,center);cap(m,sections.at(-1),steel,0,center);
    tube(m,[side*w*.345,py,pz],[side*w*.47,py,pz],w*.105,w*.09,steel,12);
   }
  }
  return m;
 }
 const {back,sleeve,neck,band,tip,bore,radius,pipe}=casework;
 for(const [x,y] of spec.muzzles){
  const at=(z,r)=>Array.from({length:12},(_,i)=>{
   const a=i*Math.PI/6;
   return [x+r*Math.cos(a),y+r*.872*Math.sin(a),z];
  });
  const shoulder=neck+(tip-neck)*.041,lip=band+(tip-neck)*.05;
  const stations=[[back,radius*.92],[back+.18,radius],[sleeve-.12,radius],[sleeve,radius*.94],[sleeve,pipe],
   [neck,pipe],[shoulder,radius*.805],[band,radius*.805],[lip,pipe],[tip,pipe],[tip,pipe*.69],[bore,pipe*.12]];
  const rings=stations.map(([z,r])=>at(z,r));
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j],inside=[x,y,(stations[j-1][0]+stations[j][0])/2];
   for(let k=0;k<12;k++){const n=(k+1)%12;
    const color=j===5?enamel:j===10?edge:j===11?recess:j===7?(k%3?steel:enamel):j===2?(k%3?enamel:steel):edge;
    quad(m,a[k],a[n],b[n],b[k],color,0,j===10?[x,y,tip-1]:j===11?V.add(a[k],V.sub(a[k],inside)):inside);
   }
  }
  cap(m,rings[0],recess,0,[x,y,back+1]);cap(m,rings.at(-1),'#1e2c2c',0,[x,y,back]);
 }
 return m;
}
function buildTidalGun(type,part,helpers,spec=type>4?soundingGunModels[type-5]:tidalGunModels[type-1]){
 if(type<=4)return buildFerryGun(type,part,helpers,spec);
 const {mesh,tube,box}=helpers;
 const result=mesh(),w=spec.width;
 const paint='#577276',steel='#869d9d',dark='#344346';
 if(part==='stand'){
  tube(result,[0,0,0],[0,w*.2,0],w,w,steel,12);
  tube(result,[0,w*.2,0],[0,w*.65,0],w*.93,w*.76,paint,12);
  const [x,y,z]=spec.pivot;
  for(const side of [-1,1])box(result,[x+side*w*.45,y*.65,z*.55],[w*.3,y*.95,Math.abs(z)+w*.6],paint);
 }else{
  box(result,[0,0,-w*.15],[w*1.20,w*.40,w*.83],dark);
  for(const [x,y,z] of spec.muzzles){
   tube(result,[x,y,-w*.6],[x,y,z*.32],w*.19,w*.15,steel,8);
   tube(result,[x,y,z*.32],[x,y,z],w*.125,w*.085,dark,8);
   tube(result,[x,y,z*.92],[x,y,z],w*.13,w*.13,steel,8);
  }
 }
 return result;
}
// The donor socket fixes the bearing. The rebuilt hull under it has different
// ribs, so bolt a stationary collar into that surface beneath the turning yoke.
const tidalBeds=new WeakMap();
function tidalFoundation(e,mount){
 const custom=cedarGunLayout(e).foundation;if(custom)return custom(e,mount);
 const hull=vesselHullMesh(e);
 let beds=tidalBeds.get(hull);if(!beds){beds=new Map();tidalBeds.set(hull,beds)}
 if(beds.has(mount))return beds.get(mount);
 const tree=contactTree(hull),bounds=cedarGunLayout(e).bounds,unit=(tree.hi[2]-tree.lo[2])/(bounds[1][2]-bounds[0][2]);
 const flip=a=>[a[0],a[1],-a[2]],basis=cedarSeatBasis(flip(mount.up),flip(mount.forward));
 const surface=cedarHullSeat(e.model,bounds,mount,hull).surface;
 const w=mount.spec.width*1.025,heights=[],reach=tree.radius*2;
 function panelHeight(radius,angle){
  const point=mountToWorld([radius*Math.cos(angle),0,radius*Math.sin(angle)],surface,basis,unit);
  const hit=meshContact(hull,V.add(point,V.mul(basis[1],reach)),V.mul(basis[1],-1),2*reach);
  return hit?(reach-hit.distance)/unit:0;
 }
 for(let i=0;i<48;i++)heights.push(panelHeight(w,i*Math.PI/24));
 let rise=Math.max(0,...heights)+.15;
 if(mount.prow){
  // These long yokes pivot behind their sockets. On the rebuilt bow their
  // moving journals can extend beyond the stationary footprint onto a rib.
  const [x,y,z]=mount.spec.pivot,lever=Math.hypot(x,z);
  for(const radius of [0,lever*.5,lever,lever+w*.25])for(let i=0;i<24;i++){
   rise=Math.max(rise,panelHeight(radius,i*Math.PI/12)-y+w*.24);
  }
 }
 const anchor=V.add(surface,V.mul(basis[1],rise*unit)),bed={basis,anchor,unit};
 bed.model=Landmarks.tidalFoundation(w,heights.map(h=>h-rise));
 beds.set(mount,bed);return bed;
}
function buildTidalFoundation(w,heights,{mesh,tri}){
 const bed=mesh(),point=(i,y)=>{const a=i*Math.PI*2/heights.length;return [w*Math.cos(a),y,w*Math.sin(a)]};
 for(let i=0;i<heights.length;i++){
  const j=(i+1)%heights.length,a=point(i,.02),b=point(j,.02),c=point(i,heights[i]-.45),d=point(j,heights[j]-.45);
  tri(bed,a,b,d,'#53686a',0,[0,-.2,0]);tri(bed,a,d,c,'#53686a',0,[0,-.2,0]);
  tri(bed,[0,.02,0],b,a,'#819293');
 }
 return bed;
}
function tidalGunPose(e,mount){
 const seat=tidalFoundation(e,mount),frame=V.basis(e.yaw,e.pitch,e.roll),base=seat.basis.map(a=>worldWeaponAxis(a,frame));
 const size=e.scale*seat.unit,anchor=mountToWorld(seat.anchor,e.pos,frame,e.scale),state=e.cedarGunStates?.[mount.key],yaw=state?.yaw||0,pitch=state?.pitch||0;
 const traverse=V.add(V.mul(base[0],Math.sin(yaw)),V.mul(base[2],Math.cos(yaw))),yoke=equipmentAimBasis(traverse,base);
 const axis=V.add(V.mul(traverse,Math.cos(pitch)),V.mul(base[1],Math.sin(pitch))),basis=[yoke[0],V.unit(V.cross(axis,yoke[0])),axis];
 const center=mountToWorld(mount.spec.pivot,anchor,yoke,size),muzzles=mount.spec.muzzles.map(at=>mountToWorld(at,center,basis,size));
 return {base,anchor,yoke,center,basis,axis,size,muzzles,muzzle:muzzles[0],foot:anchor};
}
function visitTidalGuns(e,r,cut=null){
 if(cut?.fraction===1)return;
 for(const m of cedarBatteryMounts(e)){
  const pose=tidalGunPose(e,m);r.fitting?.(m);
  r.mesh((e.recoveryFerry?'recovery ferry foundation ':'tidal foundation ')+m.key,()=>tidalFoundation(e,m).model,pose.anchor,pose.size,pose.base,0,'#ffffff',null,0,cut);
  for(const [part,pos,basis] of [['stand',pose.anchor,pose.yoke],['barrel',pose.center,pose.basis]]){
   r.mesh('tidal O'+(m.spec.meshId||m.type)+' '+part,()=>Landmarks.tidalGun(m.type,part,m.spec),pos,pose.size,basis,0,'#ffffff',null,0,cut);
  }
  if(e.cedarGunStates?.[m.key]?.flash>0)for(const tip of pose.muzzles){
   if(!cut||V.dot(V.sub(tip,cut.origin),cut.axis)>=0)r.glow?.(tip,m.spec.color,2);
  }
 }
 r.fitting?.(null);
}
function tidalGunTick(state,dt,pursuit){
 if(pursuit){
  if(state.burst==null){state.burst=3*(.6+.8*Math.random());state.rest=1.5*(.6+.8*Math.random());state.phase=0}
  state.phase+=dt;if(state.phase>state.burst)state.phase=-state.rest;
  return state.phase>=0;
 }
 // Story battleship -> story cruiser -> story_gun_cruiser_a. Each automatic
 // turret has its own jittered shot, burst and rest clocks.
 if(state.period==null){
  state.period=.3*(.75+.5*Math.random());state.phase=state.period*(Math.random()-1);
  state.burst=5*(.8+.4*Math.random());state.rest=.8+.4*Math.random();
 }
 return companyFireTick(state,false,dt);
}
function fitTidalGuns(carrier,run){
 carrier.tidalGuns=true;carrier.faction='The Order';carrier.vesselClass='Vigil carrier';
 carrier.cedarGunScan=run.gunScan||0;
 carrier.cedarGunStates=run.gunStates??={};carrier.fittingHealth=run.gunCondition??={};
 if(!run.carrierRounds)return;
 bolts=bolts.filter(b=>!b.tidalGun);
 for(const shot of run.carrierRounds){
  const target=expeditionShip(shot.victimRole||'pursuit');
  const spec=tidalCarrierLayout.mounts.find(m=>m.key===shot.mount)?.spec;
  if(spec)bolts.push({...shot,pos:shot.pos.slice(),vel:shot.vel.slice(),source:carrier.id,victim:target?.id,gunSpec:spec});
 }
 delete run.carrierRounds;
}
function saveTidalRounds(run,includePursuit=true){
 const carrier=laneRoutePort(ferryName);
 if(carrier?.tidalGuns)run.gunScan=carrier.cedarGunScan;
 const copy=b=>{const {source,victim,gunSpec,warhead,...shot}=b;return {...shot,pos:shot.pos.slice(),vel:shot.vel.slice()}};
 run.carrierRounds=bolts.filter(b=>b.tidalGun&&b.age<b.ttl).map(copy);
 if(includePursuit)run.pursuitRounds=bolts.filter(b=>b.tidalPursuitGun&&b.age<b.ttl).map(copy);
}
