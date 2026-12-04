'use strict';

// Positions and headings of the 23 dead ships around the passage to Uncharted
// Dawn. Four of the airframes retain the sealed stores from their last flight.
const dawnBurialShips=[
 [27030,-6256,-15],[26565,-6936,-70],[26224,-7648,-125],[27712,-8230,105],
 [27899,-7065,25],[27774,-6418,40],[27247,-6741,-25],[27092,-7842,175],
 [26906,-8522,170],[26162,-8716,115],[26007,-7907,105],[26007,-6968,-75],
 [26565,-5997,135],[27619,-5867,30],[28519,-6126,45],[28891,-6579,60,'CERBERUS'],
 [28922,-7615,135,'GUARDIAN'],[28705,-8457,135,'Wyrm Type 2'],[27743,-9169,145],
 [27092,-8910,160],[26968,-8230,-175],[27774,-7874,105],[28023,-7195,45,'Wyrm Type 2']
];
function placeDawnGraveyard(restore,arrival){
 if(p.system!=='Omicron Alpha'||(p.slot!=='free'&&p.chapter<13))return;
 if(!p.dawnBurialChart&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 const hole=laneRoutePort('hole:Unknown Alpha');
 if(!hole)return;
 p.dawnBurialChart=1;hole.pos=[27360,0,-7431];
 const charted=p.localDiscoveries?.[locationKey(hole)];
 if(charted)charted.position=hole.pos.slice();
 const model=U.ships.find(h=>h.registry==='Sabre').model;
 dawnBurialShips.forEach(([x,z,heading,weapon],i)=>{
  const serial=i+1,name='Castaway fighter · '+String(serial).padStart(2,'0');
  const state=p.dawnStores?.[serial],empty=!weapon||state?.claimed===15;
  const wreck=add('wreck',name,[x,0,z],{model,scale:pilotHullScale,r:10,entry:p.system+'/'+name,
   burialSerial:serial,burialWeapon:weapon,salvaged:empty,yaw:heading*Math.PI/180});
  if(state?.open&&!empty)spawnDawnStores(wreck);
 });
}
function dawnManifest(wreck){
 if(!wreck.burialWeapon)return [];
 const gun=U.guns.find(g=>g.registry===wreck.burialWeapon);
 const transferred=wreck.burialWeapon==='CERBERUS'&&p.discovered?.['Omicron Alpha/Outcast wreck'];
 return [
  {name:gun.name,count:transferred?1:2,index:U.guns.indexOf(gun)},
  {name:'Serration homing dropper',count:1},
  {name:'Serration mines',count:5},
  {name:'Null Letter warheads',count:10}
 ];
}
function spawnDawnStores(wreck){
 const state=p.dawnStores[wreck.burialSerial],axes=V.basis(wreck.yaw);
 dawnManifest(wreck).forEach((lot,slot)=>{
  if(state.claimed&(1<<slot))return;
  const pos=mountToWorld([slot%2?8:-8,5,slot<2?-5:5],wreck.pos,axes,1);
  add('salvage',lot.name+' × '+lot.count,pos,{burialSerial:wreck.burialSerial,burialSlot:slot,
   burialGun:lot.index,r:2.3,scale:.75});
 });
}
function openDawnStores(wreck,point){
 if(!wreck.burialWeapon||p.dawnStores?.[wreck.burialSerial]?.open)return;
 (p.dawnStores??={})[wreck.burialSerial]={open:true,claimed:0};
 spawnDawnStores(wreck);burst(point,'#d9985e',10,18);
 notify('Freight clamps released · B to tractor');save();
}
function inspectDawnWreck(wreck){
 const state=p.dawnStores?.[wreck.burialSerial];
 if(!wreck.burialWeapon){notify('Cold frame · missing freight clamps and empty rails');return}
 if(state?.claimed===15){notify('The freight cradle is empty');return}
 notify(state?.open?'Open cradle · tractor the loose stores':'Sealed freight cradle · fire on the hull to release its stores',4500);
}
function collectDawnStore(pod){
 const state=p.dawnStores?.[pod.burialSerial],slot=pod.burialSlot,bit=1<<slot;
 if(!state?.open||state.claimed&bit||pod.dead)return;
 const wreck=world.find(e=>e.kind==='wreck'&&e.burialSerial===pod.burialSerial);
 if(!wreck)return;
 const lot=dawnManifest(wreck)[slot],spec=Hardware.mine.find(o=>o.id==='serration');
 if(slot===0){addEquipment(lot.index,lot.count);observeWare('gun',lot.index,'Burial flight salvage')}
 if(slot===1){
  const locker=p.hardwareOwned??={},owned=locker.mine??=[];
  if(owned.includes(spec.id)){
   const spares=p.hardwareSpares??={};spares[spec.id]=(spares[spec.id]||0)+1;
  }else owned.push(spec.id);
  observeHardware('mine',spec,'Burial flight salvage');
 }
 if(slot===2)addStoredRounds('mine',spec,lot.count);
 if(slot===3)p.nullRounds=(p.nullRounds||0)+lot.count;
 state.claimed|=bit;pod.dead=true;tractorEffect(pod);sound('tractor');flight.auto=null;
 if(state.claimed===15){wreck.salvaged=true;(p.discovered??={})[wreck.entry]=true}
 log('Recovered '+lot.count+' × '+lot.name+' · '+wreck.name);notify(lot.name+' × '+lot.count+' aboard');save();
}
function nullRoundTrade(sale){
 if(mode!=='station'||!OrdnanceMarkets.stock(p.system,p.port)?.size)return;
 if(sale){
  if(!(p.nullRounds>0))return;
  p.nullRounds--;p.credits+=4337;
 }else{
  if(pilotRank()<30||p.credits<7229)return;
  p.credits-=7229;p.nullRounds=(p.nullRounds||0)+1;
 }
 sound('select');save();refreshStation();
}
function nullRoundCounter(){
 if(!p.nullRounds&&pilotRank()<30)return '';
 const open=!!OrdnanceMarkets.stock(p.system,p.port)?.size;
 return '<div class="equiprow"><div><b>Null Letter warheads</b><div class="small">'+(p.nullRounds||0)+' aboard · experimental EMP ammunition</div></div><div class="actions">'+button('Buy one · 7,229 cr','nullround:buy','smallBtn','',!open||pilotRank()<30||p.credits<7229)+button('Sell one · 4,337 cr','nullround:sell','smallBtn','',!open||!p.nullRounds)+'</div></div>';
}

const burialHullCache=new WeakMap();
function dawnWreckHull(wreck){
 const hull=shipMesh(wreck.model),serial=wreck.burialSerial;
 let variants=burialHullCache.get(hull);
 if(!variants)burialHullCache.set(hull,variants=new Map());
 if(variants.has(serial))return variants.get(serial);
 const color=new Float32Array(hull.c.length),emission=new Float32Array(hull.e.length);
 const scar=(serial%7-3)*.42,breakLine=((serial*7)%17-8)*.24;
 for(let i=0;i<hull.p.length;i+=3){
  const x=hull.p[i],y=hull.p[i+1],z=hull.p[i+2];
  const scorch=Math.exp(-Math.abs(x-scar)*1.8-Math.abs(z-breakLine)*.65);
  const wear=.65+.09*Math.sin(z*2.8+serial)+.06*Math.cos(x*6.8-y*4.4);
  const grey=(hull.c[i]*.32+hull.c[i+1]*.52+hull.c[i+2]*.16)*wear;
  color[i]=grey*(1-.71*scorch)+.047;
  color[i+1]=grey*(1-.83*scorch)+.035;
  color[i+2]=grey*(1-.86*scorch)+.033;
 }
 const mesh={...hull,c:color,e:emission};
 variants.set(serial,mesh);return mesh;
}
function drawDawnLot(e,r,t){
 const slot=e.burialSlot,spec=Hardware.mine.find(o=>o.id==='serration');
 const build=slot===0?()=>Items.weapon(U.guns[e.burialGun]):slot===1?()=>Items.hardware(spec,'mine'):slot===2?()=>Items.mine(spec):()=>Items.projectile({name:'Null Letter',kind:'emp'});
 r.mesh('burial-lot-'+slot+'-'+(e.burialGun??''),build,e.pos,e.scale,V.basis(e.burialSerial+t*.085,.25));
 r.glow(V.add(e.pos,[0,e.scale,0]),'#9be9c7',.44+.13*Math.sin(t*2+slot));
}
