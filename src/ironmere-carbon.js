'use strict';

const ironmereIce={id:'carbon',name:'Pale Harbor carbon ice',kind:'asteroid field',pos:[-25432,0,-61275],r:25000,
 axes:[25000,15000,25000],cos:1,sin:0,mineableGood:'Hydrocarbons',fill:1450,empty:.4,slots:14,difficulty:2,cards:400,widths:[40,130]};
const ironmereIceVoids=[
 {pos:[-10783,0,-61875],r:1000},{pos:[-20983,30,-51638],r:1000},
 {pos:[-15394,0,-45980],half:[400,400,7500],angle:Math.PI/4},
 {pos:[-12073,0,-43184],half:[750,750,26455/2],angle:46*Math.PI/180,cylinder:true}
];
function insideIronmereClearing(v,pos,margin=0){
  if(v.r)return dist(pos,v.pos)<v.r+margin;
  const [x,y,z]=V.sub(pos,v.pos),s=Math.sin(v.angle),c=Math.cos(v.angle),across=c*x-s*z;
  if(Math.abs(s*x+c*z)>=v.half[2]+margin)return false;
  return v.cylinder?Math.hypot(across,y)<v.half[0]+margin:Math.abs(across)<v.half[0]+margin&&Math.abs(y)<v.half[1]+margin;
}
function ironmereIceClear(pos,margin=0){return ironmereIceVoids.some(v=>insideIronmereClearing(v,pos,margin))}
function inIronmereIce(pos){return insideMining(ironmereIce,pos)&&!ironmereIceClear(pos)}
function chartedIronmereCarbon(){return p.system==='Manchester'&&!!p.ironmereCarbonSurvey&&independentExtractionPilot()}
const ironmereIceStencil=[
 [90,[.6,.2,-.2],[35,10,20]],[10,[.2,-.2,-.5],[45,20,0]],[30,[.4,-.7,-.2],[15,90,120]],
 [30,[-.3,-.3,.8],[85,0,185]],[60,[0,-.1,.2],[105,160,25]],[60,[-.7,.4,-.4],[75,30,70]]
].map(([size,offset,angles])=>({size,offset,basis:riftRockBasis(angles)}));
// Local dimensions measured on the four fixed carbon bodies and the separate loose ice chip.
const ironmereIceBounds={
 10:[[-1.592,-1.993,-3.395],[2.532,2.098,2.012]],30:[[-9.615,-8.034,-12.730],[7.802,8.495,17.610]],
 60:[[-38.324,-16.727,-12.812],[22.448,16.914,23.876]],90:[[-33.489,-28.631,-20.543],[33.597,30.976,23.673]],
 chip:[[-1.201,-1.066,-1.717],[1.332,1.503,1.367]]
};
const ironmereIceMeshes=new Map();
function ironmereIceSurface(size,model,far=false,water=false){
 const key=(water?'Verdant Harbor ice/':'Pale Harbor carbon/')+size+'/'+model+'/'+Number(far);
 if(ironmereIceMeshes.has(key))return ironmereIceMeshes.get(key);
 const [lo,hi]=(water?verdantIceBounds:ironmereIceBounds)[size],r=Math.hypot(...lo.map((v,k)=>Math.max(-v,hi[k]))),
  phase=model*.93+String(size).length*.76,n=far?10:32,lat=far?5:18;
 // Slanted fracture faces cross the charcoal bedding; pale ice reappears in the cross-sections.
 function sample(a,b){
  const x=Math.cos(b)*Math.cos(a),y=Math.sin(b),z=Math.cos(b)*Math.sin(a);
  const planes=Math.max(Math.abs(.57*x+.77*y+.30*z),Math.abs(.76*x-.12*y+.61*z),Math.abs(-.47*x+.71*y+.52*z));
  const rough=1+.095*Math.sin(3.2*x+6.1*z+phase)*Math.cos(3*y-phase)+.036*Math.cos(9*z+5*y-phase);
  const radius=rough/(.67+.33*planes);
  if(water)return [radius*x+.16*y,radius*y+.10*Math.cos(2.8*x+phase)*z,radius*z-.17*x*x];
  return [radius*x+.15*y*z,radius*y+.14*x,radius*z+.13*x*y];
 }
 const rows=[],mins=[Infinity,Infinity,Infinity],maxs=mins.map(()=>-Infinity);
 for(let j=0;j<=lat;j++){
  const row=[];rows.push(row);
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,b=Math.PI*(j/lat-.5),v=sample(a,b);
   for(let k=0;k<3;k++){mins[k]=Math.min(mins[k],v[k]);maxs[k]=Math.max(maxs[k],v[k])}
   row.push({a,b,v});
  }
 }
 const scale=lo.map((v,k)=>(hi[k]-v)/(maxs[k]-mins[k])),mesh={p:[],n:[],c:[],e:[]};
 for(const row of rows)for(const q of row){
  const {a,b,v}=q,[x,y,z]=v;
  const tangent=V.sub(sample(a+.001,b),sample(a-.001,b)),up=V.sub(sample(a,b+.001),sample(a,b-.001));
  q.n=Math.abs(b)>1.56?[0,Math.sign(b),0]:V.unit(V.cross(up,tangent).map((v,k)=>v/scale[k]));
  q.p=v.map((v,k)=>(lo[k]+(v-mins[k])*scale[k])/r);
  const strata=3.5*y+1.1*x+.43*Math.sin(3.1*z+phase),layer=.5+.5*Math.sin(6.1*strata+phase);
  const frost=clamp((.58*x+.37*z+.29*Math.sin(3.8*y+phase)+.22*layer+.50)*.92,0,1);
  const coal=smoothStep(clamp((Math.cos(5.3*strata+phase)-.33)*2.6,0,1));
  const light=(.20+.63*frost+.13*layer)*(1-.68*coal),vein=(1-Math.min(1,Math.abs(Math.sin(8.4*strata+phase))*4))*.15;
  q.color=water?verdantWaterPigment(x,y,z,phase):[light*.82+vein,light*.98+vein,light*1.04+vein];
 }
 function vertex(v){mesh.p.push(...v.p);mesh.n.push(...v.n);mesh.c.push(...v.color);mesh.e.push(0)}
 for(let j=0;j<lat;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,a=rows[j][i],b=rows[j+1][i],c=rows[j+1][k],d=rows[j][k];
  if(j<lat-1){vertex(a);vertex(b);vertex(c)}if(j>0){vertex(a);vertex(c);vertex(d)}
 }
 const form={mesh,r,key};ironmereIceMeshes.set(key,form);return form;
}
function addIronmereIce(pos,size,model,axes,extra,field=ironmereIce){
 const water=field!==ironmereIce,form=ironmereIceSurface(size,model,true,water);
 const name=water?(size==='chip'?'Drifting water ice':'Verdant Harbor ice slab'):(size==='chip'?'Drifting carbon ice':'Pale Harbor carbon slab');
 return add('rock',name,pos,{ironCarbon:size,iceDeposit:field,model,
  fieldRock:true,riftAxes:axes,r:form.r,scale:form.r,good:field.mineableGood,ore:0,hp:size==='chip'?0:Infinity,...extra});
}
function placeIronmereIce(){
 for(const f of ironmereIceFields())hazardZones.push({...f,miningField:{excluded:f.clear}});
 flight.ironCells=new Map();flight.ironDrift=[];delete flight.ironCellKey;
 const saved=p.ironmereIceDrift;
 flight.ironRegion=ironmereIceFields().find(f=>f.id===saved?.field)||ironmereIce;
 flight.ironIceSerial=Number.isSafeInteger(saved?.serial)?saved.serial:0;
 for(const [i,row] of (Array.isArray(saved?.slots)?saved.slots.slice(0,flight.ironRegion.slots):[]).entries()){
  if(!row||!Number.isInteger(row.model)||row.model<0||row.model>=8||![0,1].includes(row.ore)||
   ![row.pos,row.vel,row.turnAxis].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||
   !Number.isFinite(row.turnRate)||!Number.isFinite(row.turn))continue;
  flight.ironDrift[i]=addIronmereIce(row.pos.slice(),'chip',row.model,plasmaChipBasis(row),{
   vel:row.vel.slice(),turnAxis:row.turnAxis.slice(),turnRate:row.turnRate,turn:row.turn,ore:row.ore},flight.ironRegion);
 }
 if(p.loc?.pos)updateIronmereCells(p.loc.pos);
}
function saveIronmereIce(){
 if(!chartedIronmereCarbon()||p.port||mode!=='flight'||!flight.ironDrift){delete p.ironmereIceDrift;return}
 p.ironmereIceDrift={field:flight.ironRegion.id,serial:flight.ironIceSerial,slots:flight.ironDrift.map(e=>e&&!e.dead?
  {model:e.model,pos:e.pos.slice(),vel:e.vel.slice(),turn:e.turn,turnRate:e.turnRate,turnAxis:e.turnAxis.slice(),ore:e.ore}:null)};
}
function updateIronmereCells(eye){
 const field=nearIronmereDeposit(eye),water=field!==ironmereIce;
 if(field!==flight.ironRegion){
  for(const rocks of flight.ironCells.values())for(const e of rocks)e.dead=true;
  for(const e of flight.ironDrift)if(e)e.dead=true;
  flight.ironCells.clear();flight.ironDrift=[];flight.ironRegion=field;delete flight.ironCellKey;
 }
 const key=eye.map(v=>Math.floor(v/70)).join('/');if(key===flight.ironCellKey)return;
 flight.ironCellKey=key;
 const origin=eye.map(v=>Math.floor(v/400)),cells=flight.ironCells,keep=new Set();
 if(dist(eye,field.pos)<field.r+field.fill)
 for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)for(let z=-4;z<=4;z++){
  const center=[origin[0]+x,origin[1]+y,origin[2]+z].map(i=>(i+.5)*400);
  if(dist(center,eye)>field.fill||!insideMining(field,center)||field.clear(center))continue;
  const id=center.join('/');keep.add(id);if(cells.has(id))continue;
  const cube=rift41Cube(center,field.empty),pieces=[];cells.set(id,pieces);if(!cube)continue;
  for(const [slot,row] of field.stencil.entries()){
   const pos=mountToWorld(row.offset,center,cube.basis,200),model=hash(id+'/'+slot)%8;
   if(field.clear(pos,ironmereIceSurface(row.size,model,true,water).r))continue;
   const axes=row.basis.map(v=>worldWeaponAxis(v,cube.basis));
   pieces.push(addIronmereIce(pos,row.size,model,axes,{ironCube:center},field));
  }
 }
 for(const [id,pieces] of cells)if(!keep.has(id)){for(const e of pieces)e.dead=true;cells.delete(id)}
}
function updateIronmereIce(dt){
 if(!flight.ironCells.size&&!flight.ironDrift.length&&ironmereIceFields().every(f=>dist(flight.pos,f.pos)>f.r+1600))return;
 const camera=chaseCam(0);updateIronmereCells(flight.pos);const field=flight.ironRegion;
 // The client derives the forward camera offset as 0.7 * radius, even where the file says 90.
 const center=V.add(camera.eye,V.mul(camera.basis[2],105)),spawn=!transit?.lane&&insideMining(field,center)&&!field.clear(center);
 for(let i=0;i<field.slots;i++){
  let e=flight.ironDrift[i];
  if(e&&!e.dead){
   e.pos=V.add(e.pos,V.mul(e.vel,dt));e.turn+=e.turnRate*dt;e.riftAxes=plasmaChipBasis(e);
   if(dist(e.pos,center)**2<=1.05*150**2&&!field.clear(e.pos,e.r))continue;e.dead=true;
  }
  if(!spawn){delete flight.ironDrift[i];continue}
  const rand=seeded((field===ironmereIce?'Pale Harbor drift/':field.name+'/')+(++flight.ironIceSerial)),y=2*rand()-1,a=2*Math.PI*rand(),h=Math.sqrt(1-y*y);
  const pos=V.add(center,[150*h*Math.cos(a),150*y,150*h*Math.sin(a)]);
  if(!insideMining(field,pos)||field.clear(pos,3)){delete flight.ironDrift[i];continue}
  const vel=[0,0,0].map(()=>{const n=2*rand()-1;return 15*n*Math.abs(n)}),spin=[0,0,0].map(()=>(2*rand()-1)*3);
  flight.ironDrift[i]=addIronmereIce(pos,'chip',Math.floor(8*rand()),V.basis(),{vel,turn:0,turnAxis:V.unit(spin),turnRate:V.len(spin),ore:rand()<1/field.difficulty?1:0},field);
 }
 if(!spawn&&!flight.ironDrift.some(Boolean))flight.ironDrift.length=0;
}
const ironmereFieldSun={pos:[-31,0,-48],range:100000,color:[210/255,210/255,210/255]};
function ironmereRockLight(r,camera,field=ironmereIce){
 if(r.ironLightCamera!==camera||r.ironLightField!==field){
  const point=V.sub(camera.eye,V.mul(camera.basis[2],100));
  // Field material multiplies the system ambient after the ice's local boost.
  const ambient=field.ambient;
  r.ironLightCamera=camera;r.ironLightField=field;r.ironRockLight={ambient:r.gl?ambient.map(n=>n**2.2):ambient,rays:[sampleSectorLight(field.sun,point)]};
 }
 return r.ironRockLight;
}
function drawIronmereIce(e,r,camera){
 const proj=r.project(e.pos),pad=e.r;
 if(proj.z< -pad||proj.z>pad&&(Math.abs(proj.x-.5)>.52+pad/proj.z/r.lens[0]||Math.abs(proj.y-.5)>.52+pad/proj.z/r.lens[1]))return;
 const far=dist(camera.eye,e.pos)>Math.max(34,e.r*(r.gl?9:5)),form=ironmereIceSurface(e.ironCarbon,e.model,far,e.iceDeposit!==ironmereIce);
 const opacity=e.ironCube?clamp((e.iceDeposit.fill-V.dot(V.sub(e.ironCube,camera.eye),camera.basis[2]))/200,0,1):plasmaRockOpacity(e,camera);
 if(opacity<=0)return;
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),1-opacity);
 r.mesh(form.key,form.mesh,e.pos,e.scale,e.riftAxes,{mode:10,opacity,lights:ironmereRockLight(r,camera,e.iceDeposit)},'#ffffff','art/orbital-ice.webp');
 if(r.gl&&opacity<1)r.gl.uniform1f(r.loc(r.geo,'meshDissolve'),0);
}
const ironmereBands=[{...rift5Band(ironmereIce.pos,25000,4000,2000,6,[1,1.35,15,17],[1,1,1],1),
 key:'Pale Harbor belt',lightAxis:V.unit(V.sub([-31,0,-48],ironmereIce.pos)),skyAmbient:[35/255,30/255,40/255],skyLight:[1,1,1]}];
