'use strict';

// The Meridian chart is rotated about Hearth. Keep the exclusion maths in the original
// survey frame so the mining grid, approach slot, and two gate faces retain their bearings.
const frostlineLaneAngle=-70*Math.PI/180;
const frostlineMineSlots=[[-.9,0,.05],[.75,.1,0],[.05,-.75,-.1],[0,.85,.1],[.1,0,-.85],[-.1,.05,.9]];
function chartedFrostline(){return !!p?.zone21Survey}
function frostlineMinefieldPoint(pos,origin=hazardZones.find(z=>z.frostline).origin){
 const [x,y,z]=V.sub(pos,origin),c=Math.cos(2.43),s=Math.sin(2.43);
 return [x*c-z*s,y,z*c+x*s];
}
function insideFrostlineMines(pos){
 const [x,y,z]=pos;
 if(((x-81640)/20000)**2+(y/20000)**2+((z-2050)/30000)**2>=1)return false;
 if(((x-80122)/10000)**2+(y/2000)**2+((z-12444)/12000)**2<=1)return false;
 const dx=x-71890,dz=z-15440,c=Math.cos(frostlineLaneAngle),s=Math.sin(frostlineLaneAngle);
 return Math.abs(dx*c-dz*s)>1250||Math.abs(y)>625||Math.abs(dx*s+dz*c)>9000;
}
function frostlineLanePoint(along,height=0){
 return slateSurveyPoint(71890+along*Math.sin(frostlineLaneAngle),height,15440+along*Math.cos(frostlineLaneAngle));
}
function frostlineFenceMark(section){
 return chartedFrostline()?frostlineLanePoint([8950,6100,2650,-2650,-6900][section]):rescueFenceMarks[section];
}
function frostlineRecovery(){
 return chartedFrostline()?slateSurveyPoint(64810,235,18400):rescueSites.recovery;
}
function placeFrostlineGate(){
 const gate=laneRoutePort('gate:Alaska'),angle=105*Math.PI/180,fix=hearthPorts['gate:Alaska'];
 gate.pos=slateSurveyPoint(...fix);gate.yaw=surveyFormation(fix,[Math.cos(angle/2),0,Math.sin(angle/2),0]).yaw;
}
function updateFrostlineMines(zone=hazardZones.find(z=>z.frostline)){
 if(!zone)return;
 const c=Math.cos(2.43),s=Math.sin(2.43);
 const local=frostlineMinefieldPoint(flight.pos,zone.origin),grid=local.map(v=>Math.floor(v/350)),key=grid.join('/');
 if(flight.frostlineCell===key)return;flight.frostlineCell=key;
 const active=new Set(),previous=flight.frostlineCells||new Set();
 // No cells are touched while travelling outside the exclusion field and its draw distance.
 if(Math.abs(local[0]-81640)<21600&&Math.abs(local[1])<21600&&Math.abs(local[2]-2050)<31600){
  const spent=new Set(p.clearedFenceMines||[]);
  for(let x=grid[0]-4;x<=grid[0]+4;x++)for(let y=grid[1]-4;y<=grid[1]+4;y++)for(let z=grid[2]-4;z<=grid[2]+4;z++){
   const center=[(x+.5)*350,(y+.5)*350,(z+.5)*350];
   if(dist(local,center)>1420)continue;
   const cell=[x,y,z].join('/');active.add(cell);if(previous.has(cell))continue;
   const random=seeded('Frostline mines/'+cell),rotation=angles=>angles[Math.floor(random()*4)]*Math.PI/180;
   const basis=V.basis(rotation([5,45,100,135]),rotation([8,40,90,158]),rotation([355,45,78,145]));
   for(const [i,slot] of frostlineMineSlots.entries()){
    const point=mountToWorld(slot,center,basis,175),id='frost/'+cell+'/'+i;
    if(spent.has(id)||!insideFrostlineMines(point))continue;
    const [px,py,pz]=point,at=V.add(zone.origin,[px*c+pz*s,py,pz*c-px*s]);
    add('hazard','Exclusion mine',at,{frostlineCell:cell,fenceMine:id,hazardType:'minefield',r:7,scale:3.5,
     health:22,trigger:32,damage:58,yaw:random()*Math.PI*2,pitch:random()*Math.PI,roll:random()*Math.PI});
   }
  }
 }
 if(previous.size)world=world.filter(e=>!e.frostlineCell||active.has(e.frostlineCell));
 flight.frostlineCells=active;
}

