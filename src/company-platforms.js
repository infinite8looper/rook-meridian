'use strict';

// The seven BMM small_wplatform installations in Bw08, in chart order.
const companyPlatformHeadings=[-45,-10,-105,-155,55,0,0];
const companyLaser={name:'Company platform cannon Mk III',kind:'laser',color:'#efae7c',muzzle:1222.199951,
 lifetime:.9,range:1222.199951*.9,refire:.5,turnRate:Math.PI/2,hitPoints:23076,...retailGunDamage(263.5)};
const companyMissile={name:'Company platform missile launcher Mk III',kind:'missile',color:'#f7c18e',muzzle:66.699997,
 lifetime:9.375,motorBurn:1.875,motorAccel:71.111099,seekerRange:1500,seekerFov:35,track:3.11071,fuse:2,blast:8,
 range:1500,refire:1,turnRate:Math.PI/2,hitPoints:750,warheadEnergy:0,...retailGunDamage(373.5)};

// Positions and neutral axes of the equipped hardpoints on the original 3DB.
// The equipment CMP has one elevation joint (0–90 degrees) and one HpFire01.
const companyMounts=[
 ['LaserLeft01',[-9.8866,1.9115,-.3911],[-.3492,.6848,-.6396],[-.3363,-.7287,-.5965]],
 ['LaserLeft02',[-16.0993,1.9065,3.0194],[-.3492,.6848,-.6396],[-.3363,-.7287,-.5965]],
 ['LaserLeft03',[-16.0804,-2.1432,3.1187],[-.3492,-.6848,-.6396],[-.3363,.7287,-.5965]],
 ['LaserLeft04',[-9.8866,-2.1759,-.3911],[-.3492,-.6848,-.6396],[-.3363,.7287,-.5965]],
 ['LaserRight01',[16.1119,1.8821,3.1232],[.3237,.6848,-.6529],[.2957,-.7287,-.6177]],
 ['LaserRight02',[9.9283,1.9392,-.3808],[.3237,.6848,-.6529],[.2957,-.7287,-.6177]],
 ['LaserRight03',[9.9283,-2.2037,-.3808],[.3237,-.6848,-.6529],[.2957,.7287,-.6177]],
 ['LaserRight04',[16.1119,-2.1466,3.1232],[.3237,-.6848,-.6529],[.2957,.7287,-.6177]],
 ['Missle03',[-4.8772,1.7809,-2.6203],[-.1156,.6848,-.7195],[-.1179,-.7287,-.6746]],
 ['Missle06',[2.2458,-4.9144,-1.109],[.1561,-.6848,-.7118],[.1375,.7287,-.6709]]
].map(([hp,point,up,forward],i)=>({key:'Hp'+hp,label:i<8?(i<4?'Port cannon ':'Starboard cannon ')+(i%4+1):
 (i===8?'Port missile mount 03':'Keel missile mount 06'),point,base:lookAt([0,0,0],forward,1,up).basis,
 spec:i<8?companyLaser:companyMissile,launcher:i>=8,turret:true}));
const companyLights=[[6.38,6.16,.64],[-6.4,6.21,.65],[-6.4,-6.22,.65],[6.38,-6.21,.65],
 [19.70,2.07,5.24],[-19.63,2.09,5.24],[-19.63,-2.10,5.24],[19.7,-2.10,5.24]];

