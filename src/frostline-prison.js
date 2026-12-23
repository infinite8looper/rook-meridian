'use strict';

const frostlinePrisonFix=[65165,0,14730],frostlineReturnGate=[65000,0,35000];
function chartedPrison(){return p.system==='Alaska'&&!!p.prisonSurvey}
function prisonPosition(){return chartedPrison()?frostlinePrisonFix:rescueSites.prison}
function prisonGatePosition(){return chartedPrison()?frostlineReturnGate:rescueSites.alaskaGate}

// Four lights flash together around each clear opening. Sweep towards
// the visitors’ entrance on arrival and out to the gate during escape.
function prisonLightPulse(e,t){
 const row=(e.prisonBeacon-1)%8;
 const phase=p.mission?.expeditionState?.prisonEscape?row:7-row;
 return .12+.88*Math.max(0,Math.cos(t*3.4-phase*Math.PI/4))**5;
}
function drawPrisonLightCue(g,e,x,y,w,h){
 const centre=renderer.project([65145,0,e.pos[2]]);
 if(centre.z<=0)return;
 const pulse=prisonLightPulse(e,simTime),reach=4+3*pulse;
 g.save();
 g.translate(x,y);g.rotate(Math.atan2(centre.y*h-y,centre.x*w-x));
 g.globalAlpha*=.52+.48*pulse;
 g.beginPath();g.moveTo(-2,-reach);g.lineTo(1,0);g.lineTo(-2,reach);
 g.lineWidth=3;g.strokeStyle='#041625';g.stroke();
 g.lineWidth=1.5;g.strokeStyle=pulse>.65?'#edffff':'#69daff';g.stroke();
 g.fillStyle='#ccffff';g.fillRect(3,-1,1+2*pulse,2);
 g.restore();
}
function placePrisonSystem(){
 const gate=laneRoutePort('gate:New York'),prison=laneRoutePort('Prison Station Mitchell'),yard=laneRoutePort('Juneau Shipyard');
 if(!world.some(e=>e.prisonBeacon)){
  // The expanded planetary anchorage occupies its own orbit, clear of the central sun.
  const orbit=[-62000,2200,-36000];
  for(const e of world)if(e.kind==='planet'||e.kind==='rock'||e.kind==='lane'||e.kind==='traffic'&&e.home){
   e.pos=V.add(e.pos,orbit);if(e.home)e.home=V.add(e.home,orbit);
   if(e.landingRing)e.landingRing=V.add(e.landingRing,orbit);
  }
 }
 Object.assign(gate,{pos:frostlineReturnGate.slice(),yaw:Math.PI,pitch:0});
 Object.assign(prison,{pos:frostlinePrisonFix.slice(),yaw:-Math.PI/2});
 Object.assign(yard,{pos:[61952,0,31583],yaw:Math.PI/2});
 if(world.some(e=>e.prisonBeacon))return;
 // The approach has four rows of eight lights. The upper and lower rows drift two metres east at each station.
 for(let i=0;i<8;i++){
  const z=20236+1000*i;
  for(const [row,pos] of [[65130+2*i,-500,z],[65130+2*i,500,z],[65645,0,z],[64645,0,z]].entries()){
   const n=8*row+i+1;
   add('waypoint','Prison approach light '+n,pos,{prisonBeacon:n,oreAid:true,channelLamp:true,r:7,scale:3,yaw:Math.PI});
  }
 }
 const part=(name,type,pos,yaw,scale)=>{
  const m=veilSolidMesh(type);
  return add('installation',name,pos,{veilPart:type,vesselClass:'Shipyard',faction:'Liberty Navy',r:contactTree(m).radius*scale,scale,yaw});
 };
 for(const [i,z] of [29919,30419,30919,32044,32544,33044].entries())
  part('Frostline assembly berth '+(i+1),'Prison yard cradle',[61600,-170,z],-Math.PI/2,1).yardCradle=i+1;
 for(const [i,z] of [31581,29544].entries())part('Frostline test laboratory '+(i+1),'Prison laboratory',[61411,0,z],Math.PI,2.4);
 for(const [i,pos] of [[61949,0,31343],[61931,0,29550],[61949,0,33380]].entries())
  part('Frostline pressure works '+(i+1),'Prison pressure works',pos,Math.PI/2,3);
}

