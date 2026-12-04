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