function buildCompanyPlatform({mesh,tube,box,join,cap},post=0){
 const skin=mesh(),steel=post===1?'#69757d':post===2?'#667178':'#646b70',dark='#363d42',rim='#959792',stripe=post?'#7793a4':'#b88842';
 // Angular cast wings and an octagonal centre section within the donor envelope.
 // Each hardpoint has its own flat mounting plate on the receiving face.
 for(const sign of [-1,1]){
  const section=(x,front,back,height)=>[[sign*x,0,front],[sign*x,height,front+2],[sign*x,height,back-1],
   [sign*x,0,back],[sign*x,-height,back-1],[sign*x,-height,front+2]];
  const ribs=[section(4,-3.8,4.9,2.7),section(10,-2.1,5.6,2.1),section(16,1.35,6.39,2.05),section(20,3.9,6.1,1.8)];
  for(let i=1;i<ribs.length;i++)join(skin,ribs[i-1],ribs[i],i===2?dark:steel);
  cap(skin,ribs.at(-1),rim,0,[0,0,0]);
  box(skin,[sign*13,2.13,4.8],[5,.12,.32],stripe);
  box(skin,[sign*13,-2.13,4.8],[5,.12,.32],stripe);
 }
 box(skin,[0,0,2.2],[11.5,1.2,2.4],steel);
 tube(skin,[0,0,-6.39],[0,0,2.2],.42,2.15,dark,8);
 tube(skin,[0,-4.65,2.45],[0,4.65,2.45],3.80,3.80,steel,8);
 for(const sign of [-1,1]){
  tube(skin,[0,sign*4.65,2.45],[0,sign*6.1,2.45],3.80,3.10,dark,8);
  tube(skin,[0,sign*6.1,2.45],[0,sign*7.45,2.45],3.10,1.90,rim,8);
  for(const x of [-6.4,6.4])tube(skin,[x*.55,sign*4.1,1.3],[x,sign*6.05,.65],.55,.3,steel,8);
 }
 for(const m of companyMounts){
  const n=m.base[1];
  tube(skin,V.sub(m.point,V.mul(n,1.45)),m.point,1.05,.46,rim,12);
 }
 for(const [i,lamp] of companyLights.entries())box(skin,lamp,[.25,.19,.31],i<4?'#e7b24c':'#ce5543',.33);
 if(post)for(const sign of [-1,1]){
  const deck=sign*7.45,z=2.45;
  tube(skin,[0,deck,z],[0,deck+sign*.08,z],1.48,1.43,'#59666a',24);
  tube(skin,[0,deck+sign*.08,z],[0,deck+sign*.11,z],1.27,1.27,'#7f8988',24);
  for(let j=0;j<8;j++){
   const angle=j*Math.PI/4,x=1.36*Math.sin(angle),bz=z+1.36*Math.cos(angle);
   tube(skin,[x,deck+sign*.08,bz],[x,deck+sign*.15,bz],.088,.075,rim,6);
  }
  // Serial bars face the clear end of the central access cover, away from the guns.
  for(let j=0;j<post;j++)box(skin,[(j-.5*(post-1))*.36,deck+sign*.122,z],[.18,.015,1.45],'#dbd1af');
 }
 return skin;
}
const companyBore=[.01129251,-.00122099,.15019058],companyMaxPitch=1.57077992;
function buildCompanyTurret({mesh,tube,box}){
 const foot=mesh(),head=mesh();
 tube(foot,[0,0,0],[0,.20,0],.28,.20,'#4a4d50',12);
 box(head,[0,0,-.05],[.31,.15,.22],'#767b7c');
 tube(head,[companyBore[0],companyBore[1],.04],companyBore,.085,.066,'#9d9b90',10);
 return {foot,head};
}
function companyPlatformFit(i,saved,custody=false){
 const maxHealth=1600*(custody?2.192448:6.580067)/10;
 return {...saved,companyPlatform:i+1,yardBattery:true,structure:true,vesselClass:custody?'Police weapons platform':'Corporate weapons platform',model:0,r:22,scale:1,
  platformGunRange:saved?.platformGunRange??companyLaser.range*1.1*(.7+.6*Math.random()),
  pilotLevel:custody?6:[11,10,11,10,10,11,11][i],yaw:(custody?-30:companyPlatformHeadings[i])*Math.PI/180,
  health:clamp(saved?.health??maxHealth,0,maxHealth),maxHealth,shield:0,maxShield:0,shieldType:'Armored platform',cargo:{},gunIndex:reliefGunIndex(true)};
}
function companyPlatformMounts(e,launchers,all){
 return fittedPlatformMounts(e).filter(m=>m.launcher===launchers&&(all||e.fittingHealth?.[m.key]!==0));
}
function fittedPlatformMounts(e){return e.newgatePost?newgateMounts:companyMounts}
function companyGunPose(e,m){
 const rot=V.basis(e.yaw,e.pitch,e.roll),base=m.base.map(a=>worldWeaponAxis(a,rot));
 const anchor=mountToWorld(m.point,e.pos,rot,1),center=V.add(anchor,V.mul(base[1],.2815));
 const state=e.platformTurrets?.[m.key],yaw=state?.yaw||0,pitch=state?.pitch||0;
 const flat=V.add(V.mul(base[2],Math.cos(yaw)),V.mul(base[0],Math.sin(yaw))),right=V.unit(V.cross(base[1],flat));
 const axis=V.add(V.mul(flat,Math.cos(pitch)),V.mul(base[1],Math.sin(pitch))),basis=[right,V.unit(V.cross(axis,right)),axis];
 const muzzle=mountToWorld(companyBore,center,basis,1);
 return {anchor,center,pos:center,base,basis,axis,muzzle};
}
function visitCompanyPlatform(e,r,t=worldClock){
 const axes=V.basis(e.yaw,e.pitch,e.roll),turret=Landmarks.companyTurret();
 const serial=e.newgatePost?e.companyPlatform:0;
 r.mesh(serial?'custody-platform-'+serial:'company-platform',()=>Landmarks.companyPlatform(serial),e.pos,1,axes,17);
 for(const m of fittedPlatformMounts(e)){
  if(e.fittingHealth?.[m.key]===0)continue;
  const pose=companyGunPose(e,m);
  r.fitting?.(m);
  r.mesh('company turret foot',()=>turret.foot,pose.anchor,1,pose.base,17);
  r.mesh('company turret head',()=>turret.head,pose.center,1,pose.basis,17);
  if(e.platformTurrets?.[m.key]?.flash>0)r.glow?.(pose.muzzle,m.spec.color,.62);
 }
 r.fitting?.(null);
 if(r.glow&&t%2<.7)companyLights.forEach((lamp,i)=>r.glow(mountToWorld(lamp,e.pos,axes,1),i<4?'#ecc575':'#de6555',i<4?.5:.3));
}
function companyPlatformContact(e,against){
 let best=null,mount=null;
 visitCompanyPlatform(e,{fitting(m){mount=m},mesh(key,build,pos,size,axes){
  const hit=against(build(),pos,axes,size);
  if(hit&&(!best||hit.distance<best.distance))best=mount?{...hit,mount}:hit;
 }});
 return best;
}
function companyPlatformVisible(e,pose,point){
 const offset=V.sub(point,pose.muzzle),distance=V.len(offset);
 return !orientedMeshContact(Landmarks.companyPlatform(e.newgatePost?e.companyPlatform:0),e.pos,V.basis(e.yaw,e.pitch,e.roll),1,pose.muzzle,V.mul(offset,1/distance),distance);
}
function fireCompanyMount(e,m,state,pose,target,direction){
 const spec=m.spec,common={who:'enemy',source:e.id,platformSource:e.newgatePost||e.verdantBattery,mount:m.key,damage:spec.damage,
  shieldDamage:spec.shieldDamage,ttl:spec.lifetime,col:spec.color,weaponKind:m.launcher?'explosive':spec.kind};
 if(m.launcher){
  const {vel,...motion}=missileFlight(spec,direction,null);
  launchBolt(pose.muzzle,vel,{...common,...motion,warhead:spec,track:spec.track,missileModel:true,
   victim:target===flight?null:target.id,platformPrey:target===flight?'pilot':combatAttackerId(target)});
 }else launchBolt(pose.muzzle,V.mul(direction,spec.muzzle),{...common,gunSpec:spec});
 soundAt(m.launcher?'missile':'laser',pose.muzzle,{kind:spec.kind});
 state.reload=spec.refire;state.flash=.09;
}
function companyTiming(e,m){
 if(e.newgatePost){
  const period=m.launcher?10*(.75+.5*Math.random()):0;
  return {yaw:0,pitch:0,reload:0,period,phase:period*(Math.random()-1),burst:.8+.4*Math.random(),rest:1.6+.8*Math.random()};
 }
 const period=m.launcher?(e.pilotLevel===10?20:15)*(.75+.5*Math.random()):.2*(.75+.5*Math.random());
 return {yaw:0,pitch:0,reload:0,period,phase:period*(Math.random()-1),burst:.5+Math.random(),rest:1+2*Math.random()};
}
function companyFireTick(state,launcher,dt){
 const before=state.phase,next=before+dt;
 // The controller records the opportunity before ending a burst. Ordinary
 // fire control then checks the updated phase, including a newly started rest.
 state.fireTick=launcher||!(state.period>0)||before%state.period>next%state.period;
 state.phase=!launcher&&next>state.burst?-state.rest:next;
 return state.phase>=0&&state.fireTick;
}
function companyTargetKey(target){return target===flight?'pilot':combatAttackerId(target)}
function companyAimPoint(e,target,lead,angle=(e.newgatePost?2:e.pilotLevel===10?5:4)*Math.PI/180,origin=e.pos,playerPower=1.1,npcPower=6){
 const speedSq=V.dot(target.vel||[0,0,0],target.vel||[0,0,0]);
 if(target===flight&&speedSq<10)return lead;
 const spread=Math.random()**(target===flight?playerPower:npcPower)*angle;
 if(spread<=.01)return lead;
 const dir=V.sub(lead,origin),bearing=Math.random()*2*Math.PI;
 const frame=lookAt(origin,lead).basis,off=V.add(V.mul(frame[0],Math.cos(bearing)),V.mul(frame[1],Math.sin(bearing)));
 return V.add(lead,V.mul(off,V.len(dir)*Math.tan(spread)));
}
function updateCompanyPlatform(e,dt){
 const states=e.platformTurrets??={},gunRange=e.platformGunRange;
 const targetRange=Math.max(gunRange*1.2,1000)+22;
 e.platformScan=(e.platformScan||0)+dt;
 const scan=e.platformScan>1;if(scan)e.platformScan%=1;
 const hostileAt=e.newgatePost?-60:-65;
 const targets=world.filter(q=>isFlightVessel(q)&&q.faction&&factionAccord(e.faction,q.faction)<=hostileAt&&dist(e.pos,q.pos)<targetRange);
 if(isHostile(e)&&dist(e.pos,flight.pos)<targetRange)targets.push(flight);
 for(const m of fittedPlatformMounts(e)){
  if(e.fittingHealth?.[m.key]===0)continue;
  const state=states[m.key]??=companyTiming(e,m),tick=companyFireTick(state,m.launcher,dt);
  state.reload=Math.max(0,state.reload-dt);state.flash=Math.max(0,(state.flash||0)-dt);
  if(!targets.length){if(scan)delete state.autoTarget;continue}
  const start=companyGunPose(e,m),spec=m.spec;
  let target=null,lead=null,distance=Infinity;
  if(scan)delete state.autoTarget;
  const active=m.launcher?nearest(targets,e.pos):null;
  for(const contact of targets){
   if(!scan&&contact!==active&&state.autoTarget!==companyTargetKey(contact))continue;
   const range=dist(contact.pos,start.center);
   if(range>=distance||range>=targetRange)continue;
   const point=m.launcher?contact.pos:intercept(contact,spec.muzzle,start.center);
   if(!point||V.dot(V.sub(point,start.center),start.base[1])<0||!companyPlatformVisible(e,start,point))continue;
   distance=range;target=contact;lead=point;
  }
  if(!target)continue;
  if(scan&&distance<gunRange*1.2)state.autoTarget=companyTargetKey(target);
  const local=localWeaponAxis(V.unit(V.sub(lead,start.center)),start.base);
  const dy=normAngle(Math.atan2(local[0],local[2])-state.yaw),dp=Math.min(companyMaxPitch,Math.asin(clamp(local[1],0,1)))-state.pitch,step=spec.turnRate*dt;
  state.yaw=normAngle(state.yaw+clamp(dy,-step,step));state.pitch+=clamp(dp,-step,step);
  if(!tick||state.reload>1e-9)continue;
  const pose=companyGunPose(e,m),direction=V.unit(V.sub(lead,pose.muzzle)),cos=V.dot(direction,pose.axis);
  // Both AI paths share the same seeker phase. A gun's own target has
  // a three-degree pointing test. An engaged missile target also has
  // its pilot's twenty-degree, 1000 m launch window.
  const range=dist(pose.muzzle,target.pos);
  const autoFire=state.autoTarget===companyTargetKey(target)&&range<gunRange&&cos>Math.cos(Math.PI/60);
  const seekerFire=target===active&&range<1000&&cos>Math.cos(Math.PI/9);
  if(!(autoFire||seekerFire))continue;
  const point=seekerFire?lead:companyAimPoint(e,target,lead),course=V.unit(V.sub(point,pose.muzzle));
  if(V.dot(course,pose.axis)<=Math.cos(40*Math.PI/180)||!companyPlatformVisible(e,pose,point))continue;
  fireCompanyMount(e,m,state,pose,target,course);
  if(m.launcher)state.phase=-state.period;
 }
}

