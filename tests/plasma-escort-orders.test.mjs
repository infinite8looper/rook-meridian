import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const setup=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
 spawnLocal();enterFlight();
 const s=()=>lairState(),r=()=>s().plasmaWatch;
 const k=()=>expeditionShip('kade'),w=()=>expeditionShip('ward'),one=()=>expeditionShip('shell-S-watch0-0'),seven=()=>expeditionShip('shell-S-watch2-0');
 const snapshot=()=>{save();startPilot('classic')};`;

test('the keel light illuminates the waiting wing and both ships signal on the hull with a broken projector',()=>{
 const {run}=game({startFree:false});run(setup);
 run(`p.projectorIntegrity=0;
  const lamps=[],probe={glow:(pos,color,size)=>lamps.push({pos,color,size})};
  const view=V.basis(.1,.2,.3);
  const fix=plasmaPoint(...plasmaReturnWingFixes[0]),sky=()=>plasmaCloudLighting.sample(fix,true);
  const ordinary=sky().rays.length;
  r().clock=62.03;r().exitAt=60;buildPlasmaEscorts();
  const shine=ship=>drawReturnWingLights(ship,probe,view,140);
  shine(k());shine(w());`);
 assert.ok(run("!projectorOnline()&&sky().rays.length===ordinary+2"));
 assert.ok(run(`lamps.filter(l=>l.color==='#fff6dc').length===2&&
  [k(),w()].every(ship=>hullSignalSockets(shipMesh(ship.model,skinFor(ship))).every(socket=>
   lamps.some(l=>dist(l.pos,mountToWorld(socket.pos,ship.pos,view,ship.scale))<1e-6&&l.size>0)))`));
 run('lamps.length=0;r().clock=78;shine(k());shine(w())');
 assert.ok(run('!lamps.length&&sky().rays.length===ordinary'));
});

test('both lair pilots launch in their own D12 fighters and keep their issued hardware, gun profile and independent damage on Continue',()=>{
 const {run}=game({startFree:false});run(setup);
 assert.ok(run(`k().model===Models.shipIndex('Defender')&&w().model===Models.shipIndex('Anubis')&&
 [k(),w()].every(e=>e.pilotLevel===12&&e.mineStock===20&&e.cmStock===20&&e.escortFit.bots===30&&e.escortFit.bats===30&&
 e.gunLoadout.length===4&&U.guns[e.gunIndex].registry==="Death's Hand Mk I"&&e.turretLoadout.length===1)&&
 k().missileStock===20&&w().missileStock===40&&k().maxShield===3143.560059*.15&&w().maxShield===4303.319824*.15`));
 run(`advanceNpcWeapons(w(),.2);w().missileStock=35;w().fittingHealth={launcher2:0};flight.pos=V.add(w().pos,[0,30,0]);scanShip(w());
 const guns=JSON.stringify(w().escortFit.guns);snapshot();`);
 assert.ok(run(`Object.entries(w().escortFit.guns).every(([key,g])=>key==='t0'?g.period===0:
 g.period>=.15&&g.period<=.45&&g.burst>=1.25&&g.burst<=3.75&&g.rest>=.75&&g.rest<=2.25)&&
 JSON.stringify(w().escortFit.guns)===guns&&w().missileStock===35&&w().fittingHealth.launcher2===0&&
 npcLauncherMounts(w()).length===1&&w().scanReport.activity==='Lair flight · D12'`));
});

test('launch delay, one-time diversion and target choice stay independent of the generator objective and survive a mid-course save',()=>{
 const {run}=game({startFree:false});run(setup);
 run(`const initial=k().pos.slice();r().clock=18.99;moveLairShip(k(),.1)`);
 assert.ok(run('dist(initial,k().pos)===0'));
 run(`r().clock=19;moveLairShip(k(),.1);moveLairShip(w(),.1)`);
 assert.ok(run("k().slotLeader==='pilot'&&w().slotLeader==='pilot'&&dist(initial,k().pos)>0"));
 run(`r().revealAt=20;r().clock=20.99;moveLairShip(k(),.05);
 const other=()=>expeditionShip('shell-S-watch1-0');one().pos=[0,0,3000];seven().pos=[4000,0,3000];
 k().pos=[0,0,0];w().pos=[4000,0,0];other().pos=[0,0,15];r().clock=21;cellPhase('feeds');
 for(const e of [k(),w()]){e.yaw=e.pitch=e.roll=0;e.vel=[0,0,0];moveLairShip(e,.1)}
 const saved=[...k().pos,...k().vel,k().cruiseCharge];snapshot();`);
 assert.ok(run(`!k().escortFit.divertComplete&&!w().escortFit.divertComplete&&!k().slotLeader&&
 k().escortFit.divertCruise&&JSON.stringify([...k().pos,...k().vel,k().cruiseCharge])===JSON.stringify(saved)&&
 w().vel[2]>0&&Math.abs(w().vel[0])<.0001`));
 run(`const bound=1000+k().r+one().r;one().pos=[0,0,bound+.5];k().pos=[0,0,0];k().vel=[0,0,0];
 moveLairShip(k(),.001);`);
 assert.ok(run('!k().escortFit.divertComplete'));
 run(`one().pos=[0,0,bound-.5];moveLairShip(k(),.001);const unrelated=other();
 unrelated.cloak=0;one().cloak=0;const watch=npcWeaponBank(k()).targetWatch;watch.role=unrelated.expeditionRole;watch.next=r().clock+2;
 one().pos=[12000,0,0];const focus=plasmaEscortVictim(k(),r())?.expeditionRole;snapshot();moveLairShip(k(),.02);`);
 assert.ok(run("k().escortFit.divertComplete&&focus==='shell-S-watch1-0'&&plasmaEscortVictim(k(),r())===other()"));
 run("seven().dead=true;moveLairShip(w(),.02)");
 assert.ok(run('w().escortFit.divertComplete'));
});

test('reissued quick Follow at the lower lock, ceasefire and one-time healing follow the source clock',()=>{
 const {run}=game({startFree:false});run(setup);
 run(`r().revealAt=1;r().exitAt=60;r().clock=60;s().phase='keel';delete s().ships.kade;delete s().ships.ward;setupLairSector();buildLairFlight();
 const first=k().pos.slice(),last=w().pos.slice();r().clock=61.99;moveLairShip(w(),.05);`);
 assert.ok(run(`dist(first,plasmaPoint(-1420,-501,-1377))<1e-7&&dist(last,plasmaPoint(-1020,-504,-1385))<1e-7&&dist(last,w().pos)===0`));
 run(`r().clock=62;flight.pos=[0,0,0];flight.direction=V.basis(0,0,0);flight.vel=[0,0,0];
 k().pos=[-50,0,50];w().pos=[-49,0,-100];for(let i=0;i<500;i++)for(const e of [k(),w()])moveLairShip(e,.05);`);
 assert.ok(run("Math.abs(dist(k().pos,w().pos)-vesselReach(k())-vesselReach(w()))<.001&&[k(),w()].every(e=>dist(e.pos,[20,0,-40])<40)"));
 run(`w().health=w().maxHealth*.06;r().clock=75;updateCoreReturn(s());const after=w().health;updateCoreReturn(s());snapshot();`);
 assert.ok(run("Math.abs(w().health/w().maxHealth-.96)<1e-9&&after===w().health&&plasmaEscortVictim(w(),r())===null"));
});

test('older surveyed escorts retain wound and shield fractions once across successive saves',()=>{
 const {run}=game({startFree:false});run(setup);
 run(`save();const key=slotKey('classic'),old=JSON.parse(localStorage.getItem(key));
 old.mission.expeditionState.phase='feeds';old.mission.expeditionState.plasmaWatch.revealAt=0;
 for(const [role,value] of [['ward',415],['kade',225]]){
 const rec=old.mission.expeditionState.ships[role];delete rec.escortFit;rec.health=value;rec.shield=75;rec.fittingHealth={0:gunConditionScale(8)*.4};
 }localStorage.setItem(key,JSON.stringify(old));startPilot('classic');const before=w().health;snapshot();`);
 assert.ok(run('w().escortFit.divertComplete&&Math.abs(w().fittingHealth[0]/gunConditionScale(w().gunIndex)-.4)<1e-9&&w().health===before&&w().health/w().maxHealth===.5&&k().health/k().maxHealth===.25&&w().shield/w().maxShield===.5'));
});


test('the tactical watch ranks a fighter ahead of an armed gunboat, then keeps the gunboat when the fighter is gone',()=>{
 const {run}=game({startFree:false});run(setup);
 run(`r().revealAt=0;r().clock=30;k().pos=[0,10000,0];plasmaFormation(s(),'U',0,true);
 const heavy=expeditionShip('shell-U-reserve0-0'),light=one();for(const e of [light,heavy])e.cloak=0;
 heavy.pos=[0,10000,10];light.pos=[0,10000,4000];const watch=npcWeaponBank(k()).targetWatch={next:20,role:heavy.expeditionRole};
 const selected=plasmaEscortVictim(k(),r());light.pos=[0,10000,5001];r().clock=32;`);
 assert.ok(run('selected===light&&plasmaEscortVictim(k(),r())===heavy'));
});
