'use strict';

// Br02/Newgate. The field and the prison are in the original system frame.
const newgatePocket={pos:[3562,0,30681],r:1500};
const newgatePass={pos:[4934,0,28526],half:[500,500,1500],angle:-Math.PI/6};
const newgateField={name:'Golden Harbor perimeter',pos:[3681,0,30803],r:4000,fill:1000,grid:275,empty:0,
 spikeRadius:60.21,trigger:150,flashOffset:100,blast:{...retailGunDamage(40000),radius:200,warheadEnergy:0},
 turns:[[8,40,90,158],[5,45,100,135],[355,45,78,145]],sizes:[0,0,0,0,0,0],
 stones:[
  [[-.9,0,.05],[110,0,10]],[[.75,.1,0],[0,45,20]],[[.05,-.75,-.1],[50,35,40]],
  [[0,.85,.1],[150,15,12]],[[.1,0,-.85],[40,0,50]],[[-.1,.05,.9],[30,15,60]]
 ].map(([offset,angles])=>({offset,axes:riftRockBasis(angles)})),
 contains:pos=>dist(pos,newgateField.pos)<4000&&!insideIronmereClearing(newgatePocket,pos)&&!insideIronmereClearing(newgatePass,pos)
};
function chartedNewgate(){return p.system==='Manchester'&&p.newgateFieldSurvey&&independentExtractionPilot()}
const newgateAxis=[.5,0,-Math.sqrt(.75)];
const newgatePostSeats=[[5268,0,27071],[6032,0,27582]];
// Br02_small_wplatform_1/2 use the same physical seats as the corporate
// platform. The installed Mark II cases, ammunition and armor are different.
const newgateCannon={...companyLaser,name:'Custody platform cannon Mk II',color:'#004080',hitPoints:12312,
 spear:{length:75,head:5,width:7.5,core:6,tip:'#004080',outer:'#004080',center:'#ffffff',tail:'#002d64'},...retailGunDamage(158)};
