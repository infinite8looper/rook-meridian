import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Edinburgh');renderer.card=()=>{};mountViewer=()=>{};
 const rig=()=>world.find(e=>e.highfellRig),fit=role=>p.ship=U.ships.findIndex(s=>s.mooring===role);
 const finish=()=>{for(let i=0;i<1000&&mode==='approach';i++)approachFrame(.05)};`);
 return run;
}
test('Crimson Crossing has a working ice face, two distinct tanks, and an uninhabited ice world',()=>{
 const run=visit();
 assert.ok(run(`const r=rig(),ice=getE(r.walkerFaceId),station=laneRoutePort('Perth Station');
 dist(station.pos,[14905,0,11568])===0&&dist(r.pos,[20026,-148,9739])===0&&
 dist(ice.pos,[20164,-188,9686])===0&&ice.ice&&r.cutterSeats?.length===2&&
 world.filter(e=>e.walkerBuilding&&e.name.startsWith('Crimson Crossing')).length===2&&
 world.some(e=>e.name==='Violet Rime'&&e.uninhabited&&e.r===1500)&&
 scanWalkerRig(r)&&r.scanReport.weapons.map(g=>g.tier).join()==='1,1,1,1,2,2,2,2,3,3'`));
 assert.ok(run(`const tint=asteroidTemplate(ice).c;
 tint.every((blue,i)=>i%3!==2||blue>tint[i-2])`),'the ice face should retain blue ice and pale frost across its seams');
 assert.ok(run(`const prior=walkerArms(r,miningClock(r),V.basis(r.yaw))[0].tip;
 updateEnvironment(.4);dist(prior,walkerArms(r,miningClock(r),V.basis(r.yaw))[0].tip)>.01`));
 assert.ok(run(`p.ship=0;!dockingAllowed(r)&&portOwner(r.name)==='Planetform, Inc.'`));
});
for(const role of ['medium','large'])test(role+' freight coupling survives Continue and sells the reclamation company’s water',()=>{
 const run=visit();
 run(`fit('${role}');p.rep['Planetform, Inc.']=0;const original=rig(),frame=berthFrame(original);
 const slot=excavatorMoorPoints['${role}'],mark=mountToWorld(slot.mount,original.pos,V.basis(original.yaw),1);
 if(dist(mark,frame.origin)>.001)throw Error('Wrong coupling');
 flight.pos=frame.exit.slice();focusId=original.id;keyFlight('F3',{});approachFrame(.2);
 const held=JSON.stringify([flight.sequence.t,flight.pos]);save();startPilot('free');`);
 assert.ok(run(`mode==='approach'&&flight.sequence.port===rig()&&JSON.stringify([flight.sequence.t,flight.pos])===held`));
 run(`finish();const water=U.goods.findIndex(g=>g.name==='Water'),before=p.credits,price=quoteAt(U.goods[water]).buy;
 if(CommodityMarkets.stock(p.system,p.port).join()!=='Water')throw Error('Wrong stock');
 doAction('pickware:'+water);doAction('transact');save();startPilot('free');`);
 assert.ok(run(`mode==='station'&&dockedWalkerRig()===rig()&&p.credits===before-price&&p.cargo.Water===1&&
 price===Math.round(U.goods[water].base*.1)&&CommodityMarkets.price(p.system,p.port,'Mining Machinery')===Math.round(U.goods.find(g=>g.name==='Mining Machinery').base*6.6667)`));
 assert.ok(run(`doAction('dock:moorWindow');doAction('dock:cutWindow');lastPortTab==='cutWindow'&&
 (doAction('dock:skidWindow'),lastPortTab==='skidWindow')&&(doAction('launch'),finish(),mode==='flight'&&dist(flight.pos,rig().pos)>450)`));
});
test('old airborne coordinates remain on the previous chart until return, and a completed campaign gets the works',()=>{
 const run=visit();run(`flight.pos=[-174,50,620];save();const old=readStore(slotKey('free'));delete old.highfellWaterSurvey;
 localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free')`);
 assert.ok(run(`!rig()&&dist(laneRoutePort('Perth Station').pos,flight.pos)<.001`));
 assert.ok(run(`arrive('Leeds');arrive('Edinburgh');!!rig()`));
 assert.ok(run(`p=newPilot('classic');p.chapter=13;arrive('Edinburgh');!!rig()`));
});