const frostlineStar={pos:[0,0,0],radius:2000,lightPos:[2394,0,-66731]};
const prisonIcePockets=[{pos:[64998,0,31092],r:5000,edge:.2,visibility:8000},{pos:[65149,0,14897],r:5000,edge:.2,visibility:10000}];
const prisonIcePass={pos:[65180,0,23032],half:[500,500,3500]};
// Freight cutters keep a path from the gate to the planetary anchorage.
// The medical launch lost its drive at the bend. Keep the cut physical
// for every pilot, including those who haven't read the duty sheet.
const frostlineFreightCut=[frostlineReturnGate,[-60730,1350,-32350]].map(end=>{
 const start=wardSpool.pos,[dx,,dz]=V.sub(end,start),radius=760;
 return {start,end,radius,pos:V.mix(start,end,.5),angle:Math.atan2(-dz,dx),
  half:[Math.hypot(dx,dz)/2,radius,radius]};
});
// The freight track is not a lane. Keep the real berth selected and fly
// the two open sections of the ice. The bend passes above the medical
// launch so its hull and the pickup marker remain clear of the nose.
function freightCutBearing(from,auto,mode){
 if(!chartedPrison()||p.mission||!['goto','dock','use'].includes(mode))return null;
 const shore=auto.name==='Alaska I',yard=auto.name==='Juneau Shipyard';
 if(!shore&&!yard&&!(auto.kind==='gate'&&auto.destination==='New York'))return null;
 const [east,west]=frostlineFreightCut;
 if(Math.min(segmentGap(east.start,east.end,from),segmentGap(west.start,west.end,from))>5500)return null;
 const elbow=V.add(east.start,[0,300,0]);
 // Enter and leave the eastern pocket by the same opening. The yard
 // sits south of the centre line, behind the pressure works.
 const entrance=V.mix(east.start,east.end,.94);
 if(shore&&from[0]>entrance[0]+330)return entrance;
 // Turn inside the two overlapping clearances. Crossing the transition
 // plane also releases a pilot that overshot while avoiding a fragment.
 const before=shore?from[0]>elbow[0]:from[0]<elbow[0];
 if(before&&dist(from,elbow)>330)return elbow;
 if(yard&&from[0]<entrance[0]-360)return entrance;
 return null;
}
function placePrisonCloud(){
 hazardZones=[{name:'Frostline ice nebula',kind:'nebula',pos:[0,0,0],r:130000,visibility:1500,color:'#143c3c',cloudScatter:true,prisonCloud:true,pockets:prisonIcePockets}];
}

const prisonIceSlots=[
 [.6,-.2,-.2,100,25,10,5],[.4,-.7,.7,62.5,26,9,-10],[-.3,-.3,.2,100,30,20,-10],
 [-.1,.4,.6,62.5,24,10,-5],[-.8,.9,-.4,25,31,5,10]
];
function prisonIceClear(pos,r){
 if(V.len(pos)>130000||prisonIcePockets.some(gap=>dist(pos,gap.pos)<gap.r+r))return false;
 if(frostlineFreightCut.some(c=>segmentGap(c.start,c.end,pos)<c.radius+r))return false;
 return prisonIcePass.half.some((span,i)=>Math.abs(pos[i]-prisonIcePass.pos[i])>span+r);
}
function updatePrisonIce(){
 const grid=flight.pos.map(v=>Math.floor(v/500)),key=grid.join('/');
 if(flight.prisonIceCell===key)return;
 flight.prisonIceCell=key;
 const previous=flight.prisonIceCells||new Set(),active=new Set(),rad=Math.PI/180;
 for(let x=grid[0]-5;x<=grid[0]+5;x++)for(let y=grid[1]-5;y<=grid[1]+5;y++)for(let z=grid[2]-5;z<=grid[2]+5;z++){
  const center=[(x+.5)*500,(y+.5)*500,(z+.5)*500];if(dist(flight.pos,center)>2400)continue;
  const id=[x,y,z].join('/');active.add(id);if(previous.has(id))continue;
  const rand=seeded('Frostline crystal shelf/'+id);if(rand()<.5)continue;
  for(const [i,[ox,oy,oz,r,pitch,yaw,roll]] of prisonIceSlots.entries()){
   const pos=V.add(center,[250*ox,250*oy,250*oz]),stone='Frostline/'+id+'/'+i,model=Math.floor(rand()*12);
   if(!prisonIceClear(pos,r)||p.spireMined?.[stone])continue;
   add('rock','Frostline ice spire',pos,{prisonIceCell:id,spireStone:stone,fieldRock:true,ice:true,model,r,scale:r,
    shelfPitch:pitch*rad,yaw:yaw*rad,roll:roll*rad,spin:0,ore:r<=25?1:3,good:'Water'});
  }
 }
 if(previous.size)world=world.filter(e=>!e.prisonIceCell||active.has(e.prisonIceCell));
 flight.prisonIceCells=active;
}

