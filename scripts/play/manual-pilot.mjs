// A pointer pilot for simulated fights. It holds left mouse to steer and right
// mouse to fire, reads the HUD lead late, points with a drifting error and takes
// time to find the next contact. It never uses Track, never sets a heading and
// never touches a target. Three grades bracket ordinary play:
//   delay     seconds between seeing the lead and the hand responding
//   error     standard deviation of the pointing error, in half screen heights
//             (.05 is 22 px on a 900 px screen; aim assist closes the last .057)
//   hand      time constant of the hand moving the pointer
//   retarget  seconds to find and select another contact
// A bank can mix guns of different range. By default the pilot fires and keeps
// station by the first gun's. With bank set, by the range half the bank reaches.
import {game} from './seed-chapter.mjs';

export const pilotGrades={
 steady:{delay:.2,error:.03,hand:.08,retarget:.8},
 typical:{delay:.3,error:.05,hand:.13,retarget:1.5},
 loose:{delay:.4,error:.08,hand:.2,retarget:2.5}
};

// Install in a game() context, then call manualPilot(seed,grade,hz) from game
// code after the outfit is set. fly() advances one frame.
export const manualPilotCode=`
function manualPilot(seed,grade,hz){
 const random=seeded('hand '+seed),dt=1/hz,history=[];
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(1e-9,random())))*Math.cos(2*Math.PI*random());
 const drift=.45,keep=Math.exp(-dt/drift),kick=grade.error*Math.sqrt(1-keep*keep);
 let ex=grade.error*normal(),ey=grade.error*normal(),lostAt=0,askedAt=0,repairAt=0,dryFor=0,dryHits=0,away=0,extending=false,cutRun=0,spell=0,spellHits=0;
 const stats={decoys:0,shots:0,hits:0,cuts:0,firing:0,spells:0,dry:0,longestCut:0,lowShield:p.shield,lowEnergy:flight.energy,seconds:0};
 const fired=markMountFired;markMountFired=(actor,...args)=>{if(actor===flight)stats.shots++;return fired(actor,...args)};
 const landed=hurt;hurt=function(e,damage,shieldDamage,kind,credit=true){if(credit&&e.kind==='enemy')stats.hits++;return landed.apply(this,arguments)};
 const held=code=>{for(const key of ['KeyW','KeyS'])if(key!==code)keys.delete(key);if(code)keys.add(code)};
 const reach=()=>grade.bank?p.mounts.map(i=>U.guns[i].range).sort((a,b)=>a-b)[p.mounts.length-1>>1]:gun().range;
 if(flight.auto)manualFlight(false);
 Object.assign(mouse,{x:0,y:0,steer:true,inside:true,fire:false,firePressed:false});
 function look(){
  const e=target();
  if(!e||e.dead||!isHostile(e))return null;
  return {id:e.id,offset:V.sub(aimSolution(e)||e.pos,flight.pos),range:dist(flight.pos,e.pos)};
 }
 // The pilot feels their own turn, so an old bearing is placed in the view
 // they have now. The other ship's latest move is what they are late to see.
 function inView(sight){
  if(!sight)return null;
  const frame=fireFrame(),v=frame.project(V.add(flight.pos,sight.offset));
  return {...sight,x:v.x*2-1,y:v.y*2-1,z:v.z,aspect:frame.lens[0]/frame.lens[1]};
 }
 // A person makes passes at a large ship: once the mark slides off the nose
 // up close, they fly clear over its deck and turn back. When the orders say
 // the guns are out of sight, they climb first. Opt in with passes. Returns
 // the point to steer for, or null to fight on.
 function passPoint(seen){
  const e=target();
  if(!grade.passes||!seen||!e?.capital){extending=false;return null}
  const ship=V.basis(e.yaw||0,e.pitch||0,e.roll||0),nose=V.basis(flight.yaw,flight.pitch,flight.roll)[2];
  const range=V.len(seen.offset),off=V.dot(V.unit(seen.offset),nose);
  extending=extending?range<grade.passes:range<150&&off<.5;
  const out=V.sub(flight.pos,e.pos);
  if(extending&&e.gunsInView!==false)return V.add(flight.pos,V.add(V.mul(nose,120),V.add(V.mul(ship[1],120),V.mul(V.unit(out),90))));
  if(e.gunsInView!==false)return null;
  const flat=V.sub(out,V.mul(ship[1],V.dot(out,ship[1])));
  return V.add(e.pos,V.add(V.mul(ship[1],grade.passes),V.mul(V.unit(flat),range<120?300:120)));
 }
 function fly(){
  const contact=target();
  if(!contact||contact.dead||!isHostile(contact)){
   lostAt+=dt;history.length=0;
   if(lostAt>=grade.retarget){lostAt=0;keyFlight('KeyR',{})}
  }else lostAt=0;
  // With decoys on, drop one when the order plate has asked for long enough to read.
  if(grade.decoys){
   askedAt=currentTask()?.action.command==='decoy'?askedAt+dt:0;
   if(askedAt>=grade.delay+.4){askedAt=0;const had=p.cm;keyFlight('KeyY',{});stats.decoys+=had-p.cm}
  }
  // Late, one press at a time, and only while there is something to repair.
  if(grade.supplies){
   const low=p.shield<.3*maxShield()&&p.bats>0?'KeyF':p.hull<.6*maxHull()&&p.bots>0?'KeyG':null;
   repairAt=low?repairAt+dt:0;
   if(repairAt>=grade.delay+.6){repairAt=0;keyFlight(low,{})}
  }
  history.push(look());
  if(history.length>Math.max(1,Math.round(grade.delay*hz)))history.shift();
  const seen=inView(history[0]);
  ex=ex*keep+kick*normal();ey=ey*keep+kick*normal();
  let x=0,y=0;mouse.fire=false;
  // Two ships turning inside each other can circle for good. After that many
  // seconds of it a person flies straight out for three, then comes back round.
  if(grade.breakoff){
   if(stats.hits!==dryHits||!seen||seen.range>220){dryHits=stats.hits;dryFor=0}else dryFor+=dt;
   if(dryFor>=grade.breakoff){dryFor=0;away=3;stats.breaks=(stats.breaks||0)+1}
   away=Math.max(0,away-dt);
  }
  const way=away?null:passPoint(seen);
  if(away)held('KeyW');
  else if(way){
   const v=fireFrame().project(way),n=Math.hypot(v.x*2-1,v.y*2-1)||1;
   if(v.z>0){x=v.x*2-1;y=v.y*2-1}else{x=(v.x*2-1)/n;y=(v.y*2-1)/n}
   held('KeyW');
  }else if(seen){
   // Behind the canopy there is only an edge arrow to follow.
   if(seen.z>0){x=seen.x+ex/seen.aspect;y=seen.y+ey}
   else{const n=Math.hypot(seen.x,seen.y)||1;x=seen.x/n;y=seen.y/n}
   const visible=seen.z>0&&Math.abs(seen.x)<.95&&Math.abs(seen.y)<.95;
   const near=reach();mouse.fire=visible&&seen.range<near*1.05;
   // Close at speed, ease off inside a third of the gun's reach and keep
   // way on. A person doesn't park in front of a fighter.
   held(seen.range>near*.6?'KeyW':seen.range<near*.33&&flight.throttle>.35?'KeyS':flight.throttle<.35?'KeyW':null);
  }else held(null);
  const follow=1-Math.exp(-dt/grade.hand);
  mouse.x=clamp(mouse.x+(clamp(x,-1,1)-mouse.x)*follow,-1,1);
  mouse.y=clamp(mouse.y+(clamp(y,-1,1)-mouse.y)*follow,-1,1);
  updateFlight(dt);stats.seconds+=dt;
  // Two seconds on the trigger without a hit is a missed pass.
  if(mouse.fire){
   stats.firing++;spell+=dt;
   if(spell>=2){stats.spells++;if(stats.hits===spellHits)stats.dry++;spell=0;spellHits=stats.hits}
  }
  if(flight.gunLimitedAt===simTime){stats.cuts++;cutRun+=dt;stats.longestCut=Math.max(stats.longestCut,cutRun)}else cutRun=0;
  stats.lowShield=Math.min(stats.lowShield,p.shield);stats.lowEnergy=Math.min(stats.lowEnergy,flight.energy);
 }
 return {fly,stats};
}
// The planned outfit for a fight: its first socket carries the better gun.
// It has the yard's own generator, like any ship bought today.
function fitBenchmark(fit,bank='mixed'){
 p.shipyardFittings=true;
 p.ship=U.ships.indexOf(fit.hull);
 p.mounts=Array.from({length:fit.hull.mounts},(_,slot)=>U.guns.indexOf(bank==='full'||bank==='mixed'&&!slot?fit.weapon:fit.standard));
 p.gun=p.mounts[0];p.gunOwned=[...new Set(p.mounts)];p.weaponStandby={};
 p.gunStock=Object.fromEntries(p.gunOwned.map(g=>[g,p.mounts.filter(m=>m===g).length]));
}`;

