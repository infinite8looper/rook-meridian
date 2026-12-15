// Start at the reciprocal hole for each of the two Greyhaven escorts.
// Use real radio clearance, Dock orders, lane flight and planetary clearance.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const [, ,folder,scenario='direct',controls='orders',watch]=process.argv;
// Optional three-bit loss mask in roster order runs just Quill’s return.
if(watch!==undefined)assert.match(watch,/^[01]{3}$/);
assert.ok(['orders','helm'].includes(controls));
assert.ok(['direct','outage','middle','last'].includes(scenario));
if(folder)mkdirSync(folder,{recursive:true});
for(const bell of watch===undefined?[true,false]:[true]){
 const last=scenario==='last',missing=watch===undefined?[last?0:1]:[0,1,2].filter(i=>watch[i]==='1');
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
 // The ordinary impact handler skips coupled ships. Sweep each hull
 // against the solid frames and bound relative motion between ticks so
 // that two ships cannot trade places unnoticed at 2,500 m/s.
 const previous=new Map();
 let closest=Infinity,nearPair='';
 function checkConvoy(){
  const who=e=>e===flight?'pilot':e.bellRole||e.expeditionRole;
  const group=[flight,...world.filter(q=>!q.dead&&!q.docked&&(bell?q.bellRole&&!q.bellFoe:['senet','kade'].includes(q.expeditionRole)))];
  const entry=ring(),frames=entry.gridRings.map(getE),seen=[];
  for(const craft of group){
   const id=who(craft),pos=craft.pos,last=previous.get(id)||pos;
   previous.set(id,pos.slice());
   const mesh=craft===flight?shipMesh(ship().model):vesselHullMesh(craft);
   const scale=craft===flight?pilotHullScale:craft.scale,r=contactTree(mesh).radius*scale;
   for(const gate of frames){
    if(segmentGap(last,pos,gate.pos)>gate.scale*2.3+r)continue;
    const collision=sweepHullMesh(mesh,last,pos,V.basis(craft.yaw,craft.pitch,craft.roll),scale,
     navigationFrameMesh(gate),gate.pos,V.basis(gate.yaw,gate.pitch,gate.roll),gate.scale,true);
    if(collision)throw Error(id+' crossed relay '+(gate.gridIndex+1)+' at '+gameClock);
   }
   const riding=craft===flight?transit?.lane:craft.npcLane;
   for(const mate of seen){
    if(!riding&&!mate.riding)continue;
    const gap=segmentGap(V.sub(last,mate.last),V.sub(pos,mate.pos),[0,0,0])-r-mate.r;
    if(gap<closest){closest=gap;nearPair=mate.id+' / '+id}
    if(gap<0)throw Error('Overlapping hull bounds '+nearPair+' at '+gameClock);
   }
   seen.push({id,last,pos,r,riding});
  }
 }
 function fly(until){
  for(let j=0;j<2400&&!until();j++){
   if(mode==='flight')checkConvoy();
   gameClock+=.05;
   if(mode==='flight')updateFlight(.05);
   else if(mode==='approach')approachFrame(.05);
   else throw Error('Unexpected '+mode);
  }
  if(!until())throw Error('Timed out at '+gameClock);
 }`);
 function reach(expr){tick('fly(()=>'+expr+')')}
 function order(kind,where){
  if(controls==='helm'){tick("maneuver('"+kind+"',"+where+")");return}
  const press=()=>{
   const control=tick("greyhavenEscortGuide()?.control");
   assert.ok(control,id+' '+kind+' '+tick("JSON.stringify(greyhavenEscortGuide())"));
   console.log(id,control.label);
   tick("doAction("+JSON.stringify(control.action)+")");
  };
  if(!tick('target()==='+where))press();
  assert.ok(tick('target()==='+where));
  press();
  // At the repaired mouth Dock couples immediately, clearing flight.auto.
  assert.ok(tick("flight.auto==="+where+".id&&flight.autoMode==='"+kind+"'")||
   kind==='dock'&&tick("transit?.e==="+where));
  assert.ok(!tick('greyhavenEscortGuide()?.control'));
 }
 function checkExit(label){
  if(!tick("transit?.lane"))return;
  assert.ok(tick("dist(obj().pos,transit.to)<1&&target()===obj()&&transit.e===ring()"),id+' '+label);
  assert.match(tick('greyhavenEscortGuide().title'),/^Greyhaven exit/);
 }
 function record(label,menu=false){
  checkExit(label);
  const before=tick("p.port?null:status()");
  if(menu)tick("doAction('log')");
  const pilot=JSON.parse(tick("save();localStorage.getItem(slotKey('classic'))"));
  if(folder)writeFileSync(join(folder,id+'-'+label+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
  tick("doAction('slot:classic')");
  checkExit(label);
  if(before)assert.equal(tick('status()'),before,id+' '+label);
  console.log(id,label,tick('gameClock.toFixed(2)'));
 }
 reach('bell?bellState().laneOrdered:expeditionState().homeFlight.marked');
 assert.ok(tick('obj()===ring()'));
 order('dock','ring()');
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
   if(controls==='helm')tick("maneuver(bell?'goto':'dock',ring())");
   else order('goto','ring()');
   reach("flight.autoMode==='goto'&&flight.speed>120");
   record('coast');
  }else{
   assert.ok(tick("!greyhavenCoastTarget(ring())"));
   order('goto','ring()');
   reach('!laneOffline(ring())');
   order('dock','ring()');
   reach('transit?.lane&&transit.age>1');
   assert.ok(tick('dist(transit.to,farEnd)<1'));
   record('back');
  }
 }
 reach("step()?.kind==='dock'&&!transit");
 if(bell){
  reach('bellState().releaseCalled');
  for(let i=0;i<3;i++)assert.equal(tick("!!bellShip('pike"+i+"')"),!missing.includes(i));
  for(const call of ['countHome','takeWing'])assert.equal(tick("bellState().heard.includes('"+call+"')"),!missing.includes(0));
  assert.equal(tick("bellState().heard.includes('watchRelease')"),missing.length<3);
  assert.ok(tick("bellState().heard.includes('pad')"));
 }
 order('dock',"laneRoutePort('Leeds')");
 reach("mode==='station'&&p.port==='Leeds'");
 assert.equal(tick("p.hull"),100);
 assert.equal(tick("contacts"),0,id+' impacts');
 assert.ok(tick("Number.isFinite(closest)&&closest>0"));
 console.log(id,'closest hull bounds',tick("nearPair"),tick("closest.toFixed(2)")+' m');
 console.log(id,'landed',tick('gameClock.toFixed(2)'));
 if(bell){
  assert.ok(tick("p.credits===openingBalance+7000&&ui.innerHTML.includes('dock:bell')"));
  record('shop');
  const conversation=tick(`doAction('dock:bell');let shopText='';
   for(let n=0;n<32&&bellRoom();n++){shopText+=ui.innerHTML;doAction('bell:next')}
   shopText`);
  for(const i of missing)assert.ok(conversation.includes(tick("bellEscortRoster["+i+"].name")));
  assert.ok(tick("p.quillReturned&&p.credits===openingBalance+7000&&p.mineWatchLost.join()==='"+missing+"'"));
 }
}
