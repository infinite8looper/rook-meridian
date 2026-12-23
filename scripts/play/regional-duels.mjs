// Repeatable Pilot duels, independent of saved games. For example,
// node scripts/play/regional-duels.mjs --hz=30 --bank=standard "New Berlin" Sigma-13
// Use --all for all systems. The 430 m head-on start deliberately isolates
// fighter equipment and evasive flight from other ships, cover and travel.
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 hz:{type:'string',default:'30'},bank:{type:'string',default:'mixed'},
 runs:{type:'string',default:'1'},all:{type:'boolean'}
}});
const hz=Number(values.hz),runs=Number(values.runs);
if(!Number.isInteger(hz)||hz<10||hz>240||!Number.isInteger(runs)||runs<1||
 !['standard','mixed','full'].includes(values.bank))throw Error('Expected --hz=10..240, --runs=1 or more, --bank=standard|mixed|full');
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
  const foe=makeEnemy([0,0,430]);focusId=foe.id;p.rep[foe.faction]=-100;foe.aggressed=true;
  if(!isHostile(foe))throw Error('Missing hostile in '+p.system);
  keyFlight('F2',{});keys.add('KeyJ');
  let cuts=0,lowest=p.shield;
  for(let t=0;t<45*${hz}&&!foe.dead&&p.hull>0&&mode==='flight';t++){
   updateFlight(1/${hz});
   if(flight.gunLimitedAt===simTime)cuts++;
   lowest=Math.min(lowest,p.shield);
  }
  [p.system,${i},fit.hull.name,bank,foe.model,foe.dead?'won':p.hull<=0?'lost':mode==='flight'?'timeout':mode,
   simTime.toFixed(2),Math.round(100*lowest/maxShield()),Math.round(100*p.hull/maxHull()),cuts].join('\\t')
 `);
 console.log(line);
}
