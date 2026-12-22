import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function arrive(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,port:null,wayfarerSurvey:1});
 const u={calls:[],heard:[],homeAge:42,departure:true,signalAt:35,departureAt:120,joined:true};
 p.mission={source:'story',index:3,step:5,system:p.system,n:0,departureRevision:2,
  outlaw:{ships:{},lost:[],leg:'hunters',ice:u}};
 spawnLocal();enterFlight();const port=laneRoutePort('Mactan Base'),kade=world.find(e=>e.lanternGuide==='kade');
 flight.pos=V.add(port.pos,[0,0,-1100]);kade.pos=V.add(port.pos,[360,0,-1100]);focusId=port.id;
 u.heard.push('mineLight');u.calls=['mineClear'];radio=null;updateLanternClearance(.01);`);
 return run;
}

test('the two seeded ice banks leave the ring clear and match the arrival view',()=>{
 const run=arrive();
 run(`const floes=world.filter(e=>e.wayfarerTail),ring=laneRoutePort('gate:New York'),frame=wayfarerTailFrame();
 const lead=floes[0],basis=V.basis(ring.yaw,0),eye=frame(0,0,240),v=V.sub(lead.pos,eye);
 const k=.5/(Math.tan(.54)*V.dot(v,basis[2]));
 const x=.5+k*V.dot(v,basis[0])*9/16,y=.5-k*V.dot(v,basis[1]);`);
 assert.ok(run("regionArt()==='wayfarer'&&floes.length>=48&&wayfarerIceKey(lead)==='wayfarer-split'"));
 assert.ok(run("x>.21&&x<.29&&y>.35&&y<.43"));
 assert.ok(run('floes.every(e=>segmentGap(ring.pos,frame(0,0,3700),e.pos)>e.r+140)'));
 assert.ok(run("floes.every(e=>world.every(f=>e===f||f.kind!=='rock'||dist(e.pos,f.pos)>e.r+f.r+59))"));
 assert.ok(run('JSON.stringify(wayfarerDustTrail(frame))===JSON.stringify(wayfarerDustTrail(frame))'));
});

test('Kade answers once on the actual lamp when Rook stays silent',()=>{
 const run=arrive();
 assert.ok(run('radio.flightOrder==="mineClear"&&u.flashRequestAt===u.homeAge'));
 run('updateLanternClearance(1.5)');
 assert.ok(run('!kade.signalFlash&&u.guideFlashAt==null'));
 run('updateLanternClearance(.1);const at=u.guideFlashAt;flashPilotSignal()');
 assert.ok(run("kade.signalFlash&&at===u.homeAge&&!p.lanternAcknowledged&&u.replyAt==null&&lanternLampReading(port).includes('KADE ANSWERED')"));
 run('updateLanternClearance(.9)');
 assert.ok(run("!kade.signalFlash&&at===u.guideFlashAt&&lanternWatchLamp(0,u)===1&&sensorAction(port,1100)?.[0]!=='sensorcmd:BracketRight'"));
});

test('a pilot reply suppresses the fallback and counts the surviving flight',()=>{
 const run=arrive();
 run("p.lanternMissing=['cutter3'];flashPilotSignal();updateLanternClearance(2)");
 assert.ok(run("!kade.signalFlash&&u.guideFlashAt==null&&p.lanternAcknowledged===5&&lanternLampReading(port).includes('5 HOME')"));
});

test('the dock notice reflects the pilot, lookout and cutter roster at Lantern only',()=>{
 const run=arrive();
 assert.equal(run('lanternConcourse()'),'');
 assert.match(run("DisplayNames.text(lanternBrief())"),/Mair Bell offered/);
 assert.doesNotMatch(run("DisplayNames.text(lanternOrders().join(' '))"),/Vale/);
 assert.match(run("p.port='Mactan Base';u.guideFlashAt=20;DisplayNames.text(lanternConcourse())"),/Kade answered.*Mair Bell has/);
 assert.match(run("delete u.guideFlashAt;p.lanternAcknowledged=5;p.lanternMissing=['cutter3'];lanternConcourse()"),/you flashed back.*one cutter/);
 assert.equal(run("p.port='Freeport 4';lanternConcourse()"),'');
});