// Small free-floating crystals can drift across the beacon lane. The two
// station clearings exclude these as well as the large, mineable formations.
function updatePrisonDrift(dt){
 const at=flight.pos,cloud=hazardZones.find(z=>z.cloudScatter&&z.pockets);
 if(!cloud||dist(at,cloud.pos)>cloud.r||cloud.pockets.some(p=>dist(p.pos,at)<p.r-200)){delete flight.prisonDrift;return}
 flight.prisonDrift=driftingFragments(flight.prisonDrift,dt,'Frostline drift',20,200,15,3);
}
function driftingFragments(pieces=[],dt,name,count,radius,maxSpeed,maxSpin,retained){
 const at=flight.pos;
 for(let i=0;i<count;i++){
  let piece=pieces[i];
  if(piece)piece.pos=V.add(piece.pos,V.mul(piece.vel,dt));
  if(piece&&dist(piece.pos,at)<=(piece===retained?.piece?retained.reach:radius)){piece.roll+=piece.spin*dt;continue}
  const cycle=(piece?.cycle||0)+1,rand=seeded(name+'/'+at.map(v=>Math.floor(v/radius)).join('/')+'/'+i+'/'+cycle);
  const axis=()=>{const y=2*rand()-1,a=rand()*2*Math.PI,r=Math.sqrt(1-y*y);return [r*Math.cos(a),y,r*Math.sin(a)]};
  const pos=V.add(at,V.mul(axis(),90+rand()*(radius-90)));
  pieces[i]={pos,vel:V.mul(axis(),maxSpeed*rand()),spin:(2*rand()-1)*maxSpin,roll:rand()*6.28,yaw:rand()*6.28,
   size:.45+1.5*rand(),model:i%12,cycle};
 }
 return pieces;
}
function drawPrisonDrift(r){
 const pieces=flight.prisonDrift;if(!pieces)return;
 const cloud=hazardZones.find(z=>z.cloudScatter&&z.pockets);if(!cloud)return;
 for(const q of pieces){
  if(dist(q.pos,cloud.pos)>cloud.r||cloud.pockets.some(p=>dist(p.pos,q.pos)<p.r))continue;
  const size=q.size*smoothStep(clamp((200-dist(q.pos,r.cam.eye))/30,0,1));
  if(size>.05)r.mesh('frostline-drift-'+q.model,()=>Landmarks.prisonIce(q.model,false),q.pos,size,V.basis(q.yaw,.26,q.roll),10,'#ffffff','art/orbital-ice.webp');
 }
}

const prisonInboundTimes={wardAir:6.24,wardList:9.28,emptyBerths:8.56,wardRegister:4.72,wardPencil:8.72,wardSilence:8.4,wardLatch:5.68,port:6.96};

function rememberPrisonWing(s){
 const wing={};snapshotExpedition();
 if(s.prisonArrival?.transferred&&p.mission.prisonWing.cruiserEscort0)wing.cruiserEscort0=p.mission.prisonWing.cruiserEscort0;
 for(const e of expeditionShips().filter(q=>!q.expeditionFoe&&!q.structure)){
  const state=s.ships[e.expeditionRole],stores={};
  for(const key of ['health','shield','missileStock','mineStock','cmStock','torpedoStock','disruptorStock','rackFeed','cmCooldown','fittingHealth','batteries','batteryReload','batteryTube']){
   if(state[key]!=null)stores[key]=state[key];
  }
  wing[e.expeditionRole]=stores;
 }
 p.prisonSurvey=1;p.mission.prisonWing=wing;
}

