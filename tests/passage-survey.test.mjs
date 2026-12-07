import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('ordinary passages distinguish both ends and preserve every locally surveyed effect',()=>{
 const {run}=game();
 const buckets=run(`(()=>{
  const counts={standard:0,light:0,orange:0,red:0,green:0};
  for(const [route,link] of Object.entries(PassageDetails)){
   if(link.adapted||route.includes('Omicron Major')||route.includes('Omicron Minor'))continue;
   const [a,b]=route.split('|');
   for(const port of link.portals)if(port.kind==='hole'){
    counts[localHoleVariant(a,b)]++;counts[localHoleVariant(b,a)]++;
   }
  }
  return JSON.stringify(counts);
 })()`);
 assert.deepEqual(JSON.parse(buckets),{standard:68,light:37,orange:13,red:13,green:5});
 run("arrive('New London');const mouths=world.filter(e=>e.destination==='Cambridge');");
 assert.equal(run("mouths.length"),2);
 assert.equal(run("gateFieldState(mouths.find(e=>e.kind==='hole'),0).holeVariant"),'red');
 assert.equal(run("gateFieldState(mouths.find(e=>e.kind==='gate'),0).holeVariant"),undefined);
});

test('the emitter stays at its body-fixed socket as the pilot circles a jump hole',()=>{
 const {run}=game();
 run(`const e={kind:'hole',system:'Leeds',destination:'Magellan',pos:[1300,92,-290],scale:25,yaw:Math.PI/2,id:12};
  const a=gateFieldState(e,10);flight.pos=V.add(e.pos,[230,510,-840]);const b=gateFieldState(e,13);`);
 assert.ok(run("a.holeVariant==='orange'&&b.holeVariant==='orange'&&dist(a.pos,b.pos)===0"));
 assert.ok(run("dist(a.pos,[1300-58.2482,92-.438,-290+1.1679])<1e-8"));
 assert.ok(run('V.dot(a.basis[2],[-1,0,0])>.999999&&V.dot(a.basis[1],[0,-1,0])>.999999'));
});

test('an old notebook reconstructs the observed mouth after crossing the route and reloading',()=>{
 const {run}=game();
 run(`arrive('Magellan');const hole=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');
  observeContact(hole,'Scanner');const key=JSON.stringify(['hole',['Magellan',hole.name]]);
  delete p.notebook[key].destination;arrive('Leeds');save();startPilot('free');
  const entry=p.notebook[key],opposite=world.find(e=>e.kind==='hole'&&e.destination==='Magellan');
  let recorded;const real=renderHoleCloud;
  renderHoleCloud=(r,proxy,field)=>{recorded=field};
  try{const view=notebookModel(entry,{...renderer,sphere:sphereMesh()});view.extra()}finally{renderHoleCloud=real}`);
 assert.equal(run('recorded.holeVariant'),'light');
 assert.equal(run('gateFieldState(opposite,3).holeVariant'),'orange');
 assert.match(run('notebookNote(entry)'),/pale pink.*Leeds/i);
 run("arrive('Magellan');observeContact(world.find(e=>e.kind==='hole'&&e.destination==='Leeds'),'Scanner');");
 assert.equal(run('p.notebook[key].destination'),'Leeds');
});
