'use strict';

const margravineFix=[58535,0,-59781],margravineScreen=[59001,-28,-59087];
const margravineEscortSlots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26]];
function buildMargravineScreen(){
 const flag=surveyFormation(margravineFix,[.454300,-.005100,.890800,-.005600],(x,y,z)=>[x,y,z]);
 const state=expeditionState(),saved=state.ships.flag,run=state.margravineRun;
 fitGunDeck(expeditionActor('flag','IDS Margravine',36,margravineFix.slice(),1050,true,{capital:true,escapeBattery:true,blockadeFoe:true,scale:25,r:60,gunIndex:reliefGunIndex(),yaw:flag.yaw,pitch:flag.pitch}),saved,run?.breachedAt==null);
 const arrival=run?.secondWing;
 const wing=surveyFormation(arrival||margravineScreen,arrival?[.998859,.046037,.003736,-.012130]:[-.248600,.016100,.965900,.070800],(x,y,z)=>[x,y,z]);
 for(const [i,slot] of margravineEscortSlots.entries()){
  expeditionActor((arrival?'relief':'fighter')+i,(arrival?'Directorate relief wing ':'Directorate battleship escort ')+(i+1),15,wing.position(slot),145,true,{margravineGuard:true,margravineRelief:!!arrival,yaw:wing.yaw,pitch:wing.pitch});
 }
}
function saveMargravineApproach(s){
 if(s.margravineCheckpoint||dist(flight.pos,margravineFix)>12000)return;
 save();const copy=JSON.parse(JSON.stringify(p)),state=copy.mission.expeditionState;
 const heading=surveyFormation([0,0,0],[.965200,-.015300,.261000,.006900],(x,y,z)=>[x,y,z]);
 copy.loc={pos:[67434,74,-45322],yaw:heading.yaw,pitch:heading.pitch,roll:0,controlBank:0};
 // The original retry starts behind the trigger, with the other four pilots already in position.
 state.phase='guide';state.age=0;state.margravineRetry=true;state.margravineRun={calls:[],heard:[]};
 const lead=surveyFormation([64306,-128,-49447],[.998859,.046037,.003736,-.012130],(x,y,z)=>[x,y,z]);
 for(const [role,pos] of [['kade',[64523,-140,-49422]],['senet',[64316,-136,-49240]],['defector0',lead.position([0,0,0])],['defector1',lead.position([-45,0,14])]]){
  if(state.ships[role])Object.assign(state.ships[role],{pos,vel:[0,0,0],cloak:0});
 }
 s.margravineCheckpoint=copy;save();
}

