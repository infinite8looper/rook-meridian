// Review seeds for the optional lamp test. Start with the Greyhaven letter,
// move to the Wager grid and line up once. After that steer via stick input.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game} from './seed-chapter.mjs';

const folder=process.argv[2];
if(!folder)throw Error('Supply a fresh directory for the four review pilots.');
mkdirSync(folder,{recursive:true});
const {run}=game(),tick=s=>run(s,90000);
function take(name){
 tick('save()');
 const pilot=JSON.parse(tick("localStorage.getItem(slotKey(p.slot))"));
 writeFileSync(join(folder,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}),{flag:'wx'});
}
tick(`mountViewer=()=>{};renderPortVista=()=>{};const act=doAction;
 p=newPilot('free');
 p.quayPair={kind:'apprentices',sponsor:'hobb',run:15,wire:0,lens:2,filed:true,returned:true,arrival:2};
 p.regionalBarArrivals={Leeds:3};quayLetter(3);fileQuayCheck();
 arrive('Dublin');dockAt(laneRoutePort('Battleship Wager'));`);
assert.ok(tick("quayStamp()&&ui.innerHTML.includes('quay:fit')"));
take('entry');
tick(`act('quay:fit');act('hollisheat');finishApproach();
 const heat=p.mission.trial;flight.pos=heat.grid.slice();flight.speed=0;
 updateBoardTrial(.1);updateBoardTrial(3);
 const nose=V.unit(V.sub(trialMark(heat).pos,flight.pos));
 flight.yaw=Math.atan2(nose[0],nose[2]);flight.pitch=flight.roll=flight.controlBank=0;
 flight.direction=V.basis(flight.yaw,0,0);flight.vel=[0,0,0];flight.throttle=0;flight.auto=flight.autoMode=null;
 function flyTo(n){
  const race=p.mission.trial;let j=0;
  while(mode==='flight'&&race.phase==='lap'&&race.passed<n&&j++<5400){
   const g=trialMark(race);
   const aim=V.add(g.pos,V.mul(V.basis(g.yaw,g.pitch,g.roll)[0],[7,-13,6][race.passed]));
   const d=V.sub(aim,flight.pos);
   const [dy,dp]=pilotAimError(V.basis(flight.yaw,flight.pitch,flight.roll-(flight.controlBank||0)),d);
   stick.active=true;stick.x=clamp(5*dy,-1,1);stick.y=clamp(-5*dp,-1,1);
   stick.throttle=1;gameClock+=1/120;updateFlight(1/120);
  }
  stick.active=false;stick.throttle=stick.x=stick.y=0;
  return [race.passed,race.phase,race.elapsed,race.whiteTrace,flight.speed,flight.pos];
 }
`);
take('grid');
console.log(tick('flyTo(1)'));
assert.ok(tick("heat.passed===1&&heat.whiteTrace.length===1"));
take('leg');
tick("act('slot:free')");
console.log(tick('flyTo(3)'));
assert.ok(tick("p.mission.trial.passed===3&&p.quayPair.lamps.trace.length===3"));
take('report');
tick("act('log');act('quay:keep');act('back');act('slot:free')");
assert.ok(tick("mode==='flight'&&p.quayPair.lamps.vote==='keep'&&p.mission.trial.passed===3"));
