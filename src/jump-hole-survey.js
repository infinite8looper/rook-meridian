'use strict';

// The 136 ordinary intersystem [Object] jumpholes in the decoded retail
// fl_release/DATA/UNIVERSE/SYSTEMS charts, revision 777221c0. Positions are
// metres in the original chart frame. Only the Y component of rotate varies.
const jumpHoleCharts={
 "New York":[
  {destination:"Texas",nickname:"Li01_to_Li04_hole",pos:[15425,0,83760],yawDegrees:0},
  {destination:"Colorado",nickname:"Li01_to_Li03_hole",pos:[-55281,0,-61828],yawDegrees:180},
 ],
 "California":[
  {destination:"Cortez",nickname:"Li02_to_Iw04_hole",pos:[-64445,0,19053],yawDegrees:-90},
  {destination:"Texas",nickname:"Li02_to_Li04_hole",pos:[67857,0,8879],yawDegrees:60},
 ],
 "Colorado":[
  {destination:"Galileo",nickname:"Li03_to_Iw06_hole",pos:[-12517,0,-61475],yawDegrees:-165},
  {destination:"Kepler",nickname:"Li03_to_Iw05_hole",pos:[-71009,0,-8447],yawDegrees:-135},
  {destination:"New York",nickname:"Li03_to_Li01_hole",pos:[-26292,0,72476],yawDegrees:20},
 ],
 "Texas":[
  {destination:"New York",nickname:"Li04_to_Li01_hole",pos:[-4198,0,-65117],yawDegrees:180},
  {destination:"California",nickname:"Li04_to_Li02_hole",pos:[-44213,0,-13052],yawDegrees:-120},
  {destination:"Hudson",nickname:"Li04_to_Iw02_hole",pos:[-2939,0,71820],yawDegrees:0},
 ],
 "New London":[
  {destination:"Cambridge",nickname:"Br01_to_Br03_hole",pos:[88451,0,10446],yawDegrees:60},
  {destination:"Leeds",nickname:"Br01_to_Br04_hole",pos:[-57228,0,-66762],yawDegrees:180},
  {destination:"Dublin",nickname:"Br01_to_Br05_hole",pos:[-70425,0,26748],yawDegrees:-70},
 ],
 "Manchester":[
  {destination:"Leeds",nickname:"Br02_to_Br04_hole",pos:[-10769,0,-61890],yawDegrees:-130},
  {destination:"Magellan",nickname:"Br02_to_Iw03_hole",pos:[39396,0,-43719],yawDegrees:70},
 ],
 "Cambridge":[
  {destination:"New London",nickname:"Br03_to_Br01_hole",pos:[-39265,0,-59385],yawDegrees:-140},
  {destination:"Omega-5",nickname:"Br03_to_Bw02_hole",pos:[42152,0,46565],yawDegrees:65},
  {destination:"Omega-3",nickname:"Br03_to_Bw01_hole",pos:[67584,0,-49778],yawDegrees:60},
  {destination:"Leeds",nickname:"Br03_to_Br04_hole",pos:[58094,0,-60424],yawDegrees:-130},
 ],
 "Leeds":[
  {destination:"Edinburgh",nickname:"Br04_to_Br06_hole",pos:[-48372,0,-64467],yawDegrees:-90},
  {destination:"New London",nickname:"Br04_to_Br01_hole",pos:[-29014,0,60437],yawDegrees:0},
  {destination:"Manchester",nickname:"Br04_to_Br02_hole",pos:[49455,0,62448],yawDegrees:45},
  {destination:"Dublin",nickname:"Br04_to_Br05_hole",pos:[-44140,0,37485],yawDegrees:0},
  {destination:"Magellan",nickname:"Br04_to_Iw03_hole",pos:[33043,0,50098],yawDegrees:55},
  {destination:"Cambridge",nickname:"Br04_to_Br03_hole",pos:[-8340,0,63056],yawDegrees:-60},
 ],
 "Dublin":[
  {destination:"New London",nickname:"Br05_to_Br01_hole",pos:[11378,0,-19607],yawDegrees:0},
  {destination:"Leeds",nickname:"Br05_to_Br04_hole",pos:[3756,0,-21246],yawDegrees:0},
 ],
 "Edinburgh":[
  {destination:"Leeds",nickname:"Br06_to_Br04_hole",pos:[31516,-139,-23373],yawDegrees:90},
  {destination:"Tau-31",nickname:"Br06_to_Bw10_hole",pos:[-16932,0,-33960],yawDegrees:-90},
 ],
 "New Tokyo":[
  {destination:"Kyushu",nickname:"Ku01_to_Ku03_hole",pos:[-42214,0,39073],yawDegrees:-90},
  {destination:"Honshu",nickname:"Ku01_to_Ku04_hole",pos:[74039,0,-6810],yawDegrees:120},
 ],
 "Shikoku":[
  {destination:"Galileo",nickname:"Ku02_to_Iw06_hole",pos:[13873,0,74509],yawDegrees:0},
  {destination:"Kyushu",nickname:"Ku02_to_Ku03_hole",pos:[-24454,0,-56394],yawDegrees:-135},
 ],
 "Kyushu":[
  {destination:"Tau-23",nickname:"Ku03_to_Bw08_hole",pos:[-69307,0,-28435],yawDegrees:-90},
  {destination:"Hokkaido",nickname:"Ku03_to_Ku05_hole",pos:[24405,0,-78369],yawDegrees:180},
  {destination:"New Tokyo",nickname:"Ku03_to_Ku01_hole",pos:[80560,0,-21804],yawDegrees:90},
  {destination:"Shikoku",nickname:"Ku03_to_Ku02_hole",pos:[78936,0,-3074],yawDegrees:40},
 ],
 "Honshu":[
  {destination:"New Tokyo",nickname:"Ku04_to_Ku01_hole",pos:[-58482,0,-34273],yawDegrees:-90},
  {destination:"Sigma-19",nickname:"Ku04_to_Bw07_hole",pos:[79905,0,-41040],yawDegrees:110},
  {destination:"Sigma-13",nickname:"Ku04_to_Bw05_hole",pos:[53679,0,66217],yawDegrees:20},
  {destination:"Chugoku",nickname:"Ku04_to_Ku06_hole",pos:[-28187,0,-68147],yawDegrees:-135},
 ],
 "Hokkaido":[
  {destination:"Kyushu",nickname:"Ku05_to_Ku03_hole",pos:[-26109,0,28242],yawDegrees:-50},
  {destination:"Chugoku",nickname:"Ku05_to_Ku06_hole",pos:[-24349,0,-18592],yawDegrees:180},
  {destination:"Tohoku",nickname:"Ku05_to_Ku07_hole",pos:[15014,0,-25445],yawDegrees:135},
 ],
 "Chugoku":[
  {destination:"Hokkaido",nickname:"Ku06_to_Ku05_hole",pos:[-7977,0,15244],yawDegrees:0},
  {destination:"Tohoku",nickname:"Ku06_to_Ku07_hole",pos:[15573,0,67],yawDegrees:90},
  {destination:"Honshu",nickname:"Ku06_to_Ku04_hole",pos:[10074,0,11080],yawDegrees:45},
  {destination:"Sigma-13",nickname:"Ku06_to_BW05_hole",pos:[7962,0,2831],yawDegrees:60},
 ],
 "Tohoku":[
  {destination:"Chugoku",nickname:"Ku07_to_Ku06_hole",pos:[-59029,0,16706],yawDegrees:-25},
  {destination:"Hokkaido",nickname:"Ku07_to_Ku05_hole",pos:[-48041,1000,34322],yawDegrees:-45},
 ],
 "New Berlin":[
  {destination:"Hamburg",nickname:"Rh01_to_Rh02_hole",pos:[-55211,0,-64708],yawDegrees:180},
  {destination:"Dresden",nickname:"Rh01_to_Rh05_hole",pos:[-27572,0,57524],yawDegrees:0},
  {destination:"Sigma-13",nickname:"Rh01_to_Bw05_hole",pos:[28710,0,21099],yawDegrees:-155},
 ],
 "Hamburg":[
  {destination:"Bering",nickname:"Rh02_to_Iw01_hole",pos:[13836,0,-76332],yawDegrees:180},
  {destination:"New Berlin",nickname:"Rh02_to_Rh01_hole",pos:[1525,0,75535],yawDegrees:0},
  {destination:"Frankfurt",nickname:"Rh02_to_Rh04_hole",pos:[56799,0,6118],yawDegrees:90},
  {destination:"Frankfurt",nickname:"Rh02_to_Rh04_holeb",pos:[70538,0,-28103],yawDegrees:50},
 ],
 "Stuttgart":[
  {destination:"Omega-11",nickname:"Rh03_to_Bw04_hole",pos:[-34280,0,59175],yawDegrees:-45},
  {destination:"Dresden",nickname:"Rh03_to_Rh05_hole",pos:[75983,0,-8068],yawDegrees:60},
 ],
 "Frankfurt":[
  {destination:"Sigma-13",nickname:"Rh04_to_Bw05_hole",pos:[7335,0,-63413],yawDegrees:150},
  {destination:"Dresden",nickname:"Rh04_to_Rh05_hole",pos:[-19975,0,69807],yawDegrees:-20},
  {destination:"Hamburg",nickname:"Rh04_to_Rh02_hole",pos:[-28116,0,-33754],yawDegrees:-90},
  {destination:"Hamburg",nickname:"Rh04_to_Rh02_holeb",pos:[-32167,0,-46628],yawDegrees:-90},
 ],
 "Dresden":[
  {destination:"New Berlin",nickname:"Rh05_to_Rh01_hole",pos:[-13996,0,-29868],yawDegrees:180},
  {destination:"Omega-11",nickname:"Rh05_to_Bw04_hole",pos:[-32019,0,-5900],yawDegrees:-90},
  {destination:"Stuttgart",nickname:"Rh05_to_Rh03_hole",pos:[-19726,0,-27448],yawDegrees:-135},
  {destination:"Frankfurt",nickname:"Rh05_to_Rh04_hole",pos:[36455,0,-1101],yawDegrees:135},
 ],
 "Bering":[
  {destination:"Hamburg",nickname:"Iw01_to_Rh02_hole",pos:[-12284,0,23611],yawDegrees:0},
  {destination:"Hudson",nickname:"Iw01_to_Iw02_hole",pos:[-26302,0,-8154],yawDegrees:-90},
 ],
 "Hudson":[
  {destination:"Texas",nickname:"Iw02_to_Li04_hole",pos:[-16196,0,-26617],yawDegrees:180},
  {destination:"Bering",nickname:"Iw02_to_Iw01_hole",pos:[25719,0,16622],yawDegrees:90},
 ],
 "Magellan":[
  {destination:"Cortez",nickname:"Iw03_to_Iw04_hole",pos:[-19131,0,-36708],yawDegrees:180},
  {destination:"Manchester",nickname:"Iw03_to_Br02_hole",pos:[-32638,0,-9385],yawDegrees:-90},
  {destination:"Leeds",nickname:"Iw03_to_Br04_hole",pos:[-21579,75,-20000],yawDegrees:-150},
 ],
 "Cortez":[
  {destination:"Magellan",nickname:"Iw04_to_Iw03_hole",pos:[8809,0,29755],yawDegrees:0},
  {destination:"California",nickname:"Iw04_to_Li02_hole",pos:[33437,0,13384],yawDegrees:90},
 ],
 "Kepler":[
  {destination:"Colorado",nickname:"Iw05_to_Li03_hole",pos:[-33388,0,23553],yawDegrees:0},
  {destination:"Galileo",nickname:"Iw05_to_Iw06_hole",pos:[34067,0,-7611],yawDegrees:90},
 ],
 "Galileo":[
  {destination:"Colorado",nickname:"Iw06_to_Li03_hole",pos:[-16788,0,24596],yawDegrees:0},
  {destination:"Kepler",nickname:"Iw06_to_Iw05_hole",pos:[-42308,0,-28758],yawDegrees:90},
  {destination:"Shikoku",nickname:"Iw06_to_Ku02_hole",pos:[-43012,0,-41995],yawDegrees:180},
 ],
 "Omega-3":[
  {destination:"Omega-5",nickname:"Bw01_to_Bw02_hole",pos:[-3731,0,42230],yawDegrees:0},
  {destination:"Cambridge",nickname:"Bw01_to_Br03_hole",pos:[-37564,157,15860],yawDegrees:-50},
 ],
 "Omega-5":[
  {destination:"Omega-3",nickname:"Bw02_to_Bw01_hole",pos:[-9094,0,-15706],yawDegrees:-140},
  {destination:"Cambridge",nickname:"Bw02_to_Br03_hole",pos:[-15991,0,8815],yawDegrees:-90},
  {destination:"Omega-41",nickname:"Bw02_to_Ew03_hole",pos:[-1324,0,17110],yawDegrees:45},
  {destination:"Omega-11",nickname:"Bw02_to_Bw04_hole",pos:[17622,0,-4038],yawDegrees:90},
  {destination:"Omega-7",nickname:"Bw02_to_Bw03_hole",pos:[-6082,0,-16123],yawDegrees:140},
 ],
 "Omega-7":[
  {destination:"Omega-5",nickname:"Bw03_to_Bw02_hole",pos:[-20361,0,16234],yawDegrees:-45},
  {destination:"Omega-11",nickname:"Bw03_to_Bw04_hole",pos:[22061,0,13376],yawDegrees:45},
 ],
 "Omega-11":[
  {destination:"Omega-41",nickname:"Bw04_to_Ew03_hole",pos:[-25188,0,10107],yawDegrees:0},
  {destination:"Omega-5",nickname:"Bw04_to_Bw02_hole",pos:[-27354,0,-7822],yawDegrees:-90},
  {destination:"Omega-7",nickname:"Bw04_to_Bw03_hole",pos:[-24305,0,-13709],yawDegrees:180},
  {destination:"Dresden",nickname:"Bw04_to_Rh05_hole",pos:[19958,0,-20323],yawDegrees:90},
  {destination:"Stuttgart",nickname:"Bw04_to_Rh03_hole",pos:[-3379,0,-28416],yawDegrees:135},
 ],
 "Sigma-13":[
  {destination:"Sigma-17",nickname:"Bw05_to_Bw06_hole",pos:[21917,0,12508],yawDegrees:90},
  {destination:"Sigma-19",nickname:"Bw05_to_Bw07_hole",pos:[13217,0,-28900],yawDegrees:135},
  {destination:"Frankfurt",nickname:"Bw05_to_Rh04_hole",pos:[-26644,0,19204],yawDegrees:-30},
  {destination:"Honshu",nickname:"Bw05_to_Ku04_hole",pos:[-20001,0,-26319],yawDegrees:-150},
  {destination:"Chugoku",nickname:"Bw05_to_Ku06_hole",pos:[-12180,3000,-13451],yawDegrees:170},
  {destination:"New Berlin",nickname:"Bw05_to_Rh01_hole",pos:[-24923,0,5355],yawDegrees:-45},
 ],
 "Sigma-17":[
  {destination:"Omicron Theta",nickname:"Bw06_to_Ew04_hole",pos:[15733,0,14439],yawDegrees:0},
  {destination:"Sigma-19",nickname:"Bw06_to_Bw07_hole",pos:[-9401,0,-21261],yawDegrees:-160},
  {destination:"Sigma-13",nickname:"Bw06_to_Bw05_hole",pos:[-22441,0,-10245],yawDegrees:-135},
 ],
 "Sigma-19":[
  {destination:"Sigma-17",nickname:"Bw07_to_Bw06_hole",pos:[22587,0,26793],yawDegrees:30},
  {destination:"Omicron Beta",nickname:"Bw07_to_Ew02_hole",pos:[5653,0,-19754],yawDegrees:180},
  {destination:"Sigma-13",nickname:"Bw07_to_Bw05_hole",pos:[-22453,0,10793],yawDegrees:-45},
  {destination:"Honshu",nickname:"Bw07_to_Ku04_hole",pos:[-25702,0,-1184],yawDegrees:-135},
 ],
 "Tau-23":[
  {destination:"Kyushu",nickname:"Bw08_to_Ku03_hole",pos:[21711,0,-14178],yawDegrees:110},
  {destination:"Tau-37",nickname:"Bw08_to_Ew01_hole",pos:[6591,0,-26628],yawDegrees:-150},
  {destination:"Tau-29",nickname:"Bw08_to_Bw09_hole",pos:[23438,0,7619],yawDegrees:45},
 ],
 "Tau-29":[
  {destination:"Tau-23",nickname:"Bw09_to_Bw08_hole",pos:[-4878,0,-30114],yawDegrees:-160},
  {destination:"Tau-31",nickname:"Bw09_to_Bw10_hole",pos:[-35065,0,549],yawDegrees:-50},
 ],
 "Tau-31":[
  {destination:"Tau-29",nickname:"Bw10_to_Bw09_hole",pos:[22000,0,-13750],yawDegrees:145},
  {destination:"Edinburgh",nickname:"Bw10_to_Br06_hole",pos:[-51336,0,13715],yawDegrees:-70},
 ],
 "Tau-37":[
  {destination:"Tau-23",nickname:"Ew01_to_Bw08_hole",pos:[-3028,0,18168],yawDegrees:0},
  {destination:"Omicron Alpha",nickname:"Ew01_to_Hi01_hole",pos:[6681,0,-14898],yawDegrees:180},
 ],
 "Omicron Beta":[
  {destination:"Omicron Alpha",nickname:"Ew02_to_Hi01_hole",pos:[617,0,-13978],yawDegrees:180},
  {destination:"Sigma-19",nickname:"Ew02_to_Bw07_hole",pos:[2380,0,13642],yawDegrees:0},
 ],
 "Omega-41":[
  {destination:"Omicron Theta",nickname:"Ew03_to_Ew04_hole",pos:[17057,0,-4618],yawDegrees:110},
  {destination:"Omega-11",nickname:"Ew03_to_Bw04_hole",pos:[-3712,0,-16723],yawDegrees:180},
  {destination:"Omicron Gamma",nickname:"Ew03_to_Hi02_hole",pos:[10814,0,13879],yawDegrees:70},
  {destination:"Omega-5",nickname:"Ew03_to_Bw02_hole",pos:[-17089,0,1242],yawDegrees:-90},
 ],
 "Omicron Theta":[
  {destination:"Omicron Gamma",nickname:"Ew04_to_Hi02_hole",pos:[11329,0,20138],yawDegrees:-30},
  {destination:"Sigma-17",nickname:"Ew04_to_Bw06_hole",pos:[2151,0,-22215],yawDegrees:180},
  {destination:"Omega-41",nickname:"Ew04_to_Ew03_hole",pos:[-19233,0,8212],yawDegrees:-90},
  {destination:"Omicron Alpha",nickname:"Ew04_to_Hi01_hole",pos:[26948,0,-13416],yawDegrees:170},
 ],
 "Unknown Alpha":[
  {destination:"Omicron Alpha",nickname:"Ew05_to_Hi01_hole",pos:[1075,0,20832],yawDegrees:0},
 ],
 "Unknown Gamma":[
  {destination:"Omicron Gamma",nickname:"Ew06_to_Hi02_hole",pos:[3882,0,19991],yawDegrees:0},
 ],
 "Omicron Alpha":[
  {destination:"Tau-37",nickname:"Hi01_to_Ew01_hole",pos:[-29680,0,11767],yawDegrees:-45},
  {destination:"Omicron Beta",nickname:"Hi01_to_Ew02_hole",pos:[29231,0,2769],yawDegrees:90},
  {destination:"Omicron Theta",nickname:"Hi01_to_Ew04_hole",pos:[29920,0,10442],yawDegrees:65},
  {destination:"Unknown Alpha",nickname:"Hi01_to_Ew05_hole",pos:[27360,0,-7431],yawDegrees:125},
 ],
 "Omicron Gamma":[
  {destination:"Omega-41",nickname:"Hi02_to_Ew03_hole",pos:[-23445,0,8177],yawDegrees:-90},
  {destination:"Omicron Theta",nickname:"Hi02_to_Ew04_hole",pos:[-3886,0,-29147],yawDegrees:180},
  {destination:"Unknown Gamma",nickname:"Hi02_to_Ew06_hole",pos:[24336,0,-44216],yawDegrees:130},
 ],
};

