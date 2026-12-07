import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function homeFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,
  prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,ferryOrigin:'Texas',
  prisonWing:Object.fromEntries(['ward','kade','cruiserEscort0','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(n=>[n,{}]))};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);
 const state=()=>expeditionState().prisonReturn,crew=()=>expeditionShips().filter(e=>!e.expeditionFoe);
 const stepCrew=(dt=.05)=>{state().clock+=dt;for(const e of crew())moveExpedition(e,dt)};
 const drive=n=>{for(let i=0;i<n;i++)stepCrew()};
 const again=()=>{save();startPilot('classic')};
 const mouth=slateSurveyPoint(63990,-100,18337),heavyEnd=slateSurveyPoint(63990,100,18450);
 const firstFix=role=>role==='selvedge0'?slateSurveyPoint(79080,100,12900):slateSurveyPoint(79080,-100,12855);
 const roleRange=(role,point)=>dist(expeditionShip(role).pos,point);
 const pose=role=>{const e=expeditionShip(role);return JSON.stringify([e.pos,e.vel,e.yaw,e.pitch,e.roll,e.cruise,e.cruiseCharge])};
 `);
 return run;
}
test('two independent captains fly both fixes while Ward and Kade stop on their own 4 km mouth bearings',()=>{
 const run=homeFlight();
 run(`const initial=expeditionShip('kade').pos.slice();drive(10);const stayed=dist(expeditionShip('kade').pos,initial)===0;
 state().heard.push('homePursuit');drive(30);const warm=pose('ward');again();
 const resumed=pose('ward')===warm,touched={};
 for(let j=0;j<2300;j++){
  stepCrew();
  for(const role of ['cruiserEscort0','selvedge0'])if(state().escortCourses[role].turned&&touched[role]==null)touched[role]=roleRange(role,firstFix(role));
  if(Object.keys(touched).length===2&&!touched.reopened){touched.reopened=true;again()}
 }
 `);
 assert.ok(run('stayed&&resumed'));
 for(const role of ['cruiserEscort0','selvedge0'])assert.ok(run(`Math.abs(touched['${role}']-500)<.02`),role);
 for(const [role,end,range] of [['kade','mouth',4000],['ward','mouth',4000],['cruiserEscort0','mouth',4500],['selvedge0','heavyEnd',4500]]){
  assert.ok(run(`Math.abs(roleRange('${role}',${end})-${range})<.02&&V.len(expeditionShip('${role}').vel)<.01`),role);
 }
 assert.ok(run("dist(expeditionShip('kade').pos,expeditionShip('ward').pos)>8&&!expeditionShip('cruiserEscort1')"));
 assert.ok(run(`(()=>{const wing=expeditionShip('cruiserEscort2'),lead=expeditionShip('cruiserEscort0');
  const socket=mountToWorld(frostlineWingOffset(badlandsSlots[1]),lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
  return dist(wing.pos,socket)<.15})()`));
});
test('the mouth redirects both formations onto the battleship before either first waypoint can finish',()=>{
 const run=homeFlight();run(`state().heard.push('homePursuit');drive(10);state().mouthAt=state().clock;
 const targetShip=expeditionShip('helmstead'),crossings={};
 for(let n=0;n<1800;n++){
  stepCrew();
  for(const role of ['cruiserEscort0','selvedge0'])if(state().escortCourses[role].onStation&&crossings[role]==null)crossings[role]=roleRange(role,targetShip.pos);
  if(Object.keys(crossings).length===2)break;
 }
 const kurs=JSON.stringify(state().escortCourses),wingPose=pose('cruiserEscort2');again();`);
 assert.ok(run("!state().escortCourses.selvedge0.turned&&!state().escortCourses.cruiserEscort0.turned"));
 for(const role of ['cruiserEscort0','selvedge0'])assert.ok(run(`Math.abs(crossings['${role}']-200)<.02`),role);
 assert.ok(run("JSON.stringify(state().escortCourses)===kurs&&wingPose===pose('cruiserEscort2')"));
 run(`const shipNow=expeditionShip('helmstead'),extrema=[Infinity,0];
 for(let j=0;j<900;j++){
  stepCrew();for(const e of crew().filter(q=>q.recoveryEscort!=null)){
   const range=dist(e.pos,shipNow.pos);extrema[0]=Math.min(extrema[0],range);extrema[1]=Math.max(extrema[1],range);
  }
 }
 const inside=crew().filter(e=>e.recoveryEscort!=null).map(e=>dist(e.pos,shipNow.pos));
 const firing=bolts.some(b=>crew().some(e=>e.recoveryEscort!=null&&e.id===b.source));`);
 assert.ok(run('inside.every(d=>d<=500&&d>130)&&extrema[0]>130&&extrema[1]<500&&firing'),run('JSON.stringify([inside,extrema,firing])'));
});
test('the six-second hold begins on the completed order, survives Continue and returns both pilots to nearby threats',()=>{
 const run=homeFlight();run(`state().heard.push('homePursuit','askIvers');state().mouthAt=0;state().fightAt=state().clock;
 for(const role of ['kade','ward'])expeditionShip(role).pos=V.add(expeditionShip('gateScreen0').pos,[100,0,10]);
 drive(60);again();const left=state().fightAt+6-state().clock;state().clock=state().fightAt+5.999;
 const gated=['kade','ward'].every(role=>moveRecoveryShip(expeditionShip(role),expeditionState(),.001)===true);
 state().clock=state().fightAt+6;const released=['kade','ward'].every(role=>moveRecoveryShip(expeditionShip(role),expeditionState(),.001)===false);`);
 assert.ok(run('Math.abs(left-3)<.00001&&gated&&released'));
});

test('position overrides preserve both original pilot attitudes and an old airborne slot keeps its turn',()=>{
 const run=homeFlight();
 for(const [role,coords,q] of [['ward',[79780,0,12244],[-.3584,.0175,.9331,.0213]],['kade',[79977,0,11930],[-.3,0,1,.0213]]]){
  assert.ok(run(`(()=>{const e=expeditionShip('${role}'),q=${JSON.stringify(q)},[w,x,y,z]=q.map(n=>n/Math.hypot(...q));
   const rotate=([a,b,c])=>[(1-2*y*y-2*z*z)*a+(2*x*y-2*w*z)*b+(2*x*z+2*w*y)*c,
    (2*x*y+2*w*z)*a+(1-2*x*x-2*z*z)*b+(2*y*z-2*w*x)*c,(2*x*z-2*w*y)*a+(2*y*z+2*w*x)*b+(1-2*x*x-2*y*y)*c];
   const dir=v=>{const [a,b,c]=rotate(v);return [a*Math.cos(2.43)+c*Math.sin(2.43),b,c*Math.cos(2.43)-a*Math.sin(2.43)]};
   const b=V.basis(e.yaw,e.pitch,e.roll);
   return dist(e.pos,slateSurveyPoint(...${JSON.stringify(coords)}))<.001&&dist(b[2],dir([0,0,-1]))<1e-8&&dist(b[1],dir([0,1,0]))<1e-8})()`));
 }
 run(`state().heard.push('homePursuit');
 const already=V.mix(firstFix('selvedge0'),heavyEnd,.6);expeditionShip('selvedge0').pos=already.slice();again();
 const restored=roleRange('selvedge0',already);stepCrew();`);
 assert.ok(run("restored===0&&state().escortCourses.selvedge0.turned&&roleRange('selvedge0',already)<1"));
});

test('a surviving wing pilot carries the active course through loss of the captain and Continue',()=>{
 const run=homeFlight();run(`state().heard.push('homePursuit');drive(140);
 const roster=state().escortCourses.cruiserEscort0.members.slice();
 losePrisonShip(expeditionState(),'cruiserEscort0',10);const wingPose=pose('cruiserEscort2');again();
 const intact=pose('cruiserEscort2')===wingPose;drive(1700);`);
 assert.ok(run("intact&&roster.join()==='cruiserEscort0,cruiserEscort2'&&!expeditionShip('cruiserEscort0')&&!expeditionShip('cruiserEscort1')"));
 assert.ok(run("state().escortCourses.cruiserEscort0.members.join()===roster.join()&&Math.abs(roleRange('cruiserEscort2',mouth)-4500)<.01"));
});
