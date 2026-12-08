import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function postBattle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();let s=outlawState(),u=s.raid;u.launchKade=u.incoming=true;u.incomingAt=0;buildLanternRaid(s);
 const kade=()=>raidShips().find(e=>e.outlawRole==='kade'),mine=()=>raidPort(),hole=()=>surveyGate('Leeds');
 kade().docked=false;delete kade().npcPort;kade().pos=V.add(mine().pos,[400,25,560]);flight.pos=V.add(kade().pos,[40,10,-50]);
 armLanternRaid(s);for(const e of raidFoes())hurt(e,1e6,1e6,'pulse',false);
 const tickOrders=()=>{updateRadio(.05);updateOutlaw(.05)};
 const playTo=key=>{for(let i=0;i<8000&&radio?.flightOrder!==key;i++)tickOrders();return radio?.flightOrder===key};
 const again=()=>{save();startPilot('classic');s=outlawState();u=s.raid};`);
 return run;
}

test('Bell clears only the Greyhaven hole after her farewell. Kade’s first parting call releases the plotted objective and formation',()=>{
 const run=postBattle();
 assert.ok(run("playTo('farewell')&&!outlawCrossing(hole())"));
 run("maneuver('formation',kade());const joined=flight.auto===kade().id;again();playTo('split')");
 assert.ok(run("joined&&!s.open&&outlawCrossing(hole())&&!outlawCrossing(surveyGate('Manchester'))&&flight.auto===kade().id&&obj()!==hole()"));
 run("again();playTo('wait');const position=kade().pos.slice();flyLanternRaid(kade(),s,.1);const other=surveyGate('Manchester');");
 assert.ok(run("s.open&&flight.auto==null&&obj()===hole()&&u.heard.includes('split')&&!u.heard.includes('promise')&&dist(position,other.pos)>dist(kade().pos,other.pos)"));
 run("const cutter=outlawShip('cutter0');maneuver('formation',cutter)");
 assert.ok(run("!flight.auto&&!pilotControlState('wing',cutter,'manual').available"));
});

test('Rook’s own one-kilometre crossing silently removes Kade on her independent route and survives a reload without a loss',()=>{
 const run=postBattle();run("playTo('wait');flight.pos=V.add(hole().pos,[1000,0,0]);updateOutlaw(.01)");
 assert.ok(run("kade()&&!u.exitApproach&&!s.departed&&dist(kade().pos,flight.pos)>1000"));
 run("flight.pos[0]-=.01;const oldEffects=eventsFX.length;updateOutlaw(.01);const silent=eventsFX.length===oldEffects;again()");
 assert.ok(run("silent&&s.departed&&u.exitApproach&&!kade()&&!s.ships.kade&&!s.lost.includes('kade')&&outlawCrossing(hole())"));
});

test('a saved earlier Greyhaven approach retires the old Kade seat even after the pilot has flown back from the hole',()=>{
 const run=postBattle();run("s.open=true;u.exitApproach=true;again();updateOutlaw(.01);again()");
 assert.ok(run("s.departed&&!kade()&&outlawCrossing(hole())&&u.exitApproach&&!s.lost.includes('kade')"));
});

test('the three named defenders hold fire on Rook for the sortie despite hostile faction standing',()=>{
 const run=postBattle();
 run(`p.rep['Lane Hackers']=-90;const guns=world.filter(e=>e.iceBattery!=null);
 const cold=guns.every(e=>!isHostile(e)&&contactDisposition(e)==='Neutral')&&contactDisposition(raidPort())==='Neutral';
 guns[1].retaliating=true;const individual=guns.map(isHostile);delete p.mission.outlaw.raid;
 const regional=guns.every(isHostile);`);
 assert.equal(run('guns.length'),3);assert.ok(run("cold&&individual.join()==='false,true,false'&&regional"));
});
