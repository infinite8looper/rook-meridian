/* A capture warrant played with real input (tracker: "Visually verify warrant encounters,
   tractor recovery and delivery"). Staging writes the same job record the warrant tests use
   (a capture step, then a dock step at the launch station) and lets buildStage() place the
   wanted flight. The pilot then fights with the real mouse and keys, flies to the escape pod,
   tractors it with B, selects the delivery port with N and docks with F3.
     node scripts/play-driver.mjs --scenario scripts/play/warrant-capture.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {giveAmmo} from './staging.mjs';
import {fly,READ} from './pilot.mjs';
export const name='warrant-capture';
export default async function warrant(play){
 await play.freeFlight();
 const staged=await play.stage(()=>{
  const port=world.find(e=>e.kind==='station'&&hasFixedBerth(e))||world[0];
  // 2.5 km out from the port, nose away from it, stopped.
  const away=V.unit(V.sub(flight.pos,port.pos));flight.pos=V.add(port.pos,V.mul(away,2500));flight.yaw=Math.atan2(away[0],away[2]);flight.pitch=0;flight.roll=0;flight.direction=V.basis(flight.yaw,0);
  flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.auto=null;flight.cam=null;spawnClock=900;
  world=world.filter(e=>!(['enemy','traffic','escort'].includes(e.kind)&&dist(e.pos,flight.pos)<5000));bolts=[];
  p.mission={source:'job',system:p.system,employer:'Liberty Police, Inc.',step:0,n:0,def:{title:'Warrant',system:p.system,reward:2500,targetFaction:'Liberty Rogues',
   steps:[{kind:'capture',timeLimit:150,text:'Disable the wanted flight leader and recover the pilot.'},{kind:'dock',targetName:port.name,text:'Deliver the prisoner to '+port.name+'.'}]}};
  buildStage(false);
  return {port:port.name,portDist:Math.round(dist(port.pos,flight.pos)),credits:p.credits,contracts:p.contracts||0,
   wing:world.filter(e=>e.mission&&e.kind==='enemy').map(e=>({name:e.name,target:!!e.contractTarget,hull:e.maxHealth,shield:e.shield,d:Math.round(dist(e.pos,flight.pos))})),objective:(document.querySelector('.obj')||{}).textContent||''};
 });
 play.note('staged '+JSON.stringify(staged));
 await giveAmmo(play,{bots:5,bats:5,missiles:12});
 await play.wait(500);await play.shot('01-warrant-staged');
 await play.measureRate(1500,'before the fight');
 // Phase 1: fight until the leader ejects (or the contract is lost).
 const fight=await fly(play,{maxMs:150000,frameEveryMs:6000,until:s=>!s.mission||s.mission.targetDown});
 const mid=await play.evaluate(READ);
 play.note('fight '+JSON.stringify({...fight,frames:fight.frames.length,mission:mid.mission,toast:mid.toast}));
 if(fight.frames.length)await play.sheet('02-fight-sheet',fight.frames.slice(0,24),{cols:4});
 await play.shot('03-target-down');
 if(fight.outcome==='destroyed'||!mid.mission){play.note('OUTCOME warrant not completed: '+fight.outcome+' mission '+JSON.stringify(mid.mission));await play.shot('09-ended-early');play.assertNoErrors();return}
 // Phase 2: the game selects the pod; fly to it and press B. Escorts may still be shooting.
 let pressed=0,lastB=0;
 const recover=await fly(play,{maxMs:70000,frameEveryMs:5000,fire:false,noBurn:true,wantTarget:s=>!!s.tg&&s.tg.kind==='salvage',
  onTick:async s=>{if(s.tg&&s.tg.kind==='salvage'&&s.tg.dist<700&&Date.now()-lastB>900){lastB=Date.now();pressed++;await play.tap('KeyB',60)}
   else if((!s.tg||s.tg.kind!=='salvage')&&Date.now()-lastB>1500){lastB=Date.now();await play.tap('KeyN',60)}},
  until:s=>!s.mission||s.mission.prisoner||s.mission.kind==='dock'});
 const got=await play.evaluate(READ);
 play.note('recover '+JSON.stringify({outcome:recover.outcome,seconds:recover.wallSeconds,hz:recover.hz,bPresses:pressed,mission:got.mission,toast:got.toast,target:got.tg}));
 if(recover.frames.length)await play.sheet('04-recover-sheet',recover.frames.slice(0,16),{cols:4});
 await play.shot('05-pod-aboard');
 if(!got.mission||got.mission.kind!=='dock'){play.note('OUTCOME pod not recovered');play.assertNoErrors();return}
 // Phase 3: deliver. N selects the mission target (the port), F3 docks.
 await play.tap('KeyN');await play.wait(400);
 const sel=await play.evaluate(READ);play.note('after N: target '+JSON.stringify(sel.tg&&{name:sel.tg.name,kind:sel.tg.kind,dist:Math.round(sel.tg.dist)}));
 await play.tap('F3');await play.wait(1500);await play.shot('06-docking-run');
 const began=Date.now();let frames=[];
 while(Date.now()-began<170000){const s=await play.evaluate("({mode,page,mission:!!p.mission,credits:p.credits,contracts:p.contracts||0,auto:flight.autoMode||null,hull:p.hull})");
  if(s.mode!=='flight'||!s.mission)break;
  if(frames.length<12&&Date.now()-began>frames.length*12000){const f=await play.sequence('dock-'+frames.length,1,0);frames.push({...f[0],label:'dock +'+Math.round((Date.now()-began)/1000)+'s'})}
  await play.wait(500)}
 await play.wait(1500);
 const end=await play.evaluate("({mode,page,mission:p.mission?{step:p.mission.step}:null,credits:p.credits,contracts:p.contracts||0,port:p.port,hull:p.hull,title:(document.querySelector('h2')||{}).textContent||'',body:document.body.innerText.slice(0,400)})");
 play.note('OUTCOME delivery '+JSON.stringify({seconds:Math.round((Date.now()-began)/1000),...end,creditsBefore:staged.credits,contractsBefore:staged.contracts}));
 if(frames.length)await play.sheet('07-docking-sheet',frames,{cols:4});
 await play.shot('08-delivered');
 play.assertNoErrors();
}
