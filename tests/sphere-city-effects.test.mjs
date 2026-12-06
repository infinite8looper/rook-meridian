import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function city(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();updateSphereFlight(2);const state=()=>expeditionState().innerFlight;
  const cityBody=()=>world.find(q=>q.spherePart==='sphereCity');
  function effects(){
   const v={cam:cityStreamCamera(0),rays:[],lights:[],fields:[],mesh(){},
    beam(a,b,color,width){this.rays.push({a,b,color,width})},glow(at,color,size){this.lights.push({at,color,size})},
    field(field){this.fields.push(field)}};
   drawSpherePart(cityBody(),v,state().clock);return v;
  }
  function lose(i){hurt(expeditionShip('crystal'+i),1e6)}
  function reopen(){save();startPilot('classic')}`);
 return run;
}

test('five city sockets beam to their own generator lights, and only the lost connection fizzles across a reload',()=>{
 const run=city();
 run(`const original=effects(),expected=[[3242.9,.66,-720.2],[997.36,.66,2725.1],[-2377.68,.66,1703.11],[-3333.60,.66,-637.01],[8.60,.66,-2386.13]];
  const matches=original.rays.every((ray,i)=>dist(ray.a,V.add(innerCity,expected[i]))<.0001&&
   dist(ray.b,V.add(innerCrystals[i],[.3018,3.11684,12.4331]))<.0001);
  lose(2);updateSphereFlight(.18);const killed=effects(),length=dist(killed.rays[2].a,killed.rays[2].b);
  reopen();const saved=effects();updateSphereFlight(.6);`);
 assert.equal(run('original.rays.length'),5);
 assert.ok(run('matches&&original.fields.length===0&&saved.rays.length===5&&killed.rays[2].color===saved.rays[2].color&&length===dist(saved.rays[2].a,saved.rays[2].b)&&length<800'));
 assert.equal(run('effects().rays.length'),4);
 assert.equal(run('state().wormholeAt'),undefined);
});

test('the second loss starts the 10535 m shaft at once, opens the aperture after five seconds and releases debris at 9.9 seconds',()=>{
 const run=city();
 run(`lose(0);updateSphereFlight(1);lose(4);const start=state().clock;
  const shaft=effects().rays.find(ray=>ray.color==='#98ebce');
  const mount=V.add(innerCity,[-.025,-570.583,28.862]),tip=V.add(mount,[0,10535,0]);
  updateSphereFlight(4.999);const before=effects();reopen();const saved=effects();
  updateSphereFlight(.002);const opening=effects();updateSphereFlight(4.898);const late=effects();
  updateSphereFlight(.002);const stable=effects();reopen();const restored=effects();`);
 assert.ok(run('dist(shaft.a,mount)<.0001&&dist(shaft.b,tip)<.0001&&state().wormholeAt===start'));
 assert.ok(run('!before.fields.length&&!saved.fields.length&&opening.fields.length===1&&dist(opening.fields[0].pos,tip)<.0001'));
 assert.ok(run("!late.rays.some(q=>q.color==='#bde1bb')&&stable.rays.some(q=>q.color==='#bde1bb')"));
 assert.deepEqual(run('JSON.stringify(stable.fields)'),run('JSON.stringify(restored.fields)'));
 assert.ok(run(`stable.fields[0].charge===1&&[mount,tip].every(q=>{
  const c=cityStreamCamera(10),d=V.sub(q,c.eye);return V.dot(d,c.basis[2])>0&&Math.abs(V.dot(d,c.basis[1])/V.dot(d,c.basis[2]))<Math.tan(c.fov/2)
 })`));
});

test('the fallback projects distant city beams at their physical widths',()=>{
 const run=city();
 run(`const widths=[],r={cam:{eye:[0,0,0],basis:V.basis()},lens:[1,.5],canvas:{height:600},beam:(a,b,c,w)=>widths.push(w)};
  cityEffectBeam(r,[-10,0,1000],[10,0,1000],'#fff',10);
  cityEffectBeam(r,[-10,0,10000],[10,0,10000],'#fff',10);
  r.gl=true;cityEffectBeam(r,[-10,0,10000],[10,0,10000],'#fff',10);`);
 assert.equal(run('widths[0]'),2);
 assert.equal(run('widths[1]'),.24);
 assert.equal(run('widths[2]'),10);
});
