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
 // The old local field was centred on the origin, now the blue primary.
 // Move the same ore bodies together, preserving their IDs and geology.
 for(const e of world)if(e.kind==='rock'&&dist(e.pos,riftSun.pos)<riftSun.atmosphere)
  e.pos=V.add(e.pos,[10600,0,12300]);
 for(const [name,key] of [['Freeport 1','glass'],['Douglas Station','willow'],['Rugen Station','pale']]){
  const hub=laneRoutePort(name);
  if(hub)hub.riftPier=key;
 }
 const planet=laneRoutePort('Sprague');planet.r=planet.scale=800;planet.texture='desert';
 planet.landingRing=[-16058,0,5177];planet.digBerth=true;
 add('beacon','Rift Junction',[18476,0,-15604],{laneJunction:true,r:9,scale:3});
}
function placeGoldenHorizon(restore,arrival){
 if(p.system!=='Omega-3'||!p.riftSurvey)return;
 // Legacy pilots already in the field keep the surface, the camera
 // and any breaking pieces in the frame used by their recorder.
 if(!p.goldenHorizon&&!p.port&&!arrival&&(p.mission||restore&&p.loc))return;
 p.goldenHorizon=1;
 const site=laneRoutePort('Sprague');
 placeChartedPlanet(site,34000,.48,-.27);
 // Keep the blue primary's atmosphere clear and the dig on the lit side.
 site.pos[0]-=9700;
 sightLandingHorizon(site);
 // The collar was allocated with the survey to preserve entity IDs.
 // Its four visible quarters must match the collision and docking frame.
 for(const e of world)if(e.digQuarter!==undefined){
  e.collarAxis=site.orbitalChart.axis;positionDigCollar(e);
 }
}
function wickSite(){return p.riftSurvey?[-32093,0,5607]:[29600,-760,-26700]}
function wickIcePocket(){return p.riftSurvey?[-27473,14,6664]:[20900,-420,-32600]}
// Crevasse between the outer bank and the survey basin. Distances in
// metres along, across and above the surveyed track, then bounding radius.
// The approach from Golden Anchor meets the track at a shallow bend.
function wickSoundShelves(pocket,site){
 const out=V.unit(V.sub(site,pocket)),across=V.unit(V.cross([0,1,0],out));
 const inbound=V.unit(V.sub(pocket,[-16058,0,5177]));
 const rand=seeded('Wick Sound · blue shear');let serial=0;
 const at=(d,x,y)=>{
  const axis=d<0?inbound:out;
  return V.add(V.add(pocket,V.mul(axis,d)),V.add(V.mul(across,x),[0,y,0]));
 };
 const canPlace=(pos,r)=>dist(pos,site)>3000+r&&
  segmentGap(pocket,site,pos)>r+248&&segmentGap(at(-3700,0,0),pocket,pos)>r+248&&
  segmentGap(site,laneRoutePort('hole:Cambridge').pos,pos)>r+248&&
  !world.some(e=>(e.kind==='rock'||e.kind==='station')&&dist(pos,e.pos)<=e.r+r+45);
 function place(pos,r,slab){
  if(!canPlace(pos,r))return;
  add('rock','Wick Sound ice '+(serial+1),pos,{ice:true,fieldRock:true,wickFloe:true,
   wayfarerIce:slab?'shelf':'fragment',r,scale:r,model:serial%(slab?7:12),
   yaw:rand()*6.28,shelfPitch:(rand()-.5)*(slab?1.04:2.75),spin:(rand()-.5)*(slab?.003:.03),
   good:'Water',ore:slab?4:1});
  serial++;
 }
 for(const row of [
  [1370,-616,334,306],[1390,566,-127,256],[1415,45,443,189],[1041,953,305,263],
  [1115,-198,-482,212],[1017,-875,-313,216],[716,493,-63,233],[804,-522,321,260],
  [-310,551,21,251],[-470,-561,45,288],[-188,-36,614,321],
  [-1203,29,-524,253],[-1422,644,130,255],[-1383,-568,206,239],[-1820,-181,591,249],
  [-2108,780,-74,354],[-2439,-746,-182,273],[-2750,-106,685,299]
 ])place(at(...row),row[3],true);
 // Spalled fragments stay in families along the parent shear, with
 // independent fracture planes on both the collision hull and the GPU.
 for(let i=0;i<160;i++){
  const d=rand()*4300-2790,a=rand()*Math.PI*2,h=302+rand()**2*870;
  place(at(d,Math.cos(a)*h,Math.sin(a)*h),6+rand()**3*73,false);
 }
 // A pair of flaking ledges marks the last bend before the clear basin.
 // Small shards follow the seam on either side of the inbound bore.
 for(const side of [-1,1]){
  for(let j=0;j<34;j++){
   const x=side*(310+rand()*510),y=-.48*x+rand()*410-120;
   place(at(820+rand()*868,x,y),13+rand()**2*69,false);
  }
 }
}
function placeWickCloud(){
 hazardZones.push({name:'Rift blue sun',kind:'stellar atmosphere',pos:riftSun.pos,r:riftSun.atmosphere,star:riftSun});
 const cloud=hazardZones.find(zone=>zone.name==='Wick Sound ice cloud'),angle=-65*Math.PI/180;
 Object.assign(cloud,{pos:[-38660,0,5199],r:26000,axes:[26000,6000,14000],cos:Math.cos(angle),sin:Math.sin(angle),
  color:'#3c4664',visibility:1400,pockets:[{pos:wickSite(),r:3000,edge:.2,visibility:3000}]});
}
