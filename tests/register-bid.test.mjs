import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function start(){
 const run=game();
 run(`p=newPilot('register');p.chapter=3;p.system=Story[3].system;p.port=null;
 spawnLocal();enterFlight();startMission('story',3);advanceScene(true);
 const relay=()=>world.find(e=>e.exchangeRelay&&!e.dead);
 const parcel=()=>world.find(e=>e.auctionShell&&!e.dead);
 const wing=()=>world.filter(e=>e.cutterSlot!=null&&!e.dead);
 const local=(x,y,z)=>mountToWorld([x,y,z],relay().pos,V.basis(relay().yaw,relay().pitch),1);
 const scan=()=>{flight.pos=local(0,0,-111);interact(relay())};
 const restore=()=>{
  saveRegisterCases();rememberClaimsFight();
  p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true);
 };
 const finishFight=()=>{for(const e of wing())hurt(e,1e5)};`);
 return run;
}

test('the relay dispenses the actual contact case along the rails before unlocking it',()=>{
 const r=start();
 assert.ok(r('obj()===relay()&&dist(parcel().pos,local(...auctionSlot))<1e-9'));
 assert.ok(r(`freightCaseMesh(parcel())===Landmarks.auctionReceipt('case')&&
  freightCaseMesh(relay())===Landmarks.auctionExchange('body')`));
 r(`const origin=relay().pos.slice(),tones=[];sound=n=>tones.push(n);
 restore();scan();interact(relay());advanceExchange(1.1)`);
 assert.ok(r("step().kind==='kill'&&relay().bidRead&&!tractorSalvage(parcel())&&parcel().roll===0"));
 assert.equal(r("tones.filter(n=>n==='exchangeSale').length"),1);
 r('const path=parcel().pos.slice();restore()');
 assert.ok(r('dist(origin,relay().pos)<1e-9&&dist(path,parcel().pos)<1e-9'));
 r('advanceExchange(8);const free=parcel().pos.slice();finishFight()');
 assert.ok(r("step().kind==='salvage'&&dist(free,parcel().pos)<1e-9&&dist(free,origin)>60&&tractorSalvage(parcel())"));
});

test('the original cutter slots, damage, objective and independent lock survive reload',()=>{
 const r=start();
 r(`scan();hurt(wing()[0],1e5);
 const hit=wing()[0],other=wing()[1];
 hit.health=29;hit.shield=0;hit.roll=.52;
 const max=hit.maxShield,model=hit.model;
 objectiveId=other.id;focusId=hit.id;restore()`);
 assert.ok(r("wing().length===2&&obj().name==='Exchange cutter 3'&&target().name==='Exchange cutter 2'"));
 assert.ok(r("target().health===29&&target().shield===0&&target().maxShield===max&&target().model===model&&target().roll===.52"));
});

test('the exchange blocks a tow through its hull and a clear reattachment pays once',()=>{
 const r=start();
 r(`scan();advanceExchange(9);finishFight();
 flight.pos=local(0,0,104);startSalvageTractor(parcel())`);
 assert.ok(r('registerTowBlocked(parcel(),tractorOrigin())&&!parcel().tractor'));
 r(`flight.pos=local(-18,0,-190);startSalvageTractor(parcel());updateSalvageTractor(.26)`);
 assert.ok(r('parcel().tractor.haul>0'));
 r('flight.pos=local(0,0,104);updateSalvageTractor(.07)');
 assert.ok(r('!parcel().tractor&&!flight.tractorTargets.has(parcel())'));
 r(`flight.pos=local(0,0,-215);startSalvageTractor(parcel());updateSalvageTractor(.44);
 const tip=parcel().pos.slice(),cash=p.credits;restore()`);
 assert.ok(r('dist(tip,parcel().pos)<1e-9&&flight.tractorTargets.has(parcel())'));
 r('updateSalvageTractor(2);updateSalvageTractor(2)');
 assert.ok(r('!p.mission&&p.credits===cash+Story[3].reward&&p.chapter===4'));
});

test('an unfinished pickup call holds the closed case before the three evidence shots',()=>{
 const r=start();
 r(`scan();advanceExchange(9);finishFight();
 const [speaker,line]=step().radio.split(' — ');radio={speaker,line};
 AudioDeck.isSpeaking=()=>true;
 startSalvageTractor(parcel());updateSalvageTractor(2)`);
 assert.ok(r("mode==='cine'&&cinema.frames[0].inProgress&&cinemaCam().bid.shot===6"));
 for(const shot of [3,4,5]){
  r('advanceScene()');
  assert.equal(r('cinemaCam().bid.shot'),shot);
 }
});

test('the cover turns on its hinge and the receipt stays inside the closed case',()=>{
 const r=game();
 r(`const poses=[],seen=[];
 const capture={mesh(key,make,pos,size,basis){
  seen.push(key);if(key.endsWith('-lid'))poses.push({pos,basis});
 },glow(){}};
 drawAuctionReceipt(capture,0,3)`);
 assert.ok(r("seen.includes('auction-receipt-case')&&!seen.includes('auction-receipt-slip')"));
 r("for(const t of [0,.24,.55,1.2,4])drawAuctionReceipt(capture,t,0)");
 assert.ok(r(`poses.length===5&&poses.every(({pos,basis})=>[-.69,.69].every(x=>{
  const pin=[x,.085,.726];return dist(mountToWorld(pin,pos,basis,1),pin)<1e-7;
 }))&&poses[0].basis[1][1]>poses[1].basis[1][1]&&poses[1].basis[1][1]>poses[2].basis[1][1]&&
 poses[2].basis[1][1]>poses[3].basis[1][1]&&poses[3].basis[1][1]===poses[4].basis[1][1]`));
});