function buildPrisonEscort(s){
 const wing=p.mission.prisonWing,screen=selvedgeLoadout(false),heavy=selvedgeLoadout(true);
 const out=!!s.prisonEscape,heading=out?[0,0,1,0]:[1,0,0,0],project=(x,y,z)=>[x,y,z];
 const fleet=surveyFormation(out?[65065,0,15730]:[65305,0,33825],heading,project);
 const watch=surveyFormation(out?[64065,0,15630]:[64850,-200,33725],heading,project);
 for(const [i,role] of ['strider','tender'].entries()){
  if(!wing[role])continue;
  const e=rescueCruiser(role,i?'CNS Downriver':'CNS Greyfin',fleet.position(frostlineCruiserSeats[i]));
  if(e&&!s.ships[role])Object.assign(e,wing[role],{yaw:fleet.yaw});
 }
 for(const [i,slot] of frostlineCruiserSeats.slice(2).entries()){
  const role='cruiserEscort'+i;if(!wing[role]||!i&&s.prisonArrival?.transferred)continue;
  arrayFormationShip(role,'Greyfin escort '+(i+1),fleet,slot,285,{...screen,...wing[role]},{arrayEscort:true,escortSlot:i});
 }
 for(const [i,name] of selvedgeNames.entries()){
  const role='selvedge'+i;
  if(wing[role])arrayFormationShip(role,name,watch,badlandsSlots[i],450,{...heavy,...wing[role]},{arrayEscort:true,watchSlot:i});
 }
 for(const [i,fix] of [[64470,50,34350],[64900,0,31690],[63925,0,35705]].entries()){
  rescueActor('prisonBattery'+i,'Frostline interior platform '+(i+1),0,fix.slice(),i===1?270:470,out,
   {vesselClass:'Prison platform',structure:true,yardBattery:true,arrayInstallation:true,prisonWatch:true,blockadeFoe:out,scale:i===1?8:13,r:i===1?17:26,faction:'Liberty Navy',gunIndex:reliefGunIndex(true)});
 }
}

function updatePrisonRecall(s,prison){
 const r=s.prisonArrival,dock=r.heard.includes('port');
 const reason=dock?24182:r.orderedAt!=null&&r.reached==null?24180:0;
 if(reason&&!s.frostlineCheckpoint){
  // Older Alaska saves discarded the rendezvous at system exit. Preserve that
  // pilot's actual Alaska flight as a local retry before the first warning.
  save();
  const previous=JSON.parse(JSON.stringify(p));
  delete previous.mission.expeditionState.prisonArrival.recall;
  s.frostlineCheckpoint=previous;
 }
 const speaker=dock?'ward':'kade';
 // FollowPlayer issues two separate escort orders. It does not assign either
 // escort to the player's formation ID; the F4 maneuver actually joins one.
 const joined=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole===speaker;
 updateMissionRecall(r,reason,prison,dock?1:4000,dock?'prisonDockRecall':'prisonCourseRecall',joined);
}
function updatePrisonApproach(s,dt){
 const r=s.prisonArrival,kade=expeditionShip('kade'),captain=expeditionShip('strider'),prison=laneRoutePort('Prison Station Mitchell');
 r.clock+=dt;
 if(r.clock>=1&&!r.transferred){
  // The first cover pilot returns through the gate. The other two remain on the cruisers.
  const ship=expeditionShip('cruiserEscort0');if(ship){effect3D('jump',ship.pos,15);ship.dead=true;delete s.ships.cruiserEscort0}
  r.transferred=true;
 }
 if(r.clock>=3&&!r.reformed){
  r.reformed=true;for(const pilot of [kade,expeditionShip('ward')])pilot.health=Math.min(pilot.maxHealth,pilot.health+pilot.maxHealth*.7);
  queueFlightOrders(r,'wardAir');save();
 }
 if(r.heard.includes('wardAir')&&r.departed==null){r.departed=r.clock;queueFlightOrders(r,'wardList');rescuePhase('approach')}
 if(r.heard.includes('wardList')){
  if(r.orderedAt==null){r.orderedAt=r.clock;selectExpedition();save()}
  if(r.clock-r.orderedAt>=7)queueFlightOrders(r,'emptyBerths','wardRegister','wardPencil');
 }
 if(captain&&r.departed!=null&&r.reached==null&&dist(captain.pos,prison.pos)<6000){
  r.reached=r.clock;queueFlightOrders(r,'wardSilence','wardLatch','port');rescuePhase('arrival');
 }
 playFlightOrders(r,rescueTalk,prisonInboundTimes);
 updatePrisonRecall(s,prison);
 if(r.recallFailed)return;
 if(s.phase==='arrival'&&r.heard.includes('port')&&dist(kade.pos,berthFrame(prison).exit)<155)rescuePhase('landing');
 if(s.phase==='landing'&&kade.docked){
  const enter=r.waiting&&inInteractionRange(prison,flight.pos);
  delete r.waiting;
  delete s.kadeApproach;rescuePhase('berth');
  if(enter)maneuver('dock',prison);
 }
}

