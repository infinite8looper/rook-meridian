/* Mixed-faction encounter, friendly fire and contact colours (tracker: "Visually play-test
   mixed-faction encounters, friendly fire and HUD colors"). Staging puts a friendly lawful
   patrol, a neutral ship and two rival raiders ahead of a parked pilot. The pilot first only
   watches them fight, then selects the friendly patrol and shoots it with the real trigger.
     node scripts/play-driver.mjs --scenario scripts/play/mixed-factions.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {clearShips,spawnShip,setTarget,localFactions,listShips,placePlayer} from './staging.mjs';
import {fly,READ} from './pilot.mjs';
export const name='mixed-factions';
const contacts=play=>play.stage(()=>world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&!e.dead&&dist(e.pos,flight.pos)<3000).map(e=>({id:e.id,name:e.name,faction:e.faction,standing:factionStanding(e.faction),
 hostile:isHostile(e),friendly:isFriendly(e),skin:skinFor(e),hull:Math.round(e.health),shield:Math.round(e.shield||0),aggressed:!!e.aggressed,retaliating:!!e.retaliating,d:Math.round(dist(e.pos,flight.pos)),
 opponent:(()=>{try{const o=npcOpponent(e);return o?o.name:(o===null?null:'player')}catch(x){return 'n/a'}})()})));
export default async function mixed(play){
 await play.freeFlight();
 // Move well away from the launch station so nothing else interferes, and stop.
 await play.stage(()=>{flight.pos=V.add(flight.pos,[0,900,-9000]);flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.auto=null;flight.cam=null;spawnClock=600});
 await clearShips(play,6000);
 const local=await localFactions(play);play.note('local '+JSON.stringify(local));
 const lawA=await spawnShip(play,{stance:'friendly',ahead:420,side:-90,up:10,name:'Friendly patrol A'});
 const lawB=await spawnShip(play,{stance:'friendly',ahead:520,side:60,up:-20,name:'Friendly patrol B'});
 const neutral=await spawnShip(play,{stance:'neutral',faction:'Zoners',ahead:620,side:220,up:40,name:'Neutral trader'});
 const foeA=await spawnShip(play,{stance:'hostile',ahead:700,side:-160,up:30});
 const foeB=await spawnShip(play,{stance:'hostile',ahead:760,side:140,up:-10});
 play.note('spawned '+JSON.stringify({lawA,lawB,neutral,foeA,foeB}));
 await setTarget(play,foeA.id);
 await play.wait(400);await play.shot('01-staged');
 play.note('contacts at start '+JSON.stringify(await contacts(play)));
 // Watch: no input for 14 s while a frame is taken every 1.4 s.
 const watch=await play.sequence('watch',10,1400);await play.sheet('02-watch-sheet',watch,{cols:5});
 const after=await contacts(play);play.note('contacts after watching '+JSON.stringify(after));
 const me=await play.sample('after watching');play.note('player after watching shield '+me.shield+'/'+me.maxShield+' hull '+me.hull);
 // Contact list (L) and chase view radar while the fight goes on.
 await play.tap('KeyL');await play.wait(700);await play.shot('03-contact-list');await play.tap('KeyL');await play.wait(300);
 const listOpen=await play.evaluate("mode+' '+page");play.note('after L twice: '+listOpen);
 if(!/^flight/.test(listOpen)){await play.tap('Escape');await play.wait(400)}
 // Friendly fire: pick whichever friendly patrol is alive, select it, and shoot it with real fire.
 const alive=(await contacts(play)).filter(c=>c.friendly&&!c.hostile&&/Friendly patrol/.test(c.name));
 assert.ok(alive.length,'No friendly patrol survived to be shot');
 const victim=alive[0];await setTarget(play,victim.id);await play.wait(300);
 const before=await play.evaluate(READ);await play.shot('04-friendly-selected');
 play.note('victim before '+JSON.stringify(before.tg)+' toast '+JSON.stringify((await play.sample('before friendly fire')).hud));
 const toasts=new Set();let startShield=before.tg.shield,startHull=before.tg.hull;
 const stats=await fly(play,{maxMs:40000,frameEveryMs:4000,wantTarget:s=>!!s.tg&&s.tg.id===victim.id,
  until:s=>{if(s.toast)toasts.add(s.toast);return !s.tg||s.tg.id!==victim.id||s.tg.hostile}});
 const end=await play.evaluate(READ),hud=(await play.sample('after friendly fire')).hud;
 play.note('friendly fire '+JSON.stringify({outcome:stats.outcome,seconds:stats.wallSeconds,hz:stats.hz,victimBefore:{standing:before.tg.standing,hostile:before.tg.hostile,friendly:before.tg.friendly,shield:startShield,hull:startHull},
  victimAfter:end.tg,toasts:[...toasts],hud}));
 await play.shot('05-after-friendly-fire');
 if(stats.frames.length)await play.sheet('06-friendly-fire-sheet',stats.frames,{cols:4});
 await play.tap('KeyL');await play.wait(700);await play.shot('07-contact-list-after');await play.tap('KeyL');await play.wait(300);
 if(!/^flight/.test(await play.evaluate("mode+' '+page"))){await play.tap('Escape');await play.wait(400)}
 await play.tap('F5');await play.wait(900);await play.shot('08-chase-radar-after');await play.tap('F5');
 play.note('contacts at end '+JSON.stringify(await contacts(play)));
 await play.measureRate(1500,'end');
 play.assertNoErrors();
}
