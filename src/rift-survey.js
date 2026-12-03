'use strict';

const riftSun={pos:[0,0,0],radius:2000,atmosphere:8000,lethalRadius:7000};
const riftPorts=[
 ['gate:Omega-7',42213,3623,50],['gate:Cambridge',-40927,-1070,-70],
 ['hole:Omega-5',-3731,42230,0],['hole:Cambridge',-37564,15860,-50,157],
 ['Sprague',-15863,6124,0],['Freeport 1',-17702,-15291,0,30],
 ['Rugen Station',23017,24157,0],['Douglas Station',-3232,29923,0]
];
const riftLanes=[
 {from:'gate:Cambridge',to:'Freeport 1',rings:[[-38548,-2278],[-32360,-6515],[-26171,-10752],[-19983,-14989]]},
 {from:'gate:Omega-7',to:'Rift Junction',rings:[[38280,461],[32456,-4264],[26631,-8989],[20806,-13714]]},
 {from:'Rift Junction',to:'Freeport 1',rings:[[15478,-15694],[7981,-15919],[485,-16144],[-7012,-16369],[-14509,-16594]]}
];
function placeRiftSurvey(){
 placeSurveyPorts(riftPorts);
 const planet=laneRoutePort('Sprague');planet.r=planet.scale=800;planet.texture='desert';
 planet.landingRing=[-16058,0,5177];planet.digBerth=true;
 add('beacon','Rift Junction',[18476,0,-15604],{laneJunction:true,r:9,scale:3});
}
function wickSite(){return p.riftSurvey?[-32093,0,5607]:[29600,-760,-26700]}
function wickIcePocket(){return p.riftSurvey?[-27473,14,6664]:[20900,-420,-32600]}
function placeWickCloud(){
 hazardZones.push({name:'Rift blue sun',kind:'stellar atmosphere',pos:riftSun.pos,r:riftSun.atmosphere,star:riftSun});
 const cloud=hazardZones.find(zone=>zone.name==='Wick Sound ice cloud'),angle=-65*Math.PI/180;
 Object.assign(cloud,{pos:[-38660,0,5199],r:26000,axes:[26000,6000,14000],cos:Math.cos(angle),sin:Math.sin(angle),
  color:'#3c4664',visibility:1400,pockets:[{pos:wickSite(),r:3000,edge:.2,visibility:3000}]});
}