function updateFrostlineMuster(s,dt){
 const r=s.vigilArray,cruiser=expeditionShip('strider'),kade=expeditionShip('kade');
 r.clock+=dt;
 if(r.clock-r.departed>=2)queueFlightOrders(r,'crossingBook','crossingNames','crossingBlank');
 if(r.heard.includes('crossingBlank'))queueFlightOrders(r,'oldPaint','rebel','permit','gauge','fence','lampTest');
 playFlightOrders(r,rescueTalk,foldCallSeconds);
 if(!cruiser||!kade||!r.heard.includes('fence'))return;
 const range=dist(flight.pos,cruiser.pos);
 if(range<1000&&!r.alongside){
  r.alongside=true;
  if(getE(flight.auto)===cruiser&&flight.autoMode==='goto'){
   flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
  }
 }
 if(dist(kade.pos,cruiser.pos)>=2500)return;
 r.convoyAt=r.clock;r.gateWatch=true;
 rescuePhase('fence');
 recordFrostlineRendezvous(s);
}

function recordFrostlineRendezvous(s){
 // The recorder restarts the escort beside the flagship even if Rook took a detour
 // while Kade reached it. The ordinary pilot save still uses Rook's actual helm.
 const point=JSON.parse(JSON.stringify(p)),state=point.mission.expeditionState;
 const heading=surveyFormation([60436,-384,19823],[1,0,0,0]);
 point.loc={pos:heading.position([0,0,0]),yaw:heading.yaw,pitch:heading.pitch,roll:0,controlBank:0};
 state.vigilArray.helm={vel:[0,0,0],throttle:0,charge:0,cruise:false};
 for(const [role,fix] of [['ward',[60495,-350,21069]],['kade',[60540,-350,21055]]]){
  if(state.ships[role])Object.assign(state.ships[role],{pos:slateSurveyPoint(...fix),yaw:heading.yaw,pitch:0,roll:0,vel:[0,0,0]});
 }
 s.frostlineCheckpoint=point;
 saveRendezvousRecord(point,false);
 save();
}

// M11's rendez SpaceEnter script respawns its formations. The live retry
// above keeps this sortie's damage and survivors; the named save runs the
// scripted muster from its own start, even if Rook was elsewhere at the call.
function saveRendezvousRecord(point,legacy){
 const entry=campaignCheckpoints[1],source=point?.mission?.expeditionState;
 const pose=actor=>Array.isArray(actor?.pos)&&actor.pos.length===3&&actor.pos.every(Number.isFinite)&&Number.isFinite(actor.yaw)&&Number.isFinite(actor.pitch);
 if(!validPilotRecord(point)||point.slot!=='classic'||point.port||point.system!=='New York'||point.mission?.source!=='story'||
  point.mission.index!==10||ClassicStory[10].steps[point.mission.step]?.expedition!=='rescueFence'||
  source?.leg!=='rescueFence'||!source.vigilArray?.gateWatch||source.phase!=='fence'||
  !pose(point.loc)||!pose(source.ships?.kade)||!pose(source.ships?.ward))return;
 if(legacy&&readStore(entry.key,null))return;
 const pilot=JSON.parse(JSON.stringify(point)),m=pilot.mission;
 const created=point.last||Date.now(),ships={};
 for(const role of ['kade','ward']){
  const {pos,yaw,pitch,roll}=source.ships[role];
  ships[role]={pos,yaw,pitch,roll,vel:[0,0,0]};
 }
 for(const role of ['kade','ward','strider','tender'])if(m.expeditionHull)delete m.expeditionHull[role];
 m.expeditionState={leg:'rescueFence',phase:'fence',age:0,route:0,section:0,heard:[],ships,
  lost:['dish','battery0','battery1'],checkpoint:pilot.loc.pos.slice(),
  vigilArray:{rendezvousStart:true,deployed:true,watchArrived:true,gateWatch:true,convoyAt:0,clock:0,
   calls:[],heard:[],listeningEnded:0,helm:{vel:[0,0,0],throttle:0,charge:0,cruise:false}}};
 m.expeditionCalls=[];delete m.rescueOnAir;
 m.rendezvousCheckpoint=created;pilot.route=null;
 writeCampaignCheckpoint(entry,created,pilot);
}

