import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function academy(legacy=false){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:'Manhattan'});
 p.mission={source:'story',index:3,step:1,system:p.system,n:0,departureRevision:2,commandVariant:true,cordonFittings:true};
 spawnLocal();launch();finishApproach();
 let s=escapeState();s.pursuit=true;s.relieved=true;s.larchFittings=true;s.lost.push('flag');escapePhase('academy');
 let a=s.academyRun,ring=escapeObjective();
 if(${legacy}){a.muster=true;buildAcademyWings(s)}
 flight.pos=V.add(slateSurveyPoint(-33270,0,-33039),[20001,0,0]);updateEscapeFlight(.01);
 const seats=(group,wave)=>escapeShips().filter(e=>e.academyWing===group&&e.academyReserve===wave);
 const lose=e=>{e.shield=0;hurt(e,10000,10000,'laser',false)};
 const exit=()=>{flight.pos=getE(ring.mate).pos.slice();exitEscapeLane(ring)};
 const cold=()=>{save();startPilot('classic');s=escapeState();a=s.academyRun};
 `);
 return run;
}
test('both blockade lanes withhold docking through a disruption and permit re-entry after repair',()=>{
 for(const phase of ['academy','relay']){
  const run=academy();
  if(phase==='relay')run("exit();a.open=true;ring=escapeObjective()");
  assert.ok(run("const order=escapeHelmControl();order.key==='dock'&&order.id===ring.id"));
  assert.ok(run("flight.pos=V.add(ring.pos,[0,0,-90]);transitStart(ring);!!transit?.lane&&!escapeHelmControl()"));
  if(phase==='academy')assert.match(run("s.boats=[{aboard:false}];escapeOrders()[1]"),/Stay coupled/);
  assert.ok(run("damageLane(ring,200);updateTransit(.05);doAction(order.action);!transit&&!flight.auto&&!escapeHelmControl()"));
  assert.match(run("escapeOrders()[0]"),/lane disrupted.*30 s/);
  assert.match(run("simTime+=30.1;updateLaneRepairs();escapeOrders()[0]"),/Rejoin/);
  // Emergency release left the pilot downstream. The repaired relay
  // must approach around the frame, then capture on the inbound axis.
  run(`doAction(escapeHelmControl().action);
   let impacts=0;const onImpact=resolveHullImpact;
   resolveHullImpact=(...args)=>{impacts++;return onImpact(...args)}`);
  assert.ok(run("!transit&&flight.auto===ring.id&&flight.autoMode==='dock'"));
  run("for(let i=0;i<300&&!transit&&mode==='flight';i++)updateFlight(1/30)");
  assert.ok(run("transit?.e===ring&&flight.autoMode==='dock'&&impacts===0"));
  assert.ok(run("V.dot(flight.direction[2],V.unit(V.sub(getE(ring.mate).pos,ring.pos)))>.999"));
 }
});

test('four Academy patrols muster with full rotated attitudes, and each two eligible kills draw a separate ace-led reserve',()=>{
 const run=academy();
 run(`const names=['Red','Blue','Gold','Kite'];
 const issued=names.every((color,i)=>{
  const members=seats(color,false),row=academyWings[i],form=defenderFormation(row[1],row[3]);
  return members.map(e=>e.cordonFit.grade).join()==='difficult,medium,medium'&&members.every((e,slot)=>
   e.model===51&&dist(e.pos,form.position(cordonSeats[slot]))<1e-7&&Math.abs(e.roll-form.roll)<1e-8&&e.missileStock===2)
 });
 exit();updateEscapeFlight(2.05);
 for(const name of names){
  lose(seats(name,false)[0]);if(seats(name,true).length)throw Error('Early reserve '+name);
  lose(seats(name,false)[0]);
 }
 const fitted=names.every(name=>{
  const [lead,...wing]=seats(name,true);
  return lead.cordonFit.grade==='ace'&&lead.missileStock===10&&!lead.larchFit&&lead.cordonFit.bots==null&&lead.cordonFit.bats==null&&
   Math.abs(lead.shield-134.23350225)<1e-7&&npcShieldMount(lead).spec.frame==='heavy'&&companyFighterGrade(lead)==='command'&&
   lead.gunLoadout.map(i=>U.guns[i].registry).join()==='Justice Mk III,Justice Mk III,Lavablade Mk III,Lavablade Mk II'&&
   wing.every(e=>e.cordonFit.grade==='difficult'&&e.missileStock===2&&Math.abs(e.shield-168.6)<1e-7);
 });cold();
 const persisted=names.every(name=>seats(name,false).length===1&&seats(name,true).length===3&&a.engagementLosses[name]===2);
 `);
 assert.ok(run('issued&&fitted&&persisted'));
});
test('pre-init casualties never count retroactively, and a pre-issued generic patrol remains unmodified',()=>{
 const run=academy();
 run("lose(seats('Blue',false)[0]);exit();updateEscapeFlight(1.9);lose(seats('Blue',false)[0]);updateEscapeFlight(.11);cold();lose(seats('Blue',false)[0])");
 assert.ok(run("a.engagementLosses.Blue===1&&!a.reserves.includes('Blue')"));
 const old=academy(true);old("let member=seats('Red',false)[0];member.health=34;const pos=member.pos.slice();cold();member=seats('Red',false)[0]");
 assert.ok(old('!member.cordonFit&&member.model===6&&member.health===34&&dist(member.pos,pos)===0'));
});
test('the alerted original wings receive separate 1 km approaches to Four and Five',()=>{
 const run=academy();
 run(`exit();updateEscapeFlight(2.05);
 let lead=seats('Red',false)[0];const four=escapeShip('flank0'),five=escapeShip('flank1');
 lead.pos=V.add(four.pos,[6800,0,0]);flight.pos=V.add(four.pos,[0,12000,0]);
 const start=dist(lead.pos,four.pos);moveEscapeShip(lead,.1);const approaching=dist(lead.pos,four.pos)<start;
 lead.pos=V.add(four.pos,[999,0,0]);moveEscapeShip(lead,.01);cold();lead=seats('Red',false)[0];
 const cleared=lead.cordonFit.reachedCover==='flank0';
 a.flank=1;const goal=escapeShip('flank1');lead.pos=V.add(goal.pos,[1001,0,0]);moveEscapeShip(lead,.01);
 lead.pos=V.add(goal.pos,[999,0,0]);moveEscapeShip(lead,.01);`);
 assert.ok(run("approaching&&cleared&&lead.cordonFit.reachedCover==='flank1'"));
});
test('the elite leader excludes the player and keeps its ten-round rail and wounded case across Continue',()=>{
 const run=academy();
 run(`exit();updateEscapeFlight(2.05);lose(seats('Red',false)[0]);lose(seats('Red',false)[0]);
 let ace=seats('Red',true)[0];const fixed=[0,75000,0];ace.pos=fixed.slice();
 ace.yaw=ace.pitch=ace.roll=0;ace.vel=[0,0,0];const rack=npcLauncherRack(ace,'launcher');
 flight.pos=V.add(rack.pos,V.mul(rack.basis[2],300));ace.cordonFit.rail.delay=0;
 const ignored=!academyFighterTarget(ace,s);ace.returnFireUntil=simTime+6;updateCordonFighter(ace,.05);
 const unfired=ace.missileStock===10;
 const flank=escapeShip('flank0');flank.pos=V.add(rack.pos,V.mul(rack.basis[2],260));
 const expected=academyFighterTarget(ace,s)===flank;
 updateCordonFighter(ace,.05);const live=bolts.find(b=>b.source===ace.id&&b.missileModel);
 const time=ace.cordonFit.rail.delay;ace.fittingHealth={t0:0};cold();ace=seats('Red',true)[0];
 const active=bolts.find(b=>b.source===ace.id&&b.missileModel);`);
 assert.ok(run("ignored&&unfired&&expected&&ace.missileStock===9&&active.track>0&&getE(active.victim).escapeRole==='flank0'&&ace.fittingHealth.t0===0&&ace.cordonFit.rail.delay===time"));
});
test('the one-second interchange lifetime protects a selected wing and releases expired formations without loot',()=>{
 const run=academy();
 run(`exit();updateEscapeFlight(2);
 flight.pos=[0,90000,0];flight.yaw=flight.pitch=flight.roll=0;
 for(const e of escapeShips().filter(e=>e.academyWing))e.pos=V.add(flight.pos,[e.academyWing==='Red'?2550:200,0,e.passSlot]);
 const pick=seats('Red',false)[2];focusId=pick.id;const balance=p.credits,paid=s.paid.slice(),kills=p.kills;
 const loose=()=>world.filter(e=>e.kind==='loot'&&!e.dead).length,looseStart=loose();
 updateAcademyLives(s,1.2);const first=seats('Red',false)[0].cordonFit.life.remaining;
 cold();const held=target()?.escapeRole===pick.escapeRole&&Math.abs(a.patrolLives.beat-.2)<1e-8;
 updateAcademyLives(s,.81);const atZero=seats('Red',false).length===3&&seats('Red',false)[0].cordonFit.life.remaining===0;
 focusId=0;updateAcademyLives(s,.99);const called=seats('Red',false).length===0&&seats('Red',true).length===3&&
 seats('Red',true)[0].cordonFit.life.remaining===10&&a.engagementLosses.Red===2;
 updateAcademyLives(s,1.01);cold();
 const clear=seats('Red',false).length===0&&seats('Red',true).length===0&&a.reserves.join()==='Red';
 const unpaid=p.credits===balance&&p.kills===kills&&JSON.stringify(s.paid)===JSON.stringify(paid)&&loose()===looseStart;
 `);
 assert.ok(run('Math.abs(first-.5)<1e-8&&held&&atZero&&called&&clear&&unpaid'));
});
test('surveyed missions replenish the ship lifetime inside a forward cone, an active lane or the exit sphere',()=>{
 const run=academy();
 run(`exit();updateEscapeFlight(2);const lead=seats('Gold',false)[0];flight.pos=[0,0,0];
 flight.yaw=flight.pitch=flight.roll=0;
 const rate=(distance,a)=>{let rad=a*Math.PI/180;lead.pos=[distance*Math.sin(rad),0,distance*Math.cos(rad)];return surveyShipLifeRate(lead)};
 const cones=[rate(2500,180),rate(2501,180),rate(3999,34.9),rate(3999,35.1),rate(4001,0)];
 const entry=escapeLane(escapeRoutes[1]);a.open=true;flight.pos=entry.pos.slice();focusId=entry.id;keyFlight('F3',{});
 const end=coupledExit(entry,transit.axis),axis=V.unit(V.sub(end.pos,entry.pos)),across=V.unit(V.cross(axis,[0,1,0]));
 const mid=V.mix(entry.pos,end.pos,.5);lead.pos=V.add(mid,V.mul(across,2499));const inLane=surveyShipLifeRate(lead);
 lead.pos=V.add(mid,V.mul(across,2501));const offLane=surveyShipLifeRate(lead);
 lead.pos=V.add(end.pos,V.mul(across,3999));const atExit=surveyShipLifeRate(lead);
 lead.pos=V.add(end.pos,V.mul(across,4001));const clear=surveyShipLifeRate(lead);
 const three=lead.cordonFit.life.maximum===3&&lead.cordonFit.life.remaining===3;`);
 assert.ok(run('cones[0]===-1&&Math.abs(cones[1]-1.01)<1e-7&&cones[2]===-1&&cones[3]===15&&cones[4]===15&&inLane===-1&&offLane===15&&atExit===-1&&clear===15&&three'));
});
