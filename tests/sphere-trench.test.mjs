import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function surfaceFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
  Object.assign(p,{chapter:12,system:'Omicron Major',port:null,mission:{
   source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:2,sphereRevision:1,sphereWing:{}
  }});
  spawnLocal();enterFlight();
  const trenchShell=world.find(e=>e.spherePart==='sphereShell');
  const height=(x,z)=>{
   const hit=sphereContact(trenchShell,[x,1200,z],[0,-1,0],3200);
   return hit?1200-hit.distance:null;
  };
  const trenchShot=(e,from,to)=>sphereContact(e,from,V.unit(V.sub(to,from)),dist(from,to))?.distance??null;
  const hullContacts=(from,to)=>world.filter(e=>e.spherePart&&!e.dead&&visitSphereHardware(e,fittedPilotSweep(from,to).mesh)).map(e=>e.name);
 `);
 return run;
}

test('crossing the home gate releases the pilot clear of the ring facing the wall approach',()=>{
 const run=surfaceFlight();
 run(`const homeGate=expeditionPortal('gate','Omicron Minor');
  placeJumpArrival({e:{kind:'gate',portalIndex:homeGate.portalIndex},previous:'Omicron Minor',axis:[0,0,1]});
  const releaseAxis=V.basis(flight.yaw,flight.pitch,flight.roll)[2]`);
 assert.ok(run('dist(homeGate.pos,flight.pos)>homeGate.r'));
 assert.ok(run('V.dot(releaseAxis,V.unit(V.sub(flight.pos,homeGate.pos)))>.999999'));
 assert.ok(run('V.dot(releaseAxis,V.unit(V.sub(outerMoonFix,flight.pos)))>.999999'));
 assert.ok(run('V.dot(releaseAxis,V.basis(homeGate.yaw,homeGate.pitch,homeGate.roll)[2])<-.999999'));
 assert.ok(run('V.dot(releaseAxis,flight.vel)>59.99'));
});

test('looking over the rim clears gradually above the deck without changing the sensor envelope',()=>{
 const run=surfaceFlight();
 run(`const air=environmentAt(outerGateFix), hazeBefore=air.density;
  const layer=y=>outerSphereViewFog([0,y,0],air);`);
 assert.ok(run('hazeBefore>0&&layer(1000)===air'));
 assert.ok(run('layer(6800).density<layer(4000).density&&layer(4000).density<hazeBefore'));
 assert.ok(run('air.density===hazeBefore&&layer(6800).sensorRange===air.sensorRange'));
});

test('four generator wells connect through recessed channels on all four sides of the entrance',()=>{
 const run=surfaceFlight();
 assert.equal(run('height(0,0)'),null);
 const lines=run(`[-1,1].flatMap(x=>[-1,1].flatMap(z=>[
  height(x*1000,z*1000),height(x*1430,z*1000),height(x*1460,z*1000),
  height(x*1000,0),height(x*840,0),height(x*1160,0),height(x*1190,0),
  height(0,z*1000),height(0,z*840),height(0,z*1160),height(0,z*1190)
 ]))`);
 const section=[-410.7,-410.7,-104,-295,-295,-295,-104,-295,-295,-295,-104];
 for(let i=0;i<lines.length;i++)assert.ok(Math.abs(lines[i]-section[i%section.length])<.01);
});

test('a fitted fighter can pass beneath every suspended generator and weave between the channel buttresses',()=>{
 const run=surfaceFlight();
 for(const generator of run("world.filter(e=>e.feedIndex!=null).map(e=>[e.feedIndex,e.pos[0],e.pos[2]])")){
  const [i,x,z]=generator;
  assert.equal(run(`hullContacts([${x-170},-320,${z}],[${x+170},-320,${z}]).length`),0);
  assert.ok(run(`trenchShot(expeditionShip('feed${i}'),[${x-170},-160,${z}],[${x+170},-160,${z}])>0`));
 }
 run(`const route=[[-820,-230,1000],[-480,-230,1100],[0,-230,1100],[0,-230,912],[480,-230,912],[820,-230,990]];
  const turn=([x,y,z])=>[-z,y,x];`);
 for(let q=0;q<4;q++){
  assert.ok(run('route.slice(1).every((to,i)=>hullContacts(route[i],to).length===0)'));
  assert.ok(run('trenchShot(trenchShell,[route[0][0],-350,route[0][2]],[route.at(-1)[0],-350,route.at(-1)[2]])>100'));
  run('for(let i=0;i<route.length;i++)route[i]=turn(route[i])');
 }
});

test('all sixteen platforms reach the walls behind them and have clear fire into the playable trenches',()=>{
 const run=surfaceFlight();
 const seats=run(`world.filter(e=>e.outerBattery!=null).map(e=>{
  const n=spherePartBasis(e)[1],front=V.add(e.pos,V.mul(n,20));
  return [sphereContact(trenchShell,front,n,100)?.distance??null,sphereContact(trenchShell,front,V.mul(n,-1),125)?.distance];
 })`);
 assert.equal(seats.length,16);
 for(const [ahead,behind] of seats){
  assert.equal(ahead,null);
  assert.ok(behind>20-11.86&&behind<20+22.8,`wall outside casting at ${behind}`);
 }
 const exposure=run(`[-1,1].flatMap(x=>[-1,1].map(z=>{
  const gun=world.find(e=>e.outerBattery!=null&&e.pos[0]===700*x&&e.pos[2]===700*z);
  const socket=V.add(gun.pos,V.mul(spherePartBasis(gun)[1],20));
  return [trenchShot(trenchShell,socket,[1000*x,-300,1000*z]),trenchShot(trenchShell,socket,[450*x,-300,1000*z])];
 }))`);
 for(const [well,channel] of exposure){
  assert.equal(well,null);
  assert.ok(channel>100&&channel<250);
 }
});

test('each hanging generator carries its own fitted skin, leaving the poles and the underpass clear',()=>{
 const run=surfaceFlight();
 run(`const covers=[0,1,2,3].map(i=>Landmarks.generatorCovers(i));
 const inBounds=m=>{
   for(let i=0;i<m.p.length;i+=3){
     const [x,y,z]=m.p.slice(i,i+3);
     if(!(Math.hypot(x,z)<110&&y>-82.14&&y<104.7))return false;
   }
   return true;
 };`);
 assert.ok(run('covers.every((m,i)=>m===Landmarks.generatorCovers(i)&&m.p.length>0&&m.n.every(Number.isFinite)&&m.p.length===m.n.length&&inBounds(m))'));
 assert.ok(run('covers.every((m,i)=>covers.slice(i+1).every(q=>q.c.some((c,j)=>c!==m.c[j])))'));
});