// The unlit spikes are only a few pixels wide farther down the lane. Canvas uses
// views baked from the same mesh. WebGL sends its repeated geometry in one draw.
const frostlineMineSprites=new Map();
function frostlineMineSprite(azimuth,elevation){
 const key=azimuth+'/'+elevation;if(frostlineMineSprites.has(key))return frostlineMineSprites.get(key);
 const spr=document.createElement('canvas');spr.width=spr.height=48;
 const ctx=spr.getContext('2d'),axes=V.basis(azimuth*Math.PI/6,elevation*Math.PI/6);
 const mesh=Landmarks.frostlineMine(false),faces=[];
 for(let i=0;i<mesh.p.length;i+=9){
  const pts=[];let depth=0;
  for(let j=i;j<i+9;j+=3){
   const p=mesh.p.slice(j,j+3);pts.push([24+12*V.dot(p,axes[0]),24-12*V.dot(p,axes[1])]);depth+=V.dot(p,axes[2]);
  }
  const light=.52+.64*Math.max(0,V.dot(mesh.n.slice(i,i+3),[-.45,.74,.48]));
  faces.push({pts,depth,fill:'rgb('+mesh.c.slice(i,i+3).map(v=>Math.round(255*v*light)).join(',')+')'});
 }
 for(const f of faces.sort((a,b)=>b.depth-a.depth)){
  ctx.fillStyle=f.fill;ctx.beginPath();ctx.moveTo(...f.pts[0]);ctx.lineTo(...f.pts[1]);ctx.lineTo(...f.pts[2]);ctx.closePath();ctx.fill();
 }
 frostlineMineSprites.set(key,spr);return spr;
}
function drawFrostlineMine(e,r,camera,range,rot,t){
 if(range>1200)return;
 const q=r.project(e.pos);if(q.z<1||q.x<-.05||q.x>1.05||q.y<-.05||q.y>1.05)return;
 const close=range<155;
 if(close||r.gl&&!r.mineInstancing){
  r.mesh('frostline-mine-'+close,()=>Landmarks.frostlineMine(close),e.pos,e.scale,rot,17);
  if(close)r.glow(mountToWorld([0,0,.88],e.pos,rot,e.scale),'#ff8e5a',.35+.35*Math.max(0,Math.cos(t*2.1+e.yaw)));
 }else if(r.gl){
  r.distantMines??=[];r.distantMines.push(...e.pos,e.scale,...rot[0],...rot[1]);
 }else{
  const face=V.unit(V.sub(e.pos,camera.eye)),x=V.dot(face,rot[0]),y=V.dot(face,rot[1]),z=V.dot(face,rot[2]);
  const azimuth=(Math.round(Math.atan2(x,z)*6/Math.PI)+12)%12,elevation=Math.round(Math.asin(clamp(y,-1,1))*6/Math.PI);
  const angle=Math.atan2(-V.dot(rot[1],camera.basis[0]),V.dot(rot[1],camera.basis[1]));
  r.faces.push({card:true,img:frostlineMineSprite(azimuth,elevation),proj:q,width:e.scale*4,angle,flip:1,intensity:1});
 }
}
function drawDistantFrostlineMines(r){
 const batch=r.distantMines;if(!batch?.length)return;
 const gl=r.gl,ext=r.mineInstancing,prog=r.mineShader;r.use(prog);
 if(!r.mineGeometry){
  const m=Landmarks.frostlineMine(false),data=new Float32Array(m.p.length*3);
  for(let i=0;i<m.p.length/3;i++){
   data.set(m.p.slice(i*3,i*3+3),i*9);data.set(m.n.slice(i*3,i*3+3),i*9+3);data.set(m.c.slice(i*3,i*3+3),i*9+6);
  }
  r.mineGeometry=gl.createBuffer();r.mineVertexCount=m.p.length/3;
  gl.bindBuffer(gl.ARRAY_BUFFER,r.mineGeometry);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);r.mineInstances=gl.createBuffer();
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,r.mineGeometry);
 r.attr(prog,'aP',3,36,0);r.attr(prog,'aN',3,36,12);r.attr(prog,'aC',3,36,24);
 gl.bindBuffer(gl.ARRAY_BUFFER,r.mineInstances);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(batch),gl.DYNAMIC_DRAW);
 const attributes=[['pose',4,0],['right',3,16],['up',3,28]];
 for(const [name,size,offset] of attributes){r.attr(prog,name,size,40,offset);ext.vertexAttribDivisorANGLE(r.loc(prog,name,true),1)}
 ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,r.mineVertexCount,batch.length/10);
 for(const [name] of attributes){const i=r.loc(prog,name,true);ext.vertexAttribDivisorANGLE(i,0);gl.disableVertexAttribArray(i)}
 for(const name of ['aP','aN','aC'])gl.disableVertexAttribArray(r.loc(prog,name,true));
 r.distantMines=[];
}

