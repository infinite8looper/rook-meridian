import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function launch(surveyed=true){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:null,hearthSurvey:1,cressetSurvey:1});
 p.mission={source:'story',index:3,step:1,system:p.system,n:0,departureRevision:2,commandVariant:true,cordonFittings:${surveyed}};
 spawnLocal();enterFlight();let s=escapeState();
 const wing=name=>escapeShips().filter(e=>e.cordonWing===name);
 const down=e=>{e.shield=0;hurt(e,10000,10000,'laser',false)};
 const cold=()=>{save();startPilot('classic');s=escapeState()};
 const mounts=e=>npcWeaponMounts(e,true).map(m=>U.guns[m.index].registry);`);
 return run;
}
test('eleven live cordon seats and four conditional flights keep their assigned Navy loadouts',()=>{
 const run=launch();
 assert.equal(run("escapeShips().filter(e=>e.cordonFit).length"),11);
 const groups=[['Kite','mdmee'],['Red','mde'],['Blue','mde'],['Gold','dme'],['Gold reserve','dmeee'],['Red reserve','dddddd'],['Blue reserve','dddddd']];
 for(const [name,grades] of groups){
  const ships=run(`wing('${name}').map(e=>({grade:e.cordonFit.grade,model:e.model,level:e.pilotLevel,guns:mounts(e),
   hull:e.health,shield:e.shield,field:npcShieldMount(e).hitPoints,cases:npcDispenserMounts(e).map(m=>m.key),darts:e.missileStock,cm:e.cmStock??0}))`);
  assert.equal(ships.length,grades.length,name);
  for(const [i,ship] of ships.entries()){
   const grade=grades[i],hard=grade==='d',easy=grade==='e';
   assert.equal(ship.grade,{e:'easy',m:'medium',d:'difficult'}[grade]);
   assert.ok(ship.model===51&&ship.level===4);
   assert.ok(Math.abs(ship.hull-(hard?328.536:280.8))<1e-6&&Math.abs(ship.shield-(hard?168.6:123.15))<1e-6);
   assert.equal(ship.field,hard?750:548);
   assert.deepEqual([...ship.guns],['Vengeance Mk I','Vengeance Mk I','Magma Hammer Mk I',easy?'Lavablade Mk II':'Lavablade Mk III',...(easy?[]:['Lavablade Mk I Turret'])]);
   assert.deepEqual([...ship.cases],easy?[]:['countermeasure']);assert.equal(ship.cm,easy?0:20);assert.equal(ship.darts,2);
  }
  if(['Kite','Red','Blue','Gold'].includes(name)){
   run(`wing('${name}').slice(1).forEach(down)`);
   const successor=name==='Kite'?'Gold':name+' reserve';
   assert.equal(run(`wing('${successor}').length`),0);
   run(`down(wing('${name}')[0]);cold()`);
  }
 }
 assert.equal(run('s.lost.length'),14);
});
test('the stored flight uses the rotated 45 m Navy seats and an independently saved player-bound dart',()=>{
 const run=launch();
 run(`let lead=escapeShip('Kite0'),wingman=escapeShip('Kite1'),easy=escapeShip('Kite3');
 const offset=V.sub(wingman.pos,lead.pos),axes=V.basis(lead.yaw,lead.pitch,lead.roll);
 const projected=axes.map(axis=>V.dot(axis,offset));
 const friendly=isFriendly(lead)&&isHostile(escapeShip('Red0'));
 s.pursuit=true;s.orbitAge=40;
 // Put the pilot on the actual fixed rail axis, then exercise the normal salvo code.
 lead.pos=[0,80000,0];lead.vel=[0,0,0];let rack=npcLauncherRack(lead,'launcher');
 const placePilot=range=>{flight.pos=V.add(rack.pos,V.mul(rack.basis[2],range))};
 lead.cordonFit.rail.delay=0;placePilot(1050);updateCordonFighter(lead,.05);
 const distant=lead.missileStock;placePilot(600);updateCordonFighter(lead,.05);
 const missile=bolts.find(b=>b.source===lead.id&&b.missileModel),pos=missile.pos.slice(),velocity=missile.vel.slice();
 const clock=lead.cordonFit.rail.delay;
 wingman.fittingHealth={t0:0};wingman.cmStock=7;
 easy.shield=0;collapseNpcField(easy,easy.cordonFit.field);updateCordonFighter(easy,.25);
 cold();lead=escapeShip('Kite0');wingman=escapeShip('Kite1');easy=escapeShip('Kite3');
 const restored=bolts.find(b=>b.source===lead.id&&b.missileModel);`);
 assert.ok(run('projected.every((v,i)=>Math.abs(v-[45,0,-14][i])<1e-6)'));
 assert.ok(run('friendly&&isHostile(lead)&&distant===2&&lead.missileStock===1&&lead.cordonFit.rail.delay===clock'));
 assert.ok(run("restored.companyRound==='pilot'&&!restored.victim&&restored.track>0&&dist(restored.pos,pos)===0&&dist(restored.vel,velocity)===0"));
 assert.ok(run('wingman.fittingHealth.t0===0&&wingman.cmStock===7&&easy.cordonFit.field.rebuild===11.75'));
});
test('existing generic flights retain original poses, damage and pre-issued mounts on Continue',()=>{
 const run=launch(false);
 run("let olderFighter=escapeShip('Kite0');olderFighter.health=38;olderFighter.pos[1]+=12;const spot=olderFighter.pos.slice();cold();olderFighter=escapeShip('Kite0')");
 assert.ok(run('!olderFighter.cordonFit&&olderFighter.model===6&&olderFighter.maxHealth===110&&olderFighter.health===38&&dist(olderFighter.pos,spot)===0'));
});
test('the living target list favors fighters inside 5 km and observes the 2/3 and 3/6 player clamps',()=>{
 const run=launch();
 run(`s.pursuit=true;let shooter=escapeShip('Kite0'),kade=escapeShip('kade');
 const origin=shooter.pos.slice();flight.pos=V.add(origin,[0,0,300]);kade.pos=V.add(origin,[0,0,1600]);
 const attendees=escapeShips().filter(q=>q.cordonFit&&q!==shooter);
 const assign=n=>{delete shooter.cordonFit.target;attendees.forEach((q,i)=>q.cordonFit.target=i<n?'pilot':null)};
 assign(1);const minimum=cordonTarget(shooter,s)===flight;
 assign(4);const exclude=cordonTarget(shooter,s)===kade;kade.pos=V.add(origin,[0,0,5001]);
 const only=cordonTarget(shooter,s)===flight;
 flight.pos=V.add(origin,[0,0,-5001]);const empty=cordonTarget(shooter,s)===null;
 kade.pos=V.add(origin,[0,0,1600]);flight.pos=V.add(origin,[0,0,300]);
 s.reserves=['Red reserve'];assign(2);const more=cordonTarget(shooter,s)===flight;
 assign(7);const cap=cordonTarget(shooter,s)===kade;
 s.larchAllied=true;assign(7);const friend=cordonTarget(shooter,s)!==kade;`);
 assert.ok(run('minimum&&exclude&&only&&empty&&more&&cap&&friend'));
});
