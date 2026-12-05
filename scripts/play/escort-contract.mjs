/* The plain escort step played with real input (tracker: "Visually play through escort
   success, contract loss and story retry"). Staging writes the job record the escort tests
   use and lets buildStage() place the convoy leader and its raider.
     CASE=success  the pilot fights the raider and stays in formation until the convoy is through
     CASE=loss     the pilot holds fire and watches; the contract should fail when the convoy dies
     CASE=story    as loss, but the record is marked as a story assignment: the checkpoint should restore
     node scripts/play-driver.mjs --scenario scripts/play/escort-contract.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {fly} from './pilot.mjs';
export const name='escort-contract';
const STATE=`(()=>{const c=world.find(e=>e.kind==='escort'&&e.mission&&!e.dead),f=world.filter(e=>e.kind==='enemy'&&e.mission&&!e.dead);
 return {mode,page,mission:p.mission?{source:p.mission.source,step:p.mission.step,kind:step()?.kind||null}:null,contracts:p.contracts||0,credits:p.credits,
  convoy:c?{hull:Math.round(c.health),max:c.maxHealth,progress:+(c.progress||0).toFixed(1),d:Math.round(dist(c.pos,flight.pos))}:null,
  raiders:f.map(e=>({name:e.name,hull:Math.round(e.health),d:Math.round(dist(e.pos,flight.pos)),dc:c?Math.round(dist(e.pos,c.pos)):null})),
  toast:(document.querySelector('#toast')||{}).textContent||'',objective:(document.querySelector('.obj')||{}).textContent||'',shield:Math.round(p.shield),hull:Math.round(p.hull)}})()`;
export default async function escort(play){
 const which=process.env.CASE||'success';
 await play.freeFlight();
 const staged=await play.stage(which=>{
  flight.pos=V.add(flight.pos,[0,600,-7000]);flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.auto=null;flight.cam=null;spawnClock=900;
  world=world.filter(e=>!(['enemy','traffic','escort'].includes(e.kind)&&dist(e.pos,flight.pos)<5000));bolts=[];
  p.mission={source:which==='story'?'story':'job',step:0,n:0,system:p.system,employer:'Liberty Police, Inc.',def:{title:'Escort',system:p.system,reward:1800,steps:[{kind:'escort',text:'Protect the convoy leader until it is through.'}]}};
  buildStage(false);
  return {credits:p.credits,contracts:p.contracts||0,chapter:p.chapter,slot:p.slot};
 },which);
 play.note('staged '+JSON.stringify(staged)+' '+JSON.stringify(await play.evaluate(STATE)));
 await play.wait(400);await play.shot('01-escort-staged');
 await play.measureRate(1500,'before');
 const rows=[],toasts=new Set();let last=null,lastRead=0;
 const watch=async()=>{if(Date.now()-lastRead<900)return;lastRead=Date.now();last=await play.evaluate(STATE);rows.push({t:Date.now(),...last});if(last.toast)toasts.add(last.toast)};
 const done=()=>last&&(!last.mission||last.mission.kind!=='escort'||last.mode!=='flight');
 let stats;
 if(which==='success'){
  // The contract pays for bringing the convoy through. Break off the intercept
  // before the outbound leader leaves escort range, then engage formation hold.
  await play.tap('KeyR',50);
  stats=await fly(play,{maxMs:6500,frameEveryMs:3000,noBurn:true,onTick:watch,until:s=>done()||s.hostilesNear===0||last?.convoy?.d>370});
  if(!done()){
   await play.tap('KeyN',50);await play.tap('F4',50);
   const cover=await fly(play,{parked:true,maxMs:65000,frameEveryMs:5000,framePrefix:'formation',onTick:watch,until:()=>done()});
   stats.frames.push(...cover.frames);stats.outcome=cover.outcome;
   for(const key of ['ticks','damage','kills'])stats[key]+=cover[key];
   for(const key of ['wallSeconds','simSeconds'])stats[key]=+(stats[key]+cover[key]).toFixed(1);
   stats.hz=+(stats.ticks/stats.wallSeconds).toFixed(1);
  }
 }else{
  // Hold fire. No input at all: the convoy only advances while the pilot is within 500 m, which a parked pilot is.
  stats=await fly(play,{parked:true,maxMs:150000,frameEveryMs:6000,onTick:watch,until:()=>done()});
 }
 await play.wait(1200);const end=await play.evaluate(STATE);
 play.note('OUTCOME '+JSON.stringify({case:which,outcome:stats.outcome,seconds:stats.wallSeconds,sim:stats.simSeconds,hz:stats.hz,kills:stats.kills,damage:stats.damage,end,toasts:[...toasts],
  creditsBefore:staged.credits,contractsBefore:staged.contracts,timeline:rows.filter((r,i)=>i%8===0).map(r=>({convoy:r.convoy,raiders:r.raiders.length,obj:r.objective.slice(0,60)}))}));
 await play.shot('02-escort-end');
 if(stats.frames.length)await play.sheet('03-escort-sheet',stats.frames.slice(0,24),{cols:4});
 if(which!=='success'){await play.wait(2500);play.note('after 2.5 s more '+JSON.stringify(await play.evaluate(STATE)));await play.shot('04-after-loss')}
 play.assertNoErrors();
 if(which==='success'){
  assert.ok(end.contracts===staged.contracts+1&&end.credits===staged.credits+1800,'Escort must finish and pay the pilot');
 }else if(which==='loss')assert.ok(!end.mission&&end.contracts===staged.contracts&&end.credits===staged.credits,'Convoy loss must fail the contract');
}
