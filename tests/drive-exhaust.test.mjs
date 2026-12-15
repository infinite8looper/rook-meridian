import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function bench(){
 const {run}=game();
 run(`const base=[1000000,500000,300000],eye=V.add(base,[0,0,-40]);
 const r={gl:true,jets:[],cam:{eye,basis:V.basis()},canvas:{width:1280,height:720},lens:[1,.56],
  project:SpaceRenderer.prototype.project,attr(){},use(){},loc(){}};
 const craft={id:17,vel:[0,0,0]},axis=[1,0,0];
 function stream(time,power=1,origin=base,heading=axis,body=craft){
  r.jets=[];
  queueDriveJet(r,origin,heading,1,power,[.9,.42,.19],time*9+3,1,body,0,time);
  return r.jets[0];
 }
 function packets(jet){
  const result=[];
  visitDrivePackets(jet,(pos,heading,width,length,tint,alpha,core,age)=>result.push({pos,heading,width,length,tint,alpha,core,age}));
  return result;
 }`);
 return run;
}

test('gas travels aft in distinct streams and a paused clock reproduces the same particles',()=>{
 const run=bench();
 run(`const first=packets(stream(1)),again=packets(stream(1)),later=packets(stream(1.02));
 const released=first.filter((q,i)=>later[i].age>q.age);
 const drifts=first.map((q,i)=>later[i].age>q.age?later[i].pos[0]-q.pos[0]:null).filter(n=>n!=null);`);
 assert.ok(run('JSON.stringify(first)===JSON.stringify(again)'));
 assert.ok(run('first.length===72&&released.length>55&&drifts.every(n=>n>0)'));
 assert.ok(run('Math.max(...drifts)>Math.min(...drifts)*1.8'));
 assert.ok(run('first.some(q=>q.pos[1]>base[1]+.5)&&first.some(q=>q.pos[2]<base[2]-.5)'));
 assert.ok(run('first.filter(q=>q.age>.9).every(q=>q.alpha<.14)'));
 assert.ok(run('JSON.stringify(first)!==JSON.stringify(packets(stream(1,1,base,axis,{id:18})))'));
});

test('packets inherit launch velocity, heading and throttle at emission across frame rates',()=>{
 const run=bench();
 run(`function flightPass(hz){
  const ship={id:42,vel:[0,30,0]};
  let jet;
  for(let i=0;i<=hz;i++){
   const time=i/hz;
   jet=stream(time,time>.93?3.5:1,V.add(base,[0,30*time,0]),time>.93?[0,0,1]:axis,ship);
  }
  return packets(jet);
 }
 const slow=flightPass(30),fast=flightPass(120);`);
 assert.ok(run('slow.some(q=>q.heading[0]>.999)&&slow.some(q=>q.heading[2]>.999)'));
 assert.ok(run('slow.every(q=>Math.abs(q.pos[1]-base[1]-30)<3)'));
 assert.ok(run('slow.every((q,i)=>q.age===fast[i].age&&q.alpha===fast[i].alpha)'));
 assert.ok(run(`stream(21);stream(21.04);stream(21.08,1,V.add(base,[0,0,500])).history.length===1&&stream(4).history.length===1`));
});

test('cold starts fill from the mouth, a cutoff drains downstream and a faint burn cannot flash white',()=>{
 const run=bench();
 run(`const energy=jet=>packets(jet).reduce((s,p)=>s+p.alpha,0);
 const hot=energy(stream(.03,1,base,axis,{id:17}));
 const dim=energy(stream(.03,.006,base,axis,{id:17}));
 coolingDrives(r,craft,0);
 const igniting=packets(stream(.03)).filter(q=>q.alpha>.001);
 for(let i=2;i<=24;i++)stream(i*.02);
 const lit=energy(stream(.5));
 const tail=packets(stream(.52,0)).filter(q=>q.alpha>.001);
 for(let i=27;i<51;i++)stream(i*.02,0);`);
 assert.ok(run("hot>0&&dim>0&&dim<hot*.01"));
 assert.ok(run("igniting.length>0&&igniting.every(q=>q.pos[0]-base[0]<1.5)"));
 assert.ok(run("lit>hot*.6&&tail.length>0&&tail.every(q=>q.pos[0]>base[0])"));
 assert.ok(run("!coolingDrives(r,craft,1.02)&&energy(stream(1.02,0))===0"));
});