// Steer to the near edge on the ship's own approach bearing. A restored ship
// already inside a waypoint has completed it and should not reverse course.
function approachPrisonFix(e,point,radius,speed,dt){
 const delta=V.sub(e.pos,point),range=V.len(delta);
 if(range<=radius+.1){e.vel=[0,0,0];return true}
 return steerPatrol(e,V.add(point,V.mul(delta,radius/range)),speed,dt);
}
function movePrisonEscort(e,s,dt){
 const r=s.prisonArrival,role=e.expeditionRole,prison=laneRoutePort('Prison Station Mitchell');
 if(e.prisonWatch)return true;
 if(role==='kade'&&['landing','berth'].includes(s.phase))return null;
 if(role==='kade'&&r.reached!=null&&r.clock-r.reached>=9){
  // Rook stops at the outer marker. Kade already flies on the lock side
  // of the formation, so bring her directly to the inner marker.
  const {mouth,axis}=berthFrame(prison),inner=V.add(mouth,V.mul(axis,51));
  const range=dist(e.pos,inner),yaw=e.yaw,pitch=e.pitch;
  steerPatrol(e,inner,Math.min(510,Math.sqrt(range*200)+10),dt);
  // Settle nose first during the braking leg, even if the radio exchange
  // keeps her on the inner mark for several seconds before the doors open.
  const turn=smoothStep(clamp(1-range/110,0,1)),rate=1-Math.exp(-2.8*dt);
  e.yaw+=normAngle(yaw+normAngle(Math.atan2(-axis[0],-axis[2])-yaw)*rate-e.yaw)*turn;
  e.pitch+=(pitch+(Math.asin(-axis[1])-pitch)*rate-e.pitch)*turn;
  return true;
 }
 if(role==='kade'||role==='ward'){
  if(s.phase==='landing'||s.phase==='berth'){steerPatrol(e,V.add(prison.pos,[300,120,420]),310,dt);return true}
  followWingSlot(e,dt,vigilEscortSlot(role));return true;
 }
 if(r.departed==null){e.vel=[0,0,0];return true}
 const captain=expeditionShip('strider'),watch=expeditionShip('selvedge0');
 if(e===captain){
  const near=r.reached!=null&&r.clock-r.reached>=6,range=dist(e.pos,prison.pos);
  if(near&&range<=1400+.1)r.cruiserSlow=true;
  const radius=near?(r.cruiserSlow?1000:1400):2200;
  const speed=Math.min(r.cruiserSlow?100:460,100+(r.clock-r.departed)*18,Math.sqrt(Math.max(0,range-radius)*150)+(near&&!r.cruiserSlow?100:8));
  approachPrisonFix(e,prison.pos,radius,speed,dt);return true;
 }
 if(e.watchSlot!=null&&watch){
  if(e!==watch){
   const start=e.pos;
   followWingSlot(e,dt,frostlineEscortOffset(e),watch);
   clearFoldWing(e,start,dt);
  }
  else if(r.reached==null||r.clock-r.reached<6)followWingSlot(e,dt,[-390,-230,-150],captain);
  else if(!r.watchTurn){if(approachPrisonFix(e,[64875,-300,15980],1000,470,dt))r.watchTurn=true}
  else approachPrisonFix(e,[65050,-100,14975],300,90,dt);
  return true;
 }
 if(captain)followWingSlot(e,dt,frostlineEscortOffset(e),captain);
 return true;
}

