import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('only the hospital ferry posting shows a live loadout and points empty mounts to the gun dealer',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');const patrol={patrolCall:{ward:true}};`);
 assert.equal(run('morningPreflight({})'),'');
 assert.match(run('morningPreflight(patrol)'),/Forward guns 1\/3.*armtab:guns/);
 const ready=run('p.mounts=[0,8,8];p.missiles=16;morningPreflight(patrol)');
 assert.match(ready,/Forward guns 3\/3 · Missiles 16/);
 assert.doesNotMatch(ready,/armtab:guns/);
 assert.match(run('p.mounts[1]=null;morningPreflight(patrol)'),/Forward guns 2\/3.*armtab:guns/);
});

function launch(early){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:3,rank:6,system:'California',port:'Willard Research Station',hullRegistry:152,
  borderSurvey:1,copperSurvey:1,paleWatch:{rescue:'the lab',hulls:{guard:61,cruiser0:85},balance:3000,deduction:0,copy:'yard'}});
 beginStoryInterval();p.credits+=4600;spawnLocal();stationPage('dispatch');
 let ix=-1;for(let visit=0;visit<100&&ix<0;visit++){p.dispatchVisit=visit;ix=terminalJobs().findIndex(j=>j.patrolCall?.ward&&!j.patrolCrew)}
 if(ix<0)throw Error('No solo ferry patrol');
 const fee=terminalJobs()[ix].reward,initial=p.credits;
 doAction('reviewferry:'+ix);doAction('takeposting:'+ix);
 const launchDisplay=initialPortDisplay();
 finishApproach();flight.pos=obj().pos.slice();updateBounty(.02);
 const living=()=>world.filter(e=>!e.dead&&e.bountyLeg===0);
 const scan=()=>{const e=living()[0];flight.pos=V.add(e.pos,[0,0,500]);focusId=e.id;scanTarget()};
 if(${early})scan();
 for(const e of living().slice(1))destroyShip(e,false);
 if(!${early})scan();
 for(const e of living())destroyShip(e,false);
 const tick=n=>{for(let i=0;i<n;i++)updateRadio(.1)};
 const reload=()=>{save();startPilot('classic')};
 `);
 assert.equal(run("launchDisplay"),'orders');
 return run;
}

for(const early of [true,false])test('Morning Rounds '+(early?'gets the correction':'turns back')+' with an uninterrupted camera across payment and Continue',()=>{
 const run=launch(early);
 assert.equal(run('morningChannel()?.early'),early);
 assert.match(run('flightBroadcastName()'),early?/confirmed/:/returning/);
 assert.ok(run("tick(24);const mid=morningCamera(morningChannel());reload();dist(mid.eye,morningCamera(morningChannel()).eye)<.00001"));
 assert.ok(run("tick(28);!p.mission&&p.credits===initial+fee&&!!morningChannel()"));
 assert.equal(run('p.paleWatch.ferry.early'),early);
 assert.ok(run("reload();!!morningChannel()&&p.credits===initial+fee"));
 assert.ok(run("tick(40);!p.oltRelay&&!flightBroadcastName()&&p.credits===initial+fee"));
});

test('leaving a transmission cuts directly to the pilot without suppressing settlement or replaying the shot',()=>{
 const run=launch(true);
 assert.ok(run("tick(3);leaveFlightBroadcast('hit');!p.oltRelay&&!flight.broadcastReturn"));
 assert.ok(run("reload();tick(52);p.paleWatch.ferry.early&&p.credits===initial+fee&&!morningChannel()"));
});

test('both courses frame the full 60 m hull, cabin roof and aerials on mobile and desktop',()=>{
 const {run}=game();
 run(`const hull=Models.morningRounds(),unique=new Map();
 for(let i=0;i<hull.p.length;i+=3){
  const pt=hull.p.slice(i,i+3);unique.set(pt.join(),pt);
 }
 const frame=(age,early,aspect)=>{
  Object.assign(renderer.canvas,{clientWidth:900*aspect,clientHeight:900});
  const s={age,early,start:[53,401,8221],yaw:.58};
  const camera=morningCamera(s),{pos,basis}=camera.morning;
  const [right,up,front]=camera.basis;
  let l=1,r=0,t=1,b=0;
  for(const pt of unique.values()){
   const v=V.sub(mountToWorld(pt,pos,basis,30),camera.eye);
   const size=2*V.dot(v,front)*Math.tan(camera.fov/2);
   if(!(size>0))throw Error('Camera clipped the hull');
   const x=.5+V.dot(v,right)/(aspect*size),y=.5-V.dot(v,up)/size;
   l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y);
  }
  return {age,early,aspect,l,r,t,b};
 };`);
 for(const early of [true,false])for(const aspect of [16/9,844/390,4/3,568/320]){
  for(const age of [0,1.5,3,4.5,6,7.5,9]){
   const a=run(`frame(${age},${early},${aspect})`);
   assert.ok(a.l>.035&&a.r<.965&&a.t>.10&&a.b<.815,JSON.stringify(a));
  }
 }
});

test('the ferry turns toward the actual port with the turn rate easing to zero',()=>{
 const run=launch(false);
 run(`const pose=age=>morningPose({...p.oltRelay,age}),toward=t=>V.dot(pose(t).basis[2],V.unit(V.sub(defenseStation().pos,pose(t).pos)))`);
 assert.ok(run("toward(0)<0&&toward(9)>.99"));
 assert.ok(run("V.dot(pose(8.96).basis[2],pose(9).basis[2])>.999999"));
 assert.ok(run(`Array.from({length:91},(_,i)=>i/10).every(t=>{
   const a=pose(t),b=pose(t+.01);
   return dist(a.pos,defenseStation().pos)>3000&&(t>=9||dist(a.pos,b.pos)<.34&&V.dot(V.unit(a.vel),V.unit(V.sub(b.pos,a.pos)))>.999);
 })`));
});

test('the downrange camera leaves the pilot free to evade the last missile and never waits past settlement',()=>{
 const run=launch(true);
 assert.ok(run("bolts=[{who:'enemy',track:1}];openMorningChannel(p.mission);tick(10);!morningChannel()&&p.oltRelay.wait>0"));
 assert.ok(run("bolts=[];tick(1);morningChannel().age<.2"));
 assert.ok(run("bolts=[{who:'enemy',track:1}];openMorningChannel(p.mission);tick(52);!p.oltRelay&&p.paleWatch.ferry.early"));
});
