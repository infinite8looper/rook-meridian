'use strict';

// Bw07_Gikka_dust_field.ini has one 10 m stencil rock, no exclusions, and no
// LootableZone. The small loose rocks use the separate 3 m body.
const gikkaField={name:'Gikka dust field',kind:'asteroid field',pos:veil19Point([22742,0,22494]),
 axes:[10000,2000,8000],cos:Math.sqrt(.75),sin:-.5,r:10000};
function inGikkaField(pos){
 const [x,y,z]=V.sub(pos,gikkaField.pos);
 return ((gikkaField.cos*x-.5*z)/10000)**2+(y/2000)**2+((.5*x+gikkaField.cos*z)/8000)**2<1;
}
function chartedGikka(){return p.system==='Sigma-19'&&!!p.gikkaFieldSurvey}
function placeGikka(){
 hazardZones.push(gikkaField);
 world=world.filter(e=>!e.gikkaRock);
 flight.gikkaCells=new Map();flight.gikkaDrift=[];flight.gikkaSerial=0;delete flight.gikkaCell;
 const saved=p.gikkaLoose;if(!saved||!Array.isArray(saved.slots))return;
 flight.gikkaSerial=Number.isSafeInteger(saved.serial)?saved.serial:0;
 for(const [i,row] of saved.slots.slice(0,30).entries()){
  if(!row||!Number.isInteger(row.model)||row.model<0||row.model>7||
   ![row.pos,row.vel,row.turnAxis].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||
   !Number.isFinite(row.turn)||!Number.isFinite(row.turnRate))continue;
  const basis=cameraBasis([...V.mul(row.turnAxis,Math.sin(row.turn/2)),Math.cos(row.turn/2)]);
  flight.gikkaDrift[i]=addGikkaRock(row.pos.slice(),row.model,true,basis,{
   vel:row.vel.slice(),turnAxis:row.turnAxis.slice(),turnRate:row.turnRate,turn:row.turn});
 }
}
function saveGikkaDrift(){
 if(!chartedGikka()||p.port||mode!=='flight'||!flight.gikkaDrift?.some(e=>e&&!e.dead)){
  delete p.gikkaLoose;return;
 }
 p.gikkaLoose={serial:flight.gikkaSerial,slots:flight.gikkaDrift.map(e=>e&&!e.dead?
  {model:e.model,pos:e.pos.slice(),vel:e.vel.slice(),turn:e.turn,turnRate:e.turnRate,turnAxis:e.turnAxis.slice()}:null)};
}
// Fit the game's own fractured rock shapes to the two measured VMesh envelopes.
const gikkaExtents=[
 [[-4.1713,-4.7806,-4.8585],[4.4749,3.6814,5.1713]],
 [[-1.2005,-1.0659,-1.7168],[1.3316,1.5034,1.3673]]
];
const gikkaMeshes=new Map();
function gikkaSurface(type,variant){
 const key=8*type+variant;if(gikkaMeshes.has(key))return gikkaMeshes.get(key);
 const base=Models.rock(11+key),lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n);
 for(let i=0;i<base.p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],base.p[i]);hi[k]=Math.max(hi[k],base.p[i])}
 const [start,end]=gikkaExtents[type],scale=start.map((v,k)=>(end[k]-v)/(hi[k]-lo[k]));
 const points=new Float32Array(base.p.length),normals=new Float32Array(base.n.length);
 let radius=0;
 for(let i=0;i<points.length;i+=3){
  const normal=V.unit(scale.map((f,k)=>base.n[i+k]/f));
  for(let k=0;k<3;k++){points[i+k]=start[k]+scale[k]*(base.p[i+k]-lo[k]);normals[i+k]=normal[k]}
  radius=Math.max(radius,Math.hypot(points[i],points[i+1],points[i+2]));
 }
 for(let i=0;i<points.length;i++)points[i]/=radius;
 const result={radius,mesh:{...base,p:points,n:normals}};gikkaMeshes.set(key,result);return result;
}
const gikkaCubeSeat=riftRockBasis([90,45,45]);
function addGikkaRock(pos,model,moving,basis,extra={}){
 const type=Number(moving),radius=gikkaSurface(type,model).radius;
 return add('rock',moving?'Drifting Gikka stone':'Gikka field rock',pos,{gikkaRock:true,gikkaType:type,model,
  scale:radius,r:radius,riftAxes:basis,fieldRock:true,ore:0,hp:moving?0:Infinity,...extra});
}
function updateGikkaCells(eye,reach){
 const offset=nativeWreckCharts['Sigma-19'].offset,at=V.sub(eye,offset);
 const key=reach+'/'+at.map(v=>Math.floor(v/100)).join('/');
 if(key===flight.gikkaCell)return;
 flight.gikkaCell=key;
 const cells=flight.gikkaCells,active=new Set();
 if(dist(eye,gikkaField.pos)<gikkaField.r+reach){
  const origin=at.map(n=>Math.floor(n/400)),depth=Math.ceil(reach/400);
  for(let x=-depth;x<=depth;x++)for(let y=-depth;y<=depth;y++)for(let z=-depth;z<=depth;z++){
   const local=[origin[0]+x,origin[1]+y,origin[2]+z].map(v=>(v+.5)*400);if(dist(at,local)>reach)continue;
   const center=V.add(offset,local);if(!inGikkaField(center))continue;
   const id=local.join('/');active.add(id);if(cells.has(id))continue;
   const cube=rift41Cube(local,.5);if(!cube){cells.set(id,null);continue}
   const pos=mountToWorld([.6,.2,-.2],center,cube.basis,200);
   const axes=gikkaCubeSeat.map(axis=>worldWeaponAxis(axis,cube.basis));
   cells.set(id,addGikkaRock(pos,hash(id)%8,false,axes,{gikkaCube:local}));
  }
 }
 for(const [id,rock] of cells)if(!active.has(id)){if(rock)rock.dead=true;cells.delete(id)}
}
function updateGikka(dt){
 if(dist(flight.pos,gikkaField.pos)>gikkaField.r+2500&&!flight.gikkaCells.size&&!flight.gikkaDrift.length)return;
 const camera=chaseCam(0),eye=camera.eye;
 const detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1);
 updateGikkaCells(eye,1650*(.65+.35*detail));
 const center=V.add(eye,V.mul(camera.basis[2],210)),spawn=!transit?.lane&&inGikkaField(center);
 const pieces=flight.gikkaDrift,count=Math.round(30*(.5+.5*detail));
 for(const e of pieces.splice(count))if(e)e.dead=true;
 for(let i=0;i<count;i++){
  let e=pieces[i];
  if(e&&!e.dead){
   e.pos=V.add(e.pos,V.mul(e.vel,dt));e.turn+=e.turnRate*dt;
   e.riftAxes=cameraBasis([...V.mul(e.turnAxis,Math.sin(e.turn/2)),Math.cos(e.turn/2)]);
   if(dist(e.pos,center)**2<=1.05*300**2)continue;
   e.dead=true;
  }
  if(!spawn){if(e)delete pieces[i];continue}
  const rand=seeded('Gikka drift/'+center.map(v=>Math.floor(v/300)).join('/')+'/'+i+'/'+(++flight.gikkaSerial));
  const y=2*rand()-1,a=2*Math.PI*rand(),h=Math.sqrt(1-y*y);
  const pos=V.add(center,[300*h*Math.cos(a),300*y,300*h*Math.sin(a)]);
  const velocity=[0,0,0].map(()=>{const v=2*rand()-1;return 20*v*Math.abs(v)}),spin=[0,0,0].map(()=>(2*rand()-1)*8);
  pieces[i]=addGikkaRock(pos,Math.floor(8*rand()),true,V.basis(),{vel:velocity,turn:0,turnRate:V.len(spin),turnAxis:V.unit(spin)});
 }
 if(!spawn&&!pieces.some(Boolean))pieces.length=0;
}
function drawGikkaRock(e,r){
 r.mesh('gikka-'+e.gikkaType+'-'+e.model,()=>gikkaSurface(e.gikkaType,e.model).mesh,e.pos,e.scale,e.riftAxes,3,'#ffe0a6');
}
// The belt lies two kilometres inside the rotated ellipsoid's equator.
// The native band builder splits its 56 spokes across six texture sections.
function makeGikkaBand(){
 const count=2*Math.round(18000*Math.PI/2000),basis=riftRockBasis([0,30,0]);
 const spokes=Array.from({length:count},(_,i)=>{
  const a=i*2*Math.PI/count,x=Math.cos(a),z=Math.sin(a);
  return {pos:mountToWorld([8000*x,0,6000*z],gikkaField.pos,basis,1),normal:worldWeaponAxis([x/8000,0,z/6000],basis)};
 });
 return {key:'gikka',spokes,sections:Array.from({length:6},(_,i)=>[Math.floor(i*count/6),Math.floor((i+1)*count/6)]),
  height:2000,fadeSq:[1,1.35,15,17].map(n=>(2000*n)**2),ambient:1,tint:[1,1,1],
  skyAmbient:[100/255,50/255,50/255],skyLight:[1,200/255,0],lightAxis:V.unit(V.sub(veil19Point([0,0,0]),gikkaField.pos))};
}
// The native triangle spans Pos − Size to Pos + Size across its base.
const gikkaCardWidths=[20,60];
const gikkaBands=[makeGikkaBand()],gikkaRegions=[{...gikkaField,worldContains:inGikkaField,fill:1650}];
function drawGikkaField(r,camera,t){
 const range=dist(camera.eye,gikkaField.pos);
 if(range>gikkaField.r+34000)return;
 drawRift5Bands(r,camera,gikkaBands);
 if(range>gikkaField.r+3000){r.gikkaCards?.clear();return}
 const detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1);
 const start=500*(.75+.25*detail*detail),tan=Math.tan(35*Math.PI/180),radius=start*tan/(1-tan);
 const settings={regions:gikkaRegions,count:Math.round(1000*(.25+.75*detail)),widths:gikkaCardWidths,radius,offset:start+radius,fillScale:.65+.35*detail,fade:.2};
 const atlas=Art.image(riftFragmentAtlas);
 if(atlas)visitRiftCards(r.gikkaCards??=new Map(),camera,settings,(card,alpha)=>{
  const proj=r.project(card.pos),pad=card.width/proj.z;
  if(proj.z<=0||Math.abs(proj.x-.5)>.5+pad/r.lens[0]||Math.abs(proj.y-.5)>.5+pad/r.lens[1])return;
  const light=V.sub(veil19Point([0,0,0]),card.pos),angle=Math.atan2(V.dot(light,camera.basis[1]),V.dot(light,camera.basis[0]));
  const sprite={card:true,img:atlas,path:riftFragmentAtlas,riftTile:card.tile,pos:card.pos,proj,width:card.width,angle,flip:card.flip,intensity:alpha};
  if(r.gl)(r.riftBatch??=[]).push(sprite);else r.faces.push(sprite);
 });
 if(!inGikkaField(camera.eye))return;
 const wrap=v=>v-240*Math.floor((v+120)/240);
 for(let i=0;i<100;i++){
  const [x,y,z,phase]=passageIceDust[i],eye=camera.eye;
  const d=[wrap(x-eye[0]),wrap(y-eye[1]),wrap(z-eye[2])],gap=V.len(d);
  if(gap>=120||gap<2)continue;
  const light=(1-smoothStep(gap/120))*(.21+.06*Math.cos(phase+t*.2));
  r.glow(V.add(eye,d),[light,light*.85,light*.62],.23);
 }
}
