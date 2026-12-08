import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`arrive('Tau-23');p.rep['Bretonia Mining and Manufacturing']=0;renderer.card=()=>{};mountViewer=()=>{};
 const works=n=>world.find(e=>e.berylRig===n),close=(a,b)=>dist(a,b)<.001;
 const freight=role=>p.ship=U.ships.findIndex(c=>c.mooring===role);
 const advance=()=>{for(let i=0;mode==='approach'&&i<1000;i++)approachFrame(.05)};`);
 return run;
}
test('both Beryl Works mine their own fixed face and publish the correct two freight corridors',()=>{
 const run=survey();
 assert.ok(run(`flight.pos=[-15294,0,24263];freight('medium');const chartRig=works(1);
 chart.level='local';chart.filter='ports';chart.selected=chartRig.id;chartPanel();
 ui.innerHTML.includes('navcontact:'+chartRig.id)&&ui.innerHTML.includes('contactdock:'+chartRig.id)&&
 !ui.innerHTML.includes('contactwing:'+chartRig.id)&&portOwner(chartRig.name)===chartRig.faction`));
 assert.ok(run(`world.filter(e=>e.berylRig).length===2&&[1,2].every(n=>{
  const e=works(n),s=berylExtractors[n-1],face=world.find(q=>q.id===e.walkerFaceId),basis=V.basis(s.yaw*Math.PI/180);
  if(!close(e.pos,s.pos)||!close(face.pos,s.face)||!e.cutterSeats||e.cutterSeats.length!==2)return false;
  return ['medium','large'].every(role=>{freight(role);const h=berthFrame(e),m=excavatorMoorPoints[role],pose=z=>mountToWorld([m.mount[0],m.mount[1],z],s.pos,basis,1);
   return dockingAllowed(e)&&close(h.origin,pose(m.mount[2]))&&close(h.entry,pose(m.inner))&&close(h.exit,pose(m.outer))&&excavatorMoorOccupied(h.entry,3);
  });
 })`));
 assert.ok(run(`p.ship=0;[1,2].every(n=>{const e=works(n);focusId=e.id;keyFlight('F3',{});return !dockingAllowed(e)&&!flight.auto&&!flight.sequence})`));
 assert.ok(run(`const rig=works(2);flight.pos=V.add(rig.pos,[0,60,440]);focusId=rig.id;keyFlight('KeyO',{});
  rig.scanReport?.weapons?.map(w=>w.tier).join()==='1,1,1,1,2,2,2,2,3,3'&&!!p.notebook[JSON.stringify(['installation',[p.system,rig.name]])]`));
});
for(const [number,role] of [[1,'medium'],[2,'large']])test('the '+role+' freight approach resumes, buys local beryllium, and launches clear',()=>{
 const run=survey();
 run(`freight('${role}');let rig=works(${number});flight.pos=berthFrame(rig).exit.slice();focusId=rig.id;keyFlight('F3',{});
  if(!flight.sequence)throw Error('freight berth refused');approachFrame(.3);const held=JSON.stringify([flight.sequence.t,flight.pos]);
  save();startPilot('free');rig=works(${number});`);
 assert.ok(run(`mode==='approach'&&flight.sequence.port===rig&&JSON.stringify([flight.sequence.t,flight.pos])===held`));
 assert.ok(run(`advance();mode==='station'&&dockedWalkerRig()===rig&&lastPortTab==='market'&&CommodityMarkets.stock(p.system,p.port).join()==='Beryllium'`));
 run(`const i=U.goods.findIndex(g=>g.name==='Beryllium'),cost=quoteAt(U.goods[i]).buy,balance=p.credits,stock=p.cargo.Beryllium||0;
  counter.stock='dealer';counter.selected.goods=i;counter.type='goods';counter.qty=1;checkout('transact');save();startPilot('free');`);
 assert.ok(run(`dockedWalkerRig()===works(${number})&&p.cargo.Beryllium===stock+1&&p.credits===balance-cost&&cost===Math.round(U.goods[i].base*.1)`));
 assert.ok(run(`doAction('launch');advance();mode==='flight'&&!p.port&&dist(works(${number}).pos,flight.pos)>440&&p.cargo.Beryllium===stock+1`));
});
test('old airborne hulls gain the new survey on a clean return, including a completed classic pilot',()=>{
 const run=survey();run(`const savedPose=works(1).pos.slice();flight.pos=savedPose.slice();save();
 const old=readStore(slotKey('free'));delete old.berylExtractionSurvey;localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')`);
 assert.ok(run(`!works(1)&&close(flight.pos,savedPose)`));
 assert.ok(run(`arrive('Tau-31');arrive('Tau-23');close(works(1).pos,savedPose)`));
 assert.ok(run(`p=newPilot('classic');p.chapter=13;arrive('Tau-23');!!works(2)`));
});
