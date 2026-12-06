import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [system,center,radius,fullRange] of [
 ['Bering',[-42717,1050,26245],1000,1250],['Magellan',[-25640,3000,38045],800,1000],
 ['Cortez',[-30429,-1950,-13430],1000,1250]
]){
 test(system+' wreck interference suppresses live contacts and clears on departure',()=>{
  const {run}=game();run(`p.system=${JSON.stringify(system)};p.port=null;p.wayfarerSurvey=1;spawnLocal();enterFlight();
   const pocket=hazardZones.find(z=>z.kind==='sensor interference');
   const nearby=add('traffic','Survey tender',V.add(pocket.pos,[0,0,1500]),{r:7});
   flight.pos=pocket.pos.slice();updateEnvironment(0);const peak=environment.sensorRange,hidden=!sensorVisible(nearby);
   const haze=environment.density;flight.pos=V.add(pocket.pos,[pocket.r,0,0]);updateEnvironment(0);
   const clear=sensorVisible(nearby);focusId=nearby.id;
   flight.pos=pocket.pos.slice();updateEnvironment(0);const lost=focusId===null;
   save();startPilot('free');const restored=environmentAt(flight.pos).sensorRange;
   hazardZones=hazardZones.filter(z=>z.kind!=='sensor interference');
   const underlyingHaze=environmentAt(flight.pos).density;`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(pocket.pos)')),center);
  assert.equal(run('pocket.r'),radius);assert.equal(run('peak'),fullRange);
  assert.equal(run('restored'),fullRange);assert.ok(run('hidden&&clear&&lost&&pocket.hiddenChart'));
  assert.equal(run('haze'),run('underlyingHaze'));
 });
}

test('the recorded receiver warning plays once and gives way to a minefield alert',()=>{
 const {run}=game();run(`p.system='Bering';p.port=null;spawnLocal();enterFlight();
  const pocket=hazardZones.find(z=>z.kind==='sensor interference'),calls=[];
  say=(line,speaker)=>calls.push([line,speaker]);flight.pos=pocket.pos.slice();
  updateEnvironment(0);updateEnvironment(0);
  const first=calls.slice();
  hazardZones.push({name:'Test mines',kind:'minefield',r:500,pos:pocket.pos.slice()});
  updateEnvironment(0);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(first)')),[['Sensor range reduced.','Ship computer']]);
 assert.match(run('calls.at(-1)[0]'),/Test mines/);
 assert.doesNotMatch(run('calls.at(-1)[0]'),/Local signal loss/);
 assert.ok(run("VoiceBank.clips['Ship computer\\nSensor range reduced.']"));
});
