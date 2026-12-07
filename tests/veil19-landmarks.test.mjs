import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightSurvey(){
 const {run}=game({startFree:false});
 run(`p=newPilot('free');Object.assign(p,{system:'Sigma-19',port:'Luxury Liner Laniakea'});spawnLocal();enterFlight();
 const miner=laneRoutePort('Gas Miner Ogashawa'),liner=laneRoutePort('Luxury Liner Laniakea'),hiran=laneRoutePort('Hiran');
 const starBodies=world.filter(e=>e.veil19Star!=null),moons=veil19Moons.map(m=>laneRoutePort(m.name));
 const near=(a,b)=>dist(a,b)<.001;`);
 return run;
}

test('the four physical relays, terminals and expanded landing ring use the same chart origin',()=>{
 const run=flightSurvey();
 assert.ok(run(`near(miner.pos,veil19Point([-16585,0,3026]))&&near(liner.pos,veil19Point([286,0,17012]))&&
  Math.abs(miner.yaw-Math.PI/4)<1e-8&&Math.abs(liner.yaw+70*Math.PI/180)<1e-8`));
 assert.ok(run(`hiran.r===65000&&hiran.texture==='iceGas'&&near(chartOrigin(hiran),veil19Point([988,0,19607]))&&
  near(contactFix(hiran),berthFrame(hiran).mouth)&&V.dot(berthFrame(hiran).axis,V.unit(V.sub(liner.pos,chartOrigin(hiran))))>.99999&&
  dist(hiran.landingRing,liner.pos)>590&&!environmentAt(hiran.landingRing).stellarDamage`));
 assert.ok(run(`(()=>{const entry=world.find(e=>e.kind==='lane'&&e.laneForward);
  const expected=[[-29817,-16595],[-25543,-10431],[-21270,-4268],[-16997,1895]];
  return entry.gridRings.length===4&&entry.gridRings.every((id,i)=>{
   const relay=getE(id),[x,z]=expected[i];return near(relay.pos,veil19Point([x,0,z]))&&
    (!i||Math.abs(dist(relay.pos,getE(entry.gridRings[i-1]).pos)-7500)<2)
  })&&getE(entry.mate).mate===entry.id
 })()`));
});

test('autopilot destinations and notebook survey distances clear both independent stellar death spheres',()=>{
 const run=flightSurvey();
 assert.equal(run('starBodies.length'),2);
 assert.ok(run(`world.filter(e=>['gate','hole','lane','station','wreck'].includes(e.kind)).every(e=>
  dist(hiran.pos,e.pos)>hiran.r+100+e.r+500)`));
 assert.ok(run(`starBodies.every(e=>{
  const star=veil19Suns[e.veil19Star],zone=hazardZones.find(z=>z.star===star);
  if(hasFixedBerth(e)||!near(zone.pos,e.pos)||e.r!==1000)return false;
  for(const offset of [[1,0,0],[0,-1,0],[-1,0,0],[0,0,1]]){
   flight.pos=V.add(e.pos,V.mul(offset,star.atmosphere+5000));
   const station=navigationPoint(e);
   if(dist(station,e.pos)>e.surveyRange||environmentAt(station).stellarDamage||
      !environmentAt(V.add(star.lethalCenter,V.mul(offset,star.lethalRadius-.1))).stellarDamage||
      environmentAt(V.add(star.lethalCenter,V.mul(offset,star.lethalRadius+.1))).stellarDamage)return false;
  }
  return true;
 })`));
});

test('firsthand observations give the twin worlds distinct weather and the stars emissive models in the notebook',()=>{
 const run=flightSurvey();
 assert.ok(run(`moons.every((e,i)=>!hasFixedBerth(e)&&e.r===1000&&near(e.pos,veil19Point(veil19Moons[i].fix))&&
  environmentAt(V.add(e.pos,[1074,0,0])).planetaryHeat&&!environmentAt(V.add(e.pos,[1076,0,0])).planetaryHeat)`));
 assert.ok(run(`(()=>{const keys=[];
  for(const e of [...moons,...starBodies]){
   observeContact(e,'Visual identification');const entry=p.notebook[JSON.stringify(['planet',[p.system,e.name]])];
   const model=notebookModel(entry,{sphere:sphereMesh(12,8)});keys.push(model.texture||model.mesh.surfaceAtlas);
   if(e.veil19Star!=null){
    delete entry.veil19Star;observeContact(e,'Visual identification');
    if(entry.veil19Star!==e.veil19Star||model.mode!==28||model.mesh.surfaceAtlas!==planetSurfacePath(e,p.system))return false
   }else if(!orbitalMaterials[model.texture][2])return false;
   if(!notebookNote(entry))return false;
  }
  return new Set(keys).size===4
 })()`));
});

test('a pilot coming off Go To can record each gas world from a safe orbit in the clearing',()=>{
 const run=flightSurvey();
 assert.ok(run(`moons.every(body=>{
  const key=JSON.stringify(['planet',[p.system,body.name]]);
  for(const range of [2260,2121]){
   flight.pos=V.add(body.pos,[0,range,0]);environment=environmentAt(flight.pos);
   if(environment.sensorRange!==1250||environment.stellarDamage)return false;
   flight.notebookCheck=0;updateNotebookSightings();
   if(!!p.notebook?.[key] !== (range===2121))return false
  }
  return true
 })`));
});
