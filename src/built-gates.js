'use strict';

// Original jumpgate objects. Each tuple holds destination, id, source position,
// yaw, equipment loadout, and the displayed name's retail string ID.
// All 84 use the same Bretonia solar effect and its matching player tunnel.
const builtGateCharts={
 "New London": [
  ["Leeds","Br01_to_Br04",[-12034,0,-93084],165,"jumpgate_br_01",260640],
  ["Manchester","Br01_to_Br02",[79978,0,-52343],140,"jumpgate_br_02",260638],
  ["Cambridge","Br01_to_Br03",[72807,0,60834],50,"jumpgate_br_01",260639],
  ["Dublin","Br01_to_Br05",[-78332,0,56134],-90,"jumpgate_br_01",260641],
 ],
 "Manchester": [
  ["New London","Br02_to_Br01",[-74267,0,-28226],-90,"jumpgate_br_01",260653],
  ["Cortez","Br02_to_Iw04",[41716,0,-74170],135,"jumpgate_br_01",260655],
  ["Magellan","Br02_to_Iw03",[90389,0,-9412],85,"jumpgate_br_01",260654],
 ],
 "Cambridge": [
  ["New London","Br03_to_Br01",[-80688,0,-45603],-125,"jumpgate_br_02",260662],
  ["Omega-3","Br03_to_Bw01",[79443,0,-18370],121,"jumpgate_br_02",260664],
 ],
 "Leeds": [
  ["New London","Br04_to_Br01",[1321,0,89533],-10,"jumpgate_br_01",260671],
  ["Edinburgh","Br04_to_Br06",[-89546,0,31774],-92,"jumpgate_br_02",260674],
  ["Tau-31","Br04_to_Bw10",[40887,0,-69523],160,"jumpgate_br_01",260676],
 ],
 "Dublin": [
  ["New London","Br05_to_Br01",[25774,0,-9336],120,"jumpgate_br_02",260682],
 ],
 "Edinburgh": [
  ["Leeds","Br06_to_Br04",[34475,0,-970],65,"jumpgate_br_02",260684],
 ],
 "Omega-3": [
  ["Omega-7","Bw01_to_Bw03",[42213,0,3623],50,"jumpgate_br_01",260836],
  ["Cambridge","Bw01_to_Br03",[-40927,0,-1070],-70,"jumpgate_br_01",260834],
 ],
 "Omega-7": [
  ["Omega-3","Bw03_to_Bw01",[-31325,0,808],-93,"jumpgate_rh_01",260845],
  ["Stuttgart","Bw03_to_Rh03",[28289,0,866],92,"jumpgate_rh_01",260848],
 ],
 "Omega-11": [
  ["Stuttgart","Bw04_to_Rh03",[13134,0,-24724],120,"jumpgate_co_03",260854],
 ],
 "Sigma-13": [
  ["Frankfurt","Bw05_to_Rh04",[2076,0,42897],20,"jumpgate_co_03",260861],
  ["Honshu","Bw05_to_Ku04",[-12184,0,-36465],-160,"jumpgate_ku_02",260859],
 ],
 "Sigma-17": [
  ["Sigma-19","Bw06_to_Bw07",[7528,0,-31099],-150,"jumpgate_co_03",260867],
 ],
 "Sigma-19": [
  ["Honshu","Bw07_to_Ku04",[-30940,0,-18182],-140,"jumpgate_co_02",260874],
  ["Sigma-17","Bw07_to_Bw06",[11790,0,31322],25,"jumpgate_co_02",260871],
 ],
 "Tau-23": [
  ["Tau-31","Bw08_to_Bw10",[-15294,0,24263],-35,"jumpgate_co_03",260878],
 ],
 "Tau-29": [
  ["Kyushu","Bw09_to_Ku03",[33970,0,-18433],122,"jumpgate_ku_02",260884],
  ["Tau-31","Bw09_to_Bw10",[-33862,0,15230],-110,"jumpgate_ku_02",260882],
 ],
 "Tau-31": [
  ["Leeds","Bw10_to_Br04",[-33077,0,35201],-75,"jumpgate_br_02",260888],
  ["Tau-29","Bw10_to_Bw09",[45443,0,-7899],145,"jumpgate_br_02",260891],
  ["Tau-23","Bw10_to_Bw08",[16419,0,-36835],180,"jumpgate_co_02",260890],
 ],
 "Bering": [
  ["Hamburg","Iw01_to_Rh02",[3814,0,38026],-20,"jumpgate_li_03",260797],
  ["Texas","Iw01_to_Li04",[-4180,0,-40330],-145,"jumpgate_li_03",260796],
 ],
 "Hudson": [
  ["Hamburg","Iw02_to_Rh02",[1294,0,36378],20,"jumpgate_li_03",260804],
  ["Texas","Iw02_to_Li04",[-2052,0,-36423],160,"jumpgate_li_03",260802],
 ],
 "Magellan": [
  ["Manchester","Iw03_to_Br02",[-33959,0,10625],-79,"jumpgate_li_02",260807],
  ["California","Iw03_to_Li02",[36660,0,-10170],115,"jumpgate_li_02",260811],
  ["New York","Iw03_to_li01",[-7706,0,-11055],110,"jumpgate_co_01",260810],
 ],
 "Cortez": [
  ["Manchester","Iw04_to_Br02",[-38047,0,73],-60,"jumpgate_li_02",260814],
  ["California","Iw04_to_Li02",[35272,0,-1056],60,"jumpgate_li_02",260816],
 ],
 "Kepler": [
  ["Shikoku","Iw05_to_Ku02",[-5976,0,-35617],173,"jumpgate_ku_02",260821],
  ["Colorado","Iw05_to_Li03",[-165,0,37369],14,"jumpgate_li_02",260822],
 ],
 "Galileo": [
  ["Shikoku","Iw06_to_Ku02",[10194,0,-50276],151,"jumpgate_ku_02",260827],
  ["Colorado","Iw06_to_Li03",[-638,0,37264],-35,"jumpgate_li_03",260829],
 ],
 "New Tokyo": [
  ["Shikoku","Ku01_to_Ku02",[10469,0,97369],20,"jumpgate_ku_01",260687],
  ["Kyushu","Ku01_to_Ku03",[-88571,0,3278],-90,"jumpgate_ku_02",260688],
  ["Honshu","Ku01_to_Ku04",[94486,0,-1023],125,"jumpgate_ku_02",260690],
  ["Hokkaido","Ku01_to_Ku05",[-7817,0,-99136],-170,"jumpgate_ku_01",260692],
 ],
 "Shikoku": [
  ["New Tokyo","Ku02_to_Ku01",[5208,0,-88980],-170,"jumpgate_ku_02",260705],
  ["Galileo","Ku02_to_Iw06",[53822,0,79780],30,"jumpgate_ku_02",260703],
  ["Kepler","Ku02_to_Iw05",[-19097,0,79487],-45,"jumpgate_ku_02",260702],
 ],
 "Kyushu": [
  ["New Tokyo","Ku03_to_Ku01",[83793,0,-40759],90,"jumpgate_ku_02",260713],
  ["Tau-29","Ku03_to_Bw09",[-93117,0,18765],-50,"jumpgate_ku_02",260712],
 ],
 "Honshu": [
  ["New Tokyo","Ku04_to_Ku01",[-89387,0,9074],-90,"jumpgate_ku_02",260724],
  ["Sigma-19","Ku04_to_Bw07",[86914,0,-19660],105,"jumpgate_ku_02",260722],
  ["Sigma-13","Ku04_to_Bw05",[66639,0,60675],43,"jumpgate_ku_02",260720],
 ],
 "Hokkaido": [
  ["New Tokyo","Ku05_to_Ku01",[886,0,32192],0,"jumpgate_ku_02",260736],
 ],
 "New York": [
  ["California","Li01_to_Li02",[-83176,0,44831],-70,"jumpgate_li_01",260911],
  ["Colorado","Li01_to_Li03",[-12831,0,-81511],-152,"jumpgate_li_01",260912],
  ["Texas","Li01_to_Li04",[68666,0,60396],20,"jumpgate_li_01",260913],
  ["Alaska","Li01_to_Li05",[80632,0,12299],105,"jumpgate_li_03",260914],
  ["Magellan","Li01_to_Iw03",[-16055,0,85125],-30,"jumpgate_li_01",260910],
 ],
 "California": [
  ["New York","Li02_to_Li01",[60762,0,-43411],125,"jumpgate_li_01",260608],
  ["Cortez","Li02_to_Iw04",[-83260,0,-5867],-70,"jumpgate_li_01",260609],
  ["Magellan","Li02_to_Iw03",[-63253,0,62780],-25,"jumpgate_li_01",260610],
 ],
 "Colorado": [
  ["New York","Li03_to_Li01",[6728,0,86000],0,"jumpgate_li_01",260619],
  ["Galileo","Li03_to_Iw06",[12888,0,-88028],180,"jumpgate_li_01",260618],
  ["Kepler","Li03_to_Iw05",[-66586,0,-47481],-135,"jumpgate_li_01",260617],
 ],
 "Texas": [
  ["New York","Li04_to_Li01",[12436,0,-91073],-160,"jumpgate_li_01",260629],
  ["Bering","Li04_to_Iw01",[82875,0,25331],45,"jumpgate_li_01",260630],
  ["Hudson","Li04_to_Iw02",[22864,0,86710],-10,"jumpgate_li_01",260631],
 ],
 "Alaska": [
  ["New York","Li05_to_Li01",[65000,0,35000],0,"jumpgate",260929],
 ],
 "New Berlin": [
  ["Hamburg","Rh01_to_Rh02",[1285,0,-95773],180,"jumpgate_rh_01",260745],
  ["Stuttgart","Rh01_to_Rh03",[-91648,0,18938],-80,"jumpgate_rh_01",260747],
  ["Frankfurt","Rh01_to_Rh04",[92421,0,-16577],110,"jumpgate_rh_01",260748],
  ["Dresden","Rh01_to_Rh05",[-825,0,92878],0,"jumpgate_rh_01",260749],
 ],
 "Hamburg": [
  ["Hudson","Rh02_to_Iw02",[-40268,0,-83779],-150,"jumpgate_rh_01",260761],
  ["New Berlin","Rh02_to_Rh01",[26713,0,86489],-5,"jumpgate_rh_01",260762],
  ["Bering","Rh02_to_Iw01",[43284,0,-86369],180,"jumpgate_rh_01",260759],
 ],
 "Stuttgart": [
  ["Omega-7","Rh03_to_Bw03",[-91864,0,-12508],-65,"jumpgate_rh_01",260770],
  ["Omega-11","Rh03_to_Bw04",[-33739,0,89085],-55,"jumpgate_rh_01",260771],
  ["New Berlin","Rh03_to_Rh01",[74606,0,-57610],108,"jumpgate_rh_01",260773],
 ],
 "Frankfurt": [
  ["New Berlin","Rh04_to_Rh01",[-79951,0,50786],-65,"jumpgate_rh_01",260782],
  ["Sigma-13","Rh04_to_Bw05",[1230,0,-96100],170,"jumpgate_rh_01",260780],
 ],
 "Dresden": [
  ["New Berlin","Rh05_to_Rh01",[8017,0,-37622],-159,"jumpgate_rh_01",260789],
 ],
};

