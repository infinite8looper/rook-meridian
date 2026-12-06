import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Retail BW02 lists these ten explicit turns; the other seventeen wrecks
// have an identity orientation. EW03 supplies a turn for both ships.
const charts=[
 {system:'Omega-5',total:27,offset:[7687,50,-9965],turns:{
  '7688,300,3298':[70,0,0],'3356,-200,7067':[30,0,50],'6099,600,14077':[30,0,10],
  '4511,0,7368':[50,30,0],'6075,200,4564':[40,0,20],'1857,300,4070':[80,0,0],
  '1492,0,4528':[60,-10,10],'630,-400,525':[25,9,4],'5044,-200,236':[20,0,30],
  '7149,0,4779':[0,0,90]}},
 {system:'Omega-41',total:2,offset:[-10913,50,-5422],turns:{
  '-13446,100,-7547':[-20,30,20],'-115,-100,-6826':[40,-60,30]}}
];
function rotated(vector,angles){
 let [x,y,z]=vector;
 const [a,b,c]=angles.map(d=>d*Math.PI/180);
 [y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
 [x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];
 return [x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];
}
for(const {system,total,offset,turns} of charts){
 test(system+' puts the hull nose and canopy on their original axes at every translated wreck fix',()=>{
  const {run}=game();run(`arrive('${system}')`);
  const rows=JSON.parse(run("JSON.stringify(world.filter(e=>e.outerWreck&&e.kind==='wreck').map(e=>[e.pos,V.basis(e.yaw,e.pitch,e.roll)]))"));
  assert.equal(rows.length,total);
  const found=new Set();
  for(const [pos,[,up,forward]] of rows){
   const fix=pos.map((v,i)=>v-offset[i]).join(',');
   const turn=turns[fix]||[0,0,0];
   if(turns[fix])found.add(fix);
   for(const [axis,expected] of [[up,rotated([0,1,0],turn)],[forward,rotated([0,0,-1],turn)]])
    expected.forEach((value,i)=>assert.ok(Math.abs(value-axis[i])<1e-10,system+' wreck at '+fix));
  }
  assert.equal(found.size,Object.keys(turns).length);
 });
}
test('an airborne Legacy Rift pilot retains pose and loose salvage until the next clean visit',()=>{
 const {run}=game();run(`arrive('Omega-41');
  const name='Slow Dowry',site=()=>world.find(e=>e.name===name),loose=()=>world.filter(e=>e.outerWreck&&e.kind==='salvage'&&!e.dead);
  const orientation=()=>{const e=site();return [e.yaw,e.pitch,e.roll]};
  save();p.outerWreckSurveys[p.system]=true;localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');
  const old=orientation(),h=site();damageDawnStores(h,h.pos,999);const first=loose()[0];flight.pos=V.add(first.pos,[0,0,-20]);
  flight.throttle=flight.speed=0;flight.vel=[0,0,0];focusId=first.id;keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.01);
  const position=flight.pos.slice(),firstPos=first.pos.slice(),remaining=loose().length,oldSlot=first.burialSlot;
  save();startPilot('free');
 `);
 assert.ok(run("p.outerWreckSurveys[p.system]===true&&orientation().every((v,i)=>v===old[i])&&dist(flight.pos,position)<1e-8"));
 assert.ok(run("loose().length===remaining&&dist(loose().find(e=>e.burialSlot===oldSlot).pos,firstPos)<1e-8"));
 run(`for(let i=0;i<70&&!graveState(site()).claimed;i++)updateSalvageTractor(.05);
  var mask=graveState(site()).claimed;save();arrive('Omega-5');arrive('Omega-41');`);
 assert.ok(run("mask===1<<oldSlot&&p.outerWreckSurveys[p.system]===2&&orientation().some((v,i)=>Math.abs(v-old[i])>.01)&&graveState(site()).claimed===mask&&!loose().some(e=>e.burialSlot===oldSlot)"));
});