function updateMargravineContact(s){
 const run=s.margravineRun??={calls:[],heard:[]};
 if(s.phase==='guide'){
  if(!s.margravineRetry&&s.age>=5)queueFlightOrders(run,'margravinePlan','margravineVeil');
  saveMargravineApproach(s);
  const range=dist(flight.pos,margravineFix);
  if(range<=9500&&(!s.margravineRetry||s.age>=3)){
   run.contactRange=range;manualFlight(false);flight.throttle=0;
   queueFlightOrders(run,'margravineContact','ambush');expeditionPhase('intercept');
  }
 }else{
  if(run.heard.includes('margravineContact')&&run.runAt==null){run.runAt=s.age;save()}
  if(run.runAt!=null){
   const elapsed=s.age-run.runAt;
   if(elapsed>=19)queueFlightOrders(run,'margravineDemand');
   if(elapsed>=29)queueFlightOrders(run,'margravineEngage');
   const lead=expeditionShip('defector0');
   if(elapsed>=9&&run.nearAt==null&&lead&&dist(lead.pos,margravineFix)<=1200){run.nearAt=s.age;save()}
   if(run.nearAt!=null&&s.age>=run.nearAt+2&&!run.revealed){
    run.revealed=true;
    // The pilots draw the battleship's attention away from the survey craft during this shot.
    const pose=surveyFormation([60693,25,-57100],[.937800,.038200,.345200,.000800],(x,y,z)=>[x,y,z]);
    manualFlight(false);flight.throttle=0;flight.vel=[0,0,0];flight.pos=pose.position([0,0,0]);flight.yaw=pose.yaw;flight.pitch=pose.pitch;
    for(const [role,pos] of [['kade',[61541,-46,-56142]],['senet',[61741,-46,-56042]]]){
     const e=expeditionShip(role);if(e){e.pos=pos;e.vel=[0,0,0];e.yaw=pose.yaw;e.pitch=pose.pitch}
    }
    save();
   }
   if(run.revealed&&s.age>=run.nearAt+7&&elapsed>=29)queueFlightOrders(run,'margravineAlarm');
   if(run.revealed&&(run.heard.includes('margravineAlarm')||radio?.orderBook===run&&radio.flightOrder==='margravineAlarm')){
    run.flybyDelay=Math.max(0,run.runAt+39-s.age);
    expeditionPhase('attack');return;
   }
  }
 }
 playFlightOrders(run,quillTalk);
}
function moveMargravineContact(e,s,dt){
 if(!s.margravineSurvey||!['guide','intercept'].includes(s.phase))return false;
 const role=e.expeditionRole,run=s.margravineRun;
 if(role==='flag'||e.margravineGuard){
  if(role==='flag'&&run?.revealed&&s.age>=run.nearAt+4){
   const pilot=expeditionShip('defector0');
   if(pilot){e.fire=dt+1;updateDefenseBattery(e,pilot,dt)}
  }
  if(e.margravineGuard&&s.phase==='intercept'&&(run.heard.includes('margravineEngage')||radio?.orderBook===run&&radio.flightOrder==='margravineEngage'))return false;
  e.vel=[0,0,0];return true;
 }
 if(!role.startsWith('defector'))return false;
 const wing=role==='defector1',fix=[63352,170,-51953];
 if(s.phase==='guide'||run.runAt==null){
  steerPatrol(e,V.add(fix,wing?[-45,0,14]:[0,0,0]),440,dt);return true;
 }
 const elapsed=s.age-run.runAt;
 e.cloak=run.revealed?clamp(1-(s.age-run.nearAt-2)/1.1,0,1):clamp((elapsed-9)/1.1,0,1);
 const distance=dist(e.pos,margravineFix);
 const axis=V.unit(V.sub(fix,margravineFix));
 const dest=V.add(margravineFix,V.add(V.mul(axis,run.revealed?390:560),wing?[-45,0,14]:[0,0,0]));
 steerPatrol(e,dest,distance>1200?310:132,dt);return true;
}
// The transponder resolves while the pilots are still kilometres out.
// Hold the remote view through the contact call, then follow the wing.
function margravineSurveyActive(){
 const s=p?.mission?.expeditionState,run=s?.margravineRun;
 return !!(s?.leg==='defectors'&&s.phase==='intercept'&&s.margravineSurvey&&run&&!run.manual&&
  (run.runAt==null||s.age-run.runAt<9)&&p.system===p.mission.system&&expeditionShip('flag'));
}
function margravineSurveyCamera(){
 const flag=expeditionShip('flag'),basis=V.basis(flag.yaw,flag.pitch,flag.roll);
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const s=expeditionState(),run=s.margravineRun;
 if(run.runAt!=null&&s.age-run.runAt>=5)return margravineChaseCamera();
 const angle=.44-.32*Math.tanh(s.age/14);
 const offset=[Math.cos(angle)*178,43,Math.sin(angle)*178];
 const eye=mountToWorld(offset,flag.pos,basis,1/Math.min(1,aspect/1.6));
 return lookAt(eye,mountToWorld([0,0,3],flag.pos,basis,1),.78);
}
function margravineChaseActive(){
 const s=p?.mission?.expeditionState,run=s?.margravineRun;
 return !!(s?.phase==='intercept'&&s.leg==='defectors'&&run?.runAt!=null&&s.age-run.runAt>=9&&!run.manual&&p.mission.system===p.system);
}
function margravineChaseCamera(chase){
 const s=expeditionState(),run=s.margravineRun,wing=expeditionShip('defector1');
 if(!wing)return chase||chaseCam(0);
 // Follow the wing through the edge of the screen. During radio
 // silence cut to the sentries facing the incoming survey flight.
 const guard=expeditionShip('fighter0');
 if(guard&&!run.revealed&&s.age-run.runAt>=10.1){
  const t=Math.tanh((s.age-run.runAt-10.1)/12);
  const basis=V.basis(guard.yaw,guard.pitch,guard.roll);
  const eye=mountToWorld([18-21*t,6.6,35],guard.pos,basis,1);
  return lookAt(eye,guard.pos,.68);
 }
 const flag=margravineFix,axes=lookAt(wing.pos,flag).basis;
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const offset=V.add(V.mul(axes[2],-38/Math.min(1,aspect+.05)),V.add(V.mul(axes[0],12),[0,5,0]));
 const eye=V.add(wing.pos,offset),aim=V.add(wing.pos,V.mul(axes[2],Math.min(dist(wing.pos,flag),65)));
 return lookAt(eye,aim,.88);
}

