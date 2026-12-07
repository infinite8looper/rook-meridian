import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Texas');const depot=()=>world.find(e=>e.texasDepot),parcel=i=>world.find(e=>e.coldStoreCase===i&&!e.dead);
  const position=local=>mountToWorld(local,depot().pos,coldStoreBasis(depot()),1);
  const strike=(local,amount,who='player')=>{
   const origin=position([local[0]-60,...local.slice(1)]),end=position([local[0]+60,...local.slice(1)]);
   const shot={who,damage:retailGunDamage(amount).damage};
   const impact=projectileImpact(shot,origin,end);
   if(impact)resolveProjectileContact(shot,impact);
   return impact;
  };
  const reload=()=>{save();startPilot('free')};`);
 return run;
}

test('Texas has a tilted four-arm frame with one independently hittable green cargo pod',()=>{
 const run=visit();
 assert.ok(run("depot().kind==='wreck'&&depot().entry==='Texas/Cold Store'&&depot().podHP===4000"));
 assert.ok(run("dist(depot().pos,[-44985,-39,40579])<1e-8&&dist(coldStoreBasis(depot())[2],[0,.5,Math.sqrt(.75)])<1e-8"));
 assert.ok(run('!strike([0,0,15],5000)&&!strike([0,6.9,-14.85],5000)'));
 assert.ok(run('strike([0,10,15],5000).entity===depot()&&depot().podHP===4000'));
 assert.ok(run('strike(coldStorePod,3999).mount.coldStorePod&&depot().podHP===1'));
 run('reload()');
 assert.ok(run('depot().podHP===1&&!parcel(0)'));
 run('strike(coldStorePod,1)');
 assert.ok(run('depot().podHP===0&&depot().salvaged&&parcel(0).amount===30&&parcel(1).amount===10'));
 assert.ok(run('dist(parcel(0).pos,coldStorePodPosition(depot()))<1e-9&&dist(parcel(0).pos,parcel(1).pos)===0'));
 assert.ok(run('V.len(parcel(0).vel)<30&&V.len(parcel(1).vel)<30'));
});

test('the two loose lots drift, survive a partial haul and retain their own receipts on return',()=>{
 const run=visit();
 run(`strike(coldStorePod,4000);p.cargo={Water:holdSize()-4};
  const initial=parcel(0).pos.slice(),velocity=parcel(0).vel.slice();
  updateFlight(.04);const drift=dist(parcel(0).pos,V.add(initial,V.mul(velocity,.04)));
  flight.pos=V.add(parcel(0).pos,[-350,0,0]);
  focusId=parcel(0).id;keyFlight('KeyB',{shiftKey:true});
  updateSalvageTractor(.52);const mid=parcel(0).pos.slice(),pull=parcel(0).tractor.haul;reload();`);
 assert.ok(run('pull>0&&pull<1&&focusId===parcel(0).id&&parcel(0).tractor.haul===pull&&dist(mid,parcel(0).pos)===0'));
 assert.ok(run('drift<1e-8&&dist(velocity,parcel(0).vel)===0'));
 run('updateSalvageTractor(1);reload();');
 assert.ok(run('p.cargo.Superconductors===4&&parcel(0).amount===26&&parcel(1).amount===10&&!parcel(0).tractor'));
 run("arrive('Bering');arrive('Texas');delete p.cargo.Water;p.ship=U.ships.findIndex(s=>s.cargo>=40);flight.pos=V.add(parcel(1).pos,[0,0,-140]);");
 run("keyFlight('KeyB',{});updateSalvageTractor(2);reload();");
 assert.ok(run('p.cargo.Superconductors===40&&!parcel(0)&&!parcel(1)&&depot().podHP===0'));
});

test('one area event damages only the mounted shell, and a non-player break pays no goods',()=>{
 const run=visit();
 run(`const yield100=retailGunDamage(100);
 const blast={...yield100,blast:5,radius:5,fuse:1};
 distributeAreaBlast(areaBlastEvent({who:'player',vel:[1,0,0],...yield100},blast,coldStorePodPosition(depot())),
  {entity:depot(),mount:{coldStorePod:true},point:coldStorePodPosition(depot())});
 `);
 assert.equal(run('depot().podHP'),3900);
 run("strike(coldStorePod,3900,'enemy');reload()");
 assert.ok(run('depot().salvaged&&depot().podHP===0&&!parcel(0)&&!parcel(1)'));
});

test('further gunfire can destroy a released crate without splitting it or touching its sibling',()=>{
 const run=visit();
 run(`strike(coldStorePod,4000);parcel(0).pos=position([80,0,0]);parcel(1).pos=position([80,20,0]);
 const shootLot=amount=>{
  const box=parcel(0),from=V.add(box.pos,[-15,0,0]),to=V.add(box.pos,[15,0,0]);
  const shot={who:'player',damage:retailGunDamage(amount).damage};
  resolveProjectileContact(shot,projectileImpact(shot,from,to));
 };
 shootLot(249);reload();`);
 assert.ok(run('parcel(0).blastHitPoints===1&&parcel(0).amount===30'));
 run('shootLot(1);reload()');
 assert.ok(run('!parcel(0)&&parcel(1).amount===10&&p.coldStore.cases.length===2'));
});

test('a saved pilot already airborne on the earlier Texas chart gains the depot on the next fresh visit',()=>{
 const run=visit();
 run("save();delete p.coldStoreSurvey;save();startPilot('free')");
 assert.ok(run('!depot()&&world.some(e=>e.outerWreck)'));
 run("arrive('Bering');arrive('Texas')");
 assert.ok(run('depot().podHP===4000&&p.coldStoreSurvey===1'));
});

test('the wreck viewer updates its fitted model when the pod has been physically destroyed',()=>{
 const run=visit();
 run(`const d=depot();observeContact(d,'Visual identification');
  const record=()=>Object.values(p.notebook).find(e=>e.name===d.name);
  const loaded=notebookModel(record(),{});strike(coldStorePod,4000);observeContact(d,'Visual identification');
  const empty=notebookModel(record(),{});`);
 assert.ok(run("loaded.mesh===Landmarks.coldStore('loaded')&&empty.mesh===Landmarks.coldStore('frame')&&loaded.key!==empty.key"));
});