const ironmereCardRegions=[{...ironmereIce,worldContains:pos=>{
 // Only Exclusion_003 in this field explicitly excludes the billboard layer.
 const cut=ironmereIceVoids[2],[x,y,z]=V.sub(pos,cut.pos),c=Math.SQRT1_2;
 return insideMining(ironmereIce,pos)&&!(Math.abs((x-z)*c)<400&&Math.abs(y)<400&&Math.abs((x+z)*c)<7500);
}}];
function drawIronmereIceSky(r,camera,time){
 const fields=ironmereIceFields(),bands=fields.filter(f=>dist(camera.eye,f.pos)<=f.r+17*f.band.height).map(f=>f.band);
 if(chartedNewgate()){if(dist(camera.eye,newgateField.pos)<27000)bands.push(newgateBand);drawNewgateCards(r,camera)}
 if(bands.length)drawRift5Bands(r,camera,bands);
 const field=nearIronmereDeposit(camera.eye),range=dist(camera.eye,field.pos);
 if(range>field.r+9000){r.ironmereCards?.clear();return}
 const detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1),settings=riftDebrisQuality(prefs.quality,{ice:true});
 const path=field.atlas,atlas=Art.image(path);
 if(r.ironCardRegion!==field){r.ironCardRegion=field;r.ironmereCards=new Map()}
 if(atlas)visitRiftCards(r.ironmereCards??=new Map(),camera,{...settings,regions:[field.cardRegion],
  count:Math.round(field.cards*(.25+.75*detail)),widths:field.widths},(card,alpha)=>{
  const proj=r.project(card.pos),pad=card.width/proj.z;
  if(proj.z<=0||Math.abs(proj.x-.5)>.5+pad/r.lens[0]||Math.abs(proj.y-.5)>.5+pad/r.lens[1])return;
  const light=field.band.lightAxis,angle=Math.atan2(V.dot(light,camera.basis[1]),V.dot(light,camera.basis[0]));
  const sprite={card:true,img:atlas,path,riftTile:card.tile,pos:card.pos,proj,width:card.width,angle,flip:card.flip,intensity:alpha};
  if(r.gl)(r.riftBatch??=[]).push(sprite);else r.faces.push(sprite);
 });
 if(!insideMining(field,camera.eye)||field.clear(camera.eye))return;
 const wrap=v=>v-240*Math.floor((v+120)/240);
 for(let i=0;i<50;i++){
  const [x,y,z,phase]=passageIceDust[i],eye=camera.eye,d=[wrap(x-eye[0]),wrap(y-eye[1]),wrap(z-eye[2])],length=V.len(d);
  if(length>=120||length<2)continue;
  const l=(1-smoothStep(length/120))*(.24+.05*Math.cos(phase+time*.25));r.glow(V.add(eye,d),[l*.82,l*.91,l],.24);
 }
}

Object.assign(ironmereIce,{atlas:'art/ironmere-carbon.webp',clear:ironmereIceClear,stencil:ironmereIceStencil,voids:ironmereIceVoids,band:ironmereBands[0],cardRegion:ironmereCardRegions[0],sun:ironmereFieldSun,
 ambient:[(35+70)*90,(30+50)*50,(40+70)*90].map(c=>c/(255*255))});
