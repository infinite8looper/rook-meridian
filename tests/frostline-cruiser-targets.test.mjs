import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function returnBattle(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,prisonSurvey:1,zone21Survey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:{ward:{},kade:{},cruiserEscort0:{}},ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);updateFlight(.02);
 const state=()=>expeditionState(),r=()=>state().prisonReturn,shipAt=role=>expeditionShip(role);
 const north=()=>shipAt('recoveryCruiser0'),aster=()=>shipAt('recoveryCruiser1'),lark=()=>shipAt('recoveryCruiser2');
 const hulls=()=>[north(),aster(),lark()].map(q=>[q.pos.slice(),q.yaw,q.pitch,q.roll]);
 const rangePoint=(q,key)=>{const m=cedarGunLayout(q).mounts.find(a=>a.key===key),g=cedarGunPose(q,m);
  return V.add(g.muzzle,V.add(V.mul(g.base[2],230),V.mul(g.base[1],150)))};
 const contacts=(e=north())=>recoveryBattleContacts(e,r(),laneRoutePort(ferryName));
 const watch=n=>{for(let k=0;k<n;k++){r().clock+=.025;moveRecoveryShip(north(),state(),.025)}};
 const openMouth=()=>{flight.pos=V.add(slateSurveyPoint(...recoveryMouthFix),[4999,0,0]);updateRescueFlight(.025)};
 const again=()=>{save();startPilot('classic')};`);
 return run;
}

test('the mouth changes Navy hostility to surviving prison escorts; different batteries fire on both sides while the pilot is out of weapon range',()=>{
 const run=returnBattle();
 run(`const starting=JSON.stringify(hulls()),kade=shipAt('kade'),ward=shipAt('ward');
 kade.pos=rangePoint(north(),'l501');ward.pos=rangePoint(north(),'l502');kade.vel=[0,0,0];ward.vel=[0,0,0];
 watch(90);const friendly=!contacts().includes(ward)&&!contacts().includes(kade)&&!bolts.some(b=>b.source===north().id);
 openMouth();flight.pos=V.add(north().pos,[0,4600,0]);watch(470);
 const targets=bolts.filter(b=>b.source===north().id).map(b=>[b.mount,b.victimRole]);
 const split=targets.some(([k,v])=>k==='l501'&&v==='kade')&&targets.some(([k,v])=>k==='l502'&&v==='ward');
 const saved=JSON.stringify([north().weaponBank.targetWatch,north().cedarGunStates,north().cedarGunScan]);
 const current=hulls();again();const reopened=JSON.stringify([north().weaponBank.targetWatch,north().cedarGunStates,north().cedarGunScan]);
 const restoredShots=bolts.filter(b=>b.recoveryGun&&b.cedarGunRole==='recoveryCruiser0');`);
 assert.ok(run('friendly&&r().mouthAt!=null&&split'),run('JSON.stringify(targets)'));
 assert.ok(run("starting===JSON.stringify(current)&&starting===JSON.stringify(hulls())&&saved===reopened&&restoredShots.length>0&&restoredShots.every(b=>b.source===north().id)"));
});

test('the carrier joins Navy gun contacts on decloak, while surviving escorts remain eligible and the carrier waits for Rook’s completed call',()=>{
 const run=returnBattle();
 run(`openMouth();r().revealAt=r().clock;const ferry=bringCarrierToMeridian();fitTidalGuns(ferry,r());
 const at=t=>{r().clock=r().revealAt+t;return contacts().includes(ferry)};
 const before=at(2.99999),after=at(3),crew=contacts().includes(shipAt('ward'));
 updateFrostlineRecovery(state(),.04);
 const quiet=!r().heard.includes('carrierWake')&&!(ferry.cedarGunScan>0);
 r().heard.push('carrierWake');updateFrostlineRecovery(state(),.04);
 const answered=ferry.cedarGunScan>0;
 const scope=contacts().every(q=>q===flight||q===ferry||!q.dead&&q!==north());
 shipAt('ward').docked=true;shipAt('kade').cloak=1;const filtered=!contacts().includes(shipAt('ward'))&&!contacts().includes(shipAt('kade'));`);
 assert.ok(run('!before&&after&&crew&&quiet&&answered&&scope&&filtered'));
});

test('a cruiser’s axial cannon follows its current ship order between the independent carriage scans',()=>{
 const run=returnBattle();
 run(`openMouth();const cruiser=north(),ward=shipAt('ward'),kade=shipAt('kade');cruiser.cedarGunScan=.12;
 updateRecoveryCapitalGuns(cruiser,ward,.01,r());const first=cruiser.cedarGunStates.axial.target;
 cruiser.cedarGunStates.l501.target=kade.expeditionRole;
 updateRecoveryCapitalGuns(cruiser,flight,.01,r());const second=cruiser.cedarGunStates.axial.target;
 updateRecoveryCapitalGuns(cruiser,null,.01,r());const last=cruiser.cedarGunStates.axial.target;
 const turret=cruiser.cedarGunStates.l501.target;`);
 assert.deepEqual([...run('[first,second,last,turret]')],['ward','pilot',undefined,'kade']);
});

test('a pre-target-manager pilot keeps its pose and damaged case and initializes a watch only when flight resumes',()=>{
 const run=returnBattle();
 run(`openMouth();const q=lark(),savedPos=V.add(q.pos,[6,11,-2]);q.pos=savedPos.slice();q.yaw+=.053;q.fittingHealth={l504:13.5};delete q.weaponBank;
 const heading=q.yaw;again();const restored=lark();
 const intact=dist(savedPos,restored.pos)===0&&heading===restored.yaw&&restored.fittingHealth.l504===13.5;
 moveRecoveryShip(restored,state(),.025);const watchState=restored.weaponBank.targetWatch;
 const future=watchState.next>=r().clock&&watchState.next<=r().clock+1;`);
 assert.ok(run('intact&&future&&watchState.role==null'));
});
