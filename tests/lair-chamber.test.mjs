import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const enter=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
 spawnLocal();enterFlight();const st=()=>lairState(),r=()=>st().plasmaWatch;
 Object.assign(r(),{clock:150,foldAt:40,contactAt:105,revealAt:115,shieldsDown:131});
 p.mission.ferryClear=true;st().lost.push('feed0','feed1','feed2');cellPhase('lip');flight.pos=lairObjective().pos.slice();
 for(let i=0;i<185;i++)updateFlight(1/30);`;
test('physical upper-lock entry separates the hexagonal galleries, narrower exits, jaws and six-spoke wheel',()=>{
 const {run}=game({startFree:false});run(enter);
 assert.ok(run('inLairCore()&&surveyedLairChamber()'));
 assert.ok(run(`Math.abs(chamberRotorAngle(5.000000477)-3.137225628)<1e-8&&
  Math.abs(chamberRotorAngle(10.000000954))<1e-8&&
  Math.abs(coreSurface([2,1,1375],[0,0,1],70).distance-63.1)<.1&&
  coreSurface([0,0,1000],[0,0,-1],600).distance>470&&
  !coreSurface([433,0,525],[0,0,-1],250)&&!coreSurface([0,9,-530],[0,0,-1],580)&&
  coreSurface([0,0,-1119],[1,0,0],20)&&coreSurface([0,0,-1119],[-1,0,0],20)`));
});
test('the revolving blade corners clear the six flat walls and their ribs throughout the sweep',()=>{
 const {run}=game({startFree:false});
 const gap=run(`(()=>{
  const wheel=Landmarks.lairReactor().p,vault=Landmarks.lairVault();
  // Every corner traces a complete circle. Check each tip plane against
  // the actual hexagon including the offset between the two centres.
  const tips=new Map();
  for(let i=0;i<wheel.length;i+=3){
   const r=Math.hypot(wheel[i],wheel[i+1]),z=wheel[i+2];
   if(r>400)tips.set(z,Math.max(r,tips.get(z)||0));
  }
  let closest=Infinity;
  for(const [z,r] of tips){
   const origin=V.add(chamberReactorCenter,[0,0,z]);
   for(let degree=0;degree<360;degree++){
    const a=degree*Math.PI/180;
    const hit=meshContact(vault,origin,[Math.cos(a),Math.sin(a),0],520);
    if(!hit)return -Infinity;
    closest=Math.min(closest,hit.distance-r);
   }
  }
  return closest;
 })()`);
 assert.ok(Number.isFinite(gap)&&gap>=5,'minimum clearance '+gap+' m');
});
test('only the fully opaque exit shutter permits partial draws, without saving the renderer cursor',()=>{
 const {run}=game({startFree:false});
 assert.ok(run(`(()=>{
  globalThis.performance={now:()=>100};
  const lock={exit:true,crossed:true,age:3.1},saved=JSON.stringify(lock);
  if(coreLockWarmup({...lock,exit:false})||coreLockWarmup({...lock,crossed:false}))return false;
  if(coreLockWarmup({...lock,age:2.99})||coreLockWarmup({...lock,age:3.4}))return false;
  const first=coreLockWarmup(lock);
  if(first.next!==0||first.until!==0)return false;
  first.next=17;
  const second=coreLockWarmup(lock);
  return second.next===17&&second.until>100&&coreLockWarmup({...lock}).next===0&&JSON.stringify(lock)===saved;
 })()`));
});

test('the pressure leaves actually cover the view across both handoffs and retract before pilot control',()=>{
 const {run}=game({startFree:false});run(enter);
 run(`const lockTest=(exit,age,lens)=>{
   const lock=r().lock={exit,age},parts=[],eye=[31,27,-4];
   const cam={eye,basis:V.basis(1.3,-.35,.15)};
   drawCoreLock({cam,lens,mesh:(key,build,pos,scale,basis)=>parts.push({shape:build(),pos,scale,basis})},lock);
   const sealed=coreLockStroke(lock)===1;
   if(!sealed)return !parts.length&&coreLockSignal()===1;
   if(parts.length!==6||coreLockSignal()!==0)return false;
   for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){
    const dir=worldWeaponAxis([lens[0]*i/8,lens[1]*j/5,1],cam.basis);
    if(!parts.some(o=>orientedMeshContact(o.shape,o.pos,o.basis,o.scale,eye,dir,50)))return false;
   }
   return true;
  }`);
 for(const exit of [true,false])for(const age of [0,2.75,2.999,3.015,3.4,5.4]){
  assert.ok(run(`[[1.07,.6],[.44,.96],[1.44,.6]].every(lens=>lockTest(${exit},${age},lens))`),JSON.stringify({exit,age}));
 }
});
test('external cameras keep the whole cradle in front of the seal and its lamps steady at transfer',()=>{
 const {run}=game({startFree:false});run(enter);
 run(`const outsideSeal=(lens,depth,age)=>{
  const parts=[],eye=[34,-8,119],cam={eye,basis:V.basis(2.7,-1.46,.32)};
  const hull=V.add(eye,V.mul(cam.basis[2],depth));
  const lamps=drawCoreLock({cam,lens,mesh:(key,build,pos,scale,basis)=>{
   parts.push({mesh:build(),pos,scale,basis});
  }},{exit:true,age},hull);
  const lighting=cradleLighting({sample(){throw Error('Sector leaked through the seal')}},lamps,1);
  if(lighting.sample(hull)!==lamps||parts.length!==6)return false;
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
   const dir=worldWeaponAxis([lens[0]*i/5,lens[1]*j/4,1],cam.basis);
   let near=Infinity;
   for(const o of parts){
    const hit=orientedMeshContact(o.mesh,o.pos,o.basis,o.scale,eye,dir);
    if(hit)near=Math.min(near,hit.distance);
   }
   if(!Number.isFinite(near)||near*V.dot(dir,cam.basis[2])<depth+8)return false;
  }
  return true;
 }`);
 for(const depth of [15.2,17.5])for(const age of [2.8,3.16]){
  assert.ok(run(`[[1.07,.6],[.44,.96],[2.25,.6]].every(lens=>outsideSeal(lens,${depth},${age}))`),JSON.stringify({depth,age}));
 }
});
test('rendering, beams and the fitted stationary hull follow the same saved rotation',()=>{
 const {run}=game({startFree:false});run(enter+`
  r().clock=r().enteredAt;const at=chamberReactorCenter;
  const origin=[at[0],at[1]+193,at[2]+80],bore=[0,0,-1];
  const sample=()=>coreSurface(origin,bore,130)?.distance;
  const initial=sample(),submitted=[];drawLairChamber({mesh:(key,fn,pos,scale,basis)=>submitted.push({key,basis})});
  r().clock=r().enteredAt+chamberRotPeriod/12;const empty=sample();const time=chamberAge();save();startPilot('classic');
  const resumed=chamberAge();r().clock=r().enteredAt+chamberRotPeriod;const repeated=sample();`);
 assert.ok(run('initial>55&&initial<70&&empty==null&&time===resumed&&Math.abs(initial-repeated)<1e-6&&submitted.length===2'));
 run(`r().clock=r().enteredAt;flight.pos=V.add(at,[-43,200,0]);flight.vel=[0,0,0];flight.direction=V.basis(0);
 const resting=flight.pos.slice();for(let i=0;i<24;i++){sweepChamberPilot(flight.pos,flight.pos,.015);r().clock+=.015}
 const shoved=dist(resting,flight.pos);`);
 assert.ok(run('shoved>2&&V.len(flight.vel)>10'));
});
test('an old pilot inside retains the former room and a surveyed Go To can pass the blades and reach the cell',()=>{
 const {run}=game({startFree:false});run(enter+`
  delete r().chamberRevision;save();startPilot('classic');
  const legacy=!surveyedLairChamber()&&!coreSurface([0,0,1000],[0,0,-1],1500);
  r().chamberRevision=1;maneuver('goto',lairObjective());
  const advancePassage=()=>{for(let i=0;i<300&&st().phase==='passage';i++)updateFlight(1/30)};`);
 // Ten simulated seconds per call keeps the wall-clock VM watchdog meaningful on CI.
 for(let batch=0;batch<16&&run("st().phase==='passage'");batch++)run('advancePassage()');
 assert.ok(run('legacy&&st().phase==="core"&&dist(flight.pos,coreBearing)<=700'));
 run(`startSalvageTractor(lairObjective());let closestJaw=Infinity;
  const advanceHaul=()=>{for(let i=0;i<300&&inLairCore();i++){
   updateFlight(1/30);
   if(st().phase==='coreExit'&&Math.abs(flight.pos[2]-coreCell[2])<30)closestJaw=Math.min(closestJaw,Math.abs(flight.pos[1]));
  }}`);
 for(let batch=0;batch<5&&run('inLairCore()');batch++)run('advanceHaul()');
 assert.ok(run('p.cellCustody==="Rook"&&!inLairCore()&&Number.isFinite(closestJaw)&&closestJaw>40'));
});

test('the surveyed shell has rounded overlapping plates, continuous normals and a clear throat',()=>{
 const {run}=game({startFree:false});
 run(`const plateModel=Landmarks.choirLair(true);
 let surfaceCount=0,minRadius=Infinity,maxEdge=0,worstNormal=0;
 for(let i=0;i<plateModel.e.length;i++){
  if(plateModel.e[i]!==.024)continue;
  const a=plateModel.p.slice(i*3,i*3+3),b=plateModel.p.slice((i+1)*3,(i+2)*3);
  minRadius=Math.min(minRadius,Math.hypot(a[0],a[2]));
  if(i%3!==2)maxEdge=Math.max(maxEdge,dist(a,b));
  worstNormal=Math.max(worstNormal,Math.abs(1-V.len(plateModel.n.slice(i*3,i*3+3))));
  surfaceCount++;
 }`);
 assert.ok(run('surfaceCount>100000&&worstNormal<1e-5&&maxEdge<85&&minRadius>140'));
 assert.ok(run('plateModel.p.length===plateModel.n.length&&plateModel.p.length===plateModel.c.length&&plateModel.e.length*3===plateModel.p.length'));
 assert.ok(run('plateModel.p.every(Number.isFinite)&&plateModel.n.every(Number.isFinite)&&plateModel.e.some(v=>v===.58)'));
});

test('the light sweeps to the pilot and loses one third of its power with each feed',()=>{
 const {run}=game({startFree:false});
 run(`const lampTest={plasmaWatch:{clock:10},lost:[]};
 const glowAt=(t,x=3,z=4)=>{lampTest.plasmaWatch.clock=t;return choirShellSignal(lampTest,[x,100,z])};`);
 assert.equal(run('glowAt(10)[3]'),0);
 assert.ok(run('lampTest.plasmaWatch.contactAt=10;glowAt(12)[0]<0&&Math.abs(glowAt(16)[0]-.6)<1e-8'));
 assert.ok(run('glowAt(17,0,-10)[1]===-1&&glowAt(18)[3]===1'));
 assert.equal(run("lampTest.lost.push('feed0','guard0');glowAt(19)[3]"),2/3);
 assert.equal(run("lampTest.lost.push('feed2');glowAt(20)[3]"),1/3);
 assert.equal(run("lampTest.lost.push('feed1');glowAt(21)[3]"),0);
 assert.ok(run("lampTest.lost=[];lampTest.plasmaWatch.shieldsDown=21;glowAt(22)[3]===0"));
});