// Seconds from the body fuse. The root fuse starts six seconds in and lasts another fifteen.
const margravineBlasts=[
 [.276,[.92,.31,.64],23],[.6,[-.74,.21,.8],22],[1.2,[0,.88,-1.4],30],[1.8,[.8,-.2,.3],32],
 [2.16,[-.91,.31,-.88],27],[2.4,[0,.38,2.2],39],[3.2,[0,1.09,-1.4],45],[3.84,[.91,.31,-.88],30],
 [4.08,[-.91,.31,.64],29],[4.8,[0,1.4,-1.53],44],[5.25,[0,.22,2.34],57],[5.37,[0,0,1.62],66],
 [6,[.64,-.3,-1.3],48],[7.2,[-.7,.3,-.9],52],[8.4,[.76,.26,-1.7],52],[9.62,[.69,-.13,-2.72],56],
 [10.8,[0,-.23,-2.8],63],[11.25,[-.69,-.13,-3.4],69],[11.58,[.69,-.13,-3.4],67],
 [13.5,[0,.25,0],68],[15,[0,0,1.58],72],[17.7,[-.8,-.2,-1],83],[20.55,[0,0,.25],115]
];
function visitMargravineSections(e,age,visit){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 for(const [part,start,drift,turn] of [
  ['body',21,[0,0,0],0],['tower',3.2,[0,6,-2],.013],['bow',5.37,[2,1,8],-.019],
  ['engine',11.3,[1,-3,-9],.023],['stern',11.58,[-3,1,-5],-.017]
 ]){
  const t=Math.max(0,age-start),pos=mountToWorld(V.mul(drift,t),e.pos,basis,1);
  const orient=t?V.basis(e.yaw+t*turn,e.pitch+t*turn*.7,e.roll+t*turn*1.2):basis;
  visit('margravine-'+part,()=>Landmarks.margravine(part),pos,e.scale,orient);
 }
}
function retireMargravinePatrol(s){
 for(const e of expeditionHostiles().filter(q=>q.margravineGuard)){
  e.dead=true;s.lost.push(e.expeditionRole);delete s.ships[e.expeditionRole];
 }
}
function resumeMargravineCamera(s){
 const stop=s.pass?.interruption;
 if(!stop)return;
 // Only an automatic damage cut can return to the broadside. If the
 // pilot has taken the helm since the impact, leave the view alone.
 if(flight.auto||flight.throttle||flight.charge||flight.cruise||flight.fireCD>0||mouse.fire||
    dist(stop.pos,flight.pos)>2||V.dot(stop.nose,flight.direction[2])<.999){
  delete s.pass.interruption;
  return;
 }
 const fuse=s.margravineRun.fuseAt;
 if(fuse==null||s.age-fuse<1.5||simTime-flight.lastHit<2)return;
 delete s.pass.interruption;
 if(s.age-fuse>6||expeditionHostiles().some(e=>e.margravineGuard))return;
 s.pass.manual=false;s.pass.resumeAt=s.age;save();
}
// Her Mayday ends the fight, even in an older save where a gun still stands.
function margravineAbandoned(s){
 const run=s?.margravineRun;
 return !!run&&s.phase==='attack'&&(run.fuseAt!=null||[...run.calls||[],...run.heard||[]].includes('margravineMayday'));
}
function updateMargravineAttack(s,dt){
 const run=s.margravineRun,flag=expeditionShip('flag');
 if(!flag){releaseMargravineWing(s);return}
 if(s.age>4)expeditionSalvo(s);
 advanceExpeditionSalvo(s,dt);
 const rounds=Object.values(s.salvo||{});
 if(run.breachedAt==null&&rounds.some(shot=>shot.hit)){run.breachedAt=s.age;flag.shield=0;if(!margravineAbandoned(s))queueFlightOrders(run,'margravineBreach');save()}
 // The last round is home. Give Rook the helm for the batteries.
 if(run.breachedAt!=null&&s.pass&&s.age-s.pass.start>6&&rounds.every(shot=>shot.hit)&&run.fuseAt==null&&vollCameraActive()){
  s.pass.manual=true;flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};selectExpedition();save();
 }
 // Her crew stays while a gun still fires. Fires that have eaten through the
 // hull reach the last magazines one after another.
 const guns=deckGunMounts(flag);
 if(guns.length&&flag.health<=flag.maxHealth*.1&&s.age>=(run.nextGunAt??0)){
  const gun=guns[0],pos=npcMountPose(flag,gun).targetPoint;
  (flag.fittingHealth??={})[gun.key]=0;run.nextGunAt=s.age+1.5;
  effect3D('detonation',pos,24);soundAt('explosion',pos,{size:24});save();
 }
 if(run.breachedAt!=null&&!deckGunMounts(flag).length)queueFlightOrders(run,'margravineMayday');
 if(run.heard.includes('margravineMayday')&&run.fuseAt==null){
  run.fuseAt=s.age;run.cue=0;retireMargravinePatrol(s);queueFlightOrders(run,'margravineAbandon');save();
 }
 playFlightOrders(run,quillTalk);
 resumeMargravineCamera(s);
 if(run.fuseAt==null)return;
 const age=s.age-run.fuseAt,basis=V.basis(flag.yaw,flag.pitch,flag.roll);
 while(run.cue<margravineBlasts.length&&age>=margravineBlasts[run.cue][0]){
  const [,mount,size]=margravineBlasts[run.cue++],pos=mountToWorld(mount,flag.pos,basis,flag.scale);
  effect3D('detonation',pos,size);burst(pos,'#ffa55b',Math.round(size*.34),size*.9);soundAt('explosion',pos,{size});
 }
 if(age<21)return;
 flag.dead=true;s.lost.push('flag');delete s.ships.flag;
 effect3D('detonation',flag.pos,140);log('IDS Margravine destroyed at the Greyhaven hole.');
 releaseMargravineWing(s);
}
function releaseMargravineWing(s){
 const run=s.margravineRun;
 retireMargravinePatrol(s);
 run.secondWing=V.add(flight.pos,V.mul(flight.direction[0],2000));
 queueFlightOrders(run,'margravineWing');expeditionPhase('battle');
}
function updateMargravineRelief(s){
 const run=s.margravineRun;
 const lead=expeditionShip('kade'),foes=expeditionHostiles();
 if(foes.length&&lead&&dist(flight.pos,lead.pos)>3000)queueFlightOrders(run,'margravineRange');
 if(!foes.length){
  if(!run.secure){
   for(const role of ['senet','kade']){const e=expeditionShip(role);if(e)e.health=Math.max(e.health,.7*e.maxHealth)}
   run.secure=true;save();
  }
  queueFlightOrders(run,'exit');
 }
 playFlightOrders(run,quillTalk);
 if(run.heard.includes('exit'))expeditionPhase('hole');
}