const newgateSeeker={...companyMissile,name:'Custody platform seeker Mk II',hitPoints:548,...retailGunDamage(306)};
const newgateMounts=companyMounts.map(m=>({...m,spec:m.launcher?newgateSeeker:newgateCannon}));
function placeNewgatePolice(){
 if(!p.newgatePostSurvey)return;
 for(const [i,pos] of newgatePostSeats.entries()){
  const name='Golden Harbor police post '+(i+1),saved=p.newgatePolice?.[name];
  if(!saved?.down)add('traffic',name,pos.slice(),{newgatePost:name,faction:'Bretonia Police',...companyPlatformFit(i,saved,true)});
 }
}
const newgateOuter=V.add(newgatePass.pos,V.mul(newgateAxis,2400));
const newgateInner=V.add(newgatePass.pos,V.mul(newgateAxis,-1560));
function newgateAlong(pos){return V.dot(V.sub(pos,newgatePass.pos),newgateAxis)}
function newgateOnCourse(pos){
 const delta=V.sub(pos,newgatePass.pos),along=V.dot(delta,newgateAxis);
 return Math.hypot(delta[0]-along*newgateAxis[0],delta[1],delta[2]-along*newgateAxis[2])<205;
}
// The charted channel is narrower than a straight centre-to-centre approach.
// Reach the outer mouth around the limb, then follow its centreline in either direction.
function newgateCourse(from,goal){
 const inbound=insideIronmereClearing(newgatePocket,goal),outbound=insideIronmereClearing(newgatePocket,from);
 const fromGap=dist(from,newgateField.pos),goalGap=dist(goal,newgateField.pos);
 if(inbound){
  if(outbound||newgateAlong(from)<-1420&&newgateOnCourse(from))return null;
  if(newgateOnCourse(from)&&newgateAlong(from)<2460)return newgateInner;
 }else if(outbound||newgateOnCourse(from)&&fromGap<4750){
  if(goalGap<4000)return null;
  return outbound&&!newgateOnCourse(from)?newgateInner:newgateOuter;
 }else if(goalGap<4000||fromGap<4000)return null;
 const next=inbound?newgateOuter:goal,delta=V.sub(next,from),len=V.len(delta);
 const hit=raySphere(from,V.unit(delta),newgateField.pos,4460);
 if(hit!=null&&hit<len&&V.dot(delta,V.sub(newgateField.pos,from))>0){
  return tangentFlightPoint(newgateField.pos,4460,from,V.unit(delta),90,true);
 }
 return inbound?newgateOuter:null;
}
const newgateBerths={
 A:[-167.95,-5.23,-247.51,-310.10],B:[-211.86,73.27,-561.99,-662.28],
 C:[-211.86,-76.05,-561.99,-662.28],D:[-4.51,358.84,-354.64,-454.93]
};
function newgateSlot(craft){
 const mooring=(craft===flight?ship():craft)?.mooring;
 if(mooring!=='medium')return mooring==='large'?'D':'A';
 if(craft?.npcPort?.newgateSlot)return craft.npcPort.newgateSlot;
 const preferred=craft?.harborBay%2===1?'C':'B';
 if(!craft?.cedarHaul||craft.npcPort)return preferred;
 const prison=laneRoutePort('BPA Newgate');
 if(!prison)return preferred;
 const occupied=slot=>(p.port===prison.name||flight.sequence?.port?.id===prison.id)&&newgateSlot(flight)===slot||
  world.some(e=>e!==craft&&!e.dead&&e.npcPort?.port===prison.id&&e.npcPort.newgateSlot===slot);
 const other=preferred==='B'?'C':'B';
 return occupied(preferred)&&!occupied(other)?other:preferred;
}
function newgateBerth(port,craft){
 const slot=newgateSlot(craft);
 const [x,y,inner,outer]=newgateBerths[slot],rot=V.basis(port.yaw),basis=[rot[2],rot[1],V.mul(rot[0],-1)],axis=basis[2];
 const at=v=>mountToWorld([v,y,0],port.pos,rot,1),mouth=at(x),inside=slot==='A'?mouth:at(x-freightSocket(craft===flight?ship():craft?.model!=null?craft:ship()).reach);
 return {planet:false,origin:mouth,basis,axis,mouth,inside,entry:at(inner),exit:at(outer),
  slot,body:600,mouthRadius:x-outer,depth:18,scale:1,bound:0,mesh:null,key:'custody approach',newgateSlot:slot};
}
function newgateStation({mesh,box,tube,join,cap}){
 const m=mesh(),rib='#869399',dark='#2b353d',rail='#5f7078';
 // The 440 by 312 by 312 m pressure hull has four beveled cell wings
 // around a deep equatorial seam. Leave the port end open on all three cuts.
 function block(x0,x1,y,z,hy,hz,tone){
  const c=Math.min(12,hy*.3,hz*.3);
  const outline=(x,sy,sz)=>[[sy,sz-c],[sy-c,sz],[-sy+c,sz],[-sy,sz-c],[-sy,-sz+c],[-sy+c,-sz],[sy-c,-sz],[sy,-sz+c]].map(([dy,dz])=>[x,y+dy,z+dz]);
  const rings=[outline(x0,hy-5,hz-5),outline(x0+6,hy,hz),outline(x1-6,hy,hz),outline(x1,hy-5,hz-5)];
  for(let i=0;i<3;i++)join(m,rings[i],rings[i+1],i===1?tone:rib);
  const mid=[(x0+x1)/2,y,z];cap(m,rings[0],tone,0,mid);cap(m,rings[3],tone,0,mid);
 }
 block(-115,197,0,0,104,99,'#444e52');
 for(const side of [-1,1])for(const deck of [-1,1]){
  const z=side*76,y=deck*67;
  block(-220,-15,y,z,54,51,side===deck?'#687679':'#626d71');
  block(19,220,y,z,54,51,side===deck?'#748085':'#667579');
  for(const wing of [-1,1])for(let j=0;j<7;j++){
   const x=wing*(32+j*26);
   box(m,[x,y,z+side*51.7],[21,82,1.8],j%3===0?'#53616a':'#728085');
   box(m,[x,y+deck*53.5,z],[19,2,79],j%2?'#69767a':'#56656a');
   for(const dy of [-21,-15,17])box(m,[x,y+dy,z+side*53],[14,1.4,1],j%4===0?'#e8bc7b':'#abc6c5',.32);
   if(j%2===0)tube(m,[x-8,y+deck*56,z-side*33],[x-8,y+deck*56,z+side*31],1.3,1.3,rib,9);
  }
 }
 // The narrow transverse boxes project above, below and abeam of the wings.
 for(const sign of [-1,1]){
  block(-16,16,sign*129,0,27,103,rail);
  block(-17,17,0,sign*128,104,28,rail);
  block(-203,-157,sign*61,0,28,22,rail);
  for(const y of [-76.05,73.27])tube(m,[-161,y,sign*23],[-211,y,sign*9],4,3,rib,14);
  // Perimeter safety lights occupy the coupling heads on the near face.
  for(const y of [-76.05,73.27])box(m,[-211.3,y+2,sign*10],[2,2.2,3],'#e4ba86',.55);
  for(const y of [-18,18])tube(m,[-133,y,sign*21],[-201,y,sign*21],2.7,2.7,rib,10);
 }
 // A clear space above the body is reserved for the uncrewed heavy moor.
 // No solid mast runs through the flight path to its high external socket.
 for(let j=0;j<6;j++){
  const z=-75+j*30;tube(m,[5,156,z],[5,161+j%2*2,z],.9,.55,dark,8);
 }
 return m;
}
function drawNewgateChart(g,coord,metric,labelZone){
 const point=v=>coord({pos:v}),[x,y]=point(newgateField.pos),[px,py]=point(newgatePocket.pos);
 const corners=[[-500,-1500],[500,-1500],[500,1500],[-500,1500]].map(([a,z])=>point(V.add(newgatePass.pos,[a*Math.cos(newgatePass.angle)+z*Math.sin(newgatePass.angle),0,-a*Math.sin(newgatePass.angle)+z*Math.cos(newgatePass.angle)])));
 g.save();g.beginPath();g.arc(x,y,4000*metric,0,Math.PI*2);g.strokeStyle='#ed68588c';g.setLineDash([4,4]);g.stroke();g.clip();
 g.fillStyle='#ed685824';g.beginPath();g.arc(x,y,4000*metric,0,Math.PI*2);g.arc(px,py,1500*metric,0,Math.PI*2,true);
 // Clip the pocket out first so the hatch stays clear where both voids overlap.
 g.clip('evenodd');g.beginPath();g.arc(x,y,4000*metric,0,Math.PI*2);g.moveTo(...corners[0]);for(const v of corners.slice(1))g.lineTo(...v);g.closePath();g.fill('evenodd');g.restore();
 labelZone(newgateField.name,x-4000*metric,y-4000*metric);
}
function newgateSpike({mesh,tube}){
 const m=mesh();
 // The original six fine arms extend from a roughly 20 m centre to opposing
 // tips 120.42 m apart. Rib seams on the Rook casing remain visible at close range.
 for(const v of V.basis())for(const sign of [-1,1]){
  const at=n=>V.mul(v,sign*n);
  tube(m,at(0),at(6.6),5,4.5,'#5a5c59',12);
  tube(m,at(6.4),at(8.5),4.7,2.2,'#9d9c8b',12);
  tube(m,at(8.3),at(52),1.8,.78,'#787a72',8);
  tube(m,at(25),at(26.1),1.7,1.56,'#a6a28e',8);
  tube(m,at(51.8),at(60.21),.82,.27,'#9d9f92',8);
 }
 m.p=m.p.map(n=>n/60.21);return m;
}
const newgateRegion={...newgateField,worldContains:pos=>dist(pos,newgateField.pos)<4000&&!insideIronmereClearing(newgatePass,pos)};
const newgateBand={...rift5Band(newgateField.pos,4000,2000,500,10,[.8,1,10,11],[.8,.8,1],1),
 key:'custody perimeter',atlas:'art/newgate-mine-belt.webp',skyAmbient:[35/255,30/255,40/255],skyLight:[1,1,1],
 lightAxis:V.unit(V.sub(ironmereFieldSun.pos,newgateField.pos))};
