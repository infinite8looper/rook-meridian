// Repeatable Pilot duels, independent of saved games. For example,
// node scripts/play/regional-duels.mjs --hz=30 --bank=standard "New Berlin" Sigma-13
// Use --all for all systems. The 430 m head-on start deliberately isolates
// fighter equipment and evasive flight from other ships, cover and travel.
// Add --wing to face three staggered arrivals and reacquire with R and F2.
// --reaction=3 checks for a new target every three seconds. Keep J held.
// --pilot=steady|typical|loose flies with the mouse instead, using the late,
// drifting aim in manual-pilot.mjs. Each run then starts 450 to 1400 m out,
// off the nose, and may take three minutes (four for --wing). For example,
// node scripts/play/regional-duels.mjs --all --wing --pilot=typical --runs=8
// prints one distribution per system. Add --json for every run on one line.
// --ambient meets the raider free flight sends in alone, and a second after 45
// seconds if the first is still flying. --starter flies a new pilot's ship.
// --pause=3 holds shield recharge for three seconds after a hit. --limit sets
// the longest fight in seconds and --first the first seed, to split a batch.
// --close keeps the pointer pilot inside the range of half the bank. Otherwise a
// long Lance in the first socket has it fight beyond the reach of the other guns.
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';
import {manualGame,starterCode,pilotGrades,summarize,summaryHeader} from './manual-pilot.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 hz:{type:'string',default:'30'},bank:{type:'string',default:'mixed'},
 runs:{type:'string',default:'1'},reaction:{type:'string',default:'.85'},all:{type:'boolean'},wing:{type:'boolean'},
 pilot:{type:'string'},close:{type:'boolean'},ambient:{type:'boolean'},starter:{type:'boolean'},pause:{type:'string',default:'0'},limit:{type:'string'},first:{type:'string',default:'0'},json:{type:'boolean'}
}});
const hz=Number(values.hz),runs=Number(values.runs),reactionSeconds=Number(values.reaction);
if(!Number.isInteger(hz)||hz<10||hz>240||!Number.isInteger(runs)||runs<1||
 !(reactionSeconds>=.01&&reactionSeconds<=90)||
 !['standard','mixed','full'].includes(values.bank))throw Error('Expected --hz=10..240, --runs=1 or more, --reaction=0.01..90, --bank=standard|mixed|full');
if(values.pilot&&!Object.hasOwn(pilotGrades,values.pilot))throw Error('Expected --pilot=steady|typical|loose');
if(values.ambient&&(!values.pilot||values.wing))throw Error('--ambient needs --pilot, without --wing');
const list=values.all?game().run('U.systems.map(s=>s.name)'):
 positionals.length?positionals:['New York','Dublin','Sigma-13','New Berlin','Omicron Gamma','Unknown Alpha'];