// Four controls of the original battleship flyby, followed by the wing's rally fix.
const margravineFlyby=[[58783,109,-59453],[58670,175,-59670],[58394,216,-59950],[58710,216,-60583]];
function moveMargravineFlyby(e,s,dt){
 const run=s.margravineRun;
 if(!run?.revealed||s.phase!=='attack'||!e.expeditionRole.startsWith('defector'))return false;
 const wing=e.expeditionRole==='defector1',offset=wing?[-45,0,14]:[0,0,0];
 const entry=V.add(margravineFlyby[0],offset);
 e.cloak=0;
 if(s.age<(run.flybyDelay||0)||!s.pass){
  steerPatrol(e,entry,145,dt);return true;
 }
 const track=run.tracks??={},role=e.expeditionRole;
 if(track[role]==null){
  if(!steerPatrol(e,entry,145,dt))return true;
  track[role]=s.age;
 }
 const t=Math.min(1,(s.age-track[role])/9),[a,b,c,d]=margravineFlyby;
 const ab=V.mix(a,b,t),bc=V.mix(b,c,t),cd=V.mix(c,d,t);
 const point=t<1?V.mix(V.mix(ab,bc,t),V.mix(bc,cd,t),t):[59544,109,-59254];
 steerPatrol(e,V.add(point,offset),t<1?180:255,dt);return true;
}
