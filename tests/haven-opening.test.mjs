import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the entire Haven departure clears solid geometry and the three escorts keep their separation',()=>{
 const {run}=game({startFree:false});
 const hits=run(`(()=>{
  const hub=Landmarks.havenHub(),ships=[[49,7,havenPacketPose],...havenPatrol.map((_,i)=>[5,2.3,t=>havenPatrolPose(i,t)])];
  const obstacles=[[hub,[0,0,0],V.basis()]];
  havenDomes.forEach((pos,i)=>{
   const axis=V.unit(pos),start=V.mul(axis,i===2?66:161);
   const length=dist(start,pos)-[115,123,108][i]*.84;
   const model=Landmarks.havenDome(i),b=V.basis([Math.PI,0,Math.PI/2][i]);
   obstacles.push([model,pos,b],[model.glazing,pos,b],[Landmarks.havenBridge(length),start,V.basis(Math.atan2(axis[0],axis[2]))]);
  });
  const bad=[];
  for(const [i,[index,size,pose]] of ships.entries()){
   const from=pose(0),to=pose(havenReveal);
   for(const [j,[mesh,pos,basis]] of obstacles.entries())
    if(sweepHullMesh(Models.ship(index),from.pos,to.pos,from.basis,size,mesh,pos,basis,1,true))bad.push([i,j]);
  }
  for(let t=0;t<havenReveal;t+=1/60){
   const points=ships.map(([,,pose])=>pose(t).pos);
   for(let i=1;i<points.length;i++)for(let j=0;j<i;j++)
    if(dist(points[i],points[j])<(j?13:36))return [[i,j,t]];
  }
  return bad;
 })()`,30000);
 assert.equal(JSON.stringify(hits),'[]');
});

test('a missing panorama keeps the radio story playable without rendering a bare station',()=>{
 const {run}=game({startFree:false});
 run(`let draws=0;renderHavenOpening=()=>draws++;resizeOverlay=()=>{};
 p=newPilot('classic');spawnLocal();
 renderer.tex=path=>path!==havenMaterials[0];beginHavenOpening();
 updateHavenOpening(12.5);updateHavenOpening(5.1)`);
 assert.ok(run("!draws&&cinema.chapter.radioOnly&&ui.innerHTML.includes('Flight recorder')&&ui.innerHTML.includes('departure, Nell')"));
 assert.ok(run("renderer.tex=()=>true;updateHavenOpening(.05);draws===1&&!cinema.chapter.radioOnly&&!ui.innerHTML.includes('Flight recorder')"));
});

test('cold opening waits for sky and both materials, including a mid-call reload',()=>{
 const {run}=game({startFree:false});
 run(`let calls=[],textures=new Set();AudioDeck.speak=(...args)=>calls.push(args);
  p=newPilot('classic');p.havenOpening={at:10};spawnLocal();
  renderer.tex=path=>textures.has(path);beginHavenOpening();
  updateHavenOpening(.2,false);
  textures.add(havenMaterials[0]);textures.add(havenMaterials[1]);updateHavenOpening(.3,false)`);
 assert.ok(run('havenElapsed()===10&&calls.length===0&&cinema.chapter.preparing'));
 run('textures.add(havenMaterials[2]);updateHavenOpening(.2,false);updateHavenOpening(.1,false)');
 assert.ok(run("havenElapsed()===10.1&&calls.length===1&&calls[0][1]==='Nell Armitage'&&Math.abs(calls[0][2]-1.08)<.001"));
});

test('the rescue boat is in the picture whenever somebody aboard it speaks',()=>{
 const {run}=game({startFree:false});
 const away=run(`(()=>{
  const bad=[];
  for(const call of havenRadio.slice(6))for(let t=call.at;t<=call.at+call.seconds;t+=.1){
   const camera=havenCamera(t),boat=havenBoatPose(t).pos;
   const angle=Math.acos(clamp(V.dot(camera.basis[2],V.unit(V.sub(boat,camera.eye))),-1,1));
   if(angle>camera.fov*.35)bad.push([+t.toFixed(1),+angle.toFixed(2)]);
  }
  return bad;
 })()`,30000);
 assert.equal(JSON.stringify(away),'[]');
});

test('each place is named on arrival and the title then leaves the picture',()=>{
 const {run}=game({startFree:false});
 const shown=run(`JSON.stringify(havenFrames.map(f=>{
  cinema={chapter:{haven:true}};havenCaption(f);
  return (ui.innerHTML.match(/<h1>(.*?)<\\/h1>/)||[])[1]||'';
 }))`);
 assert.deepEqual(JSON.parse(shown),['Haven Seven','Haven Seven','','','','','','','Rescue boat','','']);
});

test('Next on the loading card cannot drop unheard calls, while Skip still leaves',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.havenOpening={at:0};spawnLocal();
  renderer.tex=()=>null;beginHavenOpening();advanceScene();advanceScene()`);
 assert.ok(run('cinema.chapter.preparing&&cinema.index===0&&havenElapsed()===0'));
 run('renderer.tex=()=>true;updateHavenOpening(.1,false);advanceScene()');
 assert.equal(run('cinema.index'),1);
 run('cinema.chapter.preparing=true;advanceScene(true)');
 assert.ok(run('!p.havenOpening&&!cinema?.chapter?.haven'));
});