function surveyedBuiltGate(e){return !!e?.builtGate&&independentPassageFlight()}
function builtGatePoint(e,point){return mountToWorld(point,e.pos,V.basis(e.yaw,e.pitch,e.roll),1)}
function openBuiltGateChart(restore,arrival){
 if(!builtGateCharts[p.system]||!independentPassageFlight()||!surveyPilotEligible())return false;
 if(p.builtGateSurveys?.[p.system])return true;
 if(restore&&p.loc&&!p.port&&!arrival)return false;
 (p.builtGateSurveys??={})[p.system]=true;
 return true;
}
function placeBuiltGates(candidates){
 for(const [e,initial] of candidates){
  const row=builtGateCharts[p.system].find(([destination])=>destination===e.destination);
  if(!row||e.choirGate||e.wagerGate!==undefined)continue;
  const [,id,pos,yaw,loadout,label]=row;
  e.builtGate={id,loadout,label};
  const center=chartJumpHolePoint(pos),angle=yaw*Math.PI/180;
  if(e.pos===initial||dist(e.pos,center)<1e-5){
   const axis=V.basis(angle)[2],ahead=chartJumpHolePoint(V.add(pos,V.mul(axis,100)));
   const local=V.unit(V.sub(ahead,center));
   e.pos=center;e.yaw=dist(local,axis)<1e-8?angle:Math.atan2(local[0],local[2]);
  }
  e.r=650;
  const known=p.localDiscoveries?.[locationKey(e)];
  if(known)known.position=e.pos.slice();
 }
}

