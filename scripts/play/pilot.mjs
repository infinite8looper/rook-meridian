/* A closed-loop combat pilot for play-driver scenarios. It READS telemetry from the page
   several times a second and answers only with real key and mouse events, as a competent
   player would: select the closest hostile (R), hold the left button and put the cursor on
   the target's lead point to turn onto it, hold the right button to fire while it is in
   range and on screen, launch missiles (Q) when the rack reports ready, weave with A and D,
   burn (Tab) to close or to break away, use a shield battery (F) and nanobots (G) when low.
   Nothing here writes game state. */

/** Page-side read. Returns plain data only. */
export const READ=`(()=>{const r=ui.getBoundingClientRect(),f=flight,t=target(),b=f.direction||V.basis(f.yaw,f.pitch);
 const ships=world.filter(e=>['enemy','traffic','escort'].includes(e.kind)&&!e.dead&&!e.docked);
 const hostiles=ships.filter(isHostile).map(e=>({id:e.id,d:Math.round(dist(e.pos,f.pos)),name:e.name})).sort((a,b)=>a.d-b.d);
 const g=U.guns[(p.mounts||[p.gun])[0]]||gun();let tg=null;
 if(t&&!t.dead){let sol=null;try{sol=aimSolution(t,g.projectileSpeed||600,f.pos,!!g.beam)}catch(e){}
  const q=renderer.project(sol||t.pos),d=V.sub(t.pos,f.pos);
  tg={id:t.id,kind:t.kind,name:t.name,hostile:isHostile(t),friendly:isFriendly(t),faction:t.faction||null,standing:t.faction?factionStanding(t.faction):null,dist:V.len(d),x:q.x,y:q.y,z:q.z,side:V.dot(d,b[0]),up:V.dot(d,b[1]),fwd:V.dot(d,b[2]),hull:t.health,shield:t.shield}}
 return {mode,page,simTime,rect:{l:r.left,t:r.top,w:r.width,h:r.height},hull:p.hull,maxHull:maxHull(),shield:p.shield,maxShield:maxShield(),energy:f.energy,
  bots:p.bots,bats:p.bats,missiles:p.missiles,kills:p.kills||0,range:g.range,speed:f.speed,hostiles:hostiles.length,hostilesNear:hostiles.filter(h=>h.d<3000).length,nearNames:hostiles.filter(h=>h.d<3000).map(h=>h.name+'@'+h.d).join('; '),near:hostiles[0]||null,tg,
  missile:p.missiles?missileReadiness(missileTarget()):'',enemyShots:bolts.filter(s=>s.who!=='player').length,toast:(document.querySelector('#toast')||{}).textContent||'',credits:p.credits,contracts:p.contracts||0,
  mission:p.mission?{step:p.mission.step,kind:(typeof step==='function'&&step()?.kind)||null,targetDown:!!p.mission.targetDown,prisoner:!!p.mission.prisoner,remaining:p.mission.remaining??null}:null}})()`;

/** Fly and fight until `until(state, stats)` is truthy, the pilot dies, or `maxMs` passes.
    options: {maxMs, tickMs=120, parked=false, frameEveryMs=0, fire=true, wantTarget(state) -> bool (default: any hostile)}
    Returns stats: {outcome, wallSeconds, simSeconds, kills, damage, batteries, nanobots, missiles, minShield, minHull, ticks, frames, firstHit}. */
