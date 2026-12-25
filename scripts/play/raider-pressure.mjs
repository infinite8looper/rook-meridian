// How hard does one ordinary raider press a pilot who does nothing? For each
// system, drifting at rest in the ship the route is budgeted for, meet one
// generated raider 450 m ahead for --seconds. Successive entity numbers draw
// different hulls and guns. Nothing is written to a save.
//
//   node scripts/play/raider-pressure.mjs --all --runs=6
//   node scripts/play/raider-pressure.mjs Dublin --runs=30 --each
//   node scripts/play/raider-pressure.mjs Dublin --runs=30 --starter --each
//
// --ambient marks it as the raider free flight sends in on its own.
// --starter keeps a new free pilot's own ship, as in the live raider test.
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';
import {quantile} from './manual-pilot.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{all:{type:'boolean'},runs:{type:'string',default:'6'},seconds:{type:'string',default:'30'},
 first:{type:'string',default:'640'},hz:{type:'string',default:'40'},starter:{type:'boolean'},each:{type:'boolean'},ambient:{type:'boolean'},json:{type:'boolean'}}});
const runs=Number(values.runs),seconds=Number(values.seconds),hz=Number(values.hz),first=Number(values.first);
if(!(runs>=1)||!(seconds>0)||!(hz>=10&&hz<=240)||!Number.isInteger(first))throw Error('Expected --runs=1 or more, --seconds, --hz=10..240, --first=entity number');
const list=values.all?game().run('U.systems.map(s=>s.name)'):positionals.length?positionals:['Dublin'];
const row=r=>[r.system,r.step,r.id,r.hull,r.mounts,r.guns,r.broken?r.broken.toFixed(1)+' s':'held',r.shield.toFixed(0),r.hullLeft.toFixed(0),r.shots,r.hits,(100*r.hits/Math.max(1,r.shots)).toFixed(0),r.bearing.toFixed(0),r.inRange.toFixed(0),r.dealt.toFixed(1),r.rated.toFixed(1)].join('\t');
if(values.each)console.log(['system','step','entity','hull','mounts','guns','shield down','low %','hull %','shots','hits','hit%','bearing%','in range%','dealt/s','rated/s'].join('\t'));
else if(!values.json)console.log(['system','step','n','shield broken','low% p10','p50','p90','hit% p50','bearing% p50','dealt/s p50','rated/s p50'].join('\t'));
const summary=(name,step,rows)=>{const q=(k,at)=>quantile(rows.map(k),at).toFixed(0);
 return [name,step,rows.length,rows.filter(r=>r.broken).length,q(r=>r.shield,.1),q(r=>r.shield,.5),q(r=>r.shield,.9),q(r=>100*r.hits/Math.max(1,r.shots),.5),q(r=>r.bearing,.5),q(r=>r.dealt,.5),q(r=>r.rated,.5)].join('\t')};
const everything=[];
for(const system of list){
 const rows=[];
 for(let i=0;i<runs;i++){
  const {run}=game();
  rows.push(JSON.parse(run(`
   p.system=${JSON.stringify(system)};localProfile=Regions.profile(p.system);world=[];bolts=[];
   Math.random=seeded('patrol-check ${i}');entityId=${first+i};spawnClock=1e6;p.chapter=13;
   const fit=expectedCombatFit({});
   if(!${!!values.starter}){p.ship=U.ships.indexOf(fit.hull);p.hull=maxHull()}
   p.shield=maxShield();flight.pos=[0,0,0];flight.vel=[0,0,0];flight.throttle=0;renderer.cam=null;
   const e=makeEnemy([0,0,450]);p.rep[e.faction]=-100;e.retaliating=e.aggressed=true;${values.ambient?'e.ambientRaider=true;':''}
   const mounts=npcWeaponMounts(e),guns=mounts.map(m=>U.guns[m.index]);
   const rated=mounts.reduce((sum,m)=>sum+npcSalvoDamage(e,U.guns[m.index],mounts.length)*U.guns[m.index].rate,0)*pilotDamageGain()*pilotIncomingFireScale({who:'enemy'});
   let low=p.shield,broken=0,shots=0,hits=0,bearing=0,inRange=0,frames=0,dealt=0;
   const fired=markMountFired;markMountFired=(a,...rest)=>{if(a===e)shots++;return fired(a,...rest)};
   const struck=takeHit;takeHit=function(...args){const before=p.shield+p.hull;hits++;struck.apply(this,args);dealt+=before-p.shield-p.hull};
   for(;frames<${seconds}*${hz}&&mode==='flight';frames++){
    updateFlight(1/${hz});low=Math.min(low,p.shield);
    if(p.shield<=0&&!broken)broken=(frames+1)/${hz};
    const to=V.sub(flight.pos,e.pos),range=V.len(to);
    if(V.dot(V.basis(e.yaw,e.pitch||0)[2],V.unit(to))>=Math.cos(Math.PI/5))bearing++;
    if(range<Math.min(...guns.map(g=>g.range)))inRange++;
   }
   if(mode==='dead'&&!hits)throw Error('Pilot lost without a hit in '+p.system);
   JSON.stringify({system:p.system,step:regionalFitSteps.get(p.system),id:e.id,hull:npcFlightHull(e).name,mounts:mounts.length,guns:[...new Set(guns.map(g=>g.name))].join('+'),
    broken,shield:100*low/maxShield(),hullLeft:100*p.hull/maxHull(),shots,hits,bearing:100*bearing/frames,inRange:100*inRange/frames,dealt:dealt*${hz}/frames,rated})`)));
 }
 everything.push(...rows);
 if(values.each)for(const r of rows)console.log(row(r));
 else if(values.json)for(const r of rows)console.log(JSON.stringify(r));
 else console.log(summary(system,rows[0].step,rows));
}
if(!values.json&&!values.each)console.log(summary('ALL','',everything));
