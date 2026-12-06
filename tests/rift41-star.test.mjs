import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Rift-41 separates its stellar surface, lethal volume, fragment field and berth shelters',()=>{
 const {run}=game();
 run(`arrive('Omega-41');const body=world.find(e=>e.neutronStar),star=frontierPrimary();
  const fix=(x,y,z)=>nativeWreckPoint('Omega-41',[x,y,z]);
  const heat=r=>environmentAt(fix(98+r,0,187)).stellarDamage||0;
  const dose=(x,z)=>environmentAt(fix(x,0,z)).radiation;
  const before=p.hull;flight.pos=fix(98+6300,0,187);updateEnvironment(.01);
  const loss=before-p.hull;
  flight.pos=fix(25000,0,10000);updateEnvironment(0);
  const pieces=world.filter(e=>!e.dead&&(e.riftGlobalRock||e.miningDrifter));
  flight.pos=fix(10747,0,6054);updateEnvironment(0);
  const sheltered=world.every(e=>e.dead||(
   e.riftGlobalRock?dist(rift41Point(e.riftCubeKey.split('/').map(Number)),flight.pos)>=800:
   !e.miningDrifter||dist(e.pos,flight.pos)>=800+e.r));
 `);
 assert.ok(run('body.uninhabited&&body.r===800&&dist(body.pos,fix(50,0,262))===0'));
 assert.ok(run('!world.some(e=>e.name===sys().planet)&&!hasFixedBerth(body)'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([heat(5000),heat(6300),heat(7001)])')),[1000,500,0]);
 assert.ok(run('loss>=5&&loss<5.01'));
 assert.ok(run('dose(10747,6054)===.0012&&dose(-7593,14207)===.0012&&dose(12000,6000)===.6&&dose(102000,236)===0'));
 assert.ok(run('pieces.some(e=>e.riftGlobalRock)&&pieces.some(e=>e.miningDrifter)&&pieces.every(e=>e.ore===0)&&sheltered'));
});

test('the star can be surveyed outside the heat and retains its ring in the pilot notebook',()=>{
 const {run}=game();
 run(`arrive('Omega-41');const body=world.find(e=>e.neutronStar);
  flight.pos=V.add(body.pos,[0,0,-8200]);interact(body);const entry=Object.values(p.notebook).find(e=>e.neutronStar);
  const calls=[],r={gl:true,mesh:(key,make,pos,k,basis,mode)=>calls.push({key,make,pos,k,basis,mode})};
  notebookModel(entry,r).extra();const ring=calls.find(c=>c.mode===29),mesh=ring.make();
  const radial=[],vertical=[];for(let i=0;i<mesh.p.length;i+=3){radial.push(Math.hypot(mesh.p[i],mesh.p[i+2]));vertical.push(mesh.p[i+1])}
  const stop=navigationPoint(body);
  save();startPilot('free');`);
 assert.ok(run("entry?.name==='Stellar Grave'&&entry.system==='Omega-41'&&notebookModel(entry,r).fieldOnly&&notebookNote(entry).includes('Cedar Gate')"));
 assert.ok(run("Object.values(p.notebook).some(e=>e.neutronStar&&e.name===entry.name&&e.system===entry.system)"));
 assert.ok(run('Math.abs(dist(rift41Star.lethalCenter,stop)-7800)<1e-7&&!environmentAt(stop).stellarDamage'));
 assert.ok(run('calls.some(c=>c.mode===28)&&Math.abs(Math.min(...radial)-3)<1e-9&&Math.abs(Math.max(...radial)-5)<1e-9&&Math.max(...vertical)-Math.min(...vertical)===.5'));
});

test('the dealer compares reachable berths after a survey and preserves the market on an older chart',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Omega-41';p.port=sys().planet;p.visited=[p.system];spawnLocal(true);
  const fuel=U.goods.find(g=>g.name==='H-Fuel'),planet=p.port;p.port='Freeport 5';
  const previous=bestSurveyedBid(fuel);arrive('Omega-11');arrive('Omega-41');p.port='Freeport 5';p.visited=['Omega-41'];
  const updated=bestSurveyedBid(fuel);
  arrive('Omega-11');p.visited=['Omega-41'];const remote=bestSurveyedBid(fuel);
 `);
 assert.ok(run('previous.port===planet'));
 assert.ok(run("updated.port==='Leon Base'&&updated.price===300&&remote.port!==planet"));
});
