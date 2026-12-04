'use strict';

const frontierSurveys={
 'Tau-37':[
  {name:'Pearl Diver',hull:'Hammerhead',pos:[363,74,-26430],angles:[40,30,20],gun:'DARK BLOSSOM',legacy:'Abandoned fighter',
   field:'Glasswake',center:[713,0,-18863],axes:[20000,10000,10000],fog:1800,reach:1600,empty:.4,pattern:'ice',ore:'Water'},
  {name:'Long Winter',hull:'Clydesdale',pos:[3004,500,19360],angles:[20,40,-30],gun:'Heavy Starbeam',
   field:'Ferrybank',center:[-1789,0,17393],axes:[20000,10000,10000],fog:1400,reach:1200,empty:.5,pattern:'metal',ore:'Niobium'}
 ],
 'Omicron Theta':[
  {name:'Gannet Survey',hull:'Clydesdale',pos:[29282,0,-5170],angles:[-30,45,40],gun:'Heavy Starbeam',freight:20,
   field:'Sedge Sound',center:[23914,0,-3152],axes:[10000,10000,20000],angle:5,fog:1000,reach:1400,empty:.2,pattern:'amber',ore:'Alien Organisms',dose:1.2},
  {name:'Red Ledger',hull:'Hammerhead',pos:[6066,0,22469],angles:[45,-30,30],gun:"THOR'S HAMMER",legacy:'Abandoned prototype',
   field:'Reedmarsh',center:[8237,0,19985],axes:[10000,10000,10000],angle:30,fog:1400,reach:1400,empty:.2,pattern:'green',ore:'Artifacts',dose:.84}
 ]
};
function chartedOuterWrecks(){return !!p.outerWreckSurveys?.[p.system]}
function placeOuterWrecks(restore,arrival){
 const surveys=frontierSurveys[p.system];
 if(!surveys||(p.slot!=='free'&&p.chapter<13))return;
 if(!chartedOuterWrecks()&&restore&&p.loc&&!p.port&&!arrival)return;
 (p.outerWreckSurveys??={})[p.system]=true;
 for(const [index,site] of surveys.entries()){
  const model=U.ships.find(h=>h.registry===site.hull).model;
  const [pitch,yaw,roll]=site.angles.map(n=>n*Math.PI/180);
  const wreck=addBurialShip(site.name,site.pos.slice(),model,index+1,site.gun,{outerWreck:true,pitch,yaw,roll});
  if(site.legacy){
   const oldKey=locationKey({entry:p.system+'/'+site.legacy});
   if(p.localDiscoveries?.[oldKey]){
    const known=p.localDiscoveries[oldKey];
    p.localDiscoveries[locationKey(wreck)]={...known,name:site.name,position:wreck.pos.slice()};
    delete p.localDiscoveries[oldKey];
   }
   const oldNote=JSON.stringify(['wreck',[p.system,site.legacy]]);
   if(p.notebook?.[oldNote]){
    observeContact(wreck,p.notebook[oldNote].source||'Survey log');delete p.notebook[oldNote];
   }
  }
 }
}
function outerWreckManifest(wreck,gunLot){
 const site=frontierSurveys[p.system][wreck.burialSerial-1];
 if(site.legacy){
  const prior=p.discovered?.[p.system+'/'+site.legacy];
  return [gunLot(site.gun,prior?1:2),gunLot('Gunslinger Mk I Turret',1),{name:'Null Letter warheads',count:10,kind:'warheads'}];
 }
 const lots=[gunLot(site.gun,2),gunLot('Flashpoint Turret',2)];
 if(site.freight)lots.push({name:'Artifacts',count:site.freight,kind:'freight'});
 return lots;
}
function placeOuterWreckFields(){
 for(const site of frontierSurveys[p.system]){
  const angle=(site.angle||0)*Math.PI/180;
  const bounds={name:site.field,pos:site.center,axes:site.axes,r:Math.max(...site.axes),cos:Math.cos(angle),sin:Math.sin(angle)};
  const field={...bounds,axes:site.axes.map(n=>n-2000)};
  hazardZones.push({...bounds,kind:'nebula',color:site.dose?'#28503c':'#aac8ff',visibility:site.fog,cloudScatter:true,pockets:[],surveyField:field,site});
  if(site.dose)hazardZones.push({...bounds,kind:'radiation',dose:site.dose});
 }
 world=world.filter(e=>!e.outerRockCell);flight.outerRockCell=null;flight.outerRockCells=new Set();
}
// Relative positions come from the four retail asteroid cube stencils. A cell
// keeps its own orientation, wear and cleared stones across approaches.
const outerRockOffsets=[[.6,.2,-.2],[.2,.8,.3],[.4,-.7,-.2],[-.3,-.3,.8],[-.2,-.1,-.6],[-.7,.4,-.4],[-.6,-.8,.7],[.8,.5,.5]];
const outerRockSizes={ice:[[1,40],[2,80],[3,40],[5,80]],metal:[[0,10],[1,60],[2,60],[3,30],[4,60],[5,60]],
 amber:[[0,90],[1,60],[2,200],[3,30],[4,60],[6,10]],green:[[0,90],[1,60],[2,200],[3,30],[4,90],[6,30],[7,10]]};
function updateOuterWreckFields(){
 const grid=flight.pos.map(n=>Math.floor(n/400)),key=grid.join('/');
 if(flight.outerRockCell===key)return;
 flight.outerRockCell=key;
 const active=new Set(),previous=flight.outerRockCells||new Set();
 const solids=world.filter(e=>['planet','station','gate','hole','wreck','lane'].includes(e.kind));
 for(const zone of hazardZones){
  if(!zone.surveyField||dist(flight.pos,zone.pos)>zone.r+zone.site.reach)continue;
  const site=zone.site,depth=Math.ceil(site.reach/400);
  for(let dx=-depth;dx<=depth;dx++)for(let dy=-depth;dy<=depth;dy++)for(let dz=-depth;dz<=depth;dz++){
   const cell=[grid[0]+dx,grid[1]+dy,grid[2]+dz],center=cell.map(n=>(n+.5)*400);
   if(dist(center,flight.pos)>site.reach||!zoneDepth(zone.surveyField,center))continue;
   const id=site.field+'/'+cell.join('/');active.add(id);
   if(previous.has(id))continue;
   const rand=seeded(id);if(rand()<site.empty)continue;
   const turn=Math.floor(rand()*4)*Math.PI/2,cos=Math.cos(turn),sin=Math.sin(turn);
   for(const [index,diameter] of outerRockSizes[site.pattern]){
    const [x,y,z]=outerRockOffsets[index],pos=V.add(center,[(cos*x-sin*z)*200,y*200,(sin*x+cos*z)*200]);
    const stone=id+'/'+index,r=diameter/2,model=Math.floor(rand()*24),yaw=rand()*6.28,pitch=rand()*6.28,roll=rand()*6.28;
    if(p.spireMined?.[stone]||solids.some(e=>dist(e.pos,pos)<e.r+r+65))continue;
    add('rock',site.field+(site.pattern==='ice'?' ice crystal':' fragment'),pos,{outerRockCell:id,spireStone:stone,fieldRock:true,
     r,scale:r,model,yaw,shelfPitch:pitch,roll,spin:0,ore:1,good:site.ore,ice:site.pattern==='ice',organicStone:!!site.dose});
   }
  }
 }
 if(previous.size)world=world.filter(e=>!e.outerRockCell||active.has(e.outerRockCell));
 flight.outerRockCells=active;
}
