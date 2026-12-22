import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function approach(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:7};
 spawnLocal();enterFlight();
 const s=()=>passageState(),lead=()=>passageShip('lead'),wing=()=>passageShip('wing');
 const pilot=()=>passageHelmControl(),reload=()=>{save();startPilot('classic')};
 Object.assign(s(),{phase:'travel',mark:4,convoyOrders:true,entrance:true});
 buildStage(false);
 lead().pos=passagePoint(-34010,-200,62219);
 wing().pos=V.add(lead().pos,[120,50,0]);
 flight.pos=V.add(lead().pos,[0,40,-120]);
 focusId=lead().id;maneuver('formation',lead());
 const trigger=()=>{updatePassage(.05);updatePassage(.05)};`);
 return run;
}

test('the mine warning, cover order and marked attack survive Continue without moving the impact clock',()=>{
 const run=approach();
 assert.match(run('passageRosterStatus(s())'),/Depot/);
 run(`trigger();const originalDelay=s().delay;
 const seek=[];AudioDeck.speak=(line,voice,time)=>seek.push([line,voice,time]);
 AudioDeck.recordedTime=key=>key===VoiceBank.key(barreraRadio.contact[1],'Iona')?1.32:null;
 updatePassage(.3);
 consoleCommand('bridge/lead');consoleCommand('cover');`);
 assert.equal(run('s().cover'),'lead');
 assert.match(run('passageRosterStatus(s())'),/Alder · 3 attackers · covered/);
 run("consoleCommand('report');const selected=target()?.passageRole;reload()");
 assert.ok(run("target().passageFoe&&target().passageRole===selected&&flight.auto===lead().id"));
 assert.deepEqual(Array.from(run("seek.at(-1)")), [run('barreraRadio.contact[1]'),'Iona',1.32]);
 assert.ok(run("s().mineReported&&!s().mineGone&&s().delay===originalDelay-.3&&!s().calls.includes('contact')"));
 run("AudioDeck.recordedTime=()=>null;updatePassage(s().delay-.1)");
 assert.ok(run("!s().mineGone"));
 run("updatePassage(.2);const hurtAlder=lead().health;reload();updatePassage(.1)");
 assert.ok(run("s().mineGone&&s().cover==='lead'&&lead().health===hurtAlder"));
});

test('saving in the caption interval after a warning does not restart a finished recording',()=>{
 const run=approach();
 run("trigger();AudioDeck.recordedTime=()=>1.7;updatePassage(.1)");
 assert.equal(run("s().depotAir.time"),1.7);
 run("AudioDeck.recordedTime=()=>null;updatePassage(.1)");
 assert.ok(run("!s().depotAir&&s().delay>0&&radio.depot==='contact'"));
 run("const remaining=s().delay;reload()");
 assert.ok(run("!radio?.depot&&s().delay===remaining&&s().mineReported&&!s().mineGone"));
});

test('a pilot can break formation, defend a marked carrier, then rejoin without chasing a retreating raider',()=>{
 const run=approach();
 run("trigger();const raider=passageShip('raider1');focusId=raider.id;raider.pos=V.add(lead().pos,[0,0,2100])");
 assert.equal(run("pilot().label"),'Break formation');
 run("const old=pilot().action;doAction(old);doAction(old)");
 assert.ok(run("!flight.auto&&target()===raider&&!pilot()"));
 run("raider.pos=V.add(lead().pos,[75,0,310]);const follow=pilot().action;doAction(follow)");
 assert.ok(run("flight.auto===raider.id&&flight.autoMode==='track'"));
 run("manualFlight(false);focusId=raider.id;reload()");
 assert.ok(run("!flight.auto&&target().passageRole==='raider1'"));
 run(`s().relief=true;s().mineGone=true;
   for(const e of world.filter(q=>q.passageFoe))e.dead=true;
   updatePassage(.1);doAction(follow)`);
 assert.equal(run('s().phase'),'travel');
 assert.match(run('passageRosterStatus(s())'),/Rejoin Alder/);
 run("if(pilot().key==='select'||pilot().key==='KeyN')doAction(pilot().action);doAction(pilot().action)");
 assert.equal(run("flight.auto===lead().id&&flight.autoMode==='formation'"),true);
 assert.match(run('passageRosterStatus(s())'),/Fourth buoy/);
});

test('the rendezvous leaves a physical berth above the beacon for both ships',()=>{
 const run=approach();
 run(`for(const e of [lead(),wing()])e.dead=true;
  Object.assign(s(),{phase:'meet',poses:{}});
  buildPassage();`);
 assert.ok(run(`[lead(),wing()].every(e=>dist(e.pos,passageMark(0).pos)>e.r+passageMark(0).r)`));
 assert.equal(run('skinFor(wing())'),run("skinFor({model:32,paleArrivalRole:'wing'})"));
 assert.ok(run("skinFor(wing())!==skinFor({model:32})"));
});

test('the mine nose, damaged grille and flying shutters share a port-side impact frame',()=>{
 const run=approach();
 run(`trigger();
 const shipAxes=V.basis(lead().yaw,lead().pitch,lead().roll);
 const hit=passageDriveContact(lead(),shipAxes),seen=[];
 const camera={gl:true,cam:{eye:V.add(hit,[5,30,-15])},mesh(...args){seen.push(args)},beam(){},glow(){},card(){}};
 const near=()=>{seen.length=0;drawPassageStrike(camera,lead(),shipAxes,s())};
 const cover=Models.ship(33).driveCover,shattered=Models.ship(33,undefined,false,true);
 s().delay=0;near()`);
 assert.ok(run(`cover[0]<0&&cover[2]<-1.3&&
  meshContact(Models.ship(33),V.add(cover,[0,.005,0]),[0,-1,0],.006)&&
  shattered!==Models.ship(33)&&dist(shattered.driveCover,cover)<1e-9`));
 assert.ok(run(`seen.length===1&&seen[0][0]==='passage-mine'&&
   dist(mountToWorld([0,0,2],seen[0][2],seen[0][4],seen[0][3]),hit)<.001`));
 run(`strikePassageDrive(s(),lead());s().age+=.13;near();`);
 assert.ok(run(`dist(hit,s().driveImpact.at)<.001&&seen.length===3&&seen.every(row=>row[0]==='loose-shutter')`));
 run(`const debrisAt=seen.map(row=>row[2]);lead().pos=V.add(lead().pos,[50,0,100]);near()`);
 assert.ok(run("seen.every((row,i)=>dist(row[2],debrisAt[i])<.001)"));
 run("s().age+=7;near()");
 assert.equal(run("seen.length"),0);
});

test('Alder holds through the flash and eases clear of the depot on one engine after Continue',()=>{
 const run=approach();
 run(`trigger();strikePassageDrive(s(),lead());
 const at=lead().pos.slice(),path=t=>driveClearOfDepot(lead(),s(),t);
 path(.35);`);
 assert.ok(run("dist(at,lead().pos)<1e-8&&V.len(lead().vel)===0"));
 run(`path(1);const rising=V.len(lead().vel);
  path(3);const cruise=V.len(lead().vel);const moved=lead().pos.slice();
  s().age=s().mineAt+3;reload();path(3);`);
 assert.ok(run("rising>0&&rising<cruise&&dist(moved,lead().pos)<1e-6"));
 run(`path(7.4);const braking=V.len(lead().vel);path(8)`);
 assert.ok(run("braking<cruise&&braking>0&&V.len(lead().vel)<1e-8&&Math.abs(dist(at,lead().pos)-520)<.001"));
});
