import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {flightPolicy} from '../scripts/play/driver-policy.mjs';

test('a live beacon takes priority, and a released Slate pilot is recognized on Continue',async()=>{
 const keys=[],warnings=[];
 const ctx={state:{combat:{since:Date.now()}},opt:{},W:800,H:600,shot(){},say(){},
  ledger:{event(){},anomaly(s,id){warnings.push(id)}},
  input:{hold(){},move(){},tap(code){keys.push(code)}}};
 const slate={name:'Slate Lead',kind:'traffic',id:4,d:70,hostile:true,mission:false};
 const pod={name:"Ashby's pod",kind:'salvage',id:9,d:380,tractor:true};
 const s={p:{chapter:1,system:'Colorado'},f:{focus:4,objective:9,keys:[]},contacts:[slate,pod],
  m:{source:'story',index:1,kind:'salvage',text:"Tractor in Ashby's escape pod."}};
 await flightPolicy(ctx,s);
 s.f.focus=9;await flightPolicy(ctx,s);
 s.m.kind='crossing';s.f.objective=null;s.contacts=[slate,{...slate,name:'Freight convoy Six',id:12}];ctx.state={};
 await flightPolicy(ctx,s);
 assert.deepEqual(keys,['KeyN','KeyE']);
 assert.deepEqual(warnings,['ally-turned-hostile','ally-turned-hostile']);
});

test('after the strikers fall the driver can select the last guard beyond a red friendly',async()=>{
 const keys=[];
 const ctx={state:{},opt:{},shot(){},say(){},ledger:{event(){},anomaly(){}},
  input:{hold(){},tap(code){keys.push(code)}}};
 await flightPolicy(ctx,{p:{chapter:1,system:'Colorado'},f:{focus:1,objective:2,keys:[]},
  m:{index:1,source:'story',customs:'defend'},dom:{objective:'1 hostile contact'},
  contacts:[{name:'Ellis Ward · Gamma Six',mission:true,id:1,kind:'traffic',hostile:true,d:35},
   {name:'Reach raider Four',mission:true,id:2,kind:'enemy',hostile:true,d:1000}]});
 assert.deepEqual(keys,['KeyN']);
});

test('crossfire injures Ward and Slate without provoking them, aimed hits still count',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=1;p.port=null;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:9};spawnLocal();enterFlight();
 setWatchPhase('relief');flight.pos=V.add(watchPort().pos,[7500,0,0]);updateCustoms(.1);
 const ward=world.find(e=>e.caseWing&&!e.dead),foe=watchShip('raider0');
 flight.pos=[0,0,0];flight.direction=V.basis();foe.pos=[0,0,250];foe.vel=[0,0,0];focusId=foe.id;
 bolts=[];firePrimary();const bolt=bolts.find(b=>b.who==='player'),before=ward.shield;
 focusId=ward.id;applyProjectileImpact(bolt,{entity:ward,point:ward.pos});`);
 assert.ok(run("bolt.patrolCrossfire&&ward.shield<before&&!ward.aggressed&&!isHostile(ward)"));
 run(`fieldWing();const slate=huntShip('navy0'),prev=slate.shield;
 const lock=aimingAtPatrolEnemy(flight.pos,null,{},foe);
 hurt(slate,3,3,'laser',true,lock)`);
 assert.ok(run("lock&&slate.shield<prev&&!slate.aggressed&&!isHostile(slate)"));
 assert.ok(run("!aimingAtPatrolEnemy(flight.pos,[1,0,0],gun(),foe)&&!aimingAtPatrolEnemy(flight.pos,null,{},slate)"));
 run("hurt(slate,3,3,'laser',true,false)");
 assert.ok(run('slate.aggressed&&isHostile(slate)'));
});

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
 assert.match(run("sensorReadout()"),/(Aerial|Compressor) · Air 84%/);
 run('state().hull=180;focusId=bait.id');
 assert.match(run("sensorReadout()"),/Guard · Air 50%/);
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
