import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function warrant(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Magellan',port:null,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};spawnLocal();enterFlight();
 let s=outlawState();flight.pos=outlawShip('kade').pos.slice();updateOutlaw(.1);updateOutlaw(3.01);
 let e=outlawShip('wing1');flight.pos=V.add(e.pos,[0,0,-110]);
 const cold=()=>{save();startPilot('classic');s=outlawState();e=outlawShip('wing1')};
 const beam=()=>{const frame=npcShieldFrame(e,npcShieldMount(e)),up=frame.basis[1],start=V.add(frame.center,V.mul(up,20));
 fireBeam(start,V.mul(up,-1),{range:30,damage:35,shieldDamage:5,kind:'laser',color:'#fff',beamLife:.1,beamWidth:.1},'test')};`);
 return run;
}
test('a traced generator is exposed only while the shield is down, and its destruction survives Continue without spill into the hull',()=>{
 const run=warrant();
 run(`const mount=npcShieldMount(e),full=e.shield,body=e.health;beam();const protectedCase=!e.fittingHealth?.shield&&e.shield<full;
 hurt(e,.1,e.shield-5,'laser',false);scanShip(e);selectTargetFitting(e,targetFittingRows(e).find(m=>m.key==='shield'));
 const frame=npcShieldFrame(e,mount),onSight=dist(aimSolution(e,600,flight.pos,true),frame.center)<1e-9;
 beam();const partial=e.fittingHealth.shield;scanShip(e);const scan=e.scanReport.generator; cold();
 const restored=e.fittingHealth.shield===partial&&e.trackedGun==='shield';beam();beam();const gone=e.maxShield===0&&e.shield===0&&e.health===body; cold();
 updateIceField(e,1000);scanShip(e); const seen=[];visitNpcEquipment(e,{mesh:key=>seen.push(key)});`);
 assert.ok(run('protectedCase&&onSight&&restored&&gone'));
 assert.equal(run('partial'),548*.15-35);
 assert.equal(run('scan.condition'),58);
 assert.ok(run("e.maxShield===0&&e.shield===0&&e.health===body&&e.scanReport.generator.condition===0&&e.scanReport.shieldType==='No shield fitted'"));
 assert.ok(run("!seen.some(key=>key.startsWith('mounted-shield-'))&&npcWeaponMounts(e).length===3&&npcLauncherMounts(e).length===1&&e.mineStock===5"));
});
test('mission protection limits the case without healing earlier damage, and former warrant loadouts gain no socket on Continue',()=>{
 const run=warrant();
 run(`s.ice.sent=true;s.ice.hail=false;const principal=outlawShip('wing0');principal.shield=0;
 const m=npcShieldMount(principal);hitNpcFitting(principal,m,500,null,true);const floor=principal.fittingHealth.shield;
 principal.fittingHealth.shield=.3;hitNpcFitting(principal,m,500,null,true);const low=principal.fittingHealth.shield;
 s.ice.hail=true;hitNpcFitting(principal,m,500,null,true);delete s.ice.warrantFit;cold();`);
 assert.ok(run('Math.abs(floor-.822)<1e-12&&low===.3&&principal.fittingHealth.shield===0'));
 assert.ok(run("!npcShieldMount(e)&&!targetFittingRows(e).some(m=>m.key==='shield')"));
});
