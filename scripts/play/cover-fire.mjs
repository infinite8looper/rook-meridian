/* Fighting around cover: a live hostile is parked on the far side of a station
   and then of an asteroid. The pilot holds the real trigger on its bracket with
   a beam gun and a projectile gun while the cover is in the way, then strafes
   out of cover with a real key until the line of fire is open and fires again.
   Telemetry records where each beam ended, what the shots hit and what the
   hostile's fire did to the pilot on each side of the cover.
     node scripts/play-driver.mjs --scenario scripts/play/cover-fire.mjs --output <dir> [--canvas] */
import assert from 'node:assert/strict';
import {listGuns,placePlayer,clearShips,giveShip,setCondition,parkTarget,screenOf} from './staging.mjs';
export const name='cover-fire';

// Page-side reads: the cover on the line to the target (first solid the game's own weapon ray meets), shot counts, damage.
const read=play=>play.stage(()=>{
 const t=target();if(!t)return {target:null};
 const delta=V.sub(t.pos,flight.pos),range=V.len(delta),axis=V.unit(delta);let blocker=null,at=range;
 for(const e of world){if(e===t||e.dead||e.docked||!['rock','station','planet','wreck','gate','lane'].includes(e.kind))continue;const c=weaponRayContact(flight.pos,axis,e,at);if(c&&c.distance<at){at=c.distance;blocker=e}}
 const beams=beamShots.filter(b=>!b.tractor&&b.source==null&&simTime-b.born<b.life).map(b=>Math.round(dist(b.from,b.to)));
 const foeBeams=beamShots.filter(b=>b.source!=null&&simTime-b.born<b.life).map(b=>Math.round(dist(b.from,b.to)));
 return {range:Math.round(range),blocker:blocker?{name:blocker.name,kind:blocker.kind,at:Math.round(at)}:null,beams,foeBeams,
  playerBolts:bolts.filter(b=>b.who==='player').length,enemyBolts:bolts.filter(b=>b.who==='enemy').length,
  target:{shield:Math.round(t.shield||0),hull:Math.round(t.health)},me:{shield:+p.shield.toFixed(1),hull:+p.hull.toFixed(1)},speed:Math.round(flight.speed)};
});
const aim=async play=>{const q=await screenOf(play);if(q?.onScreen)await play.mouseMove(q.x,q.y,{steps:4,ms:90});return q};

// Real steering: hold the left button and keep the cursor on the bracket until the nose has come round to it.
async function steerTo(play,ms=6000){
 const cx=play.width/2,cy=play.height*.5;await play.mouseMove(cx,cy);await play.mouseDown('left');
 const until=Date.now()+ms;let q=null;
 try{while(Date.now()<until){
  q=await screenOf(play);if(!q)break;
  const x=q.z>0?Math.max(30,Math.min(play.width-30,q.x)):(q.x<cx?play.width-30:30),y=q.z>0?Math.max(30,Math.min(play.height-30,q.y)):cy;
  await play.mouseMove(x,y);
  if(q.z>0&&Math.abs(q.x-cx)<60&&Math.abs(q.y-cy)<70)break;
  await play.wait(80);
 }}finally{await play.mouseUp('left')}
 await play.wait(300);return q;
}

// Hold the trigger for `ms`, keeping the cursor on the bracket as a pilot would, and watch what flies meanwhile.
async function trigger(play,tag,ms){
 await aim(play);const before=await read(play);
 await play.mouseDown('right');await play.wait(200);
 const shots=play.sequence(tag,4,Math.max(120,Math.round((ms-400)/4)));
 const seen={beams:[],foeBeams:[],playerBolts:0,enemyBolts:0},until=Date.now()+ms;
 while(Date.now()<until){
  await aim(play);const now=await read(play);if(!now.target)break;
  for(const b of now.beams)if(!seen.beams.includes(b))seen.beams.push(b);
  for(const b of now.foeBeams)if(!seen.foeBeams.includes(b))seen.foeBeams.push(b);
  seen.playerBolts=Math.max(seen.playerBolts,now.playerBolts);seen.enemyBolts=Math.max(seen.enemyBolts,now.enemyBolts);
  await play.wait(120);
 }
 const frames=await shots;
 await play.mouseUp('right');await play.wait(450);
 const after=await read(play);
 await play.sheet(tag+'-sheet',frames,{cols:2,width:2200});
 play.note(tag+': range '+before.range+' m, cover '+JSON.stringify(before.blocker)+', own beam lengths '+JSON.stringify(seen.beams)+', most own bolts in flight '+seen.playerBolts+', most hostile bolts in flight '+seen.enemyBolts+', hostile beam lengths '+JSON.stringify(seen.foeBeams)+', target '+JSON.stringify(before.target)+'->'+JSON.stringify(after.target)+', pilot '+JSON.stringify(before.me)+'->'+JSON.stringify(after.me));
 return {before,during:seen,after};
}

