import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hold(){
 const {run}=game({startFree:false});
 run(`mountViewer=updateFlightConsole=renderBerthView=renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:7};
 spawnLocal();enterFlight();
 const lab=()=>defenseStation(),s=()=>passageState(),reload=()=>{save();worldClock+=137;startPilot('classic')};
 const carrier=role=>world.find(e=>!e.dead&&e.paleArrivalRole===role);
 Object.assign(s(),{phase:'hold',mark:6,stationOrders:true,convoyOrders:true,approachCall:true,mineGone:true});
 buildStage(false);
 const a=passageShip('lead'),i=passageShip('wing');
 a.yaw=2.06;a.pitch=0;a.pos=V.add(lab().pos,[-950,-22,-68]);a.vel=[0,0,0];
 i.pos=mountToWorld(passageWingSlots.wing,a.pos,V.basis(a.yaw,0),1);
 flight.pos=mountToWorld([-36,0,-54],a.pos,V.basis(a.yaw,0),1);
 passageShip('kade').pos=V.add(lab().pos,[-85,65,335]);
 const takeSlots=()=>{
  for(let n=0;n<150;n++){s().age=n/30;movePassageShip(i,1/30)}
 };
 const release=()=>{
  takeSlots();queuePassageBerth(lab());updatePassage(.01);
 };
 const rail=()=>carrier('lead').npcPort;`);
 return run;
}

test('a queued pilot keeps the selected hold through Continue without coasting past the convoy',()=>{
 const run=hold();
 run("followPassageBerth(lab());reload()");
 assert.ok(run("flight.berthQueued&&flight.autoMode==='formation'&&flight.auto===passageShip('lead').id"));
 run('queuePassageBerth(lab());reload()');
 assert.ok(run('flight.berthQueued&&!flight.auto&&!flight.throttle'));
});

test('the research doors keep their exact phase through an opening, a crossing and a closing',()=>{
 const run=hold();
 run('release();const open=()=>shutterOpening(lab());worldClock+=.45;rail().age+=.45');
 const part=run('open()');
 assert.ok(part>0&&part<1);
 assert.ok(Math.abs(run('reload();open()')-part)<1e-6);
 run('worldClock+=rail().duration-1;rail().age=rail().duration-.55;reload()');
 assert.equal(run('open()'),1);
 run("delete s().labShutters;savePassage();delete s().labShutters;localStorage.setItem(slotKey('classic'),JSON.stringify(p));startPilot('classic')");
 assert.equal(run('open()'),1,'old saves in the throat resume with open doors');
 run("rail().phase='docked';carrier('lead').docked=true;worldClock=lab().shutterCycle.until+.54");
 const closing=run('open()');
 assert.ok(closing>0&&closing<1);
 assert.ok(Math.abs(run('reload();open()')-closing)<1e-6);
});

test('the freight stack, pilot hold and final transfer clear both incoming hulls in order',()=>{
 const run=hold();
 run(`release();
  const lead=carrier('lead'),wing=carrier('wing'),kade=carrier('kade'),ships=[lead,wing,kade];
  const fix=navigationPoint(lab());
  flight.pos=fix;flight.vel=[0,0,0];
  stationTransition('dock',lab(),()=>dockAt(lab()));
  const order=[],mins=[Infinity,Infinity,Infinity];let closest=Infinity;
  for(let j=0;j<3000&&portCorridorBusy(lab());j++){
   worldClock+=1/30;
   for(const [idx,e] of ships.entries()){
    updateNpcPort(e,1/30);
    if(e.npcPort.phase==='approach'&&order.at(-1)!==e.paleArrivalRole)order.push(e.paleArrivalRole);
    if(!e.docked)mins[idx]=Math.min(mins[idx],dist(e.pos,flight.pos)-e.r-pilotModelRadius());
   }
   if(!lead.docked&&!wing.docked)closest=Math.min(closest,dist(lead.pos,wing.pos)-lead.r-wing.r);
  }`);
 assert.equal(run('order.join()'),'lead,wing,kade');
 assert.ok(run('mins.every(d=>d>42)'),run('mins.join()'));
 assert.ok(run('closest>10'),String(run('closest')));
 assert.ok(run("ships.every(e=>e.docked&&e.npcPort.phase==='docked')"));
 run(`const f=berthFrame(lab()),look=lookAt(flight.pos,f.mouth,1).basis;
  flight.yaw=Math.atan2(look[2][0],look[2][2]);flight.pitch=Math.asin(look[2][1]);
  stationTransition('dock',lab(),()=>dockAt(lab()));`);
 assert.ok(run('flight.sequence?.berthRoute.faceLock'));
 assert.ok(run(`(()=>{
   const s=flight.sequence;
   for(let j=0;j<100;j++){
    approachPose(s,j/100);
    const delta=V.sub(f.inside,flight.pos);
    if(V.len(delta)>1&&V.dot(flight.direction[2],V.unit(delta))<.975)return false;
   }
   return true;
  })()`));
});