function updateFrostlineConvoy(s,dt){
 const r=s.vigilArray,gate=rescueGate(),leader=expeditionShip('strider');
 r.clock+=dt;playFlightOrders(r,rescueTalk,foldCallSeconds);
 if(r.heard.includes('lampTest')&&r.listeningEnded==null){r.listeningEnded=r.clock;save()}
 if(r.listeningEnded!=null&&r.clock-r.listeningEnded>=15&&!r.approachOrder){
  r.approachOrder=true;notify('Follow the cruisers through the cleared mine passage.');save();
 }
 if(leader&&dist(leader.pos,gate.pos)<=12000)r.inRange=true;
 const defenders=expeditionShip('gateWatch0')?.pos||slateSurveyPoint(79750,100,13012);
 if(dist(flight.pos,defenders)<9000){
  if(r.gateWatch){r.contactAt=r.clock;rescuePhase('prototypes')}else if(r.inRange)rescuePhase('prototypes','guards');
 }
}
// The authored seats are relative to a formation origin with its nose along -Z.
// Flight uses +Z and tracks the ship occupying the lead seat.
const frostlineCruiserSeats=[[-100,0,0],[100,0,0],[-55,50,188],[55,50,189],[-110,60,225]];
function frostlineWingOffset(seat,leadSeat=badlandsSlots[0]){
 return [leadSeat[0]-seat[0],seat[1]-leadSeat[1],leadSeat[2]-seat[2]];
}
function frostlineEscortOffset(e){
 if(e.watchSlot!=null)return frostlineWingOffset(badlandsSlots[e.watchSlot]);
 const index=e.expeditionRole==='tender'?1:e.escortSlot+2;
 return frostlineWingOffset(frostlineCruiserSeats[index],frostlineCruiserSeats[0]);
}
function moveFrostlineConvoy(e,s,dt){
 const r=s.vigilArray,role=e.expeditionRole,watch=e.watchSlot!=null;
 if(role!=='strider'&&role!=='tender'&&!e.arrayEscort)return null;
 const leader=expeditionShip(watch?'selvedge0':'strider');if(!leader)return true;
 const elapsed=r.clock-r.convoyAt-(watch?10:0);
 if(elapsed<=0){e.vel=[0,0,0];return true}
 dt=Math.min(dt,elapsed);
 if(e!==leader){followWingSlot(e,dt,frostlineEscortOffset(e),leader);return true}
 const key=watch?'watchTurn':'cruiserTurn',fix=watch?slateSurveyPoint(63990,300,18210):slateSurveyPoint(63990,150,18110);
 if(!r[key]&&dist(e.pos,fix)<=500){r[key]=true;save()}
 const gate=rescueGate(),standOff=watch?2000:2400;
 const goal=r[key]?V.add(gate.pos,V.mul(V.unit(V.sub(fix,gate.pos)),standOff)):fix;
 const remaining=dist(e.pos,goal),speed=Math.min(700,110+elapsed*35,r[key]?Math.sqrt(2*130*remaining)+5:Infinity);
 steerPatrol(e,goal,speed,dt);return true;
}
function drawFrostlineRangeLights(e,r,t){
 const hull=shipMesh(e.model),basis=V.basis(e.yaw,e.pitch,e.roll);
 if(!hull.rangeLightSeats){
  const bounds=contactTree(hull),height=bounds.hi[1]+1,span=bounds.hi[2]-bounds.lo[2];
  hull.rangeLightSeats=[.18,.34].map(k=>{
   const z=bounds.lo[2]+k*span,hit=meshContact(hull,[0,height,z],[0,-1,0]);
   return hit?[0,height-hit.distance+.025,z]:null;
  }).filter(Boolean);
 }
 for(const [i,seat] of hull.rangeLightSeats.entries()){
  const at=mountToWorld(seat,e.pos,basis,e.scale);
  r.glow(at,'#e9f7ff',e.scale*(.061+.026*Math.max(0,Math.cos(t*3+i*.16))));
 }
}

function drawFrostlineChart(g,coord,width,height,labelZone){
 const project=(x,z)=>coord({pos:slateSurveyPoint(x,0,z)});
 const ellipse=(cx,cz,rx,rz)=>Array.from({length:72},(_,i)=>{
  const t=i*Math.PI/36;return project(cx+rx*Math.cos(t),cz+rz*Math.sin(t));
 });
 const belt=ellipse(81640,2050,20000,30000),basin=ellipse(80122,12444,10000,12000);
 const ca=Math.cos(frostlineLaneAngle),sa=Math.sin(frostlineLaneAngle);
 const corridor=[[-1250,-9000],[1250,-9000],[1250,9000],[-1250,9000]].map(([across,along])=>
  project(71890+ca*across+sa*along,15440-sa*across+ca*along));
 const trace=pts=>{g.moveTo(...pts[0]);for(const point of pts.slice(1))g.lineTo(...point);g.closePath()};
 g.save();g.beginPath();trace(belt);g.clip();
 g.save();
 for(const opening of [basin,corridor]){
  g.beginPath();g.rect(0,0,width,height);trace(opening);g.clip('evenodd');
 }
 g.fillStyle='#ed685824';g.fillRect(0,0,width,height);g.restore();
 g.setLineDash([4,4]);g.strokeStyle='#ed68589d';g.beginPath();trace(belt);g.stroke();
 g.strokeStyle='#91cfb9ae';g.beginPath();trace(basin);g.stroke();g.beginPath();trace(corridor);g.stroke();
 const [x,y]=project(71890,15440);g.restore();labelZone('Cleared mine passage',x,y,'#afdbc9');
}
