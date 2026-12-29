import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const open=bytes=>bytes[0]===0x1f&&bytes[1]===0x8b?gunzipSync(bytes):bytes;
const run=game(),light=run('castLight'),motor=run('motorCast'),story=run('storyCast'),seated=run('hearthSeated');
const name=path=>path.replace('assets/cast/','').replace('.bin','');
const people=new Map();
for(const role of Array.from(motor.roles))people.set(name(motor.path(role)),motor.install(role,read(motor.path(role))));
for(const role of Array.from(story.roles))people.set(name(story.path(role)),story.install(role,open(read(story.path(role)))));
const take=seated.install(open(read(seated.path)),head=>new TextDecoder().decode(head));
for(const role of ['rook','kade'])people.set(seated.lightName(role),take.cast[role]);
const list=file=>gunzipSync(read(light.file('assets/cast/'+file+'.bin')));

test('every light figure fits the current study of its person and is much smaller',()=>{
 assert.deepEqual(readdirSync(new URL('../assets/cast/light/',import.meta.url)).filter(f=>f.endsWith('.bin')).map(f=>f.slice(0,-4)).sort(),[...people.keys()].sort());
 for(const [file,data] of people){
  light.install(data,list(file));
  const small=light.figure(data),full=data.mesh.castIndex.length/3,count=small.mesh.castIndex.length/3;
  assert.ok(count<=115000&&count<full*.42,file+' has '+count+' of '+full);
  assert.ok(small.first.length<65536&&small.first.length===small.finish.length&&small.xyz.length===3*small.first.length,file);
  assert.equal(small.mesh.uv?.length,data.mesh.uv?.length&&2*small.first.length,file);
 }
});

test('a light point keeps the place, joints and pigment of the same point on the full figure',()=>{
 for(const [file,data] of people){
  const small=light.figure(data),{points}=data.light;
  for(let i=0;i<points.length;i+=97){
   const j=points[i];
   assert.deepEqual([small.first[i],small.second[i],small.weight[i],small.mouth[i],small.finish[i]],[data.first[j],data.second[j],data.weight[j],data.mouth[j],data.finish[j]],file);
   for(let k=0;k<3;k++){assert.equal(small.xyz[3*i+k],data.xyz[3*j+k]);assert.equal(small.albedo[3*i+k],data.albedo[3*j+k])}
  }
  if(data.press)assert.equal(small.press.side,data.press.side);
  assert.ok(small.shadowPoints===data.shadowPoints||small.shadowPoints.length>0);
 }
});

test('a list made for another study is refused',()=>{
 assert.throws(()=>light.install(people.get('kade-19'),list('rook-17')),/does not fit/);
});

test('Canvas always draws the light figure, and a graphics card settles on one at each cut',()=>{
 const rook=people.get('rook-17'),small=light.figure(rook),actor={role:'rook',pos:[0,0,0]};
 // Compared by identity: a printed difference between two figures never ends.
 assert.ok(light.pick(rook,actor,{gl:null})===small,'drawn by the processor');
 assert.ok(light.pick(rook,actor,{gl:{},softwareGL:true})===small,'drawn by the processor');
 const lookAt=run('lookAt'),view=(z,fov=.8)=>lookAt([0,1,-z],[0,1,0],fov),lens=[.68,.42];
 const r={gl:{},softwareGL:false,cam:view(14),lens};
 assert.ok(light.pick(rook,actor,r)===small,'far off');
 for(let z=14;z>2;z-=.05){r.cam=view(z);assert.ok(light.pick(rook,actor,r)===small,'no change while the shot is held')}
 r.cam=view(20);assert.ok(light.pick(rook,actor,r)===small,'drawn by the processor');
 r.cam=view(2);assert.ok(light.pick(rook,actor,r)===rook,'a cut to a close shot');
 for(let z=2;z<14;z+=.05){r.cam=view(z);assert.ok(light.pick(rook,actor,r)===rook,'no change on the way out')}
 // A cut can keep the place and change only the lens.
 r.cam=view(8);assert.ok(light.pick(rook,actor,r)===small);r.cam=view(8,.3);r.lens=[.15,.09];
 assert.ok(light.pick(rook,actor,r)===rook,'a cut to a longer lens');
 r.lens=lens;r.cam=Object.assign(view(7),{approach:4});
 assert.ok(light.pick(rook,actor,r)===rook,'a shot that comes much closer');
});

