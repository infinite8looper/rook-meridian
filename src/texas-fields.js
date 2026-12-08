'use strict';

// Fixed debris is indexed in the Li04 system frame. The stencil displacements
// are fractions of a half-cube. The two Negra zones use the same field file.
const texasDebrisSlots=[
 ['small1',[.7,.2,-.2],[35,10,20]],['med1',[-.7,.3,.2],[0,20,190]],
 ['large2',[.2,.8,.3],[45,20,0]],['med2',[.4,-.8,-.2],[15,90,120]],
 ['large1',[-.2,-.1,-.6],[105,160,25]],['small2',[0,-.8,-.8],[35,110,60]],
 ['large3',[.6,.2,-.2],[35,10,20]],['large2',[.2,.1,.6],[45,160,0]]
];
// Reconstructed plate, truss and rib shapes within the eight original 3DB
// bounding boxes. Both the gun ray and each renderer use this fitted surface.
const texasDebrisShapes={
 small1:[2,[-11.93,-10.33,-.09],[11.93,10.33,27.20]],small2:[6,[-6.32,-9.05,-15.4],[6.32,9.77,15.4]],
 med1:[4,[-13.74,-26.87,-23.13],[24.4,26.68,16.42]],med2:[8,[-33.26,-25.94,-32.79],[33.34,25.7,23.57]],
 large1:[9,[-17.27,-39.22,-2.76],[25.88,39.22,16.31]],large2:[5,[-18.52,-19.90,-14.1],[27.77,42.08,26.29]],
 large3:[3,[-34.99,-44.06,-45.30],[52.68,72.77,55.05]],tiny:[2,[-1.29,-1.12,-.01],[1.29,1.12,3.41]]
};
const texasDebrisModels=new Map();
function texasDebrisModel(type){
 if(texasDebrisModels.has(type))return texasDebrisModels.get(type);
 const [seed,low,high]=texasDebrisShapes[type],base=Landmarks.alboradaScrap(seed),min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
 for(let i=0;i<base.p.length;i++){const k=i%3;min[k]=Math.min(min[k],base.p[i]);max[k]=Math.max(max[k],base.p[i])}
 const factor=low.map((v,k)=>(high[k]-v)/(max[k]-min[k])),points=new Float32Array(base.p.length),normals=new Float32Array(base.n.length);
 let radius=0;
 for(let i=0;i<points.length;i+=3){
  const n=V.unit(factor.map((f,k)=>base.n[i+k]/f));
  for(let k=0;k<3;k++){points[i+k]=low[k]+(base.p[i+k]-min[k])*factor[k];normals[i+k]=n[k]}
  radius=Math.max(radius,Math.hypot(points[i],points[i+1],points[i+2]));
 }
 for(let i=0;i<points.length;i++)points[i]/=radius;
 const model={radius,mesh:{...base,p:points,n:normals}};
 texasDebrisModels.set(type,model);return model;
}
const texasNegraField={axes:[18000,18000,28000],cells:[400,1300,.1],slots:[6,1,3,4,7,5],mobile:[30,150,25,3],difficulty:1,cloud:true};
const texasDebrisFields=[
 {field:'North Dallas debris field',zone:'Zone_Li04_North_Dallas_debris_field',pos:[-2405,0,-53463],axes:[20000,10000,30000],
  cells:[400,1700,.8],slots:[0,3,4],mobile:[15,150,5,3],difficulty:4,
  cuts:[[-2111,-48396,500,true],[-4199,-65106,500],[7862,-33617,600],[-10362,-38027,600],[-16968,-50766,600]]},
 {field:'South Dallas debris field',zone:'Zone_Li04_South_Dallas_debris_field',pos:[-503,0,59980],axes:[20000,10000,30000],
  cells:[400,1400,.6],slots:[0,1,4,5],mobile:[10,150,10,3],difficulty:4,cuts:[[-2935,71793,500],[8079,81622,600]]},
 {field:'East Dallas debris field',zone:'Zone_Li04_East_Dallas_debris_field',pos:[14981,0,22573],axes:[8000,3000,8000],
  cells:[500,2000,.7],slots:[0,1,2,3,4,5],mobile:[10,150,8,2],difficulty:3},
 {field:'West Dallas debris field',zone:'Zone_Li04_West_Dallas_debris_field',pos:[-41013,0,-4138],axes:[15000,10000,18000],
  cells:[350,1500,.7],slots:[0,1,3,4],mobile:[12,150,15,3],difficulty:2,cuts:[[-44207,-13064,500]]},
 {...texasNegraField,field:'Pequeña Negra debris',zone:'Zone_Li04_Pequena_Negra_debris',pos:[-44367,0,-54535]},
 {...texasNegraField,field:'Grande Negra debris',zone:'Zone_Li04_Grande_Negra_debris',pos:[-45048,0,48426]}
];
function chartedTexasFields(){return chartedTexasWorlds()&&!!p.texasFieldSurvey}
frontierMining.Texas={chart:chartedTexasFields,fields:texasDebrisFields.map(f=>({...f,rock:'scrap',good:'Scrap Metal',yield:[1,1],duringStory:true}))};
function placeTexasFields(restore,arrival){
 if(!p.texasFieldSurvey&&(!texasCivilianFlight()||restore&&p.loc&&!p.port&&!arrival))return;
 p.texasFieldSurvey=1;
 if(texasCivilianFlight()&&(!restore||arrival||p.port)){p.texasHunterSurvey=1;p.texasHudsonSurvey=1;p.texasBeringSurvey=1;p.texasLaneRaidSurvey=1;p.texasXenoFieldSurvey=1;p.texasAldrinSurvey=1;p.texasXenoAssaultSurvey=1}
 world=world.filter(e=>e.kind!=='rock'||!/^Asteroid \d+$/.test(e.name));
}
function placeNegraClouds(){
 for(const f of texasDebrisFields.filter(f=>f.cloud)){
  const name=f.field.replace(' debris',''),bounds={name,pos:f.pos,axes:[20000,20000,30000],r:30000,cos:1,sin:0};
  const banks=asterCloudBanks({...bounds,bitRadius:10000,movingFraction:.75},bounds);
  hazardZones.push({...bounds,kind:'nebula',color:'#1e1e1e',visibility:1000,cloudScatter:true,pockets:[],banks,opticalOnly:true},
   {...bounds,kind:'radiation',dose:1.2},{...bounds,kind:'sensor interference',loss:.5,hiddenChart:true});
 }
}
function texasDebrisClear(f,pos,moving=false){
 return !f.cuts?.some(([x,z,r,clearMoving])=>(!moving||clearMoving)&&Math.hypot(pos[0]-x,pos[1],pos[2]-z)<r);
}
// The client reads placement_radius, places the sphere 0.7 radii ahead of
// the camera, and recycles its slots beyond 1.05 times the squared radius.
function updateTexasDrift(dt,detail){
 const cam=chaseCam(0),center=V.add(cam.eye,V.mul(cam.basis[2],105)),site=liveMining.find(f=>insideMining(f,center));
 const prior=flight.miningDrift;
 if(prior&&prior.site!==site){for(const e of prior.pieces)if(e)e.dead=true;delete flight.miningDrift}
 if(!site)return;
 const group=flight.miningDrift??={site,pieces:[],serial:0};
 const [fullCount,radius,speed,spin]=site.mobile,count=Math.round(fullCount*(.5+.5*detail)),allowSpawn=!transit?.lane&&texasDebrisClear(site,center,true);
 for(const e of group.pieces.splice(count))if(e)e.dead=true;
 for(let i=0;i<count;i++){
  let e=group.pieces[i];
  if(e){
   e.pos=V.add(e.pos,V.mul(e.vel,dt));e.turn+=e.turnRate*dt;
   e.riftAxes=cameraBasis([...V.mul(e.turnAxis,Math.sin(e.turn/2)),Math.cos(e.turn/2)]);
   if(dist(e.pos,center)**2<=1.05*radius**2)continue;
   e.dead=true;group.pieces[i]=null;
  }
  if(!allowSpawn)continue;
  const rand=seeded(site.zone+'/'+center.map(n=>Math.floor(n/radius)).join('/')+'/'+i+'/'+(++group.serial));
  const y=2*rand()-1,angle=rand()*2*Math.PI,h=Math.sqrt(1-y*y);
  const pos=V.add(center,V.mul([h*Math.cos(angle),y,h*Math.sin(angle)],radius));
  const vel=[0,0,0].map(()=>{const v=2*rand()-1;return v*Math.abs(v)*speed}),omega=[0,0,0].map(()=>(2*rand()-1)*spin);
  const r=texasDebrisModel('tiny').radius;
  group.pieces[i]=add('rock','Drifting scrap',pos,{texasScrap:'tiny',texasDrifter:true,fieldRock:true,scale:r,r,
   hp:0,good:'Scrap Metal',vel,turn:0,turnRate:V.len(omega),turnAxis:V.unit(omega),riftAxes:V.basis()});
 }
}
function updateTexasDebris(dt){
 const at=flight.pos,detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1);
 updateTexasDrift(dt,detail);
 const key=detail+':'+at.map(v=>Math.floor(v/100)).join('/');
 if(flight.miningCellKey===key)return;
 flight.miningCellKey=key;
 const active=new Set();
 for(const f of liveMining){
  const [size,fill,empty]=f.cells,reach=fill*(.65+.35*detail);if(dist(at,f.pos)>f.r+reach)continue;
  const origin=at.map(n=>Math.floor(n/size)),depth=Math.ceil(reach/size);
  for(let x=-depth;x<=depth;x++)for(let y=-depth;y<=depth;y++)for(let z=-depth;z<=depth;z++){
   const center=[origin[0]+x,origin[1]+y,origin[2]+z].map(n=>(n+.5)*size);
   if(dist(at,center)>reach||!insideMining(f,center)||!texasDebrisClear(f,center))continue;
   const id=f.zone+'/'+center.join('/');active.add(id);
   if(flight.miningCells.has(id))continue;
   const cube=rift41Cube(center,empty);if(!cube)continue;
   for(const slot of f.slots){
    const [type,offset,rotation]=texasDebrisSlots[slot],pos=mountToWorld(offset,center,cube.basis,size/2),r=texasDebrisModel(type).radius;
    const basis=riftRockBasis(rotation).map(v=>worldWeaponAxis(v,cube.basis));
    add('rock',f.field+' wreckage',pos,{fieldRock:true,texasScrap:type,miningCell:id,riftAxes:basis,hp:Infinity,ore:0,r,scale:r});
   }
  }
 }
 if(flight.miningCells.size)world=world.filter(e=>!e.miningCell||active.has(e.miningCell));
 flight.miningCells=active;
}
function texasScrapYield(){
 const eye=chaseCam(0).eye,site=liveMining.find(f=>insideMining(f,eye));
 return site&&Math.random()<1/site.difficulty?1:0;
}
