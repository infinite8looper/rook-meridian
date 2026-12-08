'use strict';

// The Ku05 chart is translated once, keeping Sapporo at its existing berth.
const kayoStones=[
 [[.6,.1,-.2],[35,10,20]],[[.3,.4,-.2],[10,10,60]],[[-.2,-.2,.2],[35,10,20]]
].map(([offset,angles])=>({offset,axes:riftRockBasis(angles)}));
const kayoAsteroids=[
 {name:'Southern Kayo rubble',pos:[-25873,0,-29959],r:8000},
 {name:'Western Kayo rubble',pos:[-33608,0,-13810],r:7000}
].map(field=>({...field,rockName:'Kayo rock',sizes:[10,10,10],stones:kayoStones,fill:1300}));
// Both HpWeapon seats survive on the central component. Transform the stock
// longitudinal station onto the rebuilt Dragon and seat each shoe on its keel.
const kayoGunSeats=new WeakMap();
function kayoGunSocket(mesh,slot){
 if(!kayoGunSeats.has(mesh))kayoGunSeats.set(mesh,[]);
 const seats=kayoGunSeats.get(mesh);if(seats[slot])return seats[slot];
 const {lo,hi}=contactTree(mesh),scale=(hi[2]-lo[2])/(6.6858+8.2877);
 const x=-(slot?1.01603:-1.01040)*scale,z=hi[2]-(6.6858-3.47225)*scale;
 const start=[x,lo[1]-1,z],hit=meshContact(mesh,start,[0,1,0]);
 const surface=[x,start[1]+hit.distance,z],normal=hit.normal;
 const up=V.mul(normal,-1),right=V.unit(V.cross(up,[0,0,1]));
 const seat=gunShoeSeat(mesh,{surface,normal,basis:[right,up,V.cross(right,up)]},-1);
 seats[slot]={...seat,ventral:true};
 return seats[slot];
}
function hokkaidoCloud(name,center,clearings){
 const bounds={name,pos:nativeWreckPoint('Hokkaido',center),r:20000,axes:[20000,15000,20000],cos:1,sin:0};
 const pockets=clearings.map(([x,z,r,visibility])=>({pos:nativeWreckPoint('Hokkaido',[x,0,z]),r,visibility,edge:.2}));
 hazardZones.push({...bounds,kind:'nebula',color:'#3c3778',visibility:2000,pockets,cloudScatter:true,opticalOnly:true},
  {...bounds,kind:'sensor interference',loss:.6,hiddenChart:true});
}
function placeHokkaidoClouds(){
 hokkaidoCloud('Kayo Cloud',[-26388,0,-21455],[[-13451,-25476,2000,9000],[-19193,-20299,2500,9000],[-13352,-19803,2000,9000],[-23125,-13880,2500,3000]]);
 if(p.unyoSurvey)hokkaidoCloud('Unyo Cloud',[21216,0,-23478],[[19856,-25503,3000,9000],[10189,-27152,2500,9000]]);
}
registerNativeWrecks('Hokkaido',{offset:[-894,50,-22732],solarAttitude:true,individualFittings:true,
 wreckFuseDamage:retailGunDamage(10).damage,legacyPort:'Hokkaido I',orientStations:true,ports:[
 ['Sapporo Station',720,23352,0],['Ainu Depot',-27182,18326,0],['Battleship Suwa',-4603,-24841,90],
 ['Chugoku Gate Construction Site',-1903,-30550,165],['gate:New Tokyo',886,32192,0],
 ['hole:Kyushu',-26109,28242,-50],['hole:Chugoku',-24349,-18592,180],['hole:Tohoku',15014,-25445,135]],
 gunSockets:{Dragon:kayoGunSocket},fixedFields:kayoAsteroids,place(restore,arrival){if(!restore||!p.loc||p.port||arrival)p.unyoSurvey=1;placeWinterGasRigs(restore,arrival)},rockFields:{chart:chartedOuterWrecks,anchor:['Sapporo Station',[720,0,23352]],
 fields:kayoAsteroids.map((f,i)=>({zone:'Ku05_Kayo_asteroid_'+(i+1),field:f.name,pos:f.pos,radius:f.r,
  rock:'ore',mobile:[10,100,15,3]}))}},[
 {name:'Kayo Flight One',hull:'Dragon',strippedWings:true,strippedFins:true,pos:[-26057,-1000,-24647],angles:[60,-15,0],gun:'Disinfector 1',
  rumor:'“Three Navy hulls lie in the Kayo Cloud. The lowest one is a kilometre below the traffic plane.”',
  note:'The Navy transponder still answers. The port and starboard weapons are bolted to the underside of the fuselage.'},
 {name:'Kayo Flight Two',hull:'Dragon',strippedWings:true,strippedFins:true,pos:[-25946,500,-23492],angles:[10,40,20],gun:'Sunfury 2',
  rumor:'“Look above the plane between the other two Navy returns. That was the high ship.”',
  note:'Sunfury serials on both gun mounts. The break at each wing root exposes the inside of the spar.'},
 {name:'Kayo Flight Three',hull:'Dragon',strippedWings:true,strippedFins:true,pos:[-27437,-200,-22548],angles:[100,40,30],gun:'Scrambler 2',
  rumor:'“The westernmost Navy ship is two hundred metres below the plane. Her transponder comes through before the hull does.”',
  note:'Both Scramblers are still in their mounts. The fuselage has rolled past vertical.'},
 {name:'Thomas Morrel',needs:'unyoSurvey',hull:'Four-pod Transport',scale:1,transport:unyoTransport,fixedTurrets:3,podPaint:'#385c80',
  pos:[27758,0,-12278],angles:[15,-20,0],pods:[2,3,4,1],cargo:['Gate/Lane Parts',10],
  rumor:'“The Universal transport bound for the Chugoku gate works was lost on the far side of Unyo Cloud, southeast of the Tohoku fold.”',
  note:'The Thomas Morrel was hauling lane parts for the Chugoku gate works when Blood Dragons attacked. The ship’s manifest identifies four blue containers. The two side engines and the control tower are missing.'}
]);
