import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the private call and diversion share one camera, and Ward can start on his own line',()=>{
 const shot=game()('homewardConvoyShot');
 for(const lead of [0,3.7,7.15]){
  const hear=age=>shot({id:3,age,elapsed:lead+age});
  const end=shot({id:2,age:lead,elapsed:lead});
  assert.deepEqual(hear(0),end);
  let minBank=0;
  for(let i=0;i<=8*30;i++){
   const t=i/30,f=hear(t),[pilot,ward]=f.ships;
   assert.equal(pilot.role,'pilot');assert.equal(ward.role,'ward');
   assert.ok(ward.pos[0]-pilot.pos[0]>12);
   assert.ok(ward.vel[0]>=0);
   minBank=Math.min(minBank,ward.roll);
   if(i>0){
    const dt=.001,l=hear(t-dt).ships[1],r=hear(t+dt).ships[1];
    for(let k=0;k<3;k++){
     assert.ok(Math.abs((r.pos[k]-l.pos[k])/(2*dt)-ward.vel[k])<.0001);
     assert.ok(Math.abs(ward.basis[2][k]-ward.vel[k]/Math.hypot(...ward.vel))<1e-9);
    }
   }
  }
  assert.ok(minBank<-.5);
  const broken=hear(8).ships[1];
  assert.ok(broken.yaw>.2&&Math.abs(broken.roll)<.001&&broken.pos[0]>46);
 }
});

test('Foundry is a protected inbound corridor and a separate outbound convoy',()=>{
 const shot=game()('homewardConvoyShot');
 let gap=Infinity;
 for(let i=0;i<=400;i++){
  const age=i/30;
  const inbound=shot({id:8,age,elapsed:age}),outbound=shot({id:9,age,elapsed:age});
  assert.equal(inbound.planet.slice(0,2).join(), '0,0');
  assert.ok(Math.abs(inbound.planet[2]-Math.hypot(1583,618))<1e-9);
  assert.equal(inbound.ships.length,1);
  const [pilot]=inbound.ships;
  assert.equal(pilot.role,'pilot');
  assert.ok(-pilot.pos[2]<gap&&-pilot.pos[2]>54&&pilot.vel[2]>0);
  gap=-pilot.pos[2];
  const list=outbound.ships;
  assert.equal(list.map(v=>v.role).join(),'ore0,ore1,ore2');
  for(const [j,v] of list.entries()){
   assert.ok(v.vel[2]>0);
   assert.ok(Math.hypot(...v.pos.map((x,k)=>x-outbound.planet[k]))>1560);
   for(const other of list.slice(0,j))assert.ok(Math.hypot(...v.pos.map((x,k)=>x-other.pos[k]))>70);
  }
 }
});

test('live hulls and equipment fly in both paths without replacing the pilot or moving the world',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.system='New York';p.port='Pittsburgh';
  const before=JSON.stringify([p,world,flight]),parts=[];
  function observe(id,gl){
   parts.length=0;
   renderer={gl,faces:[],cache:new Map(),project:()=>({x:.5,y:.5,z:30}),
    begin(c){this.cam=c;this.jets=[]},finish(){},glow(){},mesh(key,build,pos,s,basis,mode,paint,path){
     if(!this.cache.has(key))this.cache.set(key,{m:build()});
     parts.push({key,path});
    }};
   renderHomewardConvoy({id,age:1,elapsed:1});
   return {planet:parts[0].path,hulls:parts.map(o=>o.key).filter(key=>/^h[0-9]/.test(key)),
    armed:parts.some(o=>o.key.startsWith('mounted-gun-')),ring:parts.some(o=>o.key==='landing-ring'),
    jets:gl?renderer.jets.length:renderer.faces.filter(f=>f.jet).length};
  }`);
 for(const gl of [true,false])for(const id of [2,3,8,9]){
  const f=run('observe('+id+','+gl+')');
  assert.ok(f.planet.includes('desert')&&f.planet.includes('Pittsburgh'));
  assert.equal(f.ring,id===8);
  assert.equal(f.jets,id===9?3:id===8?2:4);
  assert.ok(f.armed);
  assert.deepEqual([...f.hulls].map(k=>k.split('#')[0]),id===9?['h49','h48','h48']:id===8?['h0']:['h0','h6']);
  assert.ok(run('before===JSON.stringify([p,world,flight])'));
 }
});

test('both trailing freighters stay clear of the lead ship and the lower caption area',()=>{
 const run=game();
 for(const [w,h] of [[1280,720],[844,390],[1024,768]]){
  run('globalThis.innerWidth='+w+';globalThis.innerHeight='+h);
  const shot=run('homewardConvoyShot');
  for(const age of [0,1.5,4.7,6.5,9]){
   const {camera:{eye,basis,fov},ships}=shot({id:9,age,elapsed:age});
   const [main,second,third]=ships.map(({pos})=>{
    const [x,y,z]=basis.map(axis=>axis.reduce((sum,n,k)=>sum+n*(pos[k]-eye[k]),0));
    const focal=.5/Math.tan(.5*fov);
    return [.5+x/z*focal*h/w,.5-y/z*focal];
   });
   assert.ok(main[0]>.5&&main[0]<.65);
   assert.ok(second[0]<main[0]-.15&&second[0]>.1);
   assert.ok(third[0]>.09);
   assert.ok(main[1]+.15<second[1]&&second[1]+.065<third[1]);
   assert.ok(third[1]<.77);
  }
 }
});

test('the closing camera stays on the surveyed planet and follows a legacy pilot to the old ring',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();const flown=laneRoutePort('Pittsburgh')`);
 assert.ok(run("homewardPlanet()===flown&&flown.r===234&&flown.texture==='ice'"));
 run("startMission('story',0)");
 assert.ok(run("homewardPlanet()===laneRoutePort('Pittsburgh')&&homewardPlanet().r===1500&&homewardPlanet().texture==='desert'"));
});
