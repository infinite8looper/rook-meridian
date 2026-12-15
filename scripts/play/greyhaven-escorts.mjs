// Start at the reciprocal hole for each of the two Greyhaven escorts.
// Use real radio clearance, Dock orders, lane flight and planetary clearance.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [, ,folder,scenario='direct']=process.argv;
assert.ok(['direct','outage','middle','last'].includes(scenario));
if(folder)mkdirSync(folder,{recursive:true});
for(const bell of [true,false]){
 const last=scenario==='last',missing=last?0:1;
 const id=bell?'quill':'senet';
 const {run}=game({startFree:false}),tick=code=>run(code,120000);
 tick(`Math.random=seeded("Greyhaven convoy");
 mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
 const bell=${bell},index=bell?5:4;
 p=newPilot('classic');Object.assign(p,{chapter:index,rank:11,system:bell?'Dublin':'Cambridge',port:null,
  greyhavenSurvey:1,greyhavenHorizon:1,ashwickSky:1,bellSurvey:true,mission:{source:'story',index,
  step:ClassicStory[index].steps.findIndex(s=>bell?s.bellFlight==='inbound':s.expedition==='homeward'),
  n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[${missing}],quillRevision:1,wickPassage:true}});
 spawnLocal();enterFlight();
 const entry=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');
 arrive('Leeds',{previous:p.system,e:entry,axis:[0,0,1],holePassage:true});
 const ring=()=>greyhavenEscortRing(bell),lead=()=>bell?bellShip('quill'):expeditionShip('senet');
 const openingBalance=p.credits,impact=resolveHullImpact,share=shareTrafficImpulse;
 let contacts=0;
 resolveHullImpact=(...args)=>{contacts++;return impact(...args)};
 shareTrafficImpulse=(a,b,...args)=>{
  if(a.bellRole||a.expeditionRole||b.bellRole||b.expeditionRole)contacts++;
  return share(a,b,...args);
 };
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
  const before=tick("p.port?null:status()");
  if(menu)tick("doAction('log')");
  const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey('classic'))"));
  if(folder)writeFileSync(join(folder,id+'-'+label+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  tick("doAction('slot:classic')");
  if(before)assert.equal(tick('status()'),before,id+' '+label);
  console.log(id,label,tick('gameClock.toFixed(2)'));
 }
 reach('bell?bellState().laneOrdered:expeditionState().homeFlight.marked');
 assert.ok(tick('obj()===ring()'));
 tick("maneuver('dock',ring())");
 reach('flight.auto===ring().id&&flight.speed>100');
 record('approach',true);
 reach('transit?.lane&&transit.age>2');
 record('lane');
 if(scenario!=='direct'){
  if(last)reach('dist(flight.pos,transit.to)<4700');
  if(scenario==='middle')reach('transit.age>transit.duration*.5');
  tick("const farEnd=transit.to.slice(),toward=transit.axis.slice();damageLane(ring(),180)");
  reach('!transit');
  record('dropped');
  assert.ok(tick('!flight.auto&&laneOffline(ring())&&!lead().npcLane'));
  assert.ok(tick("obj()===ring()&&V.dot(V.sub(ring().pos,flight.pos),toward)>0"));
  assert.ok(tick("dist(flight.pos,ring().pos)<7600"));
  if(last){
   assert.ok(tick("greyhavenCoastTarget(ring())"));
   tick("maneuver(bell?'goto':'dock',ring())");
   reach("flight.autoMode==='goto'&&flight.speed>120");
   record('coast');
  }else{
   assert.ok(tick("!greyhavenCoastTarget(ring())"));
   tick("maneuver('goto',ring())");
   reach('!laneOffline(ring())');
   tick("maneuver('dock',ring())");
   reach('transit?.lane&&transit.age>1');
   assert.ok(tick('dist(transit.to,farEnd)<1'));
   record('back');
  }
 }
 reach("step()?.kind==='dock'&&!transit");
 if(bell){
  reach('bellState().releaseCalled');
  assert.ok(tick("!bellShip('pike'+p.mission.lostWatch[0])"));
  assert.equal(tick("bellState().heard.includes('countHome')"),!last);
  assert.equal(tick("bellState().heard.includes('takeWing')"),!last);
  assert.ok(tick("bellState().heard.includes('watchRelease')&&bellState().heard.includes('pad')"));
 }
 tick("maneuver('dock',laneRoutePort('Leeds'))");
 reach("mode==='station'&&p.port==='Leeds'");
 assert.equal(tick("p.hull"),100);
 assert.equal(tick("contacts"),0,id+' impacts');
 console.log(id,'landed',tick('gameClock.toFixed(2)'));
 if(bell){
  assert.ok(tick("p.credits===openingBalance+7000&&ui.innerHTML.includes('dock:bell')"));
  record('shop');
  tick("doAction('dock:bell');for(let n=0;n<3;n++)doAction('bell:next')");
  assert.ok(tick("ui.innerHTML.includes(bellEscortRoster["+missing+"].name)"));
  tick("for(let n=0;n<32&&bellRoom();n++)doAction('bell:next')");
  assert.ok(tick("p.quillReturned&&p.credits===openingBalance+7000&&p.mineWatchLost.join()==='"+missing+"'"));
 }
}
