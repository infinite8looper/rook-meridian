// Start at the reciprocal hole for each of the two Greyhaven escorts.
// Use real radio clearance, Dock orders, lane flight and planetary clearance.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [, ,folder,scenario='direct']=process.argv;
assert.ok(['direct','outage'].includes(scenario));
if(folder)mkdirSync(folder,{recursive:true});
for(const bell of [true,false]){
 const id=bell?'quill':'senet';
 const {run}=game({startFree:false}),tick=code=>run(code,120000);
 tick(`Math.random=seeded("Greyhaven convoy");
 mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 const bell=${bell},index=bell?5:4;
 p=newPilot('classic');Object.assign(p,{chapter:index,rank:11,system:bell?'Dublin':'Cambridge',port:null,
  greyhavenSurvey:1,greyhavenHorizon:1,ashwickSky:1,bellSurvey:true,mission:{source:'story',index,
  step:ClassicStory[index].steps.findIndex(s=>bell?s.bellFlight==='inbound':s.expedition==='homeward'),
  n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[1],quillRevision:1,wickPassage:true}});
 spawnLocal();enterFlight();
 const entry=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');
 arrive('Leeds',{previous:p.system,e:entry,axis:[0,0,1],holePassage:true});
 const ring=()=>greyhavenEscortRing(bell),lead=()=>bell?bellShip('quill'):expeditionShip('senet');
 const route=()=>bell?bellState():expeditionState();
 function status(){
  const s=route(),q=lead();
  return JSON.stringify([flight.pos,flight.vel,flight.throttle,flight.cruise,flight.charge,
   currentManeuver(),escortLaneMarker(transit?.e||getE(flight.auto)),transit?.age,
   q.pos,q.vel,q.npcLane?.age,s.phase,s.homeFlight?.heard||s.heard,p.hull]);
 }
 function fly(until){
  for(let j=0;j<2400&&!until();j++){
   gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='approach')approachFrame(.05);
   else throw Error('Unexpected '+mode);
  }
  if(!until())throw Error('Timed out at '+gameClock);
 }`);
 function reach(expr){tick('fly(()=>'+expr+')')}
 function record(label,menu=false){
  const before=tick('status()');
  if(menu)tick("doAction('log')");
  const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey('classic'))"));
  if(folder)writeFileSync(join(folder,id+'-'+label+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  tick("doAction('slot:classic')");
  assert.equal(tick('status()'),before,id+' '+label);
  console.log(id,label,tick('gameClock.toFixed(2)'));
 }
 reach('bell?bellState().laneOrdered:expeditionState().homeFlight.marked');
 assert.ok(tick('obj()===ring()'));
 tick("maneuver('dock',ring())");
 reach('flight.auto===ring().id&&flight.speed>100');
 record('approach',true);
 reach('transit?.lane&&transit.age>2');
 record('lane');
 if(scenario==='outage'){
  tick('damageLane(ring(),180)');
  reach('!transit');
  record('dropped');
  assert.ok(tick('!flight.auto&&laneOffline(ring())&&!lead().npcLane'));
  reach('!laneOffline(ring())');
  tick("maneuver('dock',ring())");
  reach('transit?.lane&&transit.age>1');
  record('back');
 }
 reach("step()?.kind==='dock'&&!transit");
 tick("maneuver('dock',laneRoutePort('Leeds'))");
 reach("mode==='station'&&p.port==='Leeds'");
 assert.equal(tick("p.hull"),100);
 console.log(id,'landed',tick('gameClock.toFixed(2)'));
}