// A new pilot's own ship and guns, whatever the route expects.
export const starterCode="fitBenchmark({hull:U.ships[newPilot('free').ship],weapon:U.guns[newPilot('free').gun],standard:U.guns[newPilot('free').gun]},'full');";
export function manualGame(options){const g=game(options);g.run(manualPilotCode);return g}

export const quantile=(values,q)=>{
 if(!values.length)return NaN;
 const s=[...values].sort((a,b)=>a-b),at=(s.length-1)*q,i=Math.floor(at);
 return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(at-i);
};
// One summary line per fight. Time to kill counts wins only. Shield and hull
// include losses. cut% is the share of trigger time with a gun held for power.
export const summaryHeader=['fight','n','win%','lost','timeout','ttk p10','ttk p50','ttk p90','shield low p10','p50','hull p10','p50','hull hit%','cut% p50','max','hit% p50','missed% p50'].join('\t');
export function summarize(name,rows){
 const wins=rows.filter(r=>r.outcome==='won'),f=(v,d=0)=>Number.isFinite(v)?v.toFixed(d):'-';
 const q=(key,at,from=rows)=>quantile(from.map(r=>r[key]),at),n=rows.length;
 return [name,n,f(100*wins.length/n),rows.filter(r=>r.outcome==='lost').length,rows.filter(r=>r.outcome==='timeout').length,
  f(q('seconds',.1,wins),1),f(q('seconds',.5,wins),1),f(q('seconds',.9,wins),1),
  f(q('shield',.1)),f(q('shield',.5)),f(q('hull',.1)),f(q('hull',.5)),f(100*rows.filter(r=>r.hull<99.99).length/n),
  f(q('cut',.5),1),f(q('cut',1),1),f(q('hit',.5)),f(q('missed',.5))].join('\t');
}
