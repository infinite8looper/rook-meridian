import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const sites=[
 [2,[18590,143,42],-70,[18720,103,-15],'Hydrocarbons'],
 [4,[19030,143,1477],-70,[19157,103,1426],'Hydrocarbons'],
 [5,[-27301,0,-9829],115,[-27422,-30,-9765],'Water'],
 [6,[-26325,0,-8206],120,[-26443,-35,-8143],'Water'],
 [7,[-25456,0,-6641],120,[-25573,-30,-6561],'Water']
];
function pilot(){
 const {run}=game();run(`arrive('Tau-29');renderer.card=()=>{};mountViewer=()=>{};
 const rig=n=>world.find(e=>e.hollowRig===n),frame=port=>berthFrame(port);
 const allDone=()=>{for(let i=0;i<700&&mode==='approach';i++)approachFrame(.05)};
 const freight=role=>p.ship=U.ships.findIndex(s=>s.mooring===role);`);return run;
}
test('the source operators each work their own carbon ice face in the corresponding receiving corridor',()=>{
 const run=pilot();
 assert.deepEqual(JSON.parse(run(`JSON.stringify(world.filter(e=>e.hollowRig).map(e=>[
 e.hollowRig,e.pos,Math.round(e.yaw*180/Math.PI),getE(e.walkerFaceId).pos,e.walkerMineral]))`)),sites);
 assert.deepEqual(JSON.parse(run(`JSON.stringify(world.filter(e=>e.walkerBuilding).map(e=>e.pos))`)),[[18606,143,568],[18684,143,822]]);
 assert.ok(run(`world.filter(e=>e.hollowRig).every(e=>{
  const f=getE(e.walkerFaceId);return f.ice&&f.walkerGeology==='carbon ice'&&e.cutterSeats.length===2&&
  dist(e.pos,f.pos)>130&&dist(e.pos,f.pos)<155&&portOwner(e)===e.faction&&dockingAllowed(e)===false
 })`));
 assert.ok(run(`freight('large');const rigs=world.filter(e=>e.hollowRig),cameras=rigs.map(e=>localWeaponAxis(V.sub(drift29TransferCamera(e).eye,e.pos),V.basis(e.yaw)));
 new Set(cameras.map(JSON.stringify)).size===5&&rigs.every(e=>excavatorMoorOccupied(frame(e).entry,4))`));
});
for(const [slot,,,,product] of sites)test('mine '+slot+' restores its own clock, exterior camera, freight transfer and faction',()=>{
 const run=pilot();
 run(`freight(${slot%2?"'large'":"'medium'"});let e=rig(${slot});const account=p.credits,company=e.faction;p.rep[company]=-60;
 flight.pos=frame(e).exit.slice();focusId=e.id;keyFlight('F3',{});const refused=!flight.sequence&&!flight.auto;
 p.rep[company]=0;focusId=e.id;keyFlight('KeyO',{});const weapons=e.scanReport?.weapons?.map(w=>w.tier);
 keyFlight('F3',{});approachFrame(.45);const held=JSON.stringify([flight.pos,flight.sequence.t,flight.vel]);
 save();startPilot('free');e=rig(${slot});`);
 assert.ok(run(`refused&&flight.sequence?.port===e&&JSON.stringify([flight.pos,flight.sequence.t,flight.vel])===held&&weapons?.join()==='1,1,1,1,2,2,2,2,3,3'`));
 assert.ok(run(`allDone();dockedWalkerRig()===e&&ui.innerHTML.includes(e.walkerMineral==='Water'?'Melt skid':'Carbon separator')&&
 CommodityMarkets.stock(p.system,e.name).join()===${JSON.stringify(product)}`));
 assert.ok(run(`const good=U.goods.find(g=>g.name===e.walkerMineral),price=quoteAt(good).buy;doAction('pickware:'+U.goods.indexOf(good));doAction('transact');
 doAction('dock:moorWindow');mode==='station'&&lastPortTab==='moorWindow'&&p.credits===account-price&&p.cargo[e.walkerMineral]===1&&
 !!p.notebook[JSON.stringify(['installation',[p.system,e.name]])]?.hollowRig`));
 assert.ok(run(`doAction('dock:cutWindow');const feedCamera=drift29CutterCamera(e);lastPortTab==='cutWindow'&&ui.innerHTML.includes('Freight coupling')&&dist(feedCamera.eye,drift29TransferCamera(e).eye)>150`));
 assert.ok(run(`save();startPilot('free');e=rig(${slot});dockedWalkerRig()===e&&p.cargo[${JSON.stringify(product)}]===1`));
 assert.ok(run(`doAction('launch');allDone();mode==='flight'&&!p.port&&dist(e.pos,flight.pos)>460`));
});
test('old in-flight and active story pilots remain on their established chart',()=>{
 const run=pilot();assert.ok(run(`flight.pos=rig(6).pos.slice();const old=flight.pos.slice();save();const saved=readStore(slotKey('free'));
 delete saved.drift29ExtractionSurvey;localStorage.setItem(slotKey('free'),JSON.stringify(saved));startPilot('free');
 dist(old,flight.pos)===0&&!rig(6)`));
 assert.ok(run(`arrive('Tau-31');arrive('Tau-29');!!rig(6)`));
 assert.ok(run(`p=newPilot('classic');p.chapter=6;p.port=null;arrive('Tau-29');!rig(6)&&p.hollowSurvey`));
 assert.ok(run(`p.chapter=13;arrive('Tau-31');arrive('Tau-29');!!rig(6)`));
});
test('each measured gun sits on a solid flange, clears its own bore, and launches from its fitted case',()=>{
 const run=pilot();
 assert.ok(run(`const e=rig(4),hull=Landmarks.walkerMiner(e.walkerRig),basis=V.basis(e.yaw);let fired=0;
 for(const [i,[seat,up]] of drift29GunSeats.entries()){
  e.batteries=undefined;e.batteryReload=undefined;bolts=[];
  const g=defenseBatteryPose(e,i),n=V.mul(basis[1],up),out=V.add(g.anchor,V.mul(n,.6)),
   mount=orientedMeshContact(hull,e.pos,basis,1,out,V.mul(n,-1),1.2);
  if(!mount||Math.abs(mount.distance-.6)>.02||dist(g.anchor,mountToWorld(seat,e.pos,basis,1))>.001||!walkerClearBore(e,i,g.axis))break;
  const at=V.add(g.muzzle,V.mul(g.axis,470)),victim={id:-1,pos:at,vel:[0,0,0],health:100};
  for(let j=0;j<12;j++)updateDefenseBattery(e,victim,.1);
  if(!bolts.some(b=>b.source===e.id&&b.mount==='t'+i&&dist(b.pos,defenseBatteryPose(e,i).muzzle)<1.6))break;
  fired++;
 }
 fired===10`));
});
