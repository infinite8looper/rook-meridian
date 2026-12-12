import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('ordinary escorts keep the first equally close hostile strictly inside 800 m',()=>{
 const {run}=game();
 run(`p=newPilot('free');
 const patrol={kind:'escort',pos:[100,200,300]};
 const contact=pos=>({kind:'enemy',pos});
 world=[patrol,contact([100,-600,300]),contact([100,200,1101])];`);
 assert.equal(run('npcOpponent(patrol)'),null);
 run(`const lead=contact([103,204,300]);
 world.push(contact([899,200,300]),lead,contact([100,200,295]),{...contact(patrol.pos),dead:true}, {...patrol});`);
 assert.ok(run('npcOpponent(patrol)===lead'));
});

test('Verdant Reach marks the two pressure threats and retains pilot choice when Ward clears one',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.port=null;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:9};spawnLocal();enterFlight();
 const wing=()=>world.find(e=>e.caseWing&&!e.dead);
 const defenders=()=>world.filter(e=>e.watchRaider&&!e.dead);
 const state=()=>p.mission.customs;
 setWatchPhase('relief');flight.pos=V.add(watchPort().pos,[7500,0,0]);updateCustoms(.1);
 flight.pos=V.add(watchPort().pos,[2400,0,0]);
 const bait=watchShip('raider5');bait.pos=V.add(flight.pos,[100,0,0]);updateCustoms(.1);
 const marked=obj(),other=npcOpponent(wing());`);
 assert.ok(run("defenders().length===6&&marked.stationStriker&&other.stationStriker&&marked!==other&&nearest(defenders())===bait"));
 assert.match(run("customsOrders()[1]"),/is hitting the (aerial|compressor)/);
 run('focusId=other.id');
 assert.ok(run('npcOpponent(wing())===marked'));
 run('focusId=bait.id;hurt(marked,1e5)');
 assert.ok(run("obj()===other&&target()===bait&&npcOpponent(wing())===other"));
 run(`const paid=p.kills;other.health=35;destroyShip(wing(),false)`);
 assert.ok(run("wing()&&defenders().length===5&&obj().stationStriker&&obj().health===35&&p.kills===paid"));
 run("save();startPilot('classic')");
 assert.ok(run("defenders().length===5&&obj().stationStriker&&obj().health===35&&state().engaged"));
 run("hitWatchPort(watchPort(),1e5,obj(),true,reachLeakPoint(watchPort(),0))");
 assert.ok(run("defenders().length===6&&obj().stationStriker&&obj()!==npcOpponent(wing())&&state().hull===300"));
 run("hurt(obj(),1e5);hurt(obj(),1e5)");
 assert.ok(run("defenders().length===4&&!obj().stationStriker&&obj().watchRaider&&npcOpponent(wing()).watchRaider"));
});
