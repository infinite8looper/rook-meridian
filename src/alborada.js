'use strict';

const alboradaSite=[-7511,0,26130];
const alboradaDebris={name:'Alborada debris',pos:[-7259,0,25722],axes:[1500,1000,3000],r:3000,
 cos:Math.cos(70*Math.PI/180),sin:Math.sin(70*Math.PI/180)};
function placeAlborada(){
 if(p.system!=='Omicron Alpha'||!p.dawnBurialChart)return;
 const rad=Math.PI/180;
 const wreck=add('wreck','Alborada',alboradaSite.slice(),{entry:p.system+'/Alborada',alborada:true,scale:1,r:540,
  pitch:-12*rad,yaw:40*rad,roll:50*rad,vesselClass:'Colony sleeper ship'});
 const offsets=[[.7,.2,-.2],[-.7,.3,.2],[-.2,-.1,-.6]],sizes=[7,20,43];
 for(let x=-8;x<=8;x++)for(let y=-3;y<=3;y++)for(let z=-8;z<=8;z++){
  const center=V.add(alboradaDebris.pos,[x*400,y*400,z*400]);
  if(!zoneDepth(alboradaDebris,center))continue;
  const key='Alborada/'+[x,y,z].join('/'),rand=seeded(key);
  if(rand()<.8)continue;
  for(const [i,offset] of offsets.entries()){
   const pos=V.add(center,V.mul(offset,200)),r=sizes[i],stone=key+'/'+i;
   const model=3*Math.floor(rand()*10)+i,yaw=rand()*Math.PI*2,roll=rand()*Math.PI*2;
   if(p.spireMined?.[stone]||dist(pos,wreck.pos)<wreck.r+45+r)continue;
   add('rock','Alborada hull fragment',pos,{colonyPlate:true,fieldRock:true,spireStone:stone,model,r,scale:r,yaw,roll,
    shelfPitch:yaw*.8,spin:0,ore:1,good:'Scrap Metal'});
  }
 }
}
function inAlboradaField(pos){return p?.system==='Omicron Alpha'&&p.dawnBurialChart&&zoneDepth(alboradaDebris,pos)>0}
function inspectAlborada(wreck){
 const offset=V.sub(flight.pos,wreck.pos),axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
 const [x,y,z]=axes.map(axis=>V.dot(offset,axis));
 // The register is beside the lowest berth deck, beyond the drive bell.
 const inside=z>=-255&&z<=155&&Math.abs(x)<89&&Math.abs(y)<58&&Math.hypot(x/96,y/69)<.92;
 rememberLocation(wreck);observeContact(wreck,'Colony ship survey');
 if(inside&&!p.alboradaRegister){
  p.alboradaRegister=true;log('Alborada · recovered the numbers from the berth deck');
  notify('Berth register copied to Rook’s notebook.',5000);
 }else notify(inside?'The berth register is in your notebook.':'Drive bell open astern · survey the berth deck inside',5000);
 save();
}

function updateAlboradaDrift(dt){
 if(!inAlboradaField(flight.pos)||dist(flight.pos,alboradaSite)<545){delete flight.alboradaDrift;return}
 flight.alboradaDrift=driftingFragments(flight.alboradaDrift,dt,'Alborada scraps',10,150,5,2);
}
function drawAlboradaDrift(r){
 for(const p of flight.alboradaDrift||[])r.mesh('alborada-scrap-'+p.model,()=>Landmarks.alboradaScrap(p.model),p.pos,p.size,V.basis(p.yaw,0,p.roll),0);
}

// The rocky colony world keeps its surveyed ring in the traffic plane. Grow
// the four outer globes toward open sky so the fold and debris passages stay
// flyable. Their diameters retain the proportions in the original infocards.
const dawnSun={pos:[0,0,0],radius:2000,atmosphere:7000,lethalRadius:6000,color:'#96de8c'};
const dawnAnchorage=[-12470,480,22380];
function chartedDawnWorlds(){return p.system==='Omicron Alpha'&&!!p.dawnWorldSurvey}
const dawnWorlds=[
 {name:'Mauve Loom',texture:'amethyst',fix:[3937,0,21508],offset:[0,86600,0],radius:73300,pole:[.26,-.47],
  note:'The Alborada watch could tell the time from the pale oval under the violet bands. I looked for it twice. By the second pass it had run ahead of me.'},
 {name:'Pumice Cairn',texture:'crater',fix:[11308,0,24626],offset:[42200,-3000,50500],radius:32000,pole:[-.14,.21],
  note:'An old impact basin almost touches a younger one. Its bright rim ends at the younger rim like a road washed out overnight. No wind here to cover the join.'},
 {name:'Low Orchard',texture:'terran',fix:[26776,0,-19121],offset:[80000,6500,-74000],radius:82500,pole:[.66,.19],
  note:'Three patches of open water between the clouds. I wondered which would have looked most like home to someone standing watch on the sleeper.'},
 {name:'Kilnwake',texture:'volcanic',fix:[-10676,0,17565],offset:[-56300,-1700,47900],radius:33300,pole:[-.42,-.31],
  note:'The first Castaway charts call that red seam a bay. From the dark side you can see its light reach up the walls. The charts were drawn from very far away.'}
];
function placeDawnWorlds(restore,arrival){
 if(!p.dawnBurialChart||p.system!=='Omicron Alpha')return;
 if(!p.dawnWorldSurvey&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.dawnWorldSurvey=1;
 const home=laneRoutePort('Malta');
 const anchorage=laneRoutePort('Alborada Anchorage');
 const shift=V.sub(dawnAnchorage,anchorage.pos);anchorage.pos=dawnAnchorage.slice();
 for(const e of world){
  if(e.kind==='traffic'&&e.home){e.pos=V.add(e.pos,shift);e.home=V.add(e.home,shift)}
  if(e.kind==='rock')e.pos=V.add(e.pos,shift);
 }
 home.pos=[-12261,0,12181];home.r=home.scale=2000;home.landingRing=[-13794,0,10658];home.texture='desert';
 placeSurveyPorts([['hole:Tau-37',-29680,11767,-45],['hole:Omicron Beta',29231,2769,90],['hole:Omicron Theta',29920,10442,65]]);
 for(const hole of world.filter(e=>e.kind==='hole')){
  const record=p.localDiscoveries?.[locationKey(hole)];if(record)record.position=hole.pos.slice();
 }
 for(const [i,w] of dawnWorlds.entries()){
  add('planet',w.name,V.add(w.fix,w.offset),{uninhabited:true,texture:w.texture,
   r:w.radius,scale:w.radius,spin:i*.84,polarBasis:V.basis(0,...w.pole)});
 }
}
