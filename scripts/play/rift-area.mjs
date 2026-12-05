/* Rift-11 area encounters flown with real input (tracker: "Human-fly a hostile area
   encounter in each legality"). Staging places the pilot in a population volume and asks
   the game's own spawnFurnaceWanderers() for one flight of the chosen kind; the area
   scheduler keeps running, so reliefs arrive as they would in play. Everything after that
   is the closed-loop pilot in pilot.mjs (real mouse and keys) or, for the control, nothing.
     RIFT_CASE=unlawful|lawful|open  RIFT_SHIP=starter|level  RIFT_PILOT=fly|parked  RIFT_SECONDS=150
     node scripts/play-driver.mjs --scenario scripts/play/rift-area.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {gotoSystem,placePlayer} from './staging.mjs';
import {fly} from './pilot.mjs';
export const name='rift-area';
// legality of the hostile flight: unlawful (Legion fold watch in a volume restricted to lawful traffic),
// lawful (guild warrant flight at the gate, a volume restricted to unlawful traffic, guild standing hostile),
// open (Legion scouts in the unrestricted ambient volume).
const cases={
 unlawful:{zone:'omega5_hole',kind:'defend',fleet:'hessian',hostile:[]},
 lawful:{zone:'stuttgart_gate',kind:'hunterDefend',fleet:'hunter',hostile:['Bounty Hunters Guild']},
 open:{zone:'ambient',kind:'scout',fleet:'hessian',hostile:[]}
};
export default async function riftArea(play){
 const which=process.env.RIFT_CASE||'unlawful',shipKind=process.env.RIFT_SHIP||'starter',parked=process.env.RIFT_PILOT==='parked',seconds=+(process.env.RIFT_SECONDS||150);
 const c=cases[which];assert.ok(c,'RIFT_CASE must be one of '+Object.keys(cases));
 await play.freeFlight();
 const arrived=await gotoSystem(play,'Omega-11');play.note('arrived '+JSON.stringify(arrived));
 await play.wait(500);
 if(shipKind==='level'){
  // The hull a pilot of the rank that reaches this system flies: see REPORT for how the rank was derived.
  const fit=await play.stage(()=>{
   const hull=U.ships.findIndex(s=>s.registry==='Banshee'),s=U.ships[hull],rank=Regions.hullMarketRank(s);
   let best=-1;U.guns.forEach((g,i)=>{if(g.turret||g.tier>s.weaponClass)return;const need=marketRequirements('gun',g).rank;if(need>rank)return;if(best<0||g.tier>U.guns[best].tier||g.tier===U.guns[best].tier&&g.damage*g.rate>U.guns[best].damage*U.guns[best].rate)best=i});
   return {hull,rank,gun:best,gunRank:marketRequirements('gun',U.guns[best]).rank};
  });
  const {giveShip,giveAmmo}=await import('./staging.mjs');
  const fitted=await giveShip(play,fit.hull,{gun:fit.gun});await giveAmmo(play,{bots:12,bats:12,missiles:10});
  play.note('level ship '+JSON.stringify({...fit,...fitted}));
 }
 const staged=await play.stage((c)=>{
  const area=furnaceAreas.find(a=>a.key===c.zone);let pos=null;
  for(let i=0;i<4000&&!pos;i++){const r=seeded(area.key+i),reach=Array.isArray(area.size)?Math.max(area.size[0],area.size[2]):area.size;
   const q=V.add(area.center,[(r()-.5)*2*reach,0,(r()-.5)*2*reach]);
   if(furnaceAreaAt(q)===area&&dist(q,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+1500&&!world.some(e=>!e.dead&&dist(e.pos,q)<(e.r||0)+900))pos=q}
  if(!pos)throw Error('No clear fix in '+c.zone);
  flight.pos=pos.slice();flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.cam=null;
  for(const f of c.hostile)p.rep[f]=-60;
  world=world.filter(e=>!(['enemy','traffic','escort'].includes(e.kind)&&dist(e.pos,flight.pos)<5000));bolts=[];
  const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};let group=[];
  for(let i=0;i<30&&!group.length;i++)group=spawnFurnaceWanderers(area,c.kind,c.fleet,state,[]);
  if(!group.length)throw Error('The area refused the flight');
  const gunNames=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].name).join(', ');
  return {charted:chartedFurnace(),area:area.key,level:area.level,restrict:area.restrict||'none',repop:area.repop,relief:area.relief,battle:area.battle,
   player:{ship:ship().name,registry:ship().registry,hull:maxHull(),shield:maxShield(),guns:(p.mounts||[p.gun]).map(i=>U.guns[i].name),gunDamage:(p.mounts||[p.gun]).map(i=>U.guns[i].damage+'x'+U.guns[i].rate),bots:p.bots,bats:p.bats,missiles:p.missiles,rank:pilotRank(),difficulty:prefs.difficulty,assist:prefs.assist},
   flight:group.map(e=>({id:e.id,name:e.name,display:DisplayNames.text(e.name),faction:e.faction,hostile:isHostile(e),hullClass:U.ships[e.hullIndex].registry,hull:e.maxHealth,shield:e.maxShield,guns:gunNames(e),gunDamage:npcWeaponMounts(e).map(m=>U.guns[m.index].damage+'/'+(U.guns[m.index].shieldDamage??'')+'x'+U.guns[m.index].rate+'@'+U.guns[m.index].range).join(' '),dist:Math.round(dist(e.pos,flight.pos))}))};
 },c);
 play.note('staged '+JSON.stringify(staged));
 assert.ok(staged.charted,'Rift-11 is not charted');assert.ok(staged.flight.every(e=>e.hostile),'The staged flight is not hostile');
 await play.shot('01-before');
 const rate=await play.measureRate(1500,'before the fight');
 const stats=await fly(play,{parked,maxMs:seconds*1000,frameEveryMs:7000,until:(s,st)=>st.quietMs>25000});
 play.note('result '+JSON.stringify({case:which,ship:shipKind,pilot:parked?'parked':'fly',renderer:play.canvas?'canvas':'webgl',...stats,frames:stats.frames.length}));
 await play.wait(700);await play.shot('02-end');
 if(stats.frames.length)await play.sheet('03-fight-sheet',stats.frames.slice(0,24),{cols:4});
 if(stats.outcome!=='destroyed')await play.measureRate(1500,'after the fight');
 play.assertNoErrors();
}
