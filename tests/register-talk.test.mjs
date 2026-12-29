import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

// The real chapter, accepted from the real dispatch, on its charted route.
function underWay(chapter,system){
 const session=game({startFree:false});
 session.run(`mountViewer=renderPortVista=()=>{};updateFlightConsole=()=>{};Math.random=seeded('third vale');
  p=newPilot('register');p.chapter=${chapter};p.system='${system}';p.port=null;p.visited.push('${system}');spawnLocal();enterFlight();
  startMission('story',${chapter});advanceScene(true);
  var legs=registerTalk[${chapter}],said=[],air=say;
  say=(line,speaker,...rest)=>{if(Object.values(legs).flat().some(l=>l[1]===line))said.push([speaker,line]);return air(line,speaker,...rest)};
  var fly=seconds=>{for(let i=0;i<seconds*10&&mode==='flight';i++)updateFlight(.1)};`);
 return session;
}

for(const [chapter,system] of [[6,'Cambridge'],[8,'Kyushu']])test('each system on the way to chapter '+(chapter+1)+' has its own exchange, in order',()=>{
 const {run}=underWay(chapter,system);
 assert.equal(run("p.mission.index+'/'+p.mission.step+'/'+mode"),chapter+'/0/flight');
 const route=JSON.parse(run('JSON.stringify(chartedPath(p.system,p.mission.system))')).slice(1,-1);
 assert.deepEqual(route,JSON.parse(run('JSON.stringify(Object.keys(legs))')));
 for(const system of route){
  run(`said.length=0;arrive('${system}')`);
  // Keep the same 750 flight updates within the per-evaluation VM budget.
  for(let i=0;i<5;i++)run('fly(15)');
  assert.equal(run('JSON.stringify(said)'),run(`JSON.stringify(legs['${system}'])`),system);
  // The exchange never plays a second time in the same system.
  run(`said.length=0;fly(20)`);
  assert.equal(run('said.length'),0,system);
 }
});

test('a reload carries on from the next line, and another chapter stays quiet',()=>{
 const {run}=underWay(6,'Cambridge');
 run("arrive('Kyushu');for(let i=0;i<600&&!said.length;i++)updateFlight(.1)");
 assert.equal(run('said.length'),1);
 run("save();startPilot('register');fly(60)");
 assert.equal(run('JSON.stringify(said)'),run('JSON.stringify(legs.Kyushu)'));
 run("said.length=0;p.mission=null;p.chapter=9;arrive('Leeds');fly(40)");
 assert.equal(run('said.length'),0);
});

test('an order or an attack takes the channel at once, and the line it cut off is said again',()=>{
 const {run}=underWay(8,'Kyushu');
 const next=n=>run(`for(let i=0;i<900&&said.length<${n};i++)updateFlight(.1);said.length`);
 run("arrive('Honshu')");
 assert.equal(next(1),1);
 run("say('Hold your heading.','Lane control');updateFlight(.1)");
 assert.equal(run('radio.line'),'Hold your heading.');
 assert.equal(next(3),3);
 assert.equal(run('said.slice(0,3).map(s=>Object.values(legs.Honshu).findIndex(l=>l[1]===s[1])).join()'),'0,0,1');
 run("const foe=makeEnemy(V.add(flight.pos,[900,0,0]),true);updateFlight(.1)");
 assert.ok(!run('radio?.line===said[2][1]'),'the call went on during the attack');
 run('for(let i=0;i<150;i++)updateRegisterTalk(.1)');
 assert.equal(run('said.length'),3,'a call went out during the attack');
 run("foe.dead=true;radio=null;fly(60)");
 assert.equal(run('JSON.stringify(said.slice(3))'),run('JSON.stringify(legs.Honshu.slice(1))'));
});

test('every line has its recording',()=>{
 const {run}=game({startFree:false});
 const files=JSON.parse(run('JSON.stringify(Object.values(registerTalk).flatMap(legs=>Object.values(legs).flat()).map(([who,line])=>VoiceBank.clips[VoiceBank.key(line,who)]||line))'));
 assert.equal(files.length,20);
 for(const file of files)assert.ok(existsSync(new URL('../'+file,import.meta.url)),file);
});
