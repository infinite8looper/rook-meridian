/* The pilot as the target. Armed hostiles fight the player until one of them
   launches a guided round (their own decision; only their rack stock is
   staged). The pilot then, with real keys and a 350 ms reaction delay:
     baseline  does nothing
     evade     full throttle, afterburner (Tab) and arrow-key steering away from the round
     flare     releases a countermeasure with Y in the cockpit, looking back (V held) and in the chase view
   Records the HUD warning, the round's path, diversion and the shield.
     node scripts/play-driver.mjs --scenario scripts/play/incoming-missile.mjs --output <dir> [--canvas] --max-seconds 600 */
import assert from 'node:assert/strict';
import * as stage from './staging.mjs';
import * as ord from './ordnance-telemetry.mjs';
export const name='incoming-missile';

const spot=[0,2600,0],incoming="bolts.some(b=>b.who==='enemy'&&b.track&&!b.disrupt&&b.age<b.ttl)";
export default async function incomingMissile(play){
 await play.freeFlight();
 await stage.gotoSystem(play,'Dublin');
 await ord.install(play);
 // A fresh starter hull was lost within four seconds of this arena opening, before any launch: the pilot flies a sturdier hull.
 const hull=(await stage.listHulls(play)).filter(h=>h.role!=='Freighter'&&h.weaponClass>=4).sort((a,b)=>b.hull-a.hull)[0];
 play.note('hull '+JSON.stringify(await stage.giveShip(play,hull.id,{gun:'best'})));
 const results=[];
 const arena=async()=>{
  await play.releaseAll();
  await stage.placePlayer(play,{pos:spot,yaw:0,pitch:0,speed:0,throttle:0});
  await stage.clearShips(play,8000);await stage.setCondition(play,{hull:1,shield:1,energy:1});
  await stage.giveAmmo(play,{cm:10,countermeasure:'standard'});
  for(const [ahead,side] of [[420,0],[380,260],[380,-260]]){
   const foe=await stage.spawnShip(play,{stance:'hostile',ahead,side});
   await play.stage(id=>{getE(id).missileStock=6},foe.id);
  }
  await play.wait(200);await ord.drain(play);
 };
 const trial=async(label,react,{view}={})=>{
  for(let attempt=0;attempt<4;attempt++){
   await arena();
   if(view==='chase'){await play.tap('F5');await play.wait(500)}
   const launched=await play.waitFor(incoming+"||mode!=='flight'",45000,40).then(()=>play.evaluate(incoming)).catch(()=>false);
   if(!launched){if(view==='chase')await play.tap('F5');play.note(label+': no launch in attempt '+(attempt+1)+' (mode '+await play.evaluate('mode')+')');if(await play.evaluate("mode!=='flight'"))throw Error(label+': pilot lost before a launch');continue}
   const at=await play.sample(label+' launch seen');
   await ord.filmStart(play,{count:24,every:130});
   await play.wait(350);
   await react();
   const frames=await ord.filmEnd(play,label);
   await play.shot(label+'-hud');
   await play.waitFor('!('+incoming+')',8000,60).catch(()=>{});
   await play.wait(500);await play.releaseAll();
   if(view==='chase')await play.tap('F5');
   await play.sheet(label+'-sheet',frames,{cols:6});
   const after=await play.sample(label+' round gone'),data=await ord.drain(play);
   const rounds=ord.summarise(data).filter(r=>r.who==='enemy'&&r.kind!=='disruptor');
   const launch=data.events.filter(e=>e.type==='launch'&&e.who==='enemy');
   const warn=data.state.find(s=>/missile/i.test(s.radio));
   const lures=data.state.reduce((n,s)=>Math.max(n,s.lures.length),0);
   const row={label,warning:warn?warn.radio:null,alertCue:data.events.some(e=>e.type==='cue'&&e.name==='alert'),spoken:data.events.filter(e=>e.type==='speak').map(e=>e.line),
    launchRange:launch.map(e=>e.fromPilot),rounds,lures,detonations:data.events.filter(e=>e.type==='effect'&&e.effect==='detonation').map(e=>e.range),
    shield:[at.shield,after.shield],hull:[at.hull,after.hull],cm:[at.cm,after.cm],peakSpeed:Math.round(data.state.reduce((n,s)=>Math.max(n,s.speed),0)),mode:after.mode};
   results.push(row);play.note(JSON.stringify(row));
   return row;
  }
  play.note(label+': NOT ESTABLISHED, no hostile launched in four attempts');return null;
 };
 const source=()=>play.evaluate("(bolts.find(b=>b.who==='enemy'&&b.track&&!b.disrupt)||{}).source||0");

 await trial('1-baseline-no-reaction',async()=>{});
 await trial('2-evade-afterburner',async()=>{
  const from=await source();
  await play.keyDown('KeyW');await play.keyDown('Tab');
  if(from)await ord.steer(play,from,4200,{away:true,each:async()=>!(await play.evaluate(incoming))});else await play.wait(4000);
 });
 await trial('3-flare-cockpit',async()=>{await play.tap('KeyY')});
 await trial('4-flare-look-back',async()=>{await play.keyDown('KeyV');await play.wait(120);await play.tap('KeyY');await play.wait(2400);await play.keyUp('KeyV')});
 const chase=await trial('5-flare-chase',async()=>{await play.tap('KeyY')},{view:'chase'});
 if(chase)assert.equal(chase.cm[1],chase.cm[0]-1,'Y did not release a countermeasure');
 await play.releaseAll();
 await stage.clearShips(play,8000);
 await play.measureRate(2000,'after the trials');
 play.note('SUMMARY '+JSON.stringify(results.map(r=>({label:r.label,warning:r.warning,alert:r.alertCue,launchRange:r.launchRange,rounds:r.rounds.map(x=>({track:x.trackDeg,speed:x.speed,peak:x.peakTurnDeg,flight:x.flight,end:x.end,miss:x.miss,diverted:x.diverted})),shield:r.shield,hull:r.hull,peakSpeed:r.peakSpeed}))));
 play.assertNoErrors();
}