export default async function coverFire(play){
 await play.freeFlight();
 const guns=await listGuns(play),beam=guns.find(g=>g.name==='Sunline I'),writ=guns.find(g=>g.name==='Writ Mk I');
 const start=await play.sample('start');
 await clearShips(play,60000);
 const covers=await play.stage(()=>{
  const near=kind=>world.filter(e=>e.kind===kind&&!e.dead).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos));
  const rocks=near('rock').slice(0,40).sort((a,b)=>b.scale-a.scale),station=near('station')[0];
  const info=e=>e&&{id:e.id,name:e.name,kind:e.kind,r:Math.round(e.r),scale:+(e.scale||0).toFixed(1),pos:e.pos.map(Math.round)};
  return {station:info(station),rocks:rocks.slice(0,2).map(info)};
 });
 play.note('cover '+JSON.stringify(covers));
 let n=0;
 // A beam breaks up a rock it is fired into (asteroids are mineable), so each gun gets a rock of its own.
 const passes=[[covers.station,'beam',beam.id],[covers.station,'projectile',writ.id],[covers.rocks[0],'beam',beam.id],[covers.rocks[1],'projectile',writ.id]].filter(([c])=>c);
 for(const [cover,label,gun] of passes){
  const reach=cover.kind==='rock'?Math.max(cover.r,cover.scale*1.6):cover.r,gap=Math.min(260,Math.max(140,reach*.8));
  {
   await giveShip(play,start.ship,{gun});
   await clearShips(play,60000);await setCondition(play,{hull:1,shield:1,energy:1});
   // Pilot on one side looking at the cover's centre, live hostile directly behind it.
   const placed=await play.stage((cover,reach,gap)=>{
    const c=getE(cover.id),d=[1,0,0],me=V.add(c.pos,V.mul(d,-(reach+gap))),foe=V.add(c.pos,V.mul(d,reach+gap));
    flight.pos=me.slice();flight.yaw=Math.atan2(d[0],d[2]);flight.pitch=0;flight.roll=0;flight.direction=V.basis(flight.yaw,0);flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.auto=null;flight.cruise=false;flight.cam=null;
    return {me:me.map(Math.round),foe:foe.map(Math.round)};
   },cover,reach,gap);
   await parkTarget(play,{at:placed.foe,passive:false,hull:4000,shield:600});
   await play.wait(700);
   const tag=String(++n).padStart(2,'0')+'-'+cover.kind+'-'+label;
   const hidden=await trigger(play,tag+'-behind-cover',4200);
   const standing=await play.stage(id=>{const c=world.find(e=>e.id===id);return c&&!c.dead?{hp:c.hp??null}:null},cover.id);
   play.note(tag+': after the burst the cover '+(standing?'still stands '+JSON.stringify(standing):'HAS BEEN DESTROYED'));
   assert.ok(hidden.before.blocker,tag+': staging left no cover on the line of fire');
   const blocked=hidden.after.target.shield===hidden.before.target.shield&&hidden.after.target.hull===hidden.before.target.hull;
   play.note(tag+': pilot shots '+(blocked?'were stopped by the cover':'DAMAGED THE TARGET THROUGH COVER')+'; hostile fire '+(hidden.after.me.shield<hidden.before.me.shield||hidden.after.me.hull<hidden.before.me.hull?'DAMAGED THE PILOT THROUGH COVER':'did not reach the pilot'));
   // Leave cover with a real key: strafe right until the game's own weapon ray reaches the target.
   await play.keyDown('KeyD');
   let open=false;const began=Date.now();
   while(Date.now()-began<26000){await aim(play);const now=await read(play);if(!now.blocker){open=true;break}await play.wait(150)}
   await play.wait(900);await play.keyUp('KeyD');
   const moved=await read(play);
   play.note(tag+': strafed with D for '+((Date.now()-began)/1000).toFixed(1)+' s, line of fire '+(open?'open':'STILL BLOCKED')+', speed '+moved.speed);
   if(open){
    await setCondition(play,{energy:1});
    const nose=await steerTo(play);play.note(tag+': steered onto the target with the left button held, bracket at '+JSON.stringify(nose));
    const clear=await trigger(play,tag+'-clear',2600);
    const hit=clear.after.target.shield<clear.before.target.shield||clear.after.target.hull<clear.before.target.hull;
    play.note(tag+': in the open the pilot '+(hit?'hit the target':'DID NOT HIT the target')+'; hostile fire '+(clear.after.me.shield<clear.before.me.shield||clear.after.me.hull<clear.before.me.hull?'reached the pilot':'did not reach the pilot in this burst'));
   }
   await play.sample(tag);
  }
 }
 await clearShips(play,60000);
 await play.measureRate(2000,'after the cover passes');
 play.assertNoErrors();
}