// In software, shade a distant spire once from its own cleaved geometry. Nearby
// spires still pass through the normal clipping, lighting and physical mesh path.
const prisonIceCards=new WeakMap();
const iceMaterialLevels=new Map(),iceSilhouettes=new WeakMap();
const iceCardSizes=[24,32,48,64,96,128,192,256,384,512];
function iceCardMaterial(size){
 const source=Art.image('art/orbital-ice.webp');if(!source)return null;
 const side=clamp(2**Math.round(Math.log2(size/2)),16,512);
 let tile=iceMaterialLevels.get(side);
 if(!tile||tile.source!==source){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
  const g=canvas.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(source,0,0,side,side);
  tile={source,side,pixels:g.getImageData(0,0,side,side).data};iceMaterialLevels.set(side,tile);
 }
 return tile;
}
function iceCardExtent(mesh){
 let extent=iceSilhouettes.get(mesh);if(extent)return extent;
 extent=1;
 for(let i=0;i<mesh.p.length;i+=3)extent=Math.max(extent,Math.hypot(mesh.p[i],mesh.p[i+1],mesh.p[i+2]));
 iceSilhouettes.set(mesh,extent);return extent;
}
function iceTexel(tile,u,v){
 const side=tile.side,mask=side-1;
 return 4*((Math.floor(v*side)&mask)*side+(Math.floor(u*side)&mask));
}
function shadePrisonIce(mesh,frame,sun,size,ice=false,tile=null,extent=1){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
 const ctx=sheet.getContext('2d',{willReadFrequently:true}),image=ctx.createImageData(size,size),zBuffer=new Float32Array(size*size).fill(Infinity);
 const half=size*.5,vertices=new Float64Array(9),{p:points,n:normals,c:colors}=mesh;
 const planes=canvasFacingNormals(mesh),facing=planes||normals;
 const litCorners=new Float32Array(9),blendX=new Float32Array(3),blendY=new Float32Array(3);
 for(let i=0;i<points.length;i+=9){
  const nx=normals[i],ny=normals[i+1],nz=normals[i+2],j=planes?i/3:i;
  if(facing[j]*frame[2][0]+facing[j+1]*frame[2][1]+facing[j+2]*frame[2][2]>=0)continue;
  for(let j=0;j<9;j+=3){
   const px=points[i+j],py=points[i+j+1],pz=points[i+j+2];
   for(let k=0;k<3;k++)vertices[j+k]=px*frame[k][0]+py*frame[k][1]+pz*frame[k][2];
   vertices[j]=half*(1+vertices[j]/extent);vertices[j+1]=half*(1-vertices[j+1]/extent);
  }
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=vertices;
  const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx;
  if(Math.abs(area)<.00001)continue;
  const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),maxX=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)-.5));
  const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),maxY=Math.min(size-1,Math.floor(Math.max(ay,by,cy)-.5));
  const lit=.55*Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]),light=255*(.54+lit);
  // Ice cards take the same albedo and blue ambient as the Canvas ice mesh.
  const tone=ice?canvasIce.albedo.map((a,k)=>255*a*(canvasIce.ambient[k]*.54/.38+lit)):[light,light,light];
  const red=Math.min(255,colors[i]*tone[0]),green=Math.min(255,colors[i+1]*tone[1]),blue=Math.min(255,colors[i+2]*tone[2]);
  if(tile)for(let corner=0;corner<3;corner++){
   const idx=i+corner*3,x=normals[idx],y=normals[idx+1],z=normals[idx+2];
   const wx=Math.abs(x)**5,wy=Math.abs(y)**5,wz=Math.abs(z)**5,sum=wx+wy+wz||1;
   blendX[corner]=wx/sum;blendY[corner]=wy/sum;
   const diffuse=.78*Math.sqrt(Math.max(0,x*sun[0]+y*sun[1]+z*sun[2]));
   for(let c=0;c<3;c++)litCorners[3*corner+c]=colors[idx+c]*(canvasIce.ambient[c]+diffuse);
  }
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const dx=x+.5-ax,dy=y+.5-ay,u=(dx*vy-dy*vx)/area,v=(dy*ux-dx*uy)/area;
   if(u<0||v<0||u+v>1)continue;
   const at=y*size+x,z=az+u*(bz-az)+v*(cz-az);
   if(z>=zBuffer[at])continue;
   zBuffer[at]=z;const k=4*at;
   image.data[k+3]=255;
   if(!tile){image.data[k]=red;image.data[k+1]=green;image.data[k+2]=blue;continue}
   const a=1-u-v;
   const px=a*points[i]+u*points[i+3]+v*points[i+6],py=a*points[i+1]+u*points[i+4]+v*points[i+7],pz=a*points[i+2]+u*points[i+5]+v*points[i+8];
   // Project the same ice image onto all three axes in model space. The
   // normal weights preserve veins across faces and when a rock turns.
   const wx=a*blendX[0]+u*blendX[1]+v*blendX[2],wy=a*blendY[0]+u*blendY[1]+v*blendY[2],wz=1-wx-wy;
   const yz=iceTexel(tile,pz*.74,py*.74),xz=iceTexel(tile,px*.74,pz*.74),xy=iceTexel(tile,px*.74,py*.74);
   const fine=wx>wy&&wx>wz?iceTexel(tile,pz*2.47+.71,py*2.47+.53):wy>wz?iceTexel(tile,px*2.47+.27,pz*2.47+.71):iceTexel(tile,px*2.47+.27,py*2.47+.53);
   for(let c=0;c<3;c++){
    const coarse=wx*tile.pixels[yz+c]+wy*tile.pixels[xz+c]+wz*tile.pixels[xy+c];
    const material=.33*255+1.22*(.73*coarse+.27*tile.pixels[fine+c]);
    const pigment=a*litCorners[c]+u*litCorners[c+3]+v*litCorners[c+6];
    image.data[k+c]=pigment*material;
   }
  }
 }
 ctx.putImageData(image,0,0);return sheet;
}
function drawPrisonIceCard(e,r,range,visibility=1){
 const q=r.project(e.pos),size=e.r,axes=asteroidBasis(e);
 if(r.projectorContacts&&(e.id===focusId||range<260+size))r.projectorContacts.set(e,{mesh:asteroidMesh(e,true),basis:axes,scale:[size,size,size],radius:size});
 if(range<1.2*size)return false;
 if(q.z<=0||Math.abs(q.x-.5)>.51+size/(r.lens[0]*q.z)||Math.abs(q.y-.5)>.51+size/(r.lens[1]*q.z))return true;
 const opacity=visibility*Math.exp(-.65*(r.fog?.density||0)*Math.max(0,range-size));
 if(opacity<.014)return true;
 const icy=!!(e.prisonIceCell||e.ice),projected=size*r.canvas.height/(r.lens[1]*q.z);
 const density=icy?(iceCardSizes.find(n=>n>=projected*.94)||512):Math.min(192,Math.max(24,2**Math.ceil(Math.log2(projected))));
 const tile=icy?iceCardMaterial(density):null;
 const dir=V.unit(V.sub(e.pos,r.cam.eye)),axis=axes.map(v=>V.dot(dir,v));
 let card=prisonIceCards.get(e);
 if(!card||card.density!==density||card.tile!==tile||V.dot(card.axis,axis)<(projected>90?.9998:.996)){
  const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(clamp(axis[1],-1,1)),frame=V.basis(yaw,pitch);
  const mesh=asteroidMesh(e,projected<180),light=e.rift5Field?[-.259161,.431934,-.863868]:e.outerRockCell?[-.45,.64,.62]:V.unit(V.sub(e.riftFixed?rift41Star.pos:e.mantleCell?innerSun.pos:frostlineStar.lightPos,e.pos));
  const sun=axes.map(v=>V.dot(v,light));
  const extent=icy?iceCardExtent(mesh):1;
  const sheet=shadePrisonIce(mesh,frame,sun,density,icy,tile,extent);
  card={img:sheet,density,axis,tile,extent};prisonIceCards.set(e,card);
 }
 const angle=Math.atan2(-V.dot(axes[1],r.cam.basis[0]),V.dot(axes[1],r.cam.basis[1]));
 r.faces.push({card:true,img:card.img,proj:q,width:size*2*card.extent,angle,flip:1,intensity:opacity});
 return true;
}
