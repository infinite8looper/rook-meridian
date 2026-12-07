'use strict';

// Ew06.ini measures physical bodies and atmosphere ranges. Stararch.ini
// describes the bigger optical glows separately. Only the red primary has a
// damage zone. The outer star has a blue-white centre inside a green halo.
const gammaStars={
 primary:{name:'Twin Beacon primary',texture:'redStar',pos:[0,0,0],radius:1000,atmosphere:8000,
  lethalCenter:[154,0,162],lethalRadius:7000,damage:10000,photosphere:true,color:'#ff501d',
  note:'The red star lies between the worlds. I read a hull warning on its inner approach.'},
 companion:{name:'Twin Beacon companion',texture:'blueStar',pos:[145000,0,-130000],radius:2000,atmosphere:8000,
  note:'From the far side of the system I could separate the blue-white disk from its green halo. The dock lights were nearly two hundred kilometres away.'}
};
const gammaHalo='art/worlds/generated/ew06/companion-glow';
worldMaps.set(gammaHalo,{identity:'Ew06 companion halo',kind:'greenHalo',weather:false,width:512,height:512});
function chartedGammaStars(){return p.system==='Unknown Gamma'&&!!p.gammaStarSurvey}
function placeGammaStars(restore,arrival){
 if(p.system!=='Unknown Gamma'||!p.twinWorldSurvey)return;
 if(!p.gammaStarSurvey&&(p.mission||p.slot!=='free'&&p.chapter<13||restore&&p.loc&&!p.port&&!arrival))return;
 p.gammaStarSurvey=1;
 // The previous local traffic and generated rocks were centred on the new star.
 // Keep the small populated area on the safe side of the inbound hole.
 const offset=[3000,3000,17000];
 for(const e of world){
  if(!['traffic','rock','wreck'].includes(e.kind)||V.len(e.pos)>=gammaStars.primary.atmosphere)continue;
  e.pos=V.add(e.pos,offset);if(e.home)e.home=V.add(e.home,offset);
  const known=p.localDiscoveries?.[locationKey(e)];if(known)known.position=e.pos.slice();
 }
 if(!arrival&&!(restore&&p.loc?.pos))flight.pos=V.add(laneRoutePort('hole:Omicron Gamma').pos,[0,0,400]);
 for(const [key,star] of Object.entries(gammaStars)){
  add('planet',star.name,star.pos.slice(),{gammaStar:key,r:star.radius,scale:star.radius,
   texture:star.texture,vesselClass:key==='primary'?'Red star':'Blue-white star',uninhabited:true,avoidRadius:star.atmosphere,
   surveyRange:star.atmosphere+1350});
 }
}
function gammaPhotosphere(key){
 return stellarPhotosphere(gammaStars[key],'Unknown Gamma',key==='primary'?[1,.40,.12]:[.80,.88,1]);
}
function drawGammaStar(r,key,pos,radius){
 if(key==='companion'){
  // The render radius of 6,000 m and the glow scale of ten are independent
  // of the 2,000 m collision radius. Draw the full angular extent on approach.
  r.card(gammaHalo,pos,120000,0,1,1,true);
 }
 r.mesh('Twin Beacon '+key,()=>gammaPhotosphere(key),pos,radius,V.basis(),28);
}

// engine_light resolves a dynamic directional light at the receiving object's
// position. igraph maps distance/range onto its full five-interval FLOAT graph.
const dynamicDirectionGraph=[1,.96,.84,.64,.36,0];
function sampleSectorLight(source,pos){
 const toward=V.sub(source.pos,pos),length=V.len(toward);
 let intensity=0;
 if(length<source.range){
  if(source.point)intensity=1; // Hiran's constant, linear and quadratic attenuation coefficients are 1, 0, 0.
  else{
   const x=5*length/source.range,i=Math.min(4,Math.floor(x));
   intensity=dynamicDirectionGraph[i]+(x-i)*(dynamicDirectionGraph[i+1]-dynamicDirectionGraph[i]);
  }
 }
 return {axis:length?V.mul(toward,1/length):[0,0,0],rgb:V.mul(source.color,intensity)};
}
const gammaLighting={
 ambient:[20/255,60/255,60/255],
 sources:[
  {pos:gammaStars.primary.pos,color:[1,50/255,0],range:100000},
  {pos:gammaStars.companion.pos,color:[0,174/255,50/255],range:260000}
 ],
 sample(pos){
  const rays=this.sources.map(source=>sampleSectorLight(source,pos));
  return {rays,ambient:this.ambient};
 }
};