// Plays every shot in the live rooms past the choice for a graphics card.
function shots(w,h){
 const seen=new Set(),far=new Map(),screen={clientWidth:w,clientHeight:h,width:w,height:h};
 const figure=a=>a.fitted||(motor.standing(a.role)||story.get(a.role));
 let device,shot;
 function watch(scene,name,camera,cast,lens){
  if(name!==shot){shot=name;device={gl:{},softwareGL:false}}
  const v=Math.tan(camera.fov/2),u=v*w/h;
  device.cam=camera;device.lens=lens||(u>camera.maxHorizontalLens?[camera.maxHorizontalLens,camera.maxHorizontalLens*h/w]:[u,v]);
  seen.add(scene);
  for(const actor of cast){
   const data=figure(actor);if(!data?.light)continue;
   const tall=light.height(actor,camera,device.lens),chosen=light.pick(data,actor,device)!==data,key=name+' '+actor.role;
   if(chosen)assert.ok(tall<light.limit,`${scene}: ${key} is ${tall.toFixed(2)} of the picture as a light figure`);
   if(far.has(key))assert.equal(chosen,far.get(key),`${scene}: ${key} changed within the shot`);
   far.set(key,chosen);
  }
 }
 return {watch,seen,far,screen};
}
for(const [w,h] of [[1440,900],[667,375]])test(`nobody changes within a shot or comes close as a light figure in any live room at ${w}x${h}`,()=>{
 const {watch,seen,far,screen}=shots(w,h),was=run('renderer.canvas');
 run('canvas=>{renderer.canvas=canvas}')(screen);
 try{
  for(const name of ['copperTalk','captainTalk','windowBooth','counterTalk']){
   const scene=run(name);
   for(const line of Object.keys(scene.cues))for(let t=0;t<16;t+=.8){
    const {shot}=scene.cues[line],now=typeof shot==='string'?shot:shot.findLast(([,from])=>t>=from)[0],view={scene,speaker:'Kade',line,lineAge:t,turnAge:t,clock:t+2};
    const {camera,cast}=scene.party(view);
    watch(name,line+now,camera,scene.diner?[...cast,...Array.from(scene.company,who=>scene.diner(who,t))]:cast);
   }
  }
  const stairs=run('stairsTalk');
  for(const [room,lines] of [['pad',run('ashbyRooms.pad.slice(0,4)')],['after',run("p=newPilot('classic');p.ashbyQuestion='faces';ashbyDialogue('after').filter(([,line])=>!ashbyProp('after',line))")],
   ['witness',run('ashbyRooms.witness.slice(0,3)')],['kez',run('departureTalk.witness')],['officer',run('departureTalk.officer')]]){
   let view;
   for(const [speaker,line] of lines){
    view=stairs.open(room,speaker,line,view);
    for(let t=0;t<16;t+=.8){view.lineAge=view.turnAge=t;const {camera,cast}=stairs.party(view),{shot}=stairs.cues[line];watch('stairsTalk',room+line+(typeof shot==='string'?shot:shot.findLast(([,from])=>t>=from)[0]),camera,cast)}
   }
  }
  const arrival=run('arrivalTalk');
  for(let t=21;t<90;t+=.5){const view=arrival.at(t),{camera,cast}=arrival.party(view);watch('arrivalTalk',view.line+arrival.shotFor(view),camera,cast)}
  run("p=newPilot('classic');spawnLocal();p.mission={goldenVisit:{room:'trench'}}");
  const golden=run(`(room,cue,setup,age,local,shot,phone,aspect)=>{goldenPace(room+'/'+setup,local,shot);
   return {cast:(room==='trench'?goldenTrenchParty(cue,age,local,shot):goldenPadParty(cue,age,local)).people,camera:goldenGroundCamera(room,setup,shot,phone,aspect)}}`);
  for(const room of ['trench','pad']){
   let clock=0,start=0,last='',cut=0;
   for(const cue of run(`goldenRooms.${room}.lines`).flatMap(k=>k==='evidence'?['ticket','ladder']:k)){
    const setup=run(`goldenSetups['${cue}']`);if(setup!==last){start=clock;last=setup;cut++}
    for(let t=0;t<6;t+=.5,clock+=.5){const {cast,camera}=golden(room,cue,setup,t,clock,clock-start,h<=520,w/h);watch('golden '+room,room+cut+setup,camera,cast)}
   }
  }
  // The trolley crosses the receiving deck, waits for the pressure check, then
  // goes on through the hatch while the pair talk.
  run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.ashbyQuestion='windows';
   p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,advancePaid:1000,prisoner:true,slateDispatch:true,transport:{reports:[]}};
   spawnLocal();Art.image=()=>({width:2048,height:2048});dockAt(receivingShip())`);
  const deck=run(`(i,age,left,from,phone,aspect)=>{const f=cinema.frames[i],setup=slateDeck.setupFor(f,age);goldenPace('slate/'+setup,age,age-from);
   return {cast:slateDeck.stage(f,slateDeck.party(age,left),age,age%4,age,age<30).people,camera:slateDeck.cameraFor(setup,age-from,phone,aspect)}}`);
  const frames=run('cinema.frames.map(f=>f.shot)'),lead=frames.indexOf('deck');
  let age=0,from=0,last='',cut=0;
  for(let i=lead;i<frames.length;i++)for(let k=0,steps=frames[i]==='deck'?frames[i+1]==='deck'?6:20:8;k<steps;k++,age+=.5){
   const setup=run(`slateDeck.setupFor(cinema.frames[${i}],${age})`);if(setup!==last){last=setup;from=age;cut++}
   const {cast,camera}=deck(i,age,frames[i]==='deck'?null:20,from,h<=520,w/h);watch('slate deck','deck'+cut+setup,camera,cast);
  }
  const pool=run(`(()=>{p=newPilot('classic');spawnLocal();return (mode,kade,age)=>{
   p.hearthConcern=kade?'yes':null;p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:mode};return motorPoolParty(p.recruitment,{clock:age,age})}})()`);
  for(const mode of ['bench','pair','airframe','gun','tag'])for(const kade of [false,true])for(let t=0;t<12;t+=.5){const {cast,camera}=pool(mode,kade,t);watch('motor pool',mode+kade,camera,cast)}
 }finally{run('canvas=>{renderer.canvas=canvas}')(was)}
 assert.equal(seen.size,10);
 assert.ok([...far.values()].some(Boolean)&&[...far.values()].some(v=>!v));
});

test('a posed light figure stays on the surface of the full one',()=>{
 const canvas={gl:null,mesh(){},cam:run('lookAt')([0,1.4,3],[0,1.2,0],.8),lens:[.6,.4]};
 const rook=motor.standing('rook'),actor={role:'rook',pos:[0,0,0],yaw:0,look:[1,1.6,4],phase:0,along:0,distance:1,eye:[0,1.4,3],jaw:.4,fitted:rook};
 const list=rook.light;assert.ok(list,'the standing figure shares the list');
 rook.light=null;motor.draw(actor,1,canvas);const full=rook.mesh.p.slice();
 rook.light=list;motor.draw(actor,1,canvas);const small=light.figure(rook);
 let most=0;
 for(let i=0;i<list.points.length;i++)for(let k=0;k<3;k++)most=Math.max(most,Math.abs(small.mesh.p[3*i+k]-full[3*list.points[i]+k]));
 assert.equal(most,0);assert.ok(rook.frames===small.frames,'one skeleton');
 for(let i=0;i<small.mesh.n.length;i+=3)assert.ok(Math.abs(Math.hypot(small.mesh.n[i],small.mesh.n[i+1],small.mesh.n[i+2])-1)<1e-5);
});
