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
  // The ships turn now. Sweep each short step of the real path, with the
  // attitude the hull has there.
  for(const [i,[index,size,pose]] of ships.entries()){
   const from=i?havenWatchLaunch-1-havenWatchLead:0,step=.2;
   for(let t=from;t<havenReveal;t+=step){
    const a=pose(t),b=pose(t+step);
    for(const [j,[mesh,pos,basis]] of obstacles.entries())
     if(sweepHullMesh(Models.ship(index),a.pos,b.pos,a.basis,size,mesh,pos,basis,1,true))bad.push([i,j,+t.toFixed(1)]);
   }
  }
  for(let t=havenWatchLaunch-1-havenWatchLead;t<havenReveal;t+=1/60){
   const points=ships.map(([,,pose])=>pose(t).pos);
   for(let i=1;i<points.length;i++)for(let j=0;j<i;j++)
    if(dist(points[i],points[j])<(j?13:36))return [[i,j,t]];
  }
  return bad;
 })()`,120000);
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

test('every craft in the opening accelerates, turns and banks within its means',()=>{
 const {run}=game({startFree:false});
 const worst=JSON.parse(run(`(()=>{
  const craft={packet:[havenPacketPose,0,havenReveal],boat:[havenBoatPose,havenEscape-1.4,havenOpeningEnd]};
  for(const i of [0,1,2]){craft['patrol '+i]=[t=>havenPatrolPose(i,t),havenWatchLaunch-1-havenWatchLead,havenReveal];craft['raider '+i]=[t=>havenIntruderPose(i,t),havenReveal,havenBreak]}
  const out={},dt=.1;
  for(const [name,[pose,from,to]] of Object.entries(craft)){
   let push=0,turn=0,roll=0,a=pose(from),b=pose(from+dt);
   for(let t=from+2*dt;t<to;t+=dt){
    const c=pose(t),v0=V.mul(V.sub(b.pos,a.pos),1/dt),v1=V.mul(V.sub(c.pos,b.pos),1/dt);
    push=Math.max(push,dist(v0,v1)/dt);
    turn=Math.max(turn,Math.acos(clamp(V.dot(b.basis[2],c.basis[2]),-1,1))/dt);
    roll=Math.max(roll,Math.abs(c.roll-b.roll)/dt);
    a=b;b=c;
   }
   out[name]=[push,turn,roll].map(x=>+x.toFixed(2));
  }
  return JSON.stringify(out);
 })()`,60000));
 for(const [name,[push,turn,roll]] of Object.entries(worst)){
  assert.ok(push<(name==='packet'?14:60),name+' acceleration '+push);
  assert.ok(turn<(name==='packet'?.75:1.3),name+' turn rate '+turn);
  assert.ok(roll<2.2,name+' roll rate '+roll);
 }
});

test('the torpedoes end on the plating and the rescue boat clears the wreckage',()=>{
 const {run}=game({startFree:false});
 const result=JSON.parse(run(`(()=>{
  const ends=[0,1,2].map(i=>{const s=havenStrike(i);
   return !!meshContact(Landmarks.havenHub(),V.sub(s.end,V.mul(s.axis,.5)),s.axis,4)});
  renderer={gl:{}};prepareHavenWreck(Infinity);
  let gap=Infinity,at;
  for(let t=havenEscape-1.4;t<havenOpeningEnd;t+=.1){
   const boat=havenBoatPlace(t);
   for(const s of havenWreck)if(s.mode!==25&&t>s.at)for(const piece of s.pieces){
    const room=dist(havenPiece(s,piece,t).pos,boat)-piece.radius-15;
    if(room<gap){gap=room;at=[s.key,piece.serial,+t.toFixed(1)]}
   }
  }
  const pieces=havenWreck.map(s=>[s.key,s.pieces.length]);
  return JSON.stringify({ends,gap,at,pieces});
 })()`,120000));
 assert.deepEqual(result.ends,[true,true,true]);
 assert.ok(result.gap>0,'closest wreckage '+JSON.stringify(result));
});

test('All three escorts are in clear view for the whole of the call to look behind',()=>{
 const {run}=game({startFree:false});
 const call=JSON.parse(run('JSON.stringify(havenRadio[2])'));
 for(let t=call.at;t<=call.at+call.seconds;t+=.2)for(const i of [0,1,2]){
  const q=JSON.parse(run(`(()=>{const c=havenCamera(${t}),d=V.sub(havenPatrolPose(${i},${t}).pos,c.eye),[x,y,z]=c.basis.map(a=>V.dot(d,a)),f=1/Math.tan(c.fov/2),far=V.len(d);
   return JSON.stringify({x:x/z*f*9/16,y:y/z*f,z,hidden:!!meshContact(Landmarks.havenHub(),c.eye,V.mul(d,1/far),far)})})()`));
  assert.ok(q.z>0&&Math.abs(q.x)<.95&&Math.abs(q.y)<.8&&!q.hidden,`fighter ${i+1} at ${t.toFixed(1)} s: ${JSON.stringify(q)}`);
 }
});