function saveCompanyPlatforms(){
 const custodian=chartedNewgate()&&p.newgatePostSurvey;
 if(!custodian&&(p.system!=='Tau-23'||!p.verdantSurvey))return;
 const ledger=custodian?(p.newgatePolice??={}):(p.verdantBatteries??={});
 for(const e of world){
  if(!e.companyPlatform||e.dead)continue;
  const key=e.newgatePost||e.verdantBattery;
  if(!e.platformTurrets&&!e.scanned&&!e.fittingHealth&&!ledger[key])continue;
  ledger[key]={health:e.health,damageId:e.damageId,damageContributors:e.damageContributors,aggressed:e.aggressed,
   retaliating:e.retaliating,platformGunRange:e.platformGunRange,platformScan:e.platformScan,fittingHealth:e.fittingHealth,platformTurrets:e.platformTurrets,scanned:e.scanned,scanReport:e.scanReport,trackedGun:e.trackedGun};
 }
 p.companyRounds=bolts.filter(b=>b.platformSource&&b.age<b.ttl).map(b=>{
  const {gunSpec,warhead,victim,source,decoy,...round}=b;
  return {...round,lostDecoy:!!decoy};
 });
 if(p.companyRounds.length)p.companyRoundSystem=p.system;
 else {delete p.companyRounds;delete p.companyRoundSystem}
}
function restoreCompanyRounds(restore,arrival){
 const saved=p.companyRounds;if(!saved)return;
 const system=p.companyRoundSystem||'Tau-23';delete p.companyRounds;delete p.companyRoundSystem;
 if(!restore||arrival||p.system!==system||!(p.system==='Tau-23'&&p.verdantSurvey||chartedNewgate()&&p.newgatePostSurvey))return;
 for(const record of saved){
  const mounts=system==='Manchester'?newgateMounts:companyMounts;
  const mount=mounts.find(m=>m.key===record.mount);if(!mount)continue;
  const {lostDecoy,...round}=record;
  const owner=world.find(e=>(e.newgatePost||e.verdantBattery)===round.platformSource);
  if(mount.launcher){
   const prey=round.platformPrey==='pilot'?flight:world.find(e=>!e.dead&&mineOwnerIdentity(e)===round.platformPrey);
   Object.assign(round,{warhead:mount.spec,victim:prey===flight?null:prey?.id,track:prey&&!lostDecoy?round.track:0});
  }else round.gunSpec=mount.spec;
  bolts.push({...round,source:owner?.id});
 }
}