const builtGateDockMount=[1.539,1.793,-239.427];
const builtGateMotion=5.83333349;
function builtGateDoorTime(e,t=worldClock){
 const d=e.builtDoor;if(!d)return 0;
 const open=clamp(Math.min(t,d.closeAt)-d.start,0,builtGateMotion);
 return Math.max(0,open-Math.max(0,t-d.closeAt));
}
function holdBuiltGate(e,position,t=worldClock){
 if(!surveyedBuiltGate(e)||dist(position,builtGatePoint(e,builtGateDockMount))>=2500)return;
 const clock=builtGateDoorTime(e,t);
 if(!e.builtDoor||t>e.builtDoor.closeAt){
  const last=e.builtDoor;
  e.builtDoor={start:t-clock,closeAt:t+5};
  // Reversing the hinges leaves the old effect running with its stage clock stopped.
  if(last&&clock>0){
   e.builtDoor.lightStart=last.lightStart??last.start;
   e.builtDoor.lightStop=last.lightStop??last.closeAt;
  }
 }
 else e.builtDoor.closeAt=t+5;
}
function savedBuiltGateDoors(){
 const active={};
 for(const e of world){
  if(!e.builtDoor||worldClock>=e.builtDoor.closeAt+builtGateMotion)continue;
  const times=[worldClock-e.builtDoor.start,e.builtDoor.closeAt-worldClock];
  if(e.builtDoor.lightStop!=null)times.push(worldClock-e.builtDoor.lightStart,worldClock-e.builtDoor.lightStop);
  active[e.builtGate.id]=times;
 }
 return Object.keys(active).length?{builtGateDoors:active}:{};
}
function restoreBuiltGateDoors(){
 for(const e of world){
  const saved=e.builtGate&&p.loc?.builtGateDoors?.[e.builtGate.id];
  if(!Array.isArray(saved)||![2,4].includes(saved.length)||!saved.every(Number.isFinite))continue;
  const door=e.builtDoor={start:worldClock-saved[0],closeAt:worldClock+saved[1]};
  if(saved.length===4){door.lightStart=worldClock-saved[2];door.lightStop=worldClock-saved[3]}
 }
}
const builtGateDoorAngles=[[0,0],[3.2,.42334],[4.33333,.56326],[4.66667,.59517],[4.93333,.60943],[5.13333,.60933],[5.36667,.59405],[builtGateMotion,.54977]];
function builtGateLeafAngle(time){
 for(let i=1;i<builtGateDoorAngles.length;i++){
  const [end,b]=builtGateDoorAngles[i],[start,a]=builtGateDoorAngles[i-1];
  if(time<=end)return a+(b-a)*clamp((time-start)/(end-start),0,1);
 }
 return builtGateDoorAngles.at(-1)[1];
}
const builtGateHinges=[[-122.99,127.164,-368.118],[123.093,127.684,-368.118],[123.573,-118.991,-368.118],[-122.822,-118.939,-368.118]];
const builtGateLamps=[[-292.54,294.01,-243.90],[291.57,-290.05,-243.90],[292.29,296.50,-243.90],[-291.80,-289.96,-243.90]];
function visitBuiltGate(e,t,visit){
 const basis=V.basis(e.yaw,e.pitch,e.roll),scale=e.builtScale??1,time=builtGateDoorTime(e,t);
 const transform=v=>[0,1,2].map(i=>basis[0][i]*v[0]+basis[1][i]*v[1]+basis[2][i]*v[2]);
 const pos=v=>mountToWorld(v,e.pos,basis,scale);
 visit('body',e.pos,basis,scale);
 const turn=V.basis(0,0,-Math.PI*2*time/builtGateMotion).map(transform);
 visit('rotor',pos([-.505,.103,-103]),turn,scale);
 const angle=builtGateLeafAngle(time),co=Math.cos(angle),si=Math.sin(angle);
 for(const [i,seat] of builtGateHinges.entries()){
  const az=(3-2*i)*Math.PI/4,rx=Math.cos(az),ry=Math.sin(az);
  // Local X is tangential, Y points outward, and +Z runs down the throat.
  const leaf=[[-ry,rx,0],[rx*co,ry*co,si],[rx*si,ry*si,-co]];
  visit('leaf',pos(seat),leaf.map(transform),scale);
 }
}
function drawBuiltGate(e,r,t){
 drawBuiltGateGlow(e,r,t);
 visitBuiltGate(e,t,(part,pos,basis,scale)=>r.mesh('built-jump-gate-'+part,()=>Models.builtGate(part),pos,scale,basis));
 const basis=V.basis(e.yaw,e.pitch,e.roll),scale=e.builtScale??1;
 // SlowLargeWhite's 3 s lit interval fills its jittered 2 s period. The
 // original light cycles through a triangle, each bulb at its own phase.
 for(const [i,lamp] of builtGateLamps.entries()){
  const seed=hash(e.builtGate.id+'/'+i),period=1.8+.4*(seed%1024)/1024;
  const phase=(t/period+(seed>>>10)/4194304)%1,level=1-Math.abs(2*phase-1);
  const point=mountToWorld(lamp,e.pos,basis,scale);
  r.glow(point,[level,level,level],3*scale);
 }
}
function builtGateContact(e,hit){
 let result=null;
 visitBuiltGate(e,worldClock,(part,pos,basis,scale)=>{
  const h=hit(Models.builtGate(part),pos,basis,scale);
  if(h&&(!result||h.distance<result.distance))result=h;
 });
 return result;
}