function drawNewgateCards(r,camera){
 if(dist(camera.eye,newgateField.pos)>8500){r.newgateCards?.clear();return}
 const path='art/newgate-spikes.webp',atlas=Art.image(path);if(!atlas)return;
 const detail=prefs.quality==='native'?1:clamp((prefs.quality-.6)/.4,0,1);
 const start=700*(.75+.25*detail*detail),tan=Math.tan(35*Math.PI/180),radius=start*tan/(1-tan);
 const settings={regions:[newgateRegion],count:Math.round(800*(.25+.75*detail)),near:1000,fillScale:.65+.35*detail,fade:.5,widths:[190,190],radius,offset:start+radius};
 visitRiftCards(r.newgateCards??=new Map(),camera,settings,(card,alpha)=>{
  const proj=r.project(card.pos),pad=card.width/proj.z;
  if(proj.z<=0||Math.abs(proj.x-.5)>.5+pad/r.lens[0]||Math.abs(proj.y-.5)>.5+pad/r.lens[1])return;
  const sprite={card:true,img:atlas,path,riftTile:card.tile,pos:card.pos,proj,width:card.width,angle:0,flip:card.flip,intensity:alpha};
  if(r.gl)(r.riftBatch??=[]).push(sprite);else r.faces.push(sprite);
 });
}
function savedNewgateOrder(){
 const f=flight;
 if(!chartedNewgate()||p.port||!['flight','menu'].includes(mode)||f.sequence||transit||warp)return {};
 const goal=getE(f.auto);
 if(!goal||
    !['goto','dock','use'].includes(f.autoMode)||!['station','planet','gate','hole','waypoint','lane'].includes(goal.kind)||
    !goal.newgatePrison&&dist(f.pos,newgateField.pos)>6500)return {};
 return {newgateOrder:{name:goal.name,kind:goal.kind,seat:goal.pos.slice(),mode:f.autoMode,
  vel:f.vel.slice(),throttle:f.throttle,thruster:f.thruster,charge:f.charge,cruise:f.cruise}};
}
function restoreNewgateOrder(order){
 if(!order||!chartedNewgate()||mode!=='flight'||!['goto','dock','use'].includes(order.mode)||!Array.isArray(order.seat)||
    order.seat.length!==3||!order.seat.every(Number.isFinite))return;
 const goal=world.find(e=>!e.dead&&e.kind===order.kind&&e.name===order.name&&dist(e.pos,order.seat)<.1);
 if(!goal||!goal.newgatePrison&&dist(flight.pos,newgateField.pos)>6500)return;
 flight.auto=goal.id;flight.autoMode=order.mode;restoreManualDrive(order);
}
function newgateHatchPlate({mesh,tri}){
 // Each quadrant pivots around the tangent to one diagonal. Triangular
 // leaves meet at the centre when closed and stand edge-on when open.
 const m=mesh(),front=[[0,18.39,-.9],[-18.39,0,-.9],[18.39,0,-.9]],back=front.map(v=>[v[0],v[1],1.1]),mid=[0,9,0];
 tri(m,...front,'#626e74',0,mid);tri(m,...back,'#889399',0,mid);
 for(let i=0;i<3;i++){const j=(i+1)%3;tri(m,front[i],back[i],back[j],'#a99578',0,mid);tri(m,front[i],back[j],front[j],'#a99578',0,mid)}
 return m;
}
function visitNewgateHatch(port,visit){
 const frame=newgateBerth(port,{mooring:'small'}),basis=frame.basis,axis=frame.axis;
 const mouth=mountToWorld([-203.3,.25,.1],port.pos,V.basis(port.yaw),1);
 visit('custody visitor lock',Landmarks.newgateLock,mouth,1,basis);
 const angle=shutterOpening(port)*Math.PI/2;
 for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
  const inward=V.unit(V.add(V.mul(basis[0],-x),V.mul(basis[1],-y))),tangent=V.unit(V.cross(inward,axis));
  const folded=V.add(V.mul(inward,Math.cos(angle)),V.mul(axis,Math.sin(angle)));
  const hinge=V.add(mouth,V.add(V.mul(basis[0],13*x),V.mul(basis[1],13*y)));
  visit('custody hatch quadrant',Landmarks.newgateHatch,hinge,1,[tangent,folded,V.cross(tangent,folded)]);
 }
}
function newgateMoorCamera(port){
 const b=berthFrame(port);
 return lookAt(mountToWorld([64,16,72],b.mouth,b.basis,1),V.add(b.mouth,V.mul(b.axis,18)),.95,b.basis[1]);
}