test('real hulls stop lighting the nozzle while the last packets clear it',()=>{
 const run=bench();
 run(`let glows=0;
 Object.assign(r,{cache:new Map(),mesh(k,build){if(!this.cache.has(k))this.cache.set(k,{m:build()})},glow(){glows++}});
 function burn(clock,thrust){
  r.jets=[];glows=0;
  drawShip(10,base,4.8,V.basis(),null,thrust,r,false,false,clock,null,null,0,craft);
  return [r.jets.length,glows,r.jets.flatMap(packets).filter(q=>q.alpha>.001).length];
 }
 const parked=burn(0,0),start=burn(.016,1);
 for(let i=2;i<=30;i++)burn(i/60,1);
 const running=burn(.51,1),cut=burn(.525,0),released=burn(.60,0),off=burn(1.2,0);`);
 assert.ok(run('parked[0]===0&&off[0]===0&&start[2]>0&&start[2]<running[2]'));
 assert.ok(run('cut[1]===off[1]&&cut[2]>released[2]'));
 assert.ok(run('released[1]===off[1]&&released[2]>0&&released[2]<running[2]'));
});

test('a stream remains with a fast ship entering the frame and keeps its roll through vertical flight',()=>{
 const run=bench();
 run(`craft.vel=[0,800,0];
 stream(.1);
 const entering=packets(stream(.13,1,V.add(base,[0,24,0])));
 const axial=(y)=>{
  const jet=stream(.5,1,base,[0,y,Math.sqrt(1-y*y)],{id:17});
  jet.right=[1,0,0];return packets(jet);
 };
 const before=axial(.94999),after=axial(.95001);`);
 assert.ok(run('entering.every(q=>Math.abs(q.pos[1]-base[1]-24)<3)'));
 assert.ok(run('before.every((q,i)=>dist(q.pos,after[i].pos)<.002)'));
});

test('WebGL batches depth-tested, camera-relative particles and preserves a rear view down the nozzle',()=>{
 const run=bench();
 run(`const draw=[],depth=[];
 r.gl={bindBuffer(){},bufferData(target,data){this.upload=data},blendFunc(){},enable(){},disable(){},
  drawArrays(type,start,count){draw.push(count)},depthMask(on){depth.push(on)}};
 stream(1,2,base,[0,0,-1]);drawDriveJets(r);
 const data=r.gl.upload,area=Math.abs((data[10]-data[0])*(data[21]-data[1])-(data[11]-data[1])*(data[20]-data[0]));`);
 assert.ok(run("draw.length===1&&draw[0]>180&&draw[0]*10===data.length&&depth.join()==='false,true'"));
 assert.ok(run('area>.0001&&data.every(Number.isFinite)&&data.every(n=>Math.abs(n)<100)'));
 assert.ok(run('const storage=r.jetData;drawDriveJets(r);storage===r.jetData'));
});

test('canvas projects individual gas packets and clips them against intervening deck equipment',()=>{
 const run=bench();
 run(`let fills=0,visible=0,rects=0;
 const deck={width:80,height:45,depth:new Float32Array(80*45)};
 r.ctx={save(){rects=0},restore(){},translate(){},rotate(){},scale(){},beginPath(){},rect(){rects++},clip(){},
  createRadialGradient(){return {addColorStop(){}}},fillRect(){fills++;if(rects)visible++}};
 const jet=stream(.2,1.3);drawCanvasDriveJet(r,jet,deck);const clear=visible;
 visible=0;deck.depth.fill(1/5);drawCanvasDriveJet(r,jet,deck);`);
 assert.ok(run('clear>40&&fills===2*clear&&visible===0'));
});

test('a surface lighter keeps shedding gas when the orbital clock is stopped',()=>{
 const run=bench();
 run(`const plan={horizon:'art/horizon-ice.webp',handed:1,shipZ:47,ship:4,trafficPhase:0};
 const camera={eye,basis:V.basis(0,0,0)};
 r.cam=camera;
 r.cache=new Map([['h4',{m:{exhaust:[{x:0,y:0,z:-1.6,r:.24}]}}]]);
 r.mesh=r.glow=()=>{};
 function pass(elapsed){
  r.jets=[];drawSurfaceTraffic(r,{plan,camera,elapsed});
  const jet=r.jets[0];
  return packets(jet).map(q=>[q.age,V.dot(V.sub(q.pos,jet.origin),jet.axis)]);
 }
 const a=pass(39),b=pass(39.02),still=pass(39.02);`);
 assert.ok(run('a.length>10&&a.some(([age,x],i)=>b[i]?.[0]>age&&b[i][1]>x)'));
 assert.ok(run('JSON.stringify(b)===JSON.stringify(still)'));
});
