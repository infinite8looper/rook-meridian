'use strict';

// Rebuilt, spherical colour fields based on the retail green/ice Gaia and
// ocean_bluclds materials. The sector light supplies their warm daylight.
const copperfieldSurfaceProfiles={
 Stuttgart:{
  id:'green-ice',kind:'terran',palette:[[24,46,78],[40,71,105],[63,91,124],[112,138,117],[69,103,62],[100,128,80],[146,154,133],[197,202,192]],
  stops:[0,.19,.32,.345,.39,.62,.84,1],polarIce:.71,iceVariation:.17,coast:.345,landIce:true
 },
 'Baden-Baden':{
  id:'blue-water',kind:'ocean',detail:'art/copperfield-ocean-ripples.webp',palette:[[66,152,165],[78,166,175],[94,174,180],[110,181,185],[130,191,193]],
  stops:[0,.24,.50,.77,1],polarIce:2,iceVariation:0,coast:1
 }
};
function copperfieldSurfaceProfile(body,system){
 if(system!=='Stuttgart'||!(body.orbitalChart||body.type==='planet'&&p?.copperfieldSurvey))return null;
 const profile=copperfieldSurfaceProfiles[body.name];
 return profile?.kind===body.texture?profile:null;
}

// Rh03_System_Light's DYNAMIC_DIRECTION curve is sampled at each receiving
// object. The direction and range remain in surveyed world metres.
const copperfieldLighting={
 ambient:[40/255,40/255,40/255],
 source:{color:[252/255,153/255,53/255],range:120000,get pos(){return copperfieldSun.pos}},
 sample(pos){return {ambient:this.ambient,rays:[sampleSectorLight(this.source,pos)]}}
};

// Low sun to starboard in the receiving quay panorama. The parked hull, its
// fitted equipment, moving craft and cast shadows all use the same local ray.
const emberRestApronLights={
 sample(){return {ambient:[.30,.33,.39],rays:[{axis:V.unit([.85,.13,1]),rgb:[.86,.49,.24]}]}}
};
