import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

// The real chapter, accepted from the real dispatch, on its charted route.
function underWay(){
 const session=game({startFree:false});
 session.run(`mountViewer=renderPortVista=()=>{};updateFlightConsole=()=>{};Math.random=seeded('third vale');
  p=newPilot('register');p.chapter=6;p.system='Cambridge';p.port=null;p.visited.push('Cambridge');spawnLocal();enterFlight();
  startMission('story',6);advanceScene(true);
  var said=[],air=say;say=(line,speaker,...rest)=>{if(Object.values(registerTalk).flat().some(l=>l[1]===line))said.push([speaker,line]);return air(line,speaker,...rest)};
  var fly=seconds=>{for(let i=0;i<seconds*10&&mode==='flight';i++)updateFlight(.1)};`);
 return session;
}

test('each system on the way to the tender has its own exchange, in order',()=>{
 const {run}=underWay();
 assert.equal(run("p.mission.index+'/'+p.mission.step+'/'+mode"),'6/0/flight');
 const route=run('JSON.stringify(chartedPath(p.system,p.mission.system))');
 assert.deepEqual(JSON.parse(route).slice(1,-1),JSON.parse(run('JSON.stringify(Object.keys(registerTalk))')));
 for(const system of JSON.parse(route).slice(1,-1)){
  run(`said.length=0;arrive('${system}');fly(75)`);
  assert.equal(run('JSON.stringify(said)'),run(`JSON.stringify(registerTalk['${system}'])`),system);
  // The exchange never plays a second time in the same system.
  run(`said.length=0;fly(20)`);
  assert.equal(run('said.length'),0,system);
 }
});

test('a reload carries on from the next line, and another chapter stays quiet',()=>{
 const {run}=underWay();
 run("arrive('Kyushu');for(let i=0;i<600&&!said.length;i++)updateFlight(.1)");
 assert.equal(run('said.length'),1);
 run("save();startPilot('register');fly(60)");
 assert.equal(run('JSON.stringify(said)'),run('JSON.stringify(registerTalk.Kyushu)'));
 run("said.length=0;p.mission=null;p.chapter=8;arrive('Leeds');fly(40)");
 assert.equal(run('said.length'),0);
});

test('every line has its recording',()=>{
 const {run}=game({startFree:false});
 const files=JSON.parse(run('JSON.stringify(Object.values(registerTalk).flat().map(([who,line])=>VoiceBank.clips[VoiceBank.key(line,who)]||line))'));
 for(const file of files)assert.ok(existsSync(new URL('../'+file,import.meta.url)),file);
});
