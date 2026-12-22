import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function pilot(){
 const run=game();
 run(`world=[];flight=newFlight();flight.throttle=0;
 const center=[0,0,0],base=V.basis(),shield=p.shield;
 const turn=(from,to)=>{
  flight.direction=V.basis(to);flight.yaw=to;
  sweepFlightSolids(flight.pos,flight.pos,1/30,null,V.basis(from));
  return flight.yaw;
 };
 const steer=(key,ticks)=>{
  keys.add(key);
  for(let i=0;i<ticks;i++)updateFlight(1/60);
  keys.delete(key);
  return flight.yaw;
 };`);
 return run;
}

test('holding the helm against a courier rim clips the bank and yaw without damage or drift',()=>{
 const run=pilot();
 run(`add('ring','Courier',center,{r:32,scale:18,courierGate:true});
 const start=[-29.6,0,0];flight.pos=start.slice();
 const reached=steer('ArrowRight',6),held=steer('ArrowRight',20);
 const stored=V.basis(flight.yaw,flight.pitch,flight.roll);`);
 assert.ok(run('reached>.04&&reached<.05&&Math.abs(reached-held)<1e-7'));
 assert.ok(run('Math.abs(flight.roll-flight.controlBank)<1e-5&&stored.every((v,i)=>dist(flight.direction[i],v)<1e-8)'));
 assert.ok(run("steer('ArrowLeft',4)<0"));
 assert.ok(run('p.shield===shield&&flight.speed===0&&dist(start,flight.pos)===0'));
});

test('a stationary pilot can turn free of a pre-existing rim overlap and still turn normally inside the bore',()=>{
 const run=pilot();
 run(`add('ring','Courier',center,{r:32,scale:18,courierGate:true});
 flight.pos=[-29.6,0,0];
 const escape=turn(.08,0),reentry=turn(0,.08);
 flight.pos=[-28,0,0];const clear=turn(0,.08);`);
 assert.ok(run('escape===0&&reentry>.04&&reentry<.05&&clear===.08'));
});

test('a tilted ring away from the system origin clips at the same local angle and reloadable attitude',()=>{
 const run=pilot();
 run(`const site=[25974,4850,-9155],frame=V.basis(1.7,.4,.2);
 add('ring','Courier',site,{scale:18,r:32,courierGate:true,yaw:1.7,pitch:.4,roll:.2});
 flight.pos=mountToWorld([-29.6,0,0],site,frame,1);
 flight.direction=V.basis(.08).map(v=>mountToWorld(v,center,frame,1));
 sweepFlightSolids(flight.pos,flight.pos,.05,null,frame);
 const angle=Math.asin(V.dot(flight.direction[2],frame[0]));
 const stored=V.basis(flight.yaw,flight.pitch,flight.roll);`);
 assert.ok(run('angle>.04&&angle<.05&&stored.every((v,i)=>dist(flight.direction[i],v)<1e-8)'));
});

test('a loaded launcher crosses a thin plate midway through a turn, even with both endpoints clear',()=>{
 const run=pilot();
 run(`const plate={p:[-1.312,-1.012,1.04, -1.288,-1.012,1.04, -1.3,-.988,1.04]};
 const crossing=(from,to)=>{
  flight.direction=V.basis(to);
  return pivotPilotSweep(center,V.basis(from)).mesh(plate,center,base,1);
 };
 const forward=crossing(0,.23),reverse=crossing(.23,0);
 const left=crossing(0,.07),right=crossing(.16,.23);
 p.secondary=-1;const bare=crossing(0,.23);`);
 assert.ok(run('forward?.distance>0&&reverse?.distance>0&&!left&&!right&&!bare'));
});

test('a planet stops the turning wing at the surface but lets an overlapping ship back out',()=>{
 const run=pilot();
 run(`const sea=add('planet','Haze',[-1004,0,0],{gasGiant:true,r:1000,scale:1000});
 const stop=turn(0,.08),escape=turn(.08,0);
 sea.pos[0]=-1005;const clear=turn(0,.08);`);
 assert.ok(run('stop>.03&&stop<.04&&escape===0&&clear===.08&&p.shield===shield'));
});

test('no fitted mesh builds for a stationary turn away from solids or a motionless ship',()=>{
 const run=pilot();
 run(`const rock=add('rock','Ore',[400,0,0],{scale:2,r:2,model:0});
 let builds=0;const build=fittedPilotSweep;
 fittedPilotSweep=(...args)=>{builds++;return build(...args)};
 for(let i=0;i<200;i++)turn(i*.01,(i+1)*.01);
 rock.pos=[4,0,0];turn(0,0);`);
 assert.equal(run('builds'),0);
});

test('residual drift cannot turn a fitted wing through the courier rim and still slides along it',()=>{
 const run=pilot();
 run(`add('ring','Courier',center,{scale:18,r:32,courierGate:true});
  flight.pos=[-29.6,0,0];flight.vel=[0,0,.8];flight.speed=.8;
  const reached=steer('ArrowRight',6),held=steer('ArrowRight',34);
  const stored=V.basis(flight.yaw,flight.pitch,flight.roll);`);
 assert.ok(run('reached>.04&&held>.04&&held<.05'));
 assert.ok(run('stored.every((v,i)=>dist(flight.direction[i],v)<1e-8)'));
 assert.ok(run('flight.pos[2]>.1&&Math.abs(flight.pos[0]+29.6)<1e-8&&flight.vel[2]>0&&p.shield===shield'));
 assert.ok(run("steer('ArrowLeft',4)<0"));
});

test('off-axis drift stops on the rim at the same local angle, but keeps the full tangential travel',()=>{
 const run=pilot();
 run(`const site=[25974,4850,-9155],frame=V.basis(1.7,.4,.2);
  add('ring','Courier',site,{scale:18,r:32,courierGate:true,yaw:1.7,pitch:.4,roll:.2});
  const start=mountToWorld([-29.6,0,0],site,frame,1);
  const cross=d=>{
   const end=V.add(start,V.mul(frame[1],d));
   flight.pos=end;flight.vel=V.mul(frame[1],d*30);
   flight.direction=V.basis(.08).map(v=>mountToWorld(v,center,frame,1));
   sweepFlightSolids(start,end,1/30,null,frame);
   const angle=Math.asin(V.dot(flight.direction[2],frame[0]));
   return angle>.04&&angle<.05&&dist(flight.pos,end)<1e-8;
  };`);
 assert.ok(run('[.0005,.01,.1,.5].every(cross)'));
});

test('turning near a globe protects the wing without cancelling a climb or losing inward impact response',()=>{
 const run=pilot();
 run(`add('planet','Haze',[-1004,0,0],{gasGiant:true,r:1000,scale:1000});
  const drift=(x,a,b)=>{
   flight.pos=[x,0,0];flight.vel=[x*30,0,0];
   flight.direction=V.basis(b);flight.yaw=b;
   sweepFlightSolids(center,flight.pos,1/30,null,V.basis(a));
  };`);
 assert.ok(run('drift(.02,0,.08);flight.yaw>.035&&flight.yaw<.045&&flight.pos[0]===.02'));
 assert.ok(run('drift(.2,0,.08);flight.yaw===.08&&flight.pos[0]===.2'));
 assert.ok(run('drift(-.02,0,.08);flight.pos[0]>0&&flight.vel[0]>0'));
 assert.ok(run('drift(-.02,.08,0);flight.pos[0]>0&&flight.vel[0]>0'));
 assert.ok(run('drift(.02,.08,0);flight.yaw===0&&flight.pos[0]===.02'));
});
