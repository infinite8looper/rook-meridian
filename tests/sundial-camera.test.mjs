import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fleet(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.fieldDeparture;
 r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());
 const flag=expeditionShip('sundial'),basis=V.basis(flag.yaw,flag.pitch,flag.roll);
 const local=v=>mountToWorld(v,flag.pos,basis,flag.scale),cam=()=>sundialCamera(s,chaseCam(1/60));
 function project(c,at){
  const v=V.sub(at,c.eye),z=V.dot(v,c.basis[2]),height=2*z*Math.tan(c.fov/2);
  return [.5+V.dot(v,c.basis[0])/height*9/16,.5-V.dot(v,c.basis[1])/height,z];
 }
 function inFrame(c,at,margin=.1){
  const [x,y,z]=project(c,at);
  return z>0&&x>=margin&&x<=1-margin&&y>=margin&&y<=1-margin;
 }
 function blocked(from,to,ship){
  const v=V.sub(to,from),length=V.len(v);
  return length>.02&&orientedMeshContact(vesselHullMesh(ship),ship.pos,V.basis(ship.yaw,ship.pitch,ship.roll),ship.scale,
   from,V.mul(v,1/length),length-.02);
 }
 function check(ok,why){if(!ok)throw Error(why+' at '+s.age.toFixed(3))}
 function stageWing(){
  s.age=31;r.heard.push('fleetLatch');fieldFight(s,.05);
  const wing=expeditionShips().filter(e=>e.shearRail);
  for(let i=0;i<820;i++){
   s.age+=.05;
   for(const e of wing)moveFieldShip(e,s,.05);
   const leader=expeditionShip('shear1'),c=cam();
   check(inFrame(c,leader.pos)&&inFrame(c,flag.pos),'Lost the attack line');
   for(const ship of wing)if(ship!==leader)check(!blocked(c.eye,leader.pos,ship),'Wingmate masks Shear Two');
  }
 }`);
 return run;
}

test('the cloak clears in a broadside before Quill gets a close pass along the crew windows',()=>{
 const run=fleet();
 run(`for(const age of [0,1.8,3.5,8.5,17,30]){
  s.age=age;
  const c=cam(),a=project(c,local([0,0,-3.6])),b=project(c,local([0,0,3.7]));
  check(inFrame(c,local([0,0,-3.6]),.05)&&inFrame(c,local([0,0,3.7]),.05),'Bow or stern clipped');
  check(Math.abs(b[0]-a[0])>.45,'Flagship too small');
 }
 let previous,seen=0;
 for(let i=0;i<96;i++){
  s.age=3.6+i*.05;
  const c=cam(),z=-1.095-.215*(s.age-6),frame=local([-1.531,.06,z]);
  check(inFrame(c,frame,.25)&&dist(c.eye,frame)<28,'Lost the gallery');
  check(!blocked(c.eye,frame,flag),'Gallery obstructed');
  let visible=0;
  for(let bay=0;bay<24;bay++){
   const pane=local([-1.5075,.06,-2.295+bay*.12]);
   if(inFrame(c,pane,.22)&&!blocked(c.eye,pane,flag))visible++;
  }
  check(visible>=3,'Mullions or plating mask the glazed bays');
  drawSundialLights(s,flag,{glow(){},mesh(key,make,point){
   const head=V.add(point,V.mul(basis[1],flag.scale*.044));
   if(inFrame(c,head,.15)&&!blocked(c.eye,head,flag))seen+=.05;
  }},basis,dist(c.eye,flag.pos));
  if(previous)check(Math.abs(dist(previous.eye,c.eye)-.3225)<.001,'Uneven gallery track');
  previous=c;
 }
 check(seen>=2.0,"Only "+seen+"s of visible movement");`);
});

for(const role of ['shear1','shear0']){
 test(role+' keeps the live round and its own breach in frame through impact and Continue',()=>{
  const run=fleet();
  run(`stageWing();const role='${role}',hero=expeditionShip(role);
  r.firing=true;r.interceptAt=s.age;
  if(role==='shear1')r.leadRail=role;
  let previous=null,firstWide=null,priorSpeed=0;
  const dt=1/60;
  for(let i=0;i<60*46;i++){
   s.age+=dt;
   if(r.leadRail&&s.age-r.interceptAt>=fieldClipSeconds.shearTwo)r.secondCallAt??=s.age;
   for(const e of expeditionShips())if(e.shearRail)moveFieldShip(e,s,dt);
   const speed=V.len(hero.vel);
   if(s.salvo?.[role]?.t<=1.65){
    check(speed>=priorSpeed-.001&&speed-priorSpeed<3.1,'Bomber acceleration discontinuity');
    if(s.salvo[role].t>=1.6)check(Math.abs(speed-190)<.01,'Incomplete departure burn');
   }
   priorSpeed=speed;
   fieldSalvo(s,dt);
   const shot=s.salvo[role];if(!shot){previous=cam();continue}
   const c=cam(),aim=V.mix(shot.from,shot.to,clamp(shot.t/shot.duration,0,1));
   check(inFrame(c,aim,.25),'Lost the round or impact');
   for(const e of expeditionShips())if(e.shearRail)check(!blocked(c.eye,aim,e),'Bomber crossed the lens');
   check(!blocked(c.eye,aim,flag),'Looking through the wrong side of the ship');
   if(previous){
    check(V.dot(c.basis[2],previous.basis[2])>.995&&V.dot(c.basis[1],previous.basis[1])>.995,'Camera flipped');
    check(dist(c.eye,previous.eye)<4&&!blocked(previous.eye,c.eye,flag),'Unphysical impact transition');
   }
   if(shot.hit&&s.age-shot.struckAt>=7)firstWide??=c;
   previous=c;
  }
  check(firstWide&&dist(previous.eye,firstWide.eye)>12,'Frozen after impact');
  save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;`);
  assert.ok(run('dist(previous.eye,cam().eye)<.001&&V.dot(previous.basis[2],cam().basis[2])>.99999'));
 });
}

test('confirmed hits split only adjacent plates and take their own gallery offline across Continue',()=>{
 const run=fleet();
 run(`const first=[-1.4356,.3277,.1277],last=[-1.431,.3469,-.462],n=V.unit([-.72,.694,.004]);
 const shot=at=>({hit:true,plate:{at,normal:n}});
 s.salvo={shear1:shot(first),shear3:shot(last)};
 const intact=Landmarks.sundial();
 const lit=(m,side)=>m.e.filter((e,i)=>e===-1.375&&m.p[3*i]*side>0).length;
 const original=lit(intact,1);
 const valid=m=>m.p.length===m.c.length&&m.p.length===m.n.length&&m.e.length*3===m.p.length&&
  [m.p,m.n,m.c,m.e].every(v=>v.every(Number.isFinite))&&m.uv.every((v,i)=>v<0||v<=1&&Number.isFinite(v))&&
  m.e.every((e,i)=>i%3!==0||[0,1,2].every(k=>(m.uv[(i+k)*2]>=0)===(m.uv[i*2]>=0)));
 const cut=()=>sundialRuptures(s);`);
 assert.equal(run('cut().length'),0);
 run(`r.hitAt=89;s.salvo.shear3.hit=false;
 const one=Landmarks.damagedSundial(cut());
 s.salvo.shear3.hit=true;
 const breach=Landmarks.damagedSundial(cut());
 const ray=(m,t)=>meshContact(m,V.add(V.mix(first,last,t),V.mul(n,.3)),V.mul(n,-1))?.distance;`);
 assert.ok(run('original>0&&lit(one,1)===original&&lit(breach,1)===original&&lit(intact,-1)===original'));
 assert.ok(run('lit(breach,-1)>0&&lit(breach,-1)<lit(one,-1)&&lit(one,-1)<original'));
 assert.equal(run('cut().length'),1);
 assert.ok(run('valid(one)&&valid(breach)&&valid(intact)&&intact===Landmarks.sundial()'));
 // A single central ray can land on an exposed cable. The liner must be
 // recessed behind the torn skin and no ray should escape through the bay.
 const depths=run('Array.from({length:19},(_,i)=>{const t=.05*(i+1);return ray(breach,t)-ray(intact,t)})');
 assert.ok(depths.every(Number.isFinite)&&depths.filter(d=>d>.08).length>=7);
 assert.ok(depths.some(d=>d<.04),'cross members should interrupt the recess');
 assert.ok(run(`JSON.stringify(cut())===JSON.stringify(sundialRuptures(JSON.parse(JSON.stringify(s))))`));
 run(`s.salvo.shear2=shot([1.21,.52,-.14]);s.salvo.shear2.plate.normal=V.unit([.71,.70,0]);
 const both=Landmarks.damagedSundial(cut());`);
 assert.ok(run('cut().length===2&&valid(both)&&lit(both,1)<original&&lit(both,-1)===lit(breach,-1)'));
});

test('nearest hostile can peel off the attacking wing without changing the mission designation',()=>{
 const run=fleet();
 run(`for(const e of expeditionShips())e.cloak=0;
 r.battle=true;selectExpedition();
 const tern=expeditionShip('outerWing3'),escort=expeditionShip('outerWing4');
 const list=[flag,tern,escort];
 flight.pos=V.add(tern.pos,[0,0,130]);
 const mark=objectiveId;`);
 assert.ok(run('fieldBattleTarget(tern,s)===null&&sundialInterceptor(tern)&&!sundialInterceptor(escort)'));
 assert.ok(run('contactObjective(flag)&&nearestCombatTarget(list)===tern&&objectiveId===mark'));
 assert.ok(run('nearestCombatTarget([flag,escort])===flag'));
 run('flight.pos=V.add(flag.pos,[0,0,150])');
 assert.ok(run('nearestCombatTarget(list)===flag'));
});
