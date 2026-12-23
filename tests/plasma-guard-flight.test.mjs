import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function assault(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:2}});
 spawnLocal();enterFlight();
 const s=lairState(),watch=s.plasmaWatch;
 Object.assign(watch,{clock:100,foldAt:30,contactAt:80,revealAt:90});
 cellPhase('feeds');buildLairFlight();
 const guard=(n,slot=0)=>expeditionShip('shell-S-watch'+n+'-'+slot);
 const ward=expeditionShip('ward'),kade=expeditionShip('kade'),lead=guard(0),remote=guard(1),flank=guard(0,3);
 const feed=expeditionShip('feed0');
 const victim=e=>plasmaVictim(e,s);
 prefs.difficulty='Pilot';
 plasmaFormation(s,'S',0,true);
 const relief=expeditionShip('shell-S-reserve0-0');
 flight.pos=feed.pos.map(Math.round);
 const put=(e,offset)=>{e.pos=V.add(flight.pos,[0,0,offset]);e.cloak=0};
 put(lead,500);put(relief,-700);put(flank,-400);put(remote,460);
 const battery=world.find(q=>q.plasmaBattery);
 world=[lead,relief,flank,remote,ward,kade,battery];`);
 return run;
}

test('the closest available local patrol attacks while the others pin the escorts',()=>{
 const run=assault();
 for(const level of ['Pilot','Cadet']){
  run(`prefs.difficulty='${level}'`);
  // The 460 m leader is closer but must turn back towards its own generator.
  assert.ok(run("victim(lead)===flight&&victim(remote)===ward&&victim(relief)===ward&&victim(flank)===kade"));
  assert.ok(run("victim(battery)===flight"));
  run('put(relief,-300)');
  assert.ok(run("victim(lead)===ward&&victim(relief)===flight"));
  for(const state of ['cloak','docked','dead']){
   run(`relief.${state}=1`);
   assert.ok(run('victim(lead)===flight'),state);
   run(`relief.${state}=0`);
  }
  run('put(relief,-700)');
 }
 run("prefs.difficulty='Ace'");
 assert.ok(run('victim(lead)===flight&&victim(relief)===flight&&victim(flank)===flight'));
 run("prefs.difficulty='Pilot';watch.exitAt=95;plasmaFormation(s,'J',0,false)");
 assert.ok(run("victim(expeditionShip('shell-J-return0-0'))===flight&&victim(expeditionShip('shell-J-return0-3'))===flight"));
});

test('equidistant flight leaders choose the same single attacker after the actor order changes',()=>{
 const run=assault();
 run(`put(relief,-500);
 const attacking=()=>world.filter(e=>e.plasmaGuard&&victim(e)===flight);
 const first=attacking();world.reverse();`);
 assert.ok(run('first.length===1&&attacking().length===1&&attacking()[0]===first[0]'));
});

test('the rim patrol slides across the shell without flying into a rib or freezing',()=>{
 const run=assault();
 run(`world=[lead,ward,kade];flight.pos=[0,0,0];ward.pos=[0,0,0];
 const start=lead.pos=lairOffset(V.mul(V.unit(V.sub(feed.pos,lairCenter)),2285));
 const moved=moveLairShip(lead,.05);
 const [x,y,z]=V.sub(lead.pos,lairCenter);`);
 assert.ok(run('moved&&Math.hypot(x,z)>=2270+14&&dist(lead.pos,start)>1'));
 assert.ok(run('dist(lead.pos,V.add(start,V.mul(lead.vel,.05)))<1e-6'));
});

test('a gunboat clears the keel and an inbound fighter keeps clear of the crown, the pilot and a moving escort',()=>{
 const run=assault();
 run(`world=[lead,relief];flight.pos=[0,0,0];
 const travel=(e,from,v)=>{
  e.vel=v;e.pos=V.add(from,V.mul(v,.05));
  clearPlasmaTraffic(e,from,.05);
 };
 travel(relief,lairOffset([0,-366,500]),[110,280,0]);
 travel(lead,lairOffset([0,316,500]),[110,-280,0]);`);
 assert.ok(run('relief.pos[1]<=lairCenter[1]-365&&lead.pos[1]>=lairCenter[1]+14+300'));
 assert.ok(run('lead.vel[0]===110&&relief.vel[0]===110'));
 run('flight.vel=[0,0,0];travel(lead,[31,0,0],[-300,10,0])');
 assert.ok(run('lead.pos[0]>=30&&lead.vel[1]===10'));
 run(`world.push(ward);ward.pos=[100,0,0];ward.vel=[40,0,0];
 travel(lead,[129,0,0],[-300,10,0]);`);
 assert.ok(run('lead.pos[0]>=130&&lead.vel[1]===10'));
});

test('a clear center ray through the ribs still requires an outside turn before approaching a generator',()=>{
 const run=assault();
 run(`const pos=lairOffset([478.5,100,-1941.92]);
 const axis=to=>V.unit(V.sub(to,pos)),clear=to=>!lairSurface(pos,axis(to),dist(pos,to));
 const detour=lairFeedDetour(feed,pos,axis(feed.pos),dist(feed.pos,pos));`);
 assert.ok(run('clear(feed.pos)&&detour&&dist(detour,lairCenter)>lairExtent()&&clear(detour)'));
});