// A paid contract keeps the same infrastructure that was outside when it was signed.
// Older jobs retain their original passages until the pilot completes or abandons them.
function independentPassageFlight(){return !p.mission||p.mission.source==='job'&&p.mission.surveyedPassages===true}
function surveyPilotEligible(){return p.slot==='free'||p.slot==='classic'&&p.chapter>=13||p.slot==='register'&&p.chapter>=Story.length}
function jumpHoleSurveyOpen(restore,arrival){
 if(!jumpHoleCharts[p.system])return false;
 if(p.jumpHoleSurveys?.[p.system])return true;
 if(!independentPassageFlight()||!surveyPilotEligible()||restore&&p.loc&&!p.port&&!arrival)return false;
 (p.jumpHoleSurveys??={})[p.system]=true;
 return true;
}

function chartJumpHolePoint(pos){
 const [x,y,z]=pos;
 if(p.system==='New York'&&(p.juniperGrid||p.hearthSurvey||p.slateSurvey))return slateSurveyPoint(x,y,z);
 if(p.system==='California'&&(p.copperSurvey||p.borderSurvey))return passagePoint(x,y,z);
 if(p.system==='Colorado'&&(p.redMesaSurvey||p.brasswaterSurvey))return V.add(watchSurveyPoint(x,z),[0,y,0]);
 if(p.system==='Dublin'&&p.bellHoleSurvey)return bellSurveyPoint(x,y,z);
 if(nativeWreckCharts[p.system]&&chartedOuterWrecks())return nativeWreckPoint(p.system,pos);
 return pos.slice();
}

function placeGenericJumpHoles(unplaced){
 // A survey or a mission may already have replaced the original fallback
 // vector. Keep its actual placement and any dependent local set dressing.
 for(const [hole,initial] of unplaced){
  const source=hole.holeChart,center=chartJumpHolePoint(source.pos),yaw=source.yawDegrees*Math.PI/180;
  if(hole.pos===initial)hole.pos=center;
  // Older story charts may already have placed the mouth at this same
  // surveyed fix without transforming its normal. Keep explicit attitudes.
  if(dist(hole.pos,center)>1e-6||hole.yaw!==yaw)continue;
  const axis=V.basis(yaw)[2],ahead=chartJumpHolePoint(V.add(source.pos,V.mul(axis,100)));
  const local=V.unit(V.sub(ahead,center));
  if(dist(local,axis)>1e-8)hole.yaw=Math.atan2(local[0],local[2]);
 }
}
