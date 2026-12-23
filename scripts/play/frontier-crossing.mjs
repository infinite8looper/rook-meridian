// From an unmodified, pardoned campaign save docked at Hearth. Buy the
// advertised bank there, then stage arrival at the uncharted crossing.
// Example: node scripts/play/frontier-crossing.mjs returned.json "Omicron Gamma"
// The pilot and all transactions are confined to the in-memory game.
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {game} from './seed-chapter.mjs';

const {values,positionals:[file,...systems]}=parseArgs({allowPositionals:true,options:{
 seed:{type:'string',default:'1'},reaction:{type:'string',default:'3'}
}});
const reaction=Number(values.reaction);
if(!file||!(reaction>=.1&&reaction<=30))throw Error('Expected returned.json [systems...] [--seed=1] [--reaction=3]');
const input=JSON.parse(readFileSync(file,'utf8')),pilot=input.pilot??input;
if(pilot.slot!=='classic'||!pilot.pardonGranted||pilot.port!=='Manhattan'||pilot.chapter!==13||pilot.mission)
 throw Error('Start from a pardoned pilot at Hearth with no contract in progress.');
for(const system of systems.length?systems:['Omicron Alpha','Omicron Gamma','Unknown Alpha','Unknown Gamma']){
 const storage=new Map([['sirius.pilot.3.classic',JSON.stringify(pilot)]]);
 const {run}=game({storage,startFree:false});
 const result=run(`
  mountViewer=renderPortVista=()=>{};
  startPilot('classic');
  const destination=${JSON.stringify(system)},fit=patrolBenchmark(destination);
  if(!Object.hasOwn(frontierPatrolAreas,destination))throw Error('No frontier crossing in '+destination);
  const opening=p.credits,rank=pilotRank();
  selectedShip=U.ships.indexOf(fit.hull);
  if(!dealerStock('ship').includes(selectedShip))throw Error('Missing ship '+fit.hull.name);
  if(ship()!==fit.hull)purchaseShip();
  if(ship()!==fit.hull)throw Error('Could not exchange for '+fit.hull.name);
  for(let i=0;i<fit.hull.mounts;i++){
   const gun=i?fit.standard:fit.weapon,index=U.guns.indexOf(gun);
   if(p.mounts[i]===index)continue;
   if(!refitBank(index,i)){
    counter.type='gun';counter.stock='dealer';counter.selected.gun=index;checkout('transact');
    if(!refitBank(index,i))throw Error('Could not fit '+gun.name+' at mount '+i);
   }
  }
  const purchase={rank,ship:ship().name,bank:p.mounts.map(i=>U.guns[i].name),paid:opening-p.credits,left:p.credits};
  Math.random=seeded(${JSON.stringify('crossing '+values.seed)});
  p.system=destination;p.port=null;
  spawnLocal();enterFlight();renderer.cam=null;
  const area=frontierArea(),fold=nearest(world.filter(e=>e.kind==='hole'),area.center);
  flight.direction=V.basis(fold.yaw||0);flight.pos=V.add(fold.pos,V.mul(flight.direction[2],185));
  p.frontierPatrol={system:p.system,arrival:true,wait:3};
  updateFrontierPatrol(1/30);
  const ships=world.filter(e=>e.frontierSlot!=null);
  if(ships.length!==4)throw Error('Expected a four-ship arrival at '+p.system);
  const fired=markMountFired,won=()=>ships.every(e=>e.dead);
  let shots=0,low=p.shield,cuts=0;
  markMountFired=(e,...a)=>{if(e===flight)shots++;fired(e,...a)};
  for(let t=0;t<30*120&&!won()&&p.hull>0&&mode==='flight';t++){
   if(t%${Math.round(30*reaction)}===0){
    if(!target()||!isHostile(target()))keyFlight('KeyR',{});
    if(isHostile(target())&&(flight.auto!==focusId||flight.autoMode!=='track'))keyFlight('F2',{});
    if(isHostile(target()))keys.add('KeyJ');else keys.delete('KeyJ');
   }
   updateFlight(1/30);
   if(flight.gunLimitedAt===simTime)cuts++;
   low=Math.min(low,p.shield);
  }
  ;({system:p.system,purchase,mode,cleared:won(),seconds:+simTime.toFixed(2),shots,cuts,
    shieldLow:Math.round(100*low/maxShield()),hull:Math.round(100*p.hull/maxHull())})
 `);
 console.log(JSON.stringify(result));
 if(!result.cleared||result.mode!=='flight')process.exitCode=1;
}
