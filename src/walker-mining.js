'use strict';

const walkerMiners=[
 ['Union Silver One',-1266,0,-8202,0,0,'Silver'],['Union Copper Two',1186,0,-7120,-80,2,'Copper'],
 ['Union Copper Three',1179,0,-5779,-110,3,'Copper'],['Union Silver Four',-99,0,-8007,0,1,'Silver'],
 ['Silver assay tender',10729,-156,-15171,90,null,'Silver'],['Silversmith Number Five',8509,-156,-16534,95,4,'Silver'],
 ['East Furnace service tender',23022,383,7167,180,null,'Copper'],['East Furnace Six',19467,383,10254,160,7,'Cobalt'],
 ['East Furnace Seven',18233,383,7697,30,5,'Copper'],['East Furnace Eight',19959,383,7606,-20,6,'Copper']
];
const walkerFaces=[
 [-1261,-40,-8361,0,0,0],[-94,-40,-8156,-91,-25,2],[1336,-40,-7158,0,0,0],[1322,-40,-5732,0,0,0],
 [8368,-195,-16527,0,0,0],[18163,342,7563,-65,0,0],[20010,343,7459,0,0,0],[19416,343,10389,0,0,0]
];
const walkerBuildings=[
 ['tank bank',-4666,0,754,90],['tank bank',-4933,0,754,90],['tank bank',-5199,0,754,90],
 ['works',-4808,0,266,0],['works',-5084,0,269,0],['tank rack',11046,-156,-14946,90],['tank rack',11046,-156,-14699,90],
 ['tank rack',23370,383,7191,90],['tank rack',22970,-155,6937,90],['works',23171,385,7191,0,90],['lab',10904,-156,-15169,0]
];
const walkerDeckSeats=Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return [24*Math.sin(a),7,24*Math.cos(a)]});
const minerShoulder=54,minerForearm=62;
function guildMoor(e){return surveyedOreMoor(e)||e?.walkerRig!=null&&e.walkerRig<4}
function dockedWalkerRig(){return (p.system==='Dresden'||p.system==='Edinburgh'||p.system==='Omega-7'||p.system==='Tau-23'||p.system==='Tau-29'||p.system==='Tau-31'||p.system==='Leeds'||p.system==='Manchester')&&p.port&&world.find(e=>guildMoor(e)&&e.name===p.port)}
const excavatorMoorPoints={
 medium:{mount:[.154328,.578537,115.852715],inner:416.887482,outer:469.377960},
 large:{mount:[.154333,130.884949,115.852715],inner:419.527496,outer:472.296906}
};
function mineTransferProduct(system,name){
 if(system==='Dresden')return ashenwaldSite(name)?.product;
 if(system==='Edinburgh'&&name===highfellCutter.name)return highfellCutter.product;
 if(system==='Tau-23'&&berylExtractors.some(s=>s.name===name))return 'Beryllium';
 if(system==='Manchester'&&ironmereExtractors.some(s=>s.name===name))return 'Hydrocarbons';
 if(system==='Leeds'&&greyhavenExtractors.some(s=>s.name===name))return 'Niobium';
 if(system==='Tau-31')return drift31Extractors.find(s=>s.name===name)?.product;
 if(system==='Tau-29')return drift29Extractors.find(s=>s.name===name)?.product;
}
function surveyedOreMoor(e){return !!(e?.saffronStacked||e?.berylRig||equippedExcavator(e))}
function addFreightExcavator(site,operator,geology,faceName){
 const [pitch,yaw,roll]=(site.angles||[0,0,0]).map(a=>a*Math.PI/180);
 const face=site.face&&add('rock',site.name+' · '+faceName,site.face.slice(),{
  ...geology,walkerOutcrop:true,ore:0,hp:Infinity,r:30,scale:30,spin:0,shelfPitch:pitch,yaw,roll});
 const rig=add('traffic',site.name,site.pos.slice(),{
  ...operator,walkerFaceId:face?.id,vesselClass:'Excavator',structure:true,yardBattery:true,model:0,scale:1,r:350,
  yaw:site.yaw*Math.PI/180,health:10000,maxHealth:10000,shield:0,gunIndex:reliefGunIndex(true),retaliating:!!p.walkerAggression?.[site.name]});
 rig.cutterSeats=walkerCutSeats(rig,face);
}
function excavatorMoorFrame(port,craft){
 const spec=excavatorMoorPoints[craft.mooring]||excavatorMoorPoints.medium,basis=V.basis(port.yaw),axis=basis[2];
 const mouth=mountToWorld(spec.mount,port.pos,basis,1),socket=freightSocket(craft);
 const offset=V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1]));
 const at=z=>V.add(mouth,V.mul(axis,z-spec.mount[2]));
 return {planet:false,basis,axis,origin:mouth,mouth,body:port.r,mouthRadius:spec.outer-spec.mount[2],
  inside:V.add(V.add(mouth,V.mul(axis,socket.reach)),offset),entry:at(spec.inner),exit:at(spec.outer),
  bound:5,scale:1,mesh:null,key:'surveyed excavation freight moor'};
}
function excavatorMoorOccupied(pos,r){
 const sites=p.system==='Dresden'&&p.ashenwaldExtractionSurvey?ashenwaldExtractors:p.system==='Edinburgh'&&p.highfellWaterSurvey?[highfellCutter]:p.system==='Manchester'&&p.ironmereExtractionSurvey?ironmereExtractors:p.system==='Leeds'&&p.greyhavenExtractionSurvey?greyhavenExtractors:p.system==='Tau-31'&&p.drift31ExtractionSurvey?drift31Extractors:p.system==='Tau-29'&&p.drift29ExtractionSurvey?drift29Extractors:p.system==='Tau-23'&&p.berylExtractionSurvey?berylExtractors:null;
 if(!sites)return false;
 // The fixed face is real; drifting chips should not materialize in it, a
 // ship on the freight axis, or through the moving cutter machinery.
 return sites.some(s=>{
  if(dist(pos,s.pos)<164+r||s.face&&dist(pos,s.face)<30+r)return true;
  const basis=V.basis(s.yaw*Math.PI/180);
  return Object.values(excavatorMoorPoints).some(q=>segmentGap(
   mountToWorld(q.mount,s.pos,basis,1),mountToWorld([q.mount[0],q.mount[1],q.outer],s.pos,basis,1),pos)<12+r);
 });
}
const freightSockets=new WeakMap(),freightLatchTime=.95;
function freightSocket(craft){
 const mesh=shipMesh(craft.model),scale=craft.scale||pilotHullScale;
 if(!freightSockets.has(mesh))freightSockets.set(mesh,new Map());
 const fittings=freightSockets.get(mesh);
 if(!fittings.has(scale)){
  const front=contactTree(mesh).hi[2],start=front+1;
  const hit=meshContact(mesh,[0,0,start],[0,0,-1]);
  let seat=[0,0,hit?start-hit.distance:front];
  if(!hit){
   for(let i=2;i<mesh.p.length;i+=3)if(mesh.p[i]===front){seat=mesh.p.slice(i-2,i+1);break}
  }
  seat=V.mul(seat,scale);
  const reach=front*scale+2.2;
  fittings.set(scale,{seat,reach,length:reach-seat[2]});
 }
 return fittings.get(scale);
}
function walkerMoorFrame(port,craft=ship()){
 if(surveyedOreMoor(port))return excavatorMoorFrame(port,craft);
 const basis=V.basis(port.yaw,port.pitch,port.roll),side=craft.mooring==='large'?1:-1;
 const mouth=mountToWorld([side*20,-3,68.2],port.pos,basis,1),axis=basis[2];
 const socket=freightSocket(craft),nose=socket.reach;
 const offset=V.sub(V.mul(basis[0],socket.seat[0]),V.mul(basis[1],socket.seat[1]));
 const at=n=>V.add(mouth,V.mul(axis,n));
 return {planet:false,basis,axis,origin:mouth,mouth,body:port.r,mouthRadius:nose+18,inside:V.add(at(nose),offset),exit:V.add(at(146+nose),offset),
  bound:6,scale:1,mesh:null,key:'external freight moor'};
}
function walkerTransferCamera(port){
 if(lastPortTab==='collarWindow'&&surveyedOreMoor(port)&&(mode==='station'||flight.sequence?.kind==='launch')){
  const {mouth,basis}=walkerMoorFrame(port);
  return lookAt(mountToWorld([-15,6,8],mouth,basis,1),V.add(mouth,V.mul(basis[2],2)),.87,basis[1]);
 }
 if(equippedExcavator(port))return drift29TransferCamera(port);
 if(port.berylRig||port.saffronStacked)return berylTransferCamera(port);
 const b=V.basis(port.yaw,port.pitch,port.roll),side=ship().mooring==='large'?1:-1;
 const eye=mountToWorld([side*43,9,90],port.pos,b,1),at=mountToWorld([side*18,-4,62],port.pos,b,1);
 return lookAt(eye,at,.96,b[1]);
}
function renderWalkerTransfer(port,dt){
 p.walkerGasTime=(p.walkerGasTime||0)+dt;
 const frame=walkerMoorFrame(port),b=frame.basis,axis=V.mul(frame.axis,-1);
 Object.assign(flight,{pos:frame.inside.slice(),yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),roll:-deckRoll(b),
  direction:[V.mul(b[0],-1),b[1],axis],vel:[0,0,0],speed:0,throttle:0});
 const camera=freightPatrolMoor(port)&&lastPortTab==='skidWindow'?(port.berylRig||port.hollowRig?berylRailCamera(port):cedarProcessCamera(port)):equippedExcavator(port)&&lastPortTab==='cutWindow'?drift29CutterCamera(port):walkerTransferCamera(port);
 renderWorld(camera,true,r=>drawPilotHull(r));
}
function walkerJawClosure(e,side){
 const train=side<0?claimMoorOwner(e,0):null;
 if(train)return claimJawClosure(train);
 if(side!==(ship().mooring==='large'?1:-1)||!ship().mooring)return 0;
 const s=flight.sequence;
 if(s?.port===e)return smoothStep(clamp((s.kind==='launch'?freightLatchTime-s.t:s.t-s.berthRoute.duration)/freightLatchTime,0,1));
 return mode==='station'&&p.port===e.name?1:0;
}
function visitFreightJaws(r,key,mouth,basis,width,closure){
 const length=Math.hypot(width-.18,1.24),angle=.12+(Math.atan2(width-.18,-1.24)-.12)*closure;
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4,radial=[Math.cos(a),Math.sin(a),0],radius=width+.8;
  const pos=mountToWorld(V.mul(radial,radius),mouth,basis,1);
  const local=[-radial[0]*Math.sin(angle),-radial[1]*Math.sin(angle),-Math.cos(angle)];
  const dir=worldWeaponAxis(local,basis),axes=lookAt([0,0,0],dir,basis[2]).basis;
  r.mesh(key,()=>Landmarks.freightJaw(length),pos,1,axes,23);
 }
}
// The upper head rises during the last leg, holds until the probe has
// withdrawn, then reels home. Derive both motions from the saved route clock.
function oreTransferPose(port,size){
 const idle={lift:0,lock:0},seated={lift:1,lock:1};
 if(getE(port.id)!==port)return idle; // static notebook model
 const approaching=(age,duration)=>({
  lift:smoothStep(clamp((age-duration+10)/9,0,1)),
  lock:smoothStep(clamp((age-duration)/freightLatchTime,0,1))
 });
 const releasing=age=>({
  lift:1-smoothStep(clamp((age-freightLatchTime-.5)/6,0,1)),
  lock:1-smoothStep(clamp(age/freightLatchTime,0,1))
 });
 if(ship().mooring===size){
  const s=flight.sequence;
  if(s?.port===port)return s.kind==='launch'?releasing(s.t):approaching(s.t,s.berthRoute.duration);
  if(mode==='station'&&p.port===port.name)return seated;
 }
 if(size==='medium'&&port.saffronStacked){
  const train=claimMoorOwner(port,0);
  if(train)return {lift:0,lock:claimJawClosure(train)};
 }
 if(!freightPatrolMoor(port))return idle;
 const carrier=world.find(e=>!e.dead&&e.mooring===size&&e.npcPort?.port===port.id&&e.npcPort.phase!=='queue');
 if(!carrier)return idle;
 const v=carrier.npcPort;
 if(v.phase==='approach')return approaching(v.age,v.berthRoute.duration);
 if(v.phase==='launch')return releasing(v.age);
 return seated;
}
function visitOreTransfer(port,r,basis){
 const lower=excavatorMoorPoints.medium.mount,upper=excavatorMoorPoints.large.mount;
 const at=point=>mountToWorld(point,port.pos,basis,1),lowPump=!!port.berylRig;
 r.mesh('ore manifold '+lowPump,()=>Landmarks.oreManifold(lowPump),at(lower),1,basis,23);
 for(const size of ['medium','large']){
  const {lift,lock}=oreTransferPose(port,size),raised=size==='large';
  const head=raised?V.mix([upper[0],lower[1]+22,upper[2]],upper,lift):lower;
  if(raised){
   // The youngest section slides into the eight-metre guide. Its bottom
   // disappears inside the housing before a whole link is removed.
   for(let y=head[1];y>lower[1]+8;y-=8){
    r.mesh('ore feed hose',Landmarks.oreFeedSection,at([head[0]+5.4,y,head[2]-8]),1,basis,23);
   }
  }
  const mouth=at(head);
  r.mesh('ore transfer head '+size,()=>Landmarks.oreTransferHead(raised),mouth,1,basis,23);
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3,axes=V.basis(0,0,angle).map(v=>worldWeaponAxis(v,basis));
   const shoe=mountToWorld([1.87-1.12*lock,0,1.1],mouth,axes,1);
   r.mesh('ore locking shoe',Landmarks.oreLockShoe,shoe,1,axes,23);
   if(r.glow&&lock>0)r.glow(mountToWorld([4.15,0,1.1],mouth,axes,1),lock===1?'#74f3ba':'#ffae4e',.42);
  }
 }
}
function visitWalkerJaws(e,r,basis){
 for(const side of [-1,1]){
  const mouth=mountToWorld([side*20,-3,68.2],e.pos,basis,1);
  visitFreightJaws(r,'freight jaw '+side,mouth,basis,side<0?3:4.6,walkerJawClosure(e,side));
 }
}
function showWalkerMoor(port,tab){
 const iceWorks=equippedExcavator(port),hasCutters=iceWorks&&!!port.cutterSeats,cutting=hasCutters&&tab==='cutWindow',process=freightPatrolMoor(port)&&tab==='skidWindow',close=surveyedOreMoor(port)&&tab==='collarWindow',view=cutting||process||close||tab==='moorWindow';mode='station';page='station';lastPortTab=view?tab:'market';
 const tabs='<nav class="tabs">'+button('Commodity exchange','dock:market',view?'tab':'tab active')+button('Transfer camera','dock:moorWindow',view?'tab active':'tab')+'</nav>';
 const body=view?'':counterBody('goods'),foot=(iceWorks?esc(DisplayNames.text(port.faction))+' · '+(port.ashenwaldRig?ashenwaldOres[port.walkerMineral].skid:port.greyRig?(hasCutters?'Ore screens':'Assay bins'):port.walkerMineral==='Water'?'Melt skid':port.walkerMineral==='Oxygen'?'Oxygen cell bank':'Carbon separator')+' · ':'')+esc(ship().name)+' · '+esc(ship().mooring)+' mooring · '+esc(walkerWorkOrder(port));
 if(view){
  setBackdrop('');overlay.style.display='none';ui.className='hearth-meeting';
  const collar=surveyedOreMoor(port)?button(close?'Transfer camera':'Coupler close-up','dock:'+(close?'moorWindow':'collarWindow'),'act'):'';
  const detail=port.berylRig||port.hollowRig?'Loading rail':'Process skid';
  const angle=collar+((hasCutters||process)?button(cutting||process?'Freight coupling':'Cutter watch','dock:'+(cutting||process?'moorWindow':'cutWindow'),'act'):'')+(freightPatrolMoor(port)&&!process?button(detail,'dock:skidWindow','act'):'')+(process&&hasCutters?button('Cutter watch','dock:cutWindow','act'):'');
  ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+(process?detail:cutting?'Cutter watch':close?'Coupler close-up':'Transfer camera')+'</span><h1>'+esc(port.name)+'</h1></div></header><nav class="wager-windows">'+angle+button('Commodity exchange','dock:market','act')+button('Release mooring','launch','act primary')+'</nav>';ensurePadFocus();
 }else{shell('Freight transfer',port.name,body,foot,tabs,'');overlay.style.display='none';mountViewer()}
 renderWalkerTransfer(port,0);
}
function isWalkerRig(e){return e.walkerRig!=null||!!e.walkerPlatform}
function placeWalkerWorks(){
 const rad=Math.PI/180,faces=walkerFaces.map(([x,y,z,pitch,yaw,roll],i)=>add('rock','Excavation face '+(i+1),[x,y,z],{
  walkerOutcrop:true,walkerFace:i,walkerGeology:'ore',ore:0,hp:Infinity,r:30,scale:30,model:9+i,yaw:yaw*rad,roll:roll*rad,shelfPitch:pitch*rad,spin:0}));
 const factions=['Independent Miners Guild','Kruger Minerals','Daumann Heavy Construction'];
 const battery={structure:true,yardBattery:true,model:0,scale:1,shield:0,gunIndex:reliefGunIndex(true),health:10000,maxHealth:10000};
 for(const [i,[name,x,y,z,yaw,index,mineral]] of walkerMiners.entries()){
  const saffronStacked=i<4&&p.saffronMiningSurvey===1;
  const e=add('traffic',name,[x,y,z],{...battery,walkerRig:i,saffronStacked,vesselClass:index==null?'Mine service tender':'Excavator',walkerMineral:mineral,walkerFaceId:index==null?null:faces[index].id,
   r:saffronStacked?350:index==null?95:180,yaw:yaw*rad,faction:factions[i<4?0:i<6?1:2],retaliating:!!p.walkerAggression?.[name]});
  e.cutterSeats=walkerCutSeats(e,index==null?null:faces[index]);
 }
 add('traffic','East Furnace maintenance platform',[23403,-170,7190],{...battery,walkerPlatform:true,vesselClass:'Service platform',r:58,faction:factions[2],yaw:-Math.PI/2,retaliating:!!p.walkerAggression?.['East Furnace maintenance platform']});
 for(const [i,[part,x,y,z,yaw,pitch=0]] of walkerBuildings.entries()){
  add('installation',({works:'Ore preparation hall',lab:'Mine assay office','tank bank':'Union storage battery','tank rack':'Pressure tank rack'})[part]+' '+(i+1),[x,y,z],{
   veilPart:part,walkerBuilding:true,r:contactTree(veilSolidMesh(part)).radius,scale:1,yaw:yaw*rad,pitch:pitch*rad});
 }
}
function walkerCutSeats(e,face){
 if(!face)return null;
 const b=V.basis(e.yaw,e.pitch,e.roll),target=V.sub(face.pos,e.pos);
 return [-1,1].map(side=>{
  const root=[side*16,-12,-45],origin=mountToWorld(root,e.pos,b,1);
  const aim=V.add(face.pos,V.add(V.mul(b[0],side*9),V.mul(b[1],2)));
  const axis=V.unit(V.sub(aim,origin)),hit=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,origin,axis);
  return hit?b.map(v=>V.dot(v,V.sub(V.add(origin,V.mul(axis,hit.distance)),e.pos))):b.map(v=>V.dot(v,target));
 });
}
function walkerArms(e,t,basis){
 if(e.greyRig===2)return [];
 return [-1,1].map((side,i)=>{
  const root=[side*16,-12,-45],beat=(t*.16+e.walkerRig*.31+i*.42)%1;
  const feed=.5-.5*Math.cos(beat*Math.PI*2);
  const seat=e.cutterSeats?.[i],point=seat?V.add(seat,[side*Math.sin(beat*Math.PI*2)*.45,0,2.5*(1-feed)]):[side*28,0,-76];
  const direction=V.unit(V.sub(point,root)),span=clamp(dist(root,point),12,minerShoulder+minerForearm-.02);
  const along=(minerShoulder**2-minerForearm**2+span*span)/(2*span);
  const rise=Math.sqrt(Math.max(0,minerShoulder**2-along**2));
  const bias=[side*.72,.86,0],normal=V.unit(V.sub(bias,V.mul(direction,V.dot(bias,direction))));
  const joint=V.add(root,V.add(V.mul(direction,along),V.mul(normal,rise))),tip=V.add(root,V.mul(direction,span));
  return {root:mountToWorld(root,e.pos,basis,1),joint:mountToWorld(joint,e.pos,basis,1),tip:mountToWorld(tip,e.pos,basis,1),beat,side};
 });
}
function miningClock(e){return (e.furnaceMiner?p.furnaceShiftTime:p.walkerGasTime)||0}
let minerBuild=null;
function prepareDistantMiners(){
 minerBuild?.end();
 if(!renderer?.gl||typeof Worker==='undefined')return;
 const pending=world.filter(e=>!e.dead&&Number.isInteger(e.walkerRig)&&!e.walkerPlatform&&
  !Landmarks.preparedMiner(e.walkerRig,e.saffronStacked));
 if(!pending.length)return;
 let worker,timer;
 function end(){
  clearTimeout(timer);worker?.terminate();
  if(minerBuild?.end===end)minerBuild=null;
 }
 function next(){
  const e=pending.pop();
  if(!e)return end();
  const id=e.walkerRig,stacked=!!e.saffronStacked,site=ashenwaldMachine.get(id);
  if(Landmarks.preparedMiner(id,stacked))return next();
  worker.postMessage({id,stacked,assay:site&&{product:site.product,paint:site.paint}});
 }
 try{
  worker=new Worker(new URL('src/miner-worker.js',document.baseURI));
  minerBuild={end};
  timer=setTimeout(end,12000);
  worker.onerror=event=>{event.preventDefault();end()};
  worker.onmessageerror=end;
  worker.onmessage=({data})=>{
   if(minerBuild?.end!==end)return;
   Landmarks.preparedMiner(data.id,data.stacked,data.geometry);
   next();
  };
  next();
 }catch{end()}
}
function minerHullKey(e){return 'walker excavator '+e.walkerRig+(e.saffronStacked?' stacked':'')}
function visitWalkerRig(e,r,basis,t=miningClock(e)){
 if(e.walkerPlatform){r.mesh('walker service deck',Landmarks.walkerServiceDeck,e.pos,1,basis,23);drawDefenseBattery(e,r,t);return}
 r.mesh(minerHullKey(e),()=>Landmarks.walkerMiner(e.walkerRig,e.saffronStacked),e.pos,1,basis,23);
 if(e.ironRig)visitIronmereProcess(e,r,basis,t);
 if(e.furnaceMiner)r.mesh('furnace assay hoppers',Landmarks.assayHoppers,e.pos,1,basis,23);
 if(surveyedOreMoor(e))visitOreTransfer(e,r,basis);
 else if(guildMoor(e))visitWalkerJaws(e,r,basis);
 for(const arm of walkerArms(e,t,basis)){
  const a=lookAt(arm.root,arm.joint).basis,b=lookAt(arm.joint,arm.tip).basis;
  r.mesh('miner link upper',()=>Landmarks.miningLink(minerShoulder),arm.root,1,a,23);
  r.mesh('miner link lower',()=>Landmarks.miningLink(minerForearm),arm.joint,1,b,23);
  const spin=V.basis(0,0,e.cutterSeats?(t*2.6+e.walkerRig)*arm.side:0).map(axis=>worldWeaponAxis(axis,b));
  r.mesh('miner cutter head',Landmarks.miningCutter,arm.tip,1,spin,23);
  if((e.furnaceMiner||equippedExcavator(e))&&r.glow){
   const hopper=mountToWorld([arm.side*15,-6,-36],e.pos,basis,1);
   // Stagger the fines so the two intake streams follow their own cutter's stroke.
   for(let j=0;j<8;j++){
    const travel=(t*.85+j/8+arm.beat*.17)%1;
    const bite=.5-.5*Math.cos((arm.beat-travel*.19)*Math.PI*2);
    if(bite<.48)continue;
    const grain=V.mix(arm.tip,hopper,travel);
    const arc=Math.sin(travel*Math.PI);
    const pos=V.add(grain,V.add(V.mul(basis[1],arc*(2+j%3)),V.mul(basis[0],arc*Math.sin(j*2)*1.4)));
    r.glow(pos,(e.highfellRig||e.hollowRig||e.cedarRig)?(j%3?'#64777a':'#b6c8c9'):(j%3?'#905847':'#b8a180'),(.23+.25*arc)*bite);
   }
  }
  if(r.glow&&e.cutterSeats&&arm.beat>.34&&arm.beat<.67){
   const sparks=.4+.6*Math.sin(arm.beat*120)**2;
   r.glow(arm.tip,'#ffc779',2.7*sparks);
   for(let j=0;j<3;j++){
    const age=(arm.beat*17+j*.33)%1;
    const q=V.add(arm.tip,V.add(V.mul(b[0],arm.side*(1+j)*age),V.mul(b[1],5*age-3*age*age)));
    r.glow(q,'#db8545',.45*(1-age));
   }
  }
 }
 drawDefenseBattery(e,r,t);
 if(equippedExcavator(e))drawDrift29RunningLights(e,r,basis,t);
 else if(r.glow&&((t+e.walkerRig*.35)%2.7)<.26)r.glow(mountToWorld([-6,33.5,18],e.pos,basis,1),'#e7ece0',1.2);
}
function walkerRigContact(e,against){
 let first=null;const b=V.basis(e.yaw,e.pitch,e.roll);
 visitWalkerRig(e,{mesh:(key,build,pos,scale,axes)=>{const hit=against(build(),pos,axes,scale);if(hit&&(!first||hit.distance<first.distance))first=hit}},b);return first;
}
function walkerBattery(e,i,base){
 const first=e.walkerPlatform||i<4,velocity=first?1000:1222.2;
 const damage=e.walkerPlatform?26.35:i<4?12.45:i<8?4.11:6.23;
 return {...base,rate:2,projectileSpeed:velocity,range:velocity*(first?1.2:.9),damage,shieldDamage:damage*base.shieldDamage/base.damage};
}
function walkerClearBore(e,i,axis){
 const gun=defenseBatteryPose(e,i),basis=V.basis(e.yaw,e.pitch,e.roll),origin=V.add(gun.muzzle,V.mul(axis,.5));
 const hull=e.walkerPlatform?Landmarks.walkerServiceDeck():Landmarks.walkerMiner(e.walkerRig,e.saffronStacked);
 if(orientedMeshContact(hull,e.pos,basis,1,origin,axis,e.r*2))return false;
 if(e.walkerPlatform)return true;
 if(e.furnaceMiner&&orientedMeshContact(Landmarks.assayHoppers(),e.pos,basis,1,origin,axis,e.r*2))return false;
 const face=getE(e.walkerFaceId);
 if(face&&orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,origin,axis,400))return false;
 for(const arm of walkerArms(e,miningClock(e),basis)){
  if(orientedMeshContact(Landmarks.miningLink(minerShoulder),arm.root,lookAt(arm.root,arm.joint).basis,1,origin,axis,240)||
    orientedMeshContact(Landmarks.miningLink(minerForearm),arm.joint,lookAt(arm.joint,arm.tip).basis,1,origin,axis,240))return false;
 }
 return true;
}
const walkerShiftRadio=[
 {speaker:'Vera Keene',
  silver:'Silver face. Watch the second head. My brother painted that yellow stripe so we could see its elbow from the bridge.',
  copper:'The copper is coming out in sheets today. Give us the stern crossing. I have two people on the forward rail.',
  lead:'I signed five silver bars onto the Five Bells. Last fix was east of here and three hundred metres below the chart. There were nine gun crews aboard.',
  warning:'Hold your fire. My brother is out there on that rail.',hostile:'Both gun crews have you. Get clear of the claim.'},
 {speaker:'Tomas Renn',
  silver:'That bright seam is silver. It took our last cutter tooth clean off. We found it in the sieve at shift change.',
  tender:'We have both heads folded for the assay. My daughter is on her first shift in that office. She weighs every sample twice.',
  lead:'Listen below the western oxygen pocket. Three raiders went in. Only two of the distress calls were on the same frequency.',
  warning:'Stop shooting. The assay launch has people aboard.',hostile:'Clear our working area. I have called both watches.'},
 {speaker:'Luz Arroyo',
  copper:'Blue on the teeth and red in the bin. Copper. The trick is slowing the feed before the next pocket gives way.',
  cobalt:'Cobalt face. That tapping is the cutter loading up. I would sooner hear it than trust a needle in the red.',
  tender:'We are pulling the heads for service. Stand away from the folded arms. The accumulator still holds pressure.',
  platform:'Keep the outer lifts clear. My crew has a pressure vessel coming up for inspection.',
  lead:'I used to load engine parts on the Aster Chain. Four blue pods. Even if the train is cold, each pod has its own release.',
  warning:'Cut your fire. My crew is outside the pressure doors.',hostile:'Those sights are on you. Turn away from the works.'}
];
const furnaceShiftRadio={
 speaker:'Luz Arroyo',
 diamond:'See the red dust coming off the port head? We keep the little black stones. My mother wore one on a bit of copper wire.',
 lead:'I signed the slip for the One Carat. One stone in a box built for twenty. Look east of here, just above the plane.',
 warning:'Ease off that trigger. My sister is changing the filters under the bridge.',
 hostile:'You put a round through the dust line. Stay clear while I get her inside.'
};
function walkerShift(e){if(e.ashenwaldRig)return ashenwaldShift;if(e.highfellRig)return highfellShift;if(e.ironRig)return ironmereShift;if(e.greyRig)return greyhavenMineShift;if(e.cedarRig)return e.faction===drift31Project?drift31ReclamationShift:drift31Shift;if(e.hollowRig)return e.walkerMineral==='Water'?juniperShift:drift29Shift;if(e.berylRig)return berylShift;if(e.furnaceMiner)return furnaceShiftRadio;return walkerShiftRadio[e.walkerPlatform||e.walkerRig>=6?2:e.walkerRig>=4?1:0]}
function angerWalkerRig(e){
 if(!e.retaliating){e.retaliating=true;(p.walkerAggression??={})[e.name]=true;const crew=walkerShift(e);say(crew.warning,crew.speaker,1)}
}
function walkerWorkOrder(e){
 if(e.greyRig===2)return 'Niobium assay and freight transfer';
 if(e.walkerPlatform)return 'Pressure tests and boom servicing';
 if(e.furnaceMiner)return 'Diamond assay · paired lava cutters and dust separators';
 return e.cutterSeats?e.walkerMineral+' extraction · two rotary cutters':'Moored for '+e.walkerMineral.toLowerCase()+' assay and cutter service';
}
function hailWalkerRig(e){
 if(!isWalkerRig(e))return false;
 const crew=walkerShift(e);
 if(isHostile(e)){say(crew.hostile,crew.speaker,1);return true}
 const history=p.walkerHails??={},visits=history[e.name]||0;
 const key=visits%2?'lead':e.walkerPlatform?'platform':e.cutterSeats?e.walkerMineral.toLowerCase():'tender';
 say(crew[key],crew.speaker,1);
 const lead=e.furnaceMiner||surveyedOreMoor(e)?e.name:crew.speaker;
 if(key==='lead'&&!p.walkerLeads?.[lead]){
  (p.walkerLeads??={})[lead]=true;log(crew.speaker+' aboard '+e.name+' · '+crew.lead);
 }
 history[e.name]=visits+1;save();return true;
}
function scanWalkerRig(e){
 const weapons=Array.from({length:defenseGunCount(e)},(_,i)=>{
  const tier=e.walkerPlatform?3:i<4?1:i<8?2:3,spec=walkerBattery(e,i,U.guns[e.gunIndex]);
  return {label:'Emplacement '+(i+1),name:e.walkerPlatform?'Platform turret':'Excavator turret',tier,rate:spec.rate,range:Math.round(spec.range)};
 });
 e.scanned=true;e.scanStarted=simTime;e.scanReport={time:simTime,weapons,ship:e.name,role:e.walkerPlatform?'Service platform':'Mining vessel',
  faction:e.faction,shield:0,shieldType:'Pressure bulkheads',activity:walkerWorkOrder(e),cargo:{}};
 if(guildMoor(e))e.scanReport.activity+=' · medium and large freight moors';
 observeContact(e,'Installation scan');notify('Survey complete · '+weapons.length+' emplacements · '+e.scanReport.activity,4200);save();return true;
}

function updateWalkerCutters(dt){
 if(dt<=0)return;
 for(const e of world){
  if(!e.cutterSeats||dist(e.pos,flight.pos)>430)continue;
  for(const arm of walkerArms(e,miningClock(e),V.basis(e.yaw,e.pitch,e.roll))){
   // Sound the feed as the teeth take load. Entering range midway through a cut stays quiet.
   if(arm.beat>=.41&&arm.beat<.41+Math.min(.1,dt*.16))soundAt('cutter',arm.tip,{kind:e.walkerMineral});
  }
 }
}
