import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(storage=new Map()){
 const {run}=game({storage});run(`arrive('Texas');flight.pos=aldrinDensityZone.center.slice();
 const state=p.saffronPatrols??={system:'Texas',next:0,wait:{}},zone=aldrinHolePopulation;
 const draw=duty=>{const group=state.next;spawnAldrinEncounter({pos:flight.pos,zone,arrival:true},[duty],state);return world.filter(e=>e.saffronPatrol?.startsWith('li04/aldrin/')&&e.patrolGroup===group&&!e.dead)};
 const release=group=>{for(const e of group)e.dead=true};Math.random=seeded('Aldrin cases');`);return run;
}
test('the original five entries share the 5 km hole, adjoining patrols, battle relief and paid job exclusions',()=>{
 const run=visit();
 assert.deepEqual(JSON.parse(run('JSON.stringify(zone.encounters)')),[['defend',20],['assault',3],['freighter',7],['trader',23],['smuggler',2]]);
 assert.ok(run(`zone.density===9&&zone.repop===10&&zone.battle===4&&zone.relief===15&&
  regionalPopulationRequests(texasDistrictZones(flight.pos),flight.pos).some(q=>q.zone===zone)&&
  regionalPopulationRequests(texasDistrictZones(flight.pos),flight.pos).some(q=>q.zone.role===texasXenoFieldRoute)`));
 run(`const request={pos:flight.pos,zone,arrival:true};state.battleCount=4;const battle=drawHudsonEncounter(request,state);state.battleCount=0;state.calmAge=14.999;const calm=drawHudsonEncounter(request,state);
 state.calmAge=15;const ready=drawHudsonEncounter(request,state);
 p.mission={source:'job',texasFieldTraffic:true,system:'Texas',step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
 const block=drawHudsonEncounter(request,state);`);assert.ok(run('battle===0&&calm===0&&ready>0&&block===0'));
});
test('both defense factions and all five occupations select their individual D4/D3 seats, fitted weapons and cargo',()=>{
 const run=visit();run(`const counts={},fleets=new Set(),cargoKinds=new Set();let valid=true;
 for(let i=0;i<50;i++)for(const [duty] of zone.encounters){
  const crew=draw(duty);if(!crew.length)continue;
  (counts[duty]??=new Set()).add(crew.length);const lead=crew[0],isMule=['freighter','smuggler'].includes(duty);
  valid&&=crew.every(e=>e.pilotLevel===(e.patrolPlace===0||e.thetaJob==='escort_leader_job'?4:3)&&e.cmStock===20&&!e.disruptorStock&&e.faction===lead.faction);
  if(duty==='defend'){fleets.add(lead.faction);valid&&=lead.thetaJob==='defend_leader_job'&&crew[1].thetaJob==='defend_job'}
  if(duty==='assault')valid&&=lead.hullIndex===U.ships.findIndex(h=>h.registry==='Piranha')&&lead.gunSlots===4&&lead.turretLoadout.length===1;
  if(isMule)valid&&=lead.thetaJob===(duty==='smuggler'?'freighter_smuggler_job':'freighter_job')&&lead.vesselClass==='Packhorse'&&lead.gunSlots===2&&
   lead.turretLoadout.length===4&&lead.missileStock===20&&crew.slice(1).every(e=>e.vesselClass==='Black Cur'&&!Object.keys(e.cargo).length);
  if(lead.aldrinOrder){
   const o=lead.aldrinOrder;valid&&=o.from!==o.to&&(!o.to.includes('Base')||lead.patrolFleet==='rogue');
   const number=Object.values(lead.cargo)[0];valid&&=o.to==='Beaumont Base'?number===undefined:number===(isMule?71:23);
   cargoKinds.add(o.from.includes('Base')?'export':o.to.includes('Base')?'import':'through');
  }else valid&&=crew.every(e=>Object.keys(e.cargo).length===0);
  release(crew);
 }`);assert.ok(run('valid'));assert.equal(run('fleets.size'),2);assert.equal(run('cargoKinds.size'),3);
 assert.deepEqual(JSON.parse(run('JSON.stringify(Object.fromEntries(Object.entries(counts).map(([key,value])=>[key,[...value].sort()])))')),
 {defend:[2,3],assault:[2,3],freighter:[1,2,3,4],trader:[1],smuggler:[1,2,3,4]});
});
test('Continue retains the exact selected smuggler, senior escort seat, old losses, current cargo, helm and current approach',()=>{
 const storage=new Map(),run=visit(storage);run(`let crew;for(let i=0;i<100;i++){crew=draw('smuggler');if(crew.length>=3&&crew[1].thetaJob==='escort_leader_job')break;release(crew)}
 p.rep['Liberty Rogues']=80;const captain=crew[0];crew.at(-1).dead=true;captain.health-=8;captain.missileStock=9;captain.cmStock=4;
 flight.pos=V.add(captain.pos,[0,50,22]);focusId=captain.id;maneuver('formation',captain);p.saffronPatrols.guildHeartbeat=1.523;`);
 const read=`JSON.stringify(world.filter(e=>e.saffronPatrol?.startsWith('li04/aldrin/')&&!e.dead).map(e=>[e.saffronPatrol,e.patrolSlot,e.thetaJob,e.pilotLevel,e.cargo,e.aldrinOrder,e.wanderOrder,e.pos,e.vel,e.health,e.shield,e.cmStock,e.missileStock]))`;
 const want=run(read);run('save()');const {run:cold}=game({storage,startFree:false});cold("startPilot('free')");
 assert.equal(cold(read),want);assert.ok(cold("getE(flight.auto)?.thetaJob==='freighter_smuggler_job'&&p.saffronPatrols.guildHeartbeat===1.523"));
});
test('a freighter completes the actual Beaumont berth, takes its return export, then exits through an unowned hole',()=>{
 const run=visit();run(`let lead;for(let i=0;i<80;i++){const crew=draw('freighter');lead=crew[0];if(lead?.aldrinOrder.to==='Beaumont Base')break;release(crew)}
 const port=laneRoutePort('Beaumont Base'),departure=lead.aldrinOrder.from,good=lead.aldrinOrder.returnGood;
 delete lead.wanderOrder;lead.pos=berthFrame(port,lead).exit;flight.pos=V.add(port.pos,[0,800,0]);
 let parked=false,seconds=0;for(;seconds<180&&lead.aldrinOrder.to==='Beaumont Base';seconds+=.1){flySaffronPatrol(lead,.1);if(lead.npcPort?.phase==='docked')parked=true}
 const exported=lead.cargo?.[good];for(let i=0;i<180&&lead.npcPort;i++)flySaffronPatrol(lead,.1);
 const mouth=laneRoutePort(departure);lead.pos=V.add(holeDockMount(mouth),[0,0,149]);flySaffronPatrol(lead,.01);`);
 assert.ok(run('parked&&seconds>20&&exported===71&&lead.aldrinOrder.to===departure&&lead.dead'));
});
test('an existing airborne chart retains its old traffic until another eligible Texas visit',()=>{
 const storage=new Map(),run=visit(storage);run("delete p.texasAldrinSurvey;save()");const {run:cold}=game({storage,startFree:false});
 cold("startPilot('free');const before=texasDistrictZones(flight.pos);arrive('Hudson');arrive('Texas')");
 assert.ok(cold('!before.includes(aldrinHolePopulation)&&p.texasAldrinSurvey===1&&texasDistrictZones(aldrinDensityZone.center).includes(aldrinHolePopulation)'));
 cold("p.mission={source:'story'}");assert.ok(cold('!texasDistrictZones(aldrinDensityZone.center)'));
});