export async function fly(play,options={}){
 const o={maxMs:120000,tickMs:120,parked:false,frameEveryMs:0,fire:true,...options};
 const down=new Set(),want=async(code,on)=>{if(on&&!down.has(code)){down.add(code);await play.keyDown(code)}else if(!on&&down.has(code)){down.delete(code);await play.keyUp(code)}};
 let left=false,right=false;
 const button=async(name,on)=>{const now=name==='left'?left:right;if(on===now)return;if(on)await play.mouseDown(name);else await play.mouseUp(name);if(name==='left')left=on;else right=on};
 const began=Date.now(),stats={outcome:'time',kills:0,damage:0,batteries:0,nanobots:0,missiles:0,minShield:1,minHull:1,ticks:0,frames:[],firstHit:null,quietMs:0};
 let s=await play.evaluate(READ);const first=s;let previous=s.hull+s.shield,lastR=0,lastQ=0,lastF=0,lastG=0,lastFrame=0,breakUntil=0,quietSince=null,weave=0;
 if(!o.parked){await play.mouseMove(Math.round(s.rect.l+s.rect.w/2),Math.round(s.rect.t+s.rect.h*.5));await want('KeyW',true)}
 for(;;){
  const tick=Date.now();s=await play.evaluate(READ);stats.readMs=(stats.readMs||0)+Date.now()-tick;stats.ticks++;const elapsed=tick-began;
  const total=s.hull+s.shield;if(total<previous-.01){stats.damage+=previous-total;if(stats.firstHit==null)stats.firstHit=+(s.simTime-first.simTime).toFixed(1)}previous=total;
  stats.minShield=Math.min(stats.minShield,s.shield/s.maxShield);stats.minHull=Math.min(stats.minHull,s.hull/s.maxHull);
  if(s.mode!=='flight'){stats.outcome=s.mode==='dead'?'destroyed':'left flight ('+s.mode+')';break}
  if(s.hostilesNear>(stats.maxNear||0)){stats.maxNear=s.hostilesNear;stats.maxNearNames=s.nearNames;stats.maxNearAt=+(s.simTime-first.simTime).toFixed(1)}if(s.hostilesNear)quietSince=null;else if(quietSince==null)quietSince=tick;
  stats.quietMs=quietSince==null?0:tick-quietSince;
  if(o.until&&o.until(s,stats)){stats.outcome='done';break}
  if(elapsed>=o.maxMs)break;
  if(o.frameEveryMs&&tick-lastFrame>=o.frameEveryMs){lastFrame=tick;const n=stats.frames.length;
   const got=await play.sequence((o.framePrefix||'fight')+'-'+String(n).padStart(2,'0'),1,0);
   stats.frames.push({...got[0],label:'t+'+Math.round(elapsed/1000)+'s shield '+Math.round(100*s.shield/s.maxShield)+'% hull '+Math.round(100*s.hull/s.maxHull)+'% hostiles '+s.hostilesNear});}
  if(!o.parked){
   const cx=s.rect.l+s.rect.w/2,cy=s.rect.t+s.rect.h/2,t=s.tg,now=Date.now();
   const good=t&&(o.wantTarget?o.wantTarget(s):t.hostile);
   if(!good&&s.hostiles&&!o.wantTarget&&now-lastR>700){lastR=now;await play.tap('KeyR',50)}
   // A target that has run out of reach is dropped for the closest hostile, as a player would.
   else if(good&&!o.wantTarget&&s.near&&s.near.id!==t.id&&t.dist>1400&&s.near.d<t.dist*.6&&now-lastR>1500){lastR=now;stats.retargets=(stats.retargets||0)+1;await play.tap('KeyR',50)}
   // Consumables: battery at a third of the shield, nanobots at half the hull.
   if(s.shield<s.maxShield*.33&&s.bats>0&&now-lastF>1500){lastF=now;stats.batteries++;await play.tap('KeyF',50)}
   if(s.hull<s.maxHull*.5&&s.bots>0&&now-lastG>1500){lastG=now;stats.nanobots++;await play.tap('KeyG',50)}
   // Out of batteries with the shield nearly gone: break away and burn for a few seconds.
   if(s.shield<s.maxShield*.2&&!s.bats&&now>breakUntil+6000&&s.hostiles)breakUntil=now+5000;
   const breaking=now<breakUntil;
   if(good){
    let x,y;const ahead=t.z>1&&t.fwd>0;
    if(breaking){x=cx-Math.sign(t.side||1)*s.rect.w*.42;y=cy+Math.sign(t.up||1)*s.rect.h*.18}
    else if(ahead){x=s.rect.l+t.x*s.rect.w;y=s.rect.t+t.y*s.rect.h}
    else{x=cx+Math.sign(t.side||1)*s.rect.w*.46;y=cy-Math.sign(t.up)*s.rect.h*.2}
    x=Math.max(s.rect.l+12,Math.min(s.rect.l+s.rect.w-12,x));y=Math.max(s.rect.t+12,Math.min(s.rect.t+s.rect.h-12,y));
    await play.mouseMove(Math.round(x),Math.round(y));await button('left',true);
    const onScreen=ahead&&t.x>.02&&t.x<.98&&t.y>.02&&t.y<.98;
    await button('right',!!o.fire&&!breaking&&onScreen&&t.dist<s.range*.97&&s.energy>4);
    if(o.fire&&!breaking&&s.missile==='MISSILE READY'&&now-lastQ>1200){lastQ=now;await play.tap('KeyQ',50)}
    await want('Tab',!o.noBurn&&(breaking||t.dist>s.range*1.6));
    // Weave while shots are in the air; change side about every 1.3 s.
    const side=s.enemyShots>0||breaking?(Math.floor(now/1300)%2?'KeyA':'KeyD'):null;weave=side;
    await want('KeyA',side==='KeyA');await want('KeyD',side==='KeyD');
   }else{await button('right',false);await want('Tab',false);await want('KeyA',false);await want('KeyD',false);
    if(!s.hostiles){await button('left',false)}}
  }
  if(o.onTick)await o.onTick(s,stats);
  stats.kills=s.kills-first.kills;
  const spent=Date.now()-tick;stats.busyMs=(stats.busyMs||0)+spent;if(spent<o.tickMs)await play.wait(o.tickMs-spent);
 }
 for(const code of [...down])await want(code,false);await button('right',false);await button('left',false);
 stats.kills=s.kills-first.kills;stats.wallSeconds=+((Date.now()-began)/1000).toFixed(1);stats.simSeconds=+(s.simTime-first.simTime).toFixed(1);
 stats.damage=Math.round(stats.damage);stats.minShield=+stats.minShield.toFixed(2);stats.minHull=+stats.minHull.toFixed(2);
 stats.end={hull:Math.round(s.hull),maxHull:Math.round(s.maxHull),shield:Math.round(s.shield),maxShield:Math.round(s.maxShield),bots:s.bots,bats:s.bats,missiles:s.missiles,hostiles:s.hostiles,hostilesNear:s.hostilesNear};
 stats.missiles=first.missiles-s.missiles;stats.batteries=first.bats-s.bats;stats.nanobots=first.bots-s.bots;stats.hz=+(stats.ticks/stats.wallSeconds).toFixed(1);
 return stats;
}