function manualDuel(system,i){
 const {run}=manualGame();
 return JSON.parse(run(`
  Math.random=seeded('proving grounds ${i}');world=[];entityId=9000+${i};spawnClock=Infinity;
  p.system=${JSON.stringify(system)};
  if(!systemByName(p.system))throw Error('Unknown system '+p.system);
  localProfile=Regions.profile(p.system);p.chapter=13;
  const fit=expectedCombatFit({}),wing=${!!values.wing};${values.starter?starterCode:`fitBenchmark(fit,'${values.bank}');`}
  shieldHitPause=${Number(values.pause)};p.hull=maxHull();p.shield=maxShield();renderer.cam=null;
  flight.pos=[0,0,0];flight.direction=V.basis();
  // A bearing up to 35 degrees off the nose, and a pilot at half throttle.
  const place=seeded('approach ${i}'),range=450+950*place(),yaw=(place()-.5)*1.22,pitch=(place()-.5)*.6,axis=V.basis(yaw,pitch);
  const lead=V.mul(axis[2],range),offsets=[[0,0,0],[-160,45,85],[140,-70,162]];flight.throttle=.5;
  const enemies=offsets.slice(0,wing?3:1).map((o,slot)=>makeEnemy(V.add(lead,o),false,slot));
  for(const foe of enemies){
   p.rep[foe.faction]=-100;foe.aggressed=true;
   if(!isHostile(foe))throw Error('Missing hostile in '+p.system);
  }
  const alone=${!!values.ambient};if(alone)enemies[0].ambientRaider=true;
  const pilot=manualPilot('${i}',${JSON.stringify({...pilotGrades[values.pilot],bank:!!values.close})},${hz}),won=()=>enemies.every(e=>e.dead);
  while(!won()&&p.hull>0&&mode==='flight'&&pilot.stats.seconds<${Number(values.limit)||(values.wing?240:180)}){
   pilot.fly();
   // Free flight allows a second raider while the first is still about.
   if(alone&&enemies.length===1&&pilot.stats.seconds>=45){
    const second=makeEnemy(forwardPoint(600,(place()-.5)*400));second.ambientRaider=second.aggressed=true;enemies.push(second);
   }
  }
  const s=pilot.stats;
  JSON.stringify({system:p.system,run:${i},ship:ship().name,step:regionalFitSteps.get(p.system),range:Math.round(range),models:enemies.map(e=>e.model),
   outcome:won()?'won':p.hull<=0||mode==='dead'?'lost':'timeout',seconds:s.seconds,shield:100*s.lowShield/maxShield(),
   hullLeft:p.hull,hull:100*p.hull/maxHull(),cut:100*s.cuts/Math.max(1,s.firing),longestCut:s.longestCut,energy:s.lowEnergy,shots:s.shots,hit:100*s.hits/Math.max(1,s.shots),missed:100*s.dry/Math.max(1,s.spells),killed:enemies.filter(e=>e.dead).length})
 `,600000));
}
if(values.pilot){
 const everything=[];
 if(!values.json)console.log(summaryHeader);
 for(const system of list){
  const rows=Array.from({length:runs},(_,i)=>manualDuel(system,i+Number(values.first)));everything.push(...rows);
  if(values.json)for(const row of rows)console.log(JSON.stringify(row));
  else console.log(summarize(system+' '+rows[0].step,rows));
 }
 if(!values.json)console.log(summarize('ALL',everything));
 process.exit(0);
}
console.log(['system','run','hull','bank','opponent model','outcome','seconds','lowest shield %','hull %','cut frames'].join('\t'));
for(const system of list)for(let i=0;i<runs;i++){
 const {run}=game();
 const line=run(`
  Math.random=seeded('proving grounds ${i}');world=[];entityId=9000+${i};
  p.system=${JSON.stringify(system)};
  if(!systemByName(p.system))throw Error('Unknown system '+p.system);
  localProfile=Regions.profile(p.system);p.chapter=13;
  const fit=expectedCombatFit({}),bank='${values.bank}';
  p.ship=U.ships.indexOf(fit.hull);
  p.mounts=Array.from({length:fit.hull.mounts},(_,slot)=>U.guns.indexOf(
   bank==='full'||bank==='mixed'&&!slot?fit.weapon:fit.standard));
  p.gun=p.mounts[0];p.gunOwned=[...new Set(p.mounts)];
  p.gunStock=Object.fromEntries(p.gunOwned.map(g=>[g,p.mounts.filter(m=>m===g).length]));
  p.hull=maxHull();p.shield=maxShield();renderer.cam=null;
  flight.pos=[0,0,0];flight.direction=V.basis();
  const wing=${values.wing},starts=[[0,0,430],[-160,45,515],[140,-70,592]];
  const enemies=starts.slice(0,wing?3:1).map((pos,slot)=>makeEnemy(pos,false,slot));
  for(const foe of enemies){
   p.rep[foe.faction]=-100;foe.aggressed=true;
   if(!isHostile(foe))throw Error('Missing hostile in '+p.system);
  }
  const reacquire=()=>{
   if(!target()||!isHostile(target()))keyFlight('KeyR',{});
   if(flight.auto!==focusId||flight.autoMode!=='track')keyFlight('F2',{});
  };
  reacquire();keys.add('KeyJ');
  const reaction=Math.max(1,Math.round(${hz}*${reactionSeconds})),won=()=>enemies.every(e=>e.dead);
  let cuts=0,lowest=p.shield;
  for(let t=0;t<(wing?90:45)*${hz}&&!won()&&p.hull>0&&mode==='flight';t++){
   if(wing&&t&&t%reaction===0)reacquire();
   updateFlight(1/${hz});
   if(flight.gunLimitedAt===simTime)cuts++;
   lowest=Math.min(lowest,p.shield);
  }
  [p.system,${i},fit.hull.name,bank,enemies.map(e=>e.model).join('/'),won()?'won':p.hull<=0?'lost':mode==='flight'?'timeout':mode,
   simTime.toFixed(2),Math.round(100*lowest/maxShield()),Math.round(100*p.hull/maxHull()),cuts].join('\\t')
 `);
 console.log(line);
}
