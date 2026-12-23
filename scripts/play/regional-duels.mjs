// Repeatable Pilot duels, independent of saved games. For example,
// node scripts/play/regional-duels.mjs --hz=30 --bank=standard "New Berlin" Sigma-13
// Use --all for all systems. The 430 m head-on start deliberately isolates
// fighter equipment and evasive flight from other ships, cover and travel.
// Add --wing to face three staggered arrivals and reacquire with R and F2.
// --reaction=3 checks for a new target every three seconds. Keep J held.
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 hz:{type:'string',default:'30'},bank:{type:'string',default:'mixed'},
 runs:{type:'string',default:'1'},reaction:{type:'string',default:'.85'},all:{type:'boolean'},wing:{type:'boolean'}
}});
const hz=Number(values.hz),runs=Number(values.runs),reactionSeconds=Number(values.reaction);
if(!Number.isInteger(hz)||hz<10||hz>240||!Number.isInteger(runs)||runs<1||
 !(reactionSeconds>=.01&&reactionSeconds<=90)||
 !['standard','mixed','full'].includes(values.bank))throw Error('Expected --hz=10..240, --runs=1 or more, --reaction=0.01..90, --bank=standard|mixed|full');
const list=values.all?game().run('U.systems.map(s=>s.name)'):
 positionals.length?positionals:['New York','Dublin','Sigma-13','New Berlin','Omicron Gamma','Unknown Alpha'];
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
