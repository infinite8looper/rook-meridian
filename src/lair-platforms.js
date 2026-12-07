'use strict';

// All twelve St02 platforms use the same physical solar and full-circle HpTurret.
// The six above and below the lair carry a smaller twin-barrel gun on that seat.
const plasmaPlatformFrames=[];
function plasmaPlatformBasis(e){
 const i=e.shellPlatformIndex;
 return plasmaPlatformFrames[i]??=riftRockBasis(shellPlatforms[i].slice(3));
}
function plasmaPlatformGun(e){return e.shellPlatformIndex<6?sphereTowerGuns.wall:sphereTowerGuns.polar}
function buildPlasmaPlatforms(s){
 const watch=s.plasmaWatch;
 for(const [i,site] of shellPlatforms.entries()){
  const role='shellPlatform'+i,old=s.ships[role];
  // Previous visits stored a destructible 650-point platform. Preserve a lost
  // battery as lost, and transfer wear on a surviving one to its actual case.
  if(old&&!watch.surveyedPlatforms){
   if(Number.isFinite(old.health))old.fittingHealth={t0:clamp(old.health/650,0,1)*50580*.15};
  }
  const e=rescueActor(role,'Choir shell battery '+(i+1),0,plasmaPoint(...site.slice(0,3)),1e35,true,{
   plasmaBattery:true,shellPlatformIndex:i,spherePart:'outerBattery',structure:true,blockadeFoe:true,
   faction:'Nomads',shield:0,r:i<6?85:51,scale:1,gunIndex:(i<6?sphereTowerGuns.wall:sphereTowerGuns.polar).index
  });
  if(e){e.health=e.maxHealth=1e35;e.shield=0}
 }
 watch.surveyedPlatforms=true;
}
function plasmaPlatformFireControl(spec){
 const burst=.8+.4*Math.random(),rest=2*(.8+.4*Math.random());
 return {range:spec.range*1.1*(.7+.6*Math.random()),scan:Math.random(),slots:[
  {burst,rest,period:0,phase:0,cooldown:0,sinceShot:1}
 ]};
}
// Common's slot-level veto looks down bore zero, 20–2,000 m forward, and
// considers ships and installations in front of the assigned target.
function plasmaPlatformLineBlocked(pose,target){
 const distance=Math.min(2000,dist(pose.muzzle,target.pos))-20;
 if(distance<=0)return false;
 const near=V.add(pose.muzzle,V.mul(pose.axis,20)),far=V.add(near,V.mul(pose.axis,distance));
 if(target!==flight&&pilotShotContact(near,far))return true;
 for(const q of world){
  if(q.dead||q.docked||q===target||!(q.structure||isFlightVessel(q)||q.kind==='lairHull'||q.cellCarrier))continue;
  const radius=q.r||10;
  if(raySphere(near,pose.axis,q.pos,radius)==null||dist(near,q.pos)>distance+radius)continue;
  if(weaponRayContact(near,pose.axis,q,distance))return true;
 }
 return false;
}
function plasmaMuzzleClear(e,muzzle,point){
 const travel=V.sub(point,muzzle);
 return !orientedMeshContact(sphereGeometry(e),e.pos,plasmaPlatformBasis(e),1,muzzle,V.unit(travel),V.len(travel));
}
function plasmaTwinPose(e,anchor,b,age){
 const axis=e.batteries?.[0]||b[2],aim=equipmentAimBasis(axis,b);
 const flat=V.sub(axis,V.mul(b[1],V.dot(axis,b[1])));
 const yaw=V.len(flat)>1e-7?equipmentAimBasis(V.unit(flat),b):b;
 // Root HpConnect, elevation joint, sliding barrel joint, then both HpFire
 // points. Local right and forward are reversed from the authored mesh axes.
 const pivot=mountToWorld([4.17447,4.11283,-.02609],anchor,yaw,1);
 const breech=mountToWorld([.0663,.0043,4.2267-2.7121*Math.max(0,1-age/.17)],pivot,aim,1);
 const muzzles=[[.24982,.00405,5.26161],[-8.78007,-.06302,5.26161]].map(p=>mountToWorld(p,breech,aim,1));
 return {anchor,b:yaw,axis,aim,pivot,breech,age,size:1,seatSize:1,muzzle:muzzles[0],muzzles,
  socketMesh:Landmarks.plasmaTwinSocket,emitterMesh:Landmarks.plasmaTwinEmitter};
}
function buildPlasmaTwinPart(part,{mesh,tube,box}){
 const m=mesh(),armor='#535975',rib='#747f93';
 if(part==='seat'){
  tube(m,[0,0,0],[0,1,0],2.88,2.65,armor,16);
  tube(m,[0,2.9,-8.62],[0,2.9,5.6],2.4,2.8,armor,16);
  tube(m,[0,2.9,0],[0,8.38,0],2.8,1.65,rib,16);
  for(const x of [-2,2])tube(m,[x,2.5,-6],[x,6.2,-.8],.78,.83,armor,10);
 }else if(part==='carriage'){
  box(m,[-4.20,0,0],[13.9,3.25,6.8],armor);
  for(const x of [.35,-8.7])tube(m,[x,0,-4.35],[x,0,4.95],1.57,1.28,rib,16);
 }else{
  for(const x of [.24982,-8.78007]){
   tube(m,[x,0,0],[x,0,.45],1.3,1.15,rib,12);
   tube(m,[x,0,.12],[x,0,4.72],.9,.63,armor,12);
   tube(m,[x,0,4.72],[x,0,5.26161],.67,.54,'#84cadc',12,.42);
  }
 }
 return m;
}
