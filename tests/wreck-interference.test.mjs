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
 assert.equal(run('calls.at(-1)[0]'),'Minefield ahead. Watch your approach.');
 assert.ok(run('VoiceBank.clips[VoiceBank.key(...calls.at(-1))]'));
 assert.match(run('environmentHUD()'),/Test mines/);
 assert.doesNotMatch(run('calls.at(-1)[0]'),/Local signal loss/);
 assert.ok(run("VoiceBank.clips['Ship computer\\nSensor range reduced.']"));
});

for(const [system,good,units,turrets] of [['Magellan','Gate/Lane Parts',13,0],['Cortez','Gold',10,6]]){
 test(system+' wreck can be discovered, identified and salvaged inside its interference pocket',()=>{
  const {run}=game();
  run(`arrive(${JSON.stringify(system)});const wreck=world.find(e=>e.outerWreck&&e.kind==='wreck');
   const approach=d=>{flight.pos=V.add(wreck.pos,[0,0,-d]);updateEnvironment(0);flight.notebookCheck=0;updateDiscoveries()};
   const key=JSON.stringify(['wreck',[p.system,wreck.name]]),cargo=${JSON.stringify(good)};
   approach(901);const unseen=!locationKnown(wreck)&&!sensorVisible(wreck)&&!p.notebook[key];
   approach(899);const found=locationKnown(wreck)&&sensorVisible(wreck)&&!p.notebook[key];
   approach(849);const note=p.notebook[key],surveyed=notebookNote(note)===frontierSurveys[p.system][0].note;
   approach(120);const bore=V.basis(wreck.yaw,wreck.pitch,wreck.roll)[2],from=V.sub(wreck.pos,V.mul(bore,120)),end=V.add(wreck.pos,V.mul(bore,80));
   const shot={who:'player',damage:12,vel:V.mul(bore,700)},hit=projectileImpact(shot,from,end);
   if(hit?.entity!==wreck)throw Error('Shot missed the transport');applyProjectileImpact(shot,hit);
   const stores=()=>world.filter(e=>!e.dead&&e.burialSlot!=null&&e.outerWreck),n=stores().length;
   const goods=stores().find(e=>e.good===cargo);focusId=goods.id;
   flight.pos=V.sub(V.add(goods.pos,[0,tractorReach+1,0]),tractorOrigin([0,0,0]));collect(true);const tooFar=!goods.tractor&&!p.cargo[cargo]&&stores().length===n;
   const g=U.guns.findIndex(g=>g.registry==='Starbeam Turret'),before=inventoryCounts()[g]||0;
   for(const pod of stores()){flight.pos=V.add(pod.pos,[0,0,-60]);focusId=pod.id;collect(true);updateSalvageTractor(2)}
   save();startPilot('free');const fresh=world.find(e=>e.outerWreck&&e.kind==='wreck');`);
  assert.ok(run('unseen&&found&&surveyed&&tooFar'));
  assert.equal(run('n'),turrets?2:1);assert.equal(run('p.cargo[cargo]'),units);
  assert.equal(run('(inventoryCounts()[g]||0)-before'),turrets);
  assert.ok(run("!stores().length&&fresh.salvaged&&locationKnown(fresh)&&p.notebook[key].name===fresh.name"));
 });
}
