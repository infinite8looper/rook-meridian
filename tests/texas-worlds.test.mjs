import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run("mountViewer=()=>{};Math.random=()=>.9;arrive('Texas')");
 return run;
}
const bodies=[
 ['Cinder Reach primary',[0,0,0],2000,14000,13000,10000,'whiteStar'],
 ['Houston',[45697,0,-18496],4000,4200,4100,2000000,'desert'],
 ['Chisos',[-18822,0,-26830],1500,1650,1575,2000000,'redMoon'],
 ['Abilene',[49199,0,-26188],1000,1100,1050,2000000,'blueMoon'],
 ['Brazos',[42517,0,18517],1000,1150,1075,2000000,'cobalt']
];
test('the source fixes, physical sizes, atmosphere boundaries and unique maps describe five Texas bodies',()=>{
 const run=survey();
 assert.equal(run("world.filter(e=>e.kind==='planet').length"),5);
 for(const [name,pos,r,atmosphere,lethal,damage,texture] of bodies){
  run(`var body=laneRoutePort(${JSON.stringify(name)}),center=${JSON.stringify(pos)},edge=d=>environmentAt(V.add(center,[0,d,0]));`);
  assert.equal(run('dist(body.pos,center)'),0);
  assert.equal(run('body.r'),r);assert.equal(run('body.scale'),r);assert.equal(run('body.texture'),texture);
  assert.equal(run(`edge(${lethal}).stellarDamage`),damage);
  assert.equal(run(`edge(${lethal+.1}).stellarDamage||0`),0);
  assert.ok(run(`edge(${atmosphere-.1}).labels.some(s=>s.startsWith(body.name))&&!edge(${atmosphere+.1}).labels.some(s=>s.startsWith(body.name))`));
  assert.ok(run("!body.uninhabited === (body.name==='Houston')"));
 }
 const mean=run(`world.filter(e=>e.kind==='planet').map(e=>{
  const path=planetSurfacePath(e,p.system),spec=worldMaps.get(path),a=worldAtlasPainter(spec.identity,spec.kind,false,128,64);
  const total=[0,0,0];for(let y=0;y<64;y++)a.row(y);
  for(let i=0;i<a.pixels.length;i+=4)for(let k=0;k<3;k++)total[k]+=a.pixels[i+k];
  return [e.name,...total.map(v=>Math.round(v/(128*64)))];
 })`);
 const m=Object.fromEntries(Array.from(mean,([name,...rgb])=>[name,rgb]));
 assert.ok(m.Chisos[0]>m.Chisos[2]*1.5);assert.ok(m.Abilene[2]>m.Abilene[0]*1.2);
 assert.ok(m.Brazos[2]>m.Brazos[0]*1.3);assert.ok(m['Cinder Reach primary'].every(v=>v>210));
 assert.ok(run("texasPhotosphere().surfaceAtlas===planetSurfacePath(laneRoutePort(texasSun.name),p.system)"));
});
test('Go To and the scanner record each globe from safe orbit and Houston still admits and launches the pilot',()=>{
 const run=survey();
 for(const [name,,,,lethal] of bodies){
  run(`var body=laneRoutePort(${JSON.stringify(name)}),axis=V.unit(V.sub(laneRoutePort('Beaumont Base').pos,body.pos));
   flight.pos=V.add(body.pos,V.mul(axis,body.texasSun?22000:body.r+5500));flight.vel=[0,0,0];flight.speed=flight.throttle=0;
   focusId=body.id;keyFlight(body.name==='Houston'?'F3':'F2',{});var near=Infinity;
   for(let i=0;i<1500&&mode==='flight';i++){updateFlight(.05);near=Math.min(near,dist(flight.pos,body.pos));if(i>10&&!flight.auto&&!flight.portRequest)break}
   var key=JSON.stringify(['planet',[p.system,body.name]]),entry=p.notebook[key];`);
  assert.ok(run('near')>lethal);assert.equal(run('entry.name'),name);assert.ok(run('notebookNote(entry).length>50'));
  if(name==='Houston'){
   run("finishApproach();");assert.equal(run('p.port'),'Houston');
   run("doAction('launch');finishApproach();updateFlight(.04)");assert.ok(run("mode==='flight'&&!p.port&&p.hull>0"));
  }else assert.ok(run('!dockingAllowed(body)&&!flight.auto'));
 }
 run("save();startPilot('free')");
 assert.equal(run("Object.values(p.notebook).filter(q=>q.type==='planet'&&q.system==='Texas').length"),5);
});
test('prior Texas pilots keep their current flight, with old discoveries moved to safe space upon a fresh arrival',()=>{
 const {run}=game();
 run(`p=newPilot('free');Object.assign(p,{system:'Texas',port:null,texasLaneSurvey:1,loc:{pos:[0,0,0]}});
  spawnLocal(true);enterFlight();var old=world.find(e=>e.artifact),k=locationKey(old);rememberLocation(old);save();startPilot('free');`);
 assert.ok(run("!p.texasWorldSurvey&&V.len(flight.pos)===0&&!frontierPrimary()&&world.filter(e=>e.texasRing).length===33"));
 run("arrive('Bering');arrive('Texas');var recovered=world.find(e=>e.artifact);");
 assert.ok(run("chartedTexasWorlds()&&V.len(flight.pos)>14000&&V.len(recovered.pos)>14000&&dist(p.localDiscoveries[k].position,recovered.pos)===0"));
 run("flight.pos=V.add(recovered.pos,[0,0,90]);focusId=recovered.id;keyFlight('KeyE',{});updateFlight(.2)");
 assert.ok(run("target()?.artifactCase===recovered.artifact&&target().tractor.haul>0&&!p.cargo['Choir Seed']"));
 run("save();startPilot('free');for(let i=0;i<30&&target()?.tractor;i++)updateFlight(.05)");
 assert.ok(run("p.cargo['Choir Seed']===1"));
 run("save();startPilot('free')");
 assert.ok(run("p.texasWorldSurvey&&!world.some(e=>e.artifact)&&p.cargo['Choir Seed']===1"));
});
