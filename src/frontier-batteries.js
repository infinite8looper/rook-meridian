'use strict';

// Fixed weapon platforms of the frontier systems that had none in flight. Each
// group lists the surveyed fixes as [x, y, z, heading], the owner, the armour
// grade of its loadout and whether a platform carries one gun or a pair. Where
// a system keeps its generated port fixes, `anchor` pairs the game port with its
// surveyed fix and the whole group is carried by that one translation.
const batteryArmor={9:4.1084,13:7.698679,17:14.426456};
const frontierBatteries={
 'Bering':{chart:chartedOuterWrecks,anchor:[['Pacifica Base',[-21391,0,7246]]],groups:[
  {name:'Spindle watch',faction:'Unioners',armor:13,guns:2,fixes:[[-19705,0,8512],[-21372,0,4597]]}
 ]},
 'Omega-5':{chart:()=>true,anchor:[['Cadiz Base',[-7861,0,10585]],['Ronneburg Base',[11560,0,-4979]]],groups:[
  {name:'Silent Front west picket',faction:'Corsairs',armor:13,guns:2,fixes:[[1654,0,13695],[-1001,0,11669],[-2908,0,10107],[-4317,0,8151],[-5523,0,5803],
   [-6561,0,3609],[-6116,0,4735],[-6877,0,2643],[-5004,0,7048],[-3673,0,9270],[-2080,0,10922],[256,0,12733]]},
  {name:'Silent Front east picket',faction:'Red Hessians',armor:13,guns:2,fixes:[[7111,0,-1601],[5620,0,-3360],[3962,0,-5512],[8904,0,308],[10895,0,2786],
   [12545,0,4858],[13616,0,6001],[11712,0,3691],[9838,0,1381],[7904,0,-747],[6298,0,-2632],[4751,0,-4425],[3026,0,-6006]]}
 ]},
 'Omicron Alpha':{chart:()=>!!p.dawnBurialChart,groups:[
  {name:'Driftside watch',faction:'Outcasts',armor:17,guns:1,fixes:[[-29430,0,11120,45],[-28953,0,11733,0]]},
  {name:'Duskside watch',faction:'Outcasts',armor:17,guns:1,fixes:[[28604,0,2382,130],[28583,0,3126,-140]]}
 ]},
 'Omicron Gamma':{chart:()=>!!p.crownBurialChart,groups:[
  {name:'Lanternside watch',anchor:[['hole:Omicron Theta',[-3886,0,-29147]]],faction:'Corsairs',armor:17,guns:2,fixes:[[-4236,0,-28478,-40],[-3390,0,-28527,40]]},
  {name:'Ochre watch',anchor:[['hole:Omega-41',[-23445,0,8177]]],faction:'Corsairs',armor:17,guns:2,fixes:[[-22920,0,7846],[-22863,0,8481]]}
 ]}
};
// The platform hull is 1,600 points times the armour grade, on the combat scale
// the Rift-11 fragment watches established.
function batteryHull(armor){return 1600*batteryArmor[armor]/10}
function batteryShift(anchor){
 if(!anchor)return [0,0,0];
 const ports=anchor.map(([name])=>laneRoutePort(name));
 if(ports.some(port=>!port))return null;
 const mean=points=>V.mul(points.reduce((sum,q)=>V.add(sum,q),[0,0,0]),1/points.length);
 return V.sub(mean(ports.map(port=>port.pos)),mean(anchor.map(([,fix])=>fix)));
}
function frontierBatteryCensus(){
 return Object.fromEntries(Object.entries(frontierBatteries).map(([system,set])=>[system,set.groups.flatMap(g=>g.fixes.map(([x,y,z,yaw=0],i)=>({
  name:g.name+' '+(i+1),fix:[x,y,z],yaw,faction:g.faction,guns:g.guns,hull:batteryHull(g.armor),anchor:(g.anchor||set.anchor||[]).map(([name])=>name)})))]));
}
function placeFrontierBatteries(){
 const set=frontierBatteries[p.system];
 if(!set||p.mission?.source==='story'||!set.chart())return;
 const gun=reliefGunIndex(true);
 for(const g of set.groups){
  const shift=batteryShift(g.anchor||set.anchor);
  if(!shift)continue;
  const hull=batteryHull(g.armor);
  for(const [i,[x,y,z,yaw=0]] of g.fixes.entries()){
   const name=g.name+' '+(i+1),saved=p.shelfBatteries?.[name];
   if(saved?.down)continue;
   let pos=V.add([x,y,z],shift);
   // A fix the enlarged world would swallow is lifted along its radius to clear the surface.
   for(const body of world)if(body.kind==='planet'&&dist(body.pos,pos)<body.r+132)pos=V.add(body.pos,V.mul(V.unit(V.sub(pos,body.pos)),body.r+132));
   // A generated rock gives way to the surveyed platform.
   for(const e of world)if(e.kind==='rock'&&/^Asteroid \d+$/.test(e.name)&&dist(e.pos,pos)<e.r+32+35)e.dead=true;
   add('traffic',name,pos,{picket:g.guns,shelfBattery:true,yardBattery:true,structure:true,vesselClass:g.guns===1?'Armed rock watch':'Armed rock picket',
    model:0,scale:1,r:32,yaw:yaw*Math.PI/180,faction:g.faction,maxHealth:hull,health:hull,shield:0,gunIndex:gun,...saved});
  }
 }
 world=world.filter(e=>!e.dead);
}
function frontierBatteryNote(e){
 return e.picket===1?'One gun collar bolted to a boulder the size of a freight shed. The crew painted a number on the rock and kept the paint off the barrel.':
  'Two gun collars on one boulder, with a lamp between them. They tracked me in turns, never both at once.';
}
