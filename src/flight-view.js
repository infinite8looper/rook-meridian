'use strict';
// The pilot's own mine keeps its bracket and edge marker, in caution amber instead of the red of a hostile contact.
const ownMineColor='#ffc481';
function contactMarkerColor(e,important=false,marked=false){const ownMine=e.kind==='mine'&&e.owner==='player',band=contactDisposition(e),hostile=band==='Hostile'||e.kind==='mine';return e.kind==='waypoint'?'#c99aff':ownMine?ownMineColor:marked?'#ffc481':hostile?'#ff7d72':band==='Friendly'?'#8be6bd':important?'#ffc481':e.kind==='salvage'||e.kind==='escort'?'#8be6bd':'#d7e0e7'}
const overlay=$('#overlay'),pen=overlay.getContext('2d');let hudClock=0,lastRender=0,fps=60;

function skinFor(e){
 if(e.wagerRival)return '#d6953a';
 if(isDappleMare(e))return '#4d9c85';
 if(e.model===32&&(e.passageRole==='wing'||e.paleArrivalRole==='wing'))return '#d75f1e';
 if(e.cutterSlot!=null)return '#d5d6ce';if(e.reliefShip&&'tint' in e)return e.tint;if(e.claimTrain||e.claimEscort)return freightLivery(e);if(vollWingSlot(e)!=null)return '#72765a';return isHostile(e)?'#b94331':isFriendly(e)?'#4d9c85':e.kind==='escort'?'#ce984a':null}
function shipMesh(i,tint){let name=Models.names[i]||U.ships[i]?.name;return imported?.meshes?.get(name?.toLowerCase())||Models.ship(i,tint)}
const signalSockets=new WeakMap();
function hullSignalSockets(mesh){
 if(mesh.runningLights?.length)return mesh.runningLights;
 if(!signalSockets.has(mesh)){
  // Imported hulls can lack lamp metadata. Seat the flash on each outermost wing vertex.
  const sides=[{side:-1,pos:null},{side:1,pos:null}];
  for(let i=0;i<mesh.p.length;i+=3)for(const lamp of sides){
   if(!lamp.pos||lamp.side*(mesh.p[i]-lamp.pos[0])>0)lamp.pos=[mesh.p[i],mesh.p[i+1],mesh.p[i+2]];
  }
  signalSockets.set(mesh,sides.filter(lamp=>lamp.pos));
 }
 return signalSockets.get(mesh);
}
function drawShip(index,pos,scale,basis,tint,plume=1,r=renderer,portDriveOut=false,signal=false,clock=worldClock,socketPower=null,hullFinish=null,jumpDrive=0,body=null){let k='h'+index+(tint||'');const heron=index===43&&isGlassHeron(body);
 const importedMesh=!heron&&imported?.meshes?.get(Models.names[index]?.toLowerCase());
 if(heron)k='glass-heron';
 const compact=(index===7||index===10||index===32||index===33)&&r.gl===null&&!importedMesh;
 if(compact)k+='-compact';
 const torn=portDriveOut&&index===33&&body?.yardTug&&!importedMesh;
 if(torn)k+='-breach';
 const wounds=index===37&&!importedMesh?deckWoundKey(body):'';k+=wounds;
 r.mesh(k,heron?Models.glassHeron:()=>importedMesh||(wounds?deckWoundMesh(body,Models.ship(index,tint||undefined)):Models.ship(index,tint||undefined,compact,torn)),pos,scale,basis,hullFinish&&!importedMesh?{mode:0,hullFinish}:0);
 const cached=r.cache.get(k)?.m;if(!cached)return;
 if(body&&!importedMesh){
  // Match Kade's rendezvous call to the light on the actual lead ship.
  if(body.passageRole==='lead'&&cached.rendezvousLamp&&p.mission?.passage?.phase==='meet'){
   const mast=mountToWorld(cached.rendezvousLamp,pos,basis,scale);
   const pulse=.25+.75*Math.pow(.5+.5*Math.cos(clock*4.4),4);
   r.glow(mast,'#f4feff',Math.max(scale*.45,dist(mast,r.cam.eye)*.012)*pulse);
  }
  if(body.passageRole==='wing'&&cached.sealLamps&&dist(r.cam.eye,pos)<820){
   const waiting=p.mission?.passage?.phase==='meet';
   for(const lamp of cached.sealLamps){
    const point=mountToWorld(lamp,pos,basis,scale);
    if(V.dot(V.sub(r.cam.eye,point),basis[0])*lamp[0]>0)
     r.glow(point,waiting?'#ffffff':p.passageScanned?'#70ffb8':'#51d7ff',scale*(waiting?.13:p.passageScanned?.086:.061+.027*Math.cos(clock*5)));
   }
  }
  const role=body.witnessRole||body.witnessDeparture;
  if(index===7&&(role==='lighter'||body.rellLighter))drawRellLighter(r,body,pos,scale,basis,clock,cached);
  if(index===6&&role?.startsWith('navy'))drawShearFlight(r,body,pos,scale,basis,clock,cached);
 }
 if(dist(r.cam.eye,pos)<scale*340){
  // Amber double flash on the actual freight sockets, staggered down the line.
  if(body?.glassStandby!=null&&!body.retaliating){
   const phase=(clock+3-body.glassStandby*.34)%3;
   const flash=Math.exp(-180*(phase-.16)**2)+Math.exp(-180*(phase-.43)**2);
   for(const lamp of cached.runningLights||[]){
    const point=mountToWorld(lamp.pos,pos,basis,scale);
    r.glow(point,'#ffad51',Math.min(scale*.34,dist(r.cam.eye,point)*.003)*(.58+.60*flash));
   }
  }else for(const lamp of signal?hullSignalSockets(cached):cached.runningLights||[]){
   const cycle=((clock+(index%7)*.13)%2.4),strobe=!body?.cedarHaul?.signal&&(cycle<.08||cycle>.18&&cycle<.24);
   const lit=signal&&(!body?.signalPortOnly||lamp.side<0);
   r.glow(mountToWorld(lamp.pos,pos,basis,scale),lit?'#fff2ca':lamp.color||(lamp.side>0?'#67e4ab':'#ff7663'),scale*(lit?.9:strobe?.24:.065));
  }
 }
 if(index===41&&!importedMesh&&dist(r.cam.eye,pos)<scale*180){
  const reading=.5+.5*Math.cos(clock*2.4);
  r.glow(mountToWorld([1.28,.535,.15],pos,basis,scale),plume>0?'#83d4ec':'#ff9362',scale*(.08+.14*reading));
 }
 if(cached.escortDrive||cached.exhaust?.some(socket=>socket.cuff))drawDriveCollars(r,cached,pos,scale,basis,plume,portDriveOut,socketPower);
 drawDriveExhaust(r,cached,pos,scale,basis,plume,index,portDriveOut,clock,socketPower,body,jumpDrive);
}
function drawDriveExhaust(r,cached,pos,scale,basis,plume,index,portDriveOut,clock,socketPower,body,jumpDrive){
 const cooling=plume<=0;
 if(cooling&&!coolingDrives(r,body,clock))return;
 const sockets=cached.exhaust?.length?cached.exhaust:[{x:-.55,y:0,z:-1.7,r:.12},{x:.55,y:0,z:-1.7,r:.12}];
 const axis=V.mul(basis[2],-1),eye=V.sub(r.cam.eye,pos),rear=V.dot(V.unit(eye),axis);
 for(const [slot,socket] of sockets.entries()){
  const strength=portDriveOut&&socket.x<0?0:socketPower?socketPower(slot,sockets):plume;
  // A damaged drive can shut down while its neighbor keeps burning.
  // Extinguish its light immediately and let previously emitted gas clear.
  if(strength<=0&&!(body&&r.driveWakes?.get(body)?.[slot]?.lastBurn>clock-.5))continue;
  const radius=(socket.r||.12)*scale,origin=mountToWorld([socket.x,socket.y,socket.z],pos,basis,scale);
  const fuel=socket.fuel||[.96,.48,.22],phase=clock*9+socket.x*2.4+index;
  if(r.jets){
   // The passage stretches the running drive, even while the helm reads zero thrust.
   const trail=jumpDrive?V.mix(fuel,[1,.055,.17],.91*jumpDrive):fuel;
   queueDriveJet(r,origin,axis,radius,strength>0?strength+5.6*jumpDrive:0,trail,phase,1+.52*jumpDrive,body,slot,clock,basis[0]);
  }
  // Kade leads through dense ice, often outside the working range of
  // the damaged projector. Bloom from the actual nozzles stays visible
  // down the corridor, then resolves into the normal thrust plume.
  if(body?.icePilot&&body.outlawRole==='kade'&&rear>.1&&strength>0){
   const gap=V.len(eye),fade=smoothStep(clamp((gap-140)/240,0,1))*smoothStep(clamp((2200-gap)/550,0,1));
   const power=fade*Math.min(1,strength*1.4)*rear;
   if(power>.01){
    const edge=V.add(origin,V.mul(axis,radius*1.4));
    r.glow(edge,[.31*power,.63*power,power],gap*(r.gl?.022:.045));
    r.glow(edge,[power,power,power],gap*(r.gl?.008:.016));
   }
  }
  if(strength>0&&rear>-.12){
   const size=radius*(socket.liner?1.6:2+1.5*Math.max(0,rear));
   r.glow(origin,fuel,size*Math.min(1,Math.sqrt(strength)));
  }
 }
}
const pilotHullScale=2.25;
function drawManeuverJets(r,craft,hull){
 if(!hull.maneuverPorts||!r.jets)return;
 const {pos,direction,sideThrust,turnThrust}=craft;
 // A brake can fire on the opposite side while the previous gas
 // still travels outward. Keep each valve's cold clock separate from
 // the main drives and from the neighboring, independently fired pair.
 const drives=r.maneuverBodies??=new WeakMap();
 let ports=drives.get(craft);
 if(!ports||ports.hull!==hull.maneuverPorts){
  ports={hull:hull.maneuverPorts,sources:hull.maneuverPorts.map((_,i)=>({id:i+1,maneuver:true}))};
  drives.set(craft,ports);
 }
 for(const [i,port] of hull.maneuverPorts.entries()){
  const demand=clamp(-port.side*(sideThrust+(port.fore?turnThrust:-turnThrust)),0,1);
  const effort=demand>=.04?demand:0,source=ports.sources[i];
  source.vel=craft.vel;
  if(!effort&&!coolingDrives(r,source,worldClock))continue;
  const mouth=mountToWorld(port.pos,pos,direction,pilotHullScale),axis=V.mul(direction[0],port.side);
  const phase=worldClock*9+port.side+(port.fore?2:0);
  queueDriveJet(r,mouth,axis,port.r*pilotHullScale,effort*3.5,[.36,.68,1],phase,
   1,source,0,worldClock,direction[2]);
 }
}
function passageShipLighting(ordinary,basis,weight,linear){
 // The aperture is forward of the ship. The weaker side reflection reveals the panel edges.
 const ray=(x,y,z)=>V.unit(mountToWorld([x,y,z],[0,0,0],basis,1));
 const rays=[{axis:ray(.15,.15,1),rgb:[.36,.51,.83]},{axis:ray(-1,.31,.36),rgb:[.15,.22,.39]}];
 // Canvas modulates display colours. The WebGL hull pass evaluates irradiance in linear space.
 const intensity=v=>linear?v**2.2:v;
 const ambient=[25/255,25/255,50/255].map(intensity);
 if(linear)for(const ray of rays)ray.rgb=ray.rgb.map(intensity);
 return {sample(pos){
  const sector=ordinary?.sample(pos);
  if(!sector||weight===1)return {ambient,rays,weight,jumpHull:weight};
  const blendedAmbient=V.mix(sector.ambient,ambient,weight);
  if(sector.rays.length>2){
   // Preserve each incident direction: Lambertian and specular response cannot
   // in general be reproduced by averaging two differently oriented lights.
   const scale=(ray,factor)=>({axis:ray.axis,rgb:V.mul(ray.rgb,factor)});
   return {jumpHull:weight,ambient:blendedAmbient,rays:[...rays.map(r=>scale(r,weight)),...sector.rays.map(r=>scale(r,1-weight))]};
  }
  return {jumpHull:weight,ambient:blendedAmbient,rays:rays.map((r,i)=>({
   axis:V.unit(V.mix(sector.rays[i].axis,r.axis,weight)),rgb:V.mix(sector.rays[i].rgb,r.rgb,weight)
  }))};
 }};
}
function cradleLighting(sector,lamps,stroke){
 // Fade the shaft out before changing sectors. The lamps must remain
 // steady across the change of basis, even on the external fittings.
 const t=smoothStep(clamp(stroke/.85,0,1));
 const fade=(rays,k)=>rays.map(ray=>({axis:ray.axis,rgb:V.mul(ray.rgb,k)}));
 return {sample(pos){
  if(t===1)return lamps;
  const sky=sector?.sample(pos);
  if(!sky)return {...lamps,weight:t};
  return {ambient:V.mix(sky.ambient,lamps.ambient,t),rays:[...fade(sky.rays,1-t),...fade(lamps.rays,t)]};
 }};
}
function drawExternalPilot(r,jump,lamps,stroke){
 const drive=(jump?.surveyedTunnel||jump?.ordinaryHole)?smoothStep(jump.opacity):0,sector=r.systemLighting;
 if(drive)r.systemLighting=passageShipLighting(sector,flight.direction,drive,!!r.gl);
 else if(lamps)r.systemLighting=cradleLighting(sector,lamps,stroke);
 r.canvasBody=r.gl?null:inLairCore()?coreFieldOrigin:flight;drawPilotHull(r,drive);r.canvasBody=null;r.systemLighting=sector;
}
// The plume follows the throttle. An idle drive keeps a small pilot flame,
// and each change of power takes a fraction of a second to spool.
function pilotDrivePower(){
 const f=flight,want=f.cruise?3.5:f.boost?2.8:f.engineKill?0:.18+1.17*clamp(f.throttle||0,0,1);
 if(want<=0){f.plume={at:worldClock,power:0};return 0}
 const q=f.plume,gap=q?worldClock-q.at:Infinity;
 const power=gap>=0&&gap<.5?q.power+(want-q.power)*(1-Math.exp(-gap*(want>q.power?6:4))):want;
 f.plume={at:worldClock,power};
 return power;
}
function drawPilotHull(r,jumpDrive=0){
 const moored=mode==='station'||flight.sequence?.kind==='launch'&&flight.sequence.mooring&&flight.sequence.t<=freightLatchTime;
 const engine=moored?0:pilotDrivePower();
 drawShip(ship().model,flight.pos,pilotHullScale,flight.direction,ship().livery||null,Math.max(engine,jumpDrive),r,false,
  simTime<(flight.signalUntil||0),worldClock,null,pilotHullFinish(),jumpDrive,flight);
 renderPlayerEquipment();
 if(mode==='flight'&&!moored)drawManeuverJets(r,flight,shipMesh(ship().model));
  const approach=flight.sequence;
  if(approach&&hasSideReceivingLock(approach.port)){
    const pad=approach.berthRoute?.frame.inside||approach.start;
    drawCustodyGear(flight.pos,flight.direction,smoothStep(clamp((49-dist(flight.pos,pad))/29,0,1)));
  }
  if(p.cellCustody==='Rook'){
   // The same keel fit and latched cell continue into the release shot.
   drawSphereFilmCell(r,ship().model,{pos:flight.pos,basis:flight.direction,scale:pilotHullScale},0);
  }
}
function regionArt(){if(p.system==='Magellan'&&p.wayfarerSurvey)return 'wayfarer';let house=sys().house.toLowerCase();if(p.system==='Sigma-17')return 'haven';return outerSphereActive()?'frontier':inLairPocket()||chartedJuniper()||p.system==='Omicron Minor'&&p.mission?.evacRevision?'plasma':(chartedFurnace()||p.system==='Omega-3'&&p.riftSurvey)?'rift':p.system==='Alaska'?'frostline':chartedHeartwater()?'frontier':p.system==='New Tokyo'&&p.hoshinSurvey?'greenwater':p.system==='Kyushu'&&p.azureSurvey?'frontier':p.system==='Tau-23'&&p.verdantSurvey?'kusari':p.system==='Dublin'?'greenwater':p.system==='Omicron Major'?'dyson':/^Omicron|Unknown/.test(p.system)?'omicron':['liberty','bretonia','kusari','rheinland'].includes(house)?house:'frontier'}
// Iona's warning and the drive hit use the same simulation countdown.
// Keep the debris in its launch frame while the freighter turns away.
function drawPassageStrike(r,lead,basis,s){
 if(!s?.convoyOrders||s.phase!=='fight')return;
 const cover=passageDriveContact(lead,basis);
 if(!s.mineGone){
  if(!s.mineReported||s.delay>4.5)return;
  const inbound=worldWeaponAxis([.93,-.48,-.21],basis);
  // Equipment models span four model units nose to tail.
  const pos=V.sub(cover,V.mul(inbound,1.06+19*s.delay));
  const right=V.unit(V.cross(basis[1],inbound));
  const axes=[right,V.cross(inbound,right),inbound];
  r.mesh('passage-mine',()=>Items.mine({name:'Passage mine',speed:80}),pos,.53,axes);
  const tail=V.sub(pos,V.mul(inbound,1.13));
  r.glow(tail,'#ffe5bd',2.01+.35*Math.cos(s.delay*19));
  r.beam(tail,V.sub(tail,V.mul(inbound,7.3)),'#ffcc91',.105);
  return;
 }
 const dt=s.age-s.mineAt,impact=s.driveImpact;
 if(!impact||dt<0||dt>=6)return;
 const heat=(1-dt/6)*Math.exp(-dt*.36);
 const away=local=>mountToWorld(local,[0,0,0],impact.basis,1);
 const flying=v=>V.add(impact.at,V.mul(V.add(impact.velocity,away(v)),dt));
 const vent=V.add(cover,V.mul(basis[1],.24));
 r.glow(vent,[1,.33,.06],7*heat);
 for(let i=0;i<14;i++){
  const a=i*2*Math.PI/14;
  const at=mountToWorld([1.37*Math.cos(a)+.46,.12,1.50*Math.sin(a)-.09],vent,basis,1);
  r.glow(at,[heat,.24*heat,.037*heat],.71+.17*Math.cos(a*5+dt*4));
 }
 // The mesh retains its bent hinge. Throw the other three shutters
 // clear of the radiator with different momenta and tumble rates.
 if(dt<3.5){
  for(let i=0;i<3;i++){
   const at=flying([-17-6*i,18+5*i,-3+4*i]);
   const axes=V.basis((i-1)*dt*4,dt*(5+i),dt*(2-i*4)).map(away);
   r.mesh('loose-shutter',Models.shutter,at,lead.scale,axes);
  }
 }
 if(dt<1.15){
  const count=r.gl?86:23;
  for(let i=0;i<count;i++){
   const life=.37+.78*(i*37%89)/89;
   if(dt>=life)continue;
   const a=i*2.4,speed=26+(i*23%71);
   const v=[-speed*(.6+.4*Math.sin(a*.4)),speed*(.53+.40*Math.cos(a)),speed*.54*Math.sin(a)];
   const at=flying(v),amount=1-dt/life;
   const prev=V.sub(at,V.mul(away(v),Math.min(dt,.028*amount)));
   r.beam(prev,at,amount>.6?'#ffbe66':amount>.22?'#f26f26':'#84330e',.076*amount);
   r.glow(at,'#ff9636',.6*amount);
  }
 }
 // Residual vapor vents through the open panel, separate from the later
 // emergency valve release when the cargo cases lose pressure.
 const axis=worldWeaponAxis([-.93,.93,.13],basis);
 if(V.dot(V.sub(r.cam.eye,cover),axis)<0)return;
 for(let i=0;i<38;i++){
  const age=(dt+i/38)%1;
  if(age>dt)continue;
  const angle=2.4*i+Math.floor(dt+i/38)*.82;
  const spread=V.add(V.mul(basis[1],Math.sin(angle)),V.mul(basis[2],Math.cos(angle)));
  const pos=V.add(vent,V.add(V.mul(axis,age*20),V.mul(spread,2.6*age*age)));
  const fade=(1-age)*(1-dt/6);
  r.card('vent-smoke/'+i%3,pos,1.6+age*7.4,angle+age,i%2?1:-1,.52*fade);
  r.glow(pos,[.38*fade,.49*fade,.56*fade],.29);
 }
}
// The pressure relief valves on the second pair of pods share a manifold.
// Let the plume outlive the pressure drop, then leave just the warning light.
function drawFreightLeak(r,e,basis,camera,s){
 if(!s?.critical||s.phase!=='fight'||s.ventAt==null)return;
 const elapsed=s.age-s.ventAt;
 if(elapsed<0)return;
 const hull=Models.ship(e.model,skinFor(e),r.gl===null);
 for(const outlet of hull.pressureOutlets||[]){
  const anchor=mountToWorld(outlet.pos,e.pos,basis,e.scale);
  const axis=worldWeaponAxis(outlet.normal,basis);
  if(V.dot(V.sub(camera.eye,anchor),axis)<=0)continue;
  const phase=elapsed%1.2;
  if(phase<.14||phase>.26&&phase<.42)
   r.glow(mountToWorld(outlet.lamp,e.pos,basis,e.scale),'#ff5124',e.scale*.09);
  if(elapsed>12.5)continue;
  const cross=V.cross(axis,basis[2]);
  // Condensation separates from the narrow jet. Use emission times so
  // successive turns, frame rates and Continue agree on each wisp.
  for(let n=Math.floor(Math.min(elapsed,10)*12);n>=0;n--){
   const born=n/12,u=(elapsed-born)/2.5;
   if(u>=1)break;
   const spread=.025*u+.21*u*u,angle=n*2.4;
   const offset=V.add(V.mul(axis,1.63*u),V.add(V.mul(cross,spread*Math.sin(angle)),V.mul(basis[2],spread*Math.cos(angle)-.48*u)));
   const opacity=.49*Math.min(1,15*u)*(1-u)**1.35*(1-born/10);
   if(opacity>.003)r.card('vent-smoke/'+n%3,V.add(anchor,V.mul(offset,e.scale)),
    e.scale*(.11+.66*u),angle+.72*u,n%2?1:-1,opacity);
  }
  for(let i=0;i<64;i++){
   const cycle=elapsed*.85+i/64,age=cycle%1,born=elapsed-age/.85;
   if(born<0||born>10)continue;
   const spread=age*(.045+age*.16),angle=i*2.4+Math.floor(cycle);
   const v=V.add(V.mul(axis,age*.86),V.add(V.mul(cross,Math.sin(angle)*spread),V.mul(basis[2],Math.cos(angle)*spread-age*.28)));
   const k=.066*(1-age)**1.3*Math.min(1,age*15)*(1-born/10);
   r.glow(V.add(anchor,V.mul(v,e.scale)),[k*.65,k*.88,k],e.scale*(.075+.33*age));
  }
 }
}
function npcDrivePower(e){
 if(e.glassStandby!=null&&!e.retaliating)return 0;
 if(e.reliefShip&&['locate','transfer','brake','case','hold'].includes(p.mission?.escortRun?.phase))return 0;
 if(e.driveOut||e.claimTrain&&['unload','load'].includes(e.claimVisit?.phase))return 0;
 const visit=e.npcPort,speed=V.len(e.vel||[0,0,0]);
 if(e.witnessRole==='lighter'&&witnessAssignment()?.witness?.surveyed){
  return smoothStep(clamp(speed/15,0,1))*clamp(.18+speed/100,0,1.1);
 }
 const normal=clamp(.23+speed/210,.23,2.45);
 if(e.claimTrain&&e.claimVisit){
  const s=e.claimVisit;
  // The tug backs the load out. Only light the drive once the turn
  // finishes and the exhaust points back down the cleared rail.
  if(s.phase==='release'){
   const turnEnd=freightLatchTime+.95*(s.duration-freightLatchTime);
   return normal*smoothStep(clamp((s.age-turnEnd)/(s.duration-turnEnd),0,1));
  }
  if(s.phase==='dock')return normal*smoothStep(clamp((s.duration-freightLatchTime-s.age)/2,0,1));
 }
 const berth=e.asterVisit;
 if(berth?.phase==='service'||berth?.turn||berth?.phase==='release'&&berth.slot>='E')return 0;
 if(berth)return normal*smoothStep(clamp(speed/12,0,1));
 if(visit){
  // The lock holds the main engines cold. Spool up on release, then
  // ease off as the launch rail hands the ship over to free flight.
  if(visit.phase==='launch'){
   // An external freight moor pushes a ship out backwards. The main
   // drive would fire into the work yard until the hull has turned.
   const port=visit.berthRoute&&getE(visit.port);
   if(port&&(surveyedOreMoor(port)||npcUsesExternalMoor(port,e)))return 0;
   const age=visit.age-(visit.launchDelay||0),left=visit.duration-visit.age;
   const spool=smoothStep(clamp(age/.52,0,1)),boost=smoothStep(clamp(left/1.65,0,1));
   return spool*(normal+.65*boost)*smoothStep(clamp(speed/6,0,1));
  }
  // Cut the plume before the stern disappears behind the sill.
  if(visit.phase==='approach')return normal*smoothStep(clamp((visit.duration-visit.age-.35)/1.5,0,1));
  if(visit.phase==='launchqueue'||visit.phase==='docked')return 0;
 }
 if(worksCarrier(e)&&!e.cruise)return normal*smoothStep(clamp(speed/20,0,1));
 if(e.backhaul&&!e.formedUp)return normal*smoothStep(clamp(speed/24,0,1));
 if(e.cruise||e.cruiseSpool>0){
  const idle=e.thrust??normal;
  return e.cruiseSpool==null?3.5:idle+(3.5-idle)*smoothStep(e.cruiseSpool);
 }
 if(e.passageRole==='lead'||e.passageRole==='wing')return clamp(speed/220,.12,1.4);
 return e.thrust??normal;
}
// The fine mesh test runs after constructing each part. Before asking for
// geometry, reject complete distant assemblies outside a wider cone. Leave
// space around the image for projector outlines, lamps and turning traffic.
function beyondFlightView(camera,lens,delta,radius){
 const [right,up,forward]=camera.basis,z=V.dot(delta,forward);
 if(z< -radius)return true;
 // A sphere can touch the side plane even if its centre is behind the eye.
 // Use unnormalised signed distances so this works for very wide lenses too.
 const x=lens[0]*1.3,y=lens[1]*1.3;
 return Math.abs(V.dot(delta,right))-x*z>radius*Math.sqrt(1+x*x)||
  Math.abs(V.dot(delta,up))-y*z>radius*Math.sqrt(1+y*y);
}
function distantContactOutside(e,camera,lens){
 // Only bounded assemblies. Keep custom models, scripted effects, planets,
 // connected structures and the whole local manoeuvring area on the fine path.
 if(e.mission||e.scanStarted!==undefined)return false;
 let radius;
 if(isWalkerRig(e))radius=520;
 else if(e.kind==='traffic'&&isFlightVessel(e)&&!e.capital&&!imported?.meshes?.size)
  radius=Math.max(160,5*e.r,24*e.scale);
 else if(e.kind==='station'&&!e.carrier&&!e.special&&!e.unmapped)radius=Math.max(1500,4*e.r,24*e.scale);
 else if(e.kind==='gate'&&e.builtGate)radius=2000*(e.builtScale??1);
 else if(e.kind==='lane'&&!twinLaneRelay(e))radius=10*e.scale;
 else if(e.kind==='rock'&&!e.riftFixed&&!e.ironCarbon&&!e.plasmaRock)radius=Math.max(4*e.r,8*e.scale);
 else return false;
 const delta=V.sub(e.pos,camera.eye);
 return V.dot(delta,delta)>1500*1500&&beyondFlightView(camera,lens,delta,radius);
}
function drawCoastPilotLight(e,r,rot,range,t){
 const s=p.mission?.expeditionState;
 if(s?.leg!=='coastRun'||!s.coastGuide||p.system!=='Tau-23'||e.destination!=='Kyushu'||range>13000)return;
 // Starboard of the opening as seen from Verdant Gate. Anchor to the passage
 // plane, clear of the busy centreline and the moving cloud in front of it.
 const unit=e.scale/25,lamp=mountToWorld([69,24,14],e.pos,rot,unit);
 if(range<1500)r.mesh('coast-pilot-light',Landmarks.coastPilotLight,lamp,unit,rot);
 // A double flash over a steady amber core. Keep the flare legible on
 // approach without washing out the fixture when stopped beside it.
 const phase=t*Math.PI,flash=Math.max(0,Math.cos(phase),Math.cos(phase-1.28))**16;
 const size=(unit*(5+flash*14)+range*(.009+flash*.023))*(r.gl?1:1.55);
 r.glow(lamp,'#ff841e',size);
 r.glow(lamp,'#ffe785',size*.38);
}
// The lamp positions share the steelwork's local metre coordinates. The
// fabrication arc is on the travelling face, never at the ship's pivot.
function drawFittingSlip(e,r,rot,t,range){
 const compact=!r.gl||range>1250;
 r.mesh('slip-frame-'+slipFrameKey(e,compact),()=>kesselFrameMesh(e,compact),e.pos,e.r,rot);
 if(e.forgeBroken||range>2900)return;
 const at=point=>mountToWorld(point,e.pos,rot,1);
 if(e.forgeSocket){
  if(e.ramOuter||e.ramExtension!==1||range>980)return;
  const centre=at([0,0,e.ramLength/2-.17]);
  const phase=(t*1.44+Math.abs(e.park[0]*.043))%5;
  if(phase>2.3)return;
  const seam=phase*2.8,radial=V.add(V.mul(rot[0],Math.cos(seam)),V.mul(rot[1],Math.sin(seam)));
  const tip=V.add(centre,V.mul(radial,1.89)),power=.73+.27*Math.sin(phase*87);
  r.glow(tip,'#73cfff',6.1*power);r.glow(tip,'#fff8df',2.1);
  if(range>630||!r.beam)return;
  // Sparks keep the tangent of their release point and cool in flight.
  for(let i=0;i<14;i++){
   const age=(phase*2.7+i*.382)%1;
   if(age>phase*2.7)continue;
   const a=seam-age*2.8/2.7;
   const dir=V.add(V.mul(rot[0],Math.cos(a)),V.mul(rot[1],Math.sin(a)));
   const start=V.add(centre,V.mul(dir,1.89)),travel=V.add(V.mul(dir,4.3+2.6*Math.sin(i*53)),V.mul(rot[2],-3-2.3*Math.cos(i*29)));
   r.beam(V.add(start,V.mul(travel,age)),V.add(start,V.mul(travel,Math.max(0,age-.14))),age<.31?'#ffefaa':'#ff772a',.10*(1-age));
  }
  return;
 }
 const tower=e.slipMember==='tower'||e.slipMember==='aft',power=.5+.5*Math.cos(t*3.8+e.forgeSlip*2);
 if(tower){
  for(const side of [-1,1]){
   r.glow(at([side*5,31.5,side*5]),'#ff803b',2.3+3.3*power**6);
   r.glow(at([side*5,8.3,6.56]),'#92dcff',4.8);
  }
 }else if(e.slipMember==='rail'||e.slipMember==='cross'){
  const [x,y,z]=e.size,bays=Math.ceil(z/15);
  for(let j=0;j<bays;j+=2){
   const side=j%4?1:-1;
   r.glow(at([side*(x/2-1),y/2+1.92,z*((j+.5)/bays-.5)]),'#ffa658',2.7);
  }
 }
}
function drawContact(e,r,camera,t){
 if(!r.gl&&(e.coreChamber||e.lairCell&&inLairCore()))r.canvasBody=coreFieldOrigin;
 if(e.dead||e.docked||e.beckfordFix)return;
 if((r.gl||e.lensDocks)&&r.lens&&distantContactOutside(e,camera,r.lens))return;
 if(e.ironCarbon){drawIronmereIce(e,r,camera);return}
 if(e.plasmaRock){drawPlasmaRock(e,r,camera);return}
 const rot=V.basis(e.yaw||0,e.pitch||0,e.roll||0),range=dist(camera.eye,e.pos),fallback=!r.gl;
 if(e.veilPart){
  if(range<12000)visitVeilSolid(e,(key,mesh,pos,basis,size)=>r.mesh(key,mesh,pos,size,basis,17),t);
  if(e.yardCradle&&flight.yardPickup?.id===e.id)yardBellLamps(e,r,rot);
  return;
 }
 if(e.scanStarted!==undefined&&range<1600)drawHullScan(e,r,rot,simTime);
 if(hasFixedBerth(e))renderBerth(e,r,t);
 if(e.channelLamp){
  const lamp=V.add(e.pos,[0,.81*e.scale,0]),pulse=e.prisonBeacon?prisonLightPulse(e,t):Math.max(0,Math.cos(t*3.4))**5;
  if(range<13000){r.mesh('bell-channel-beacon',Landmarks.channelBeacon,e.pos,e.scale,rot);r.glow(lamp,e.quarantineLight?'#f7a84f':'#8ee9ff',4+pulse*(6+Math.min(46,range*.005)));}
  return;
 }
 if(e.constructionFrame){
  if(range<10500){
   r.mesh('construction-coil-'+e.constructionStage,()=>Landmarks.constructionCoil(e.constructionStage),e.pos,e.scale,rot);
   const blink=Math.max(0,Math.cos(t*2.6+e.id))**4;
   for(const i of [0,6,12]){
    const a=(i+.5)*Math.PI/12,lamp=mountToWorld([1.96*Math.sin(a),1.96*Math.cos(a),.54],e.pos,rot,e.scale);
    r.glow(lamp,'#ffae60',1.8+blink*2.5);
   }
  }
  return;
 }
 if(e.sparIndex!==undefined){
  if(range<9000)r.mesh('broken-ore-coil-'+!!e.brokenVariant+'-'+(e.sleeve||0),()=>navigationFrameMesh(e),e.pos,e.scale,rot);
  if(range<1800&&winterRelay(e))drawWinterPickup(r,e,rot,t);
  return;
 }
 if(e.oreFrame!==undefined){
  if(range<7500){r.mesh('gate',()=>Models.gate(),e.pos,e.scale,rot);const lamp=mountToWorld([0,2.4,0],e.pos,rot,e.scale);r.glow(lamp,'#dd9b58',2.7)}
  return;
 }
 if(e.bellCharge){
  if(range<4800){r.mesh('bell-charge',Landmarks.miningCharge,e.pos,e.scale,rot);r.glow(e.pos,'#e76035',2+Math.max(0,Math.sin(t*2+e.id)))}return;
 }
 if(e.cedarRetreat){visitCedarRetreat(e,r,rot);drawCedarCurtain(e,r,t);drawRetreatDamage(e,r,t);return}
 if(e.silverSpire){visitSilverSpire(e,r,rot);return}
 if(e.badlandsQuay){visitBadlandsQuay(e,r,rot,t);return}
 if(e.amberRest){visitAmberRest(e,r,rot);return}
 if(isGasRefinery(e)){visitVeil19Miner(e,r,rot,range,t);return}
 if(e.rift5Docks){visitRift5Base(e,r,rot);return}
 if(e.shelfBerth){
  if((e.lensDocks||e.cobaltDocks)&&drawClosedCobaltBay(e,r,camera))return;
  if(e.lensDocks&&drawLensLaunchLiner(e,r,camera,rot))return;
  visitShelfWorks(e,r,rot);return;
 }
 if(e.brassSpire){visitBrassSpire(e,r,rot);return}
 if(e.verdantGate){visitVerdantGate(e,r,rot);return}
 if(e.slateLanding){visitSlateLanding(e,r,rot);return}
 if(e.hollowRelay){visitHollowRelay(e,r,rot);juniperWorkLights(e,r,rot,t);return}
 if(e.bellStation){visitBellHardware(e,r,rot);bellApronLights(e,r,rot,t);return}
 if(e.wagerGate!==undefined||e.wagerSurveyGate!==undefined||e.trialGate!==undefined){
  const signal=wagerFrameSignal(e),active=signal==='active',next=signal==='next';
  if(range<8500||active){
   const ratio=range/e.scale;
   const detail=ratio>(r.gl?17:6)?'far':!!r.gl&&ratio<8;
   const light=active?'#ff6c08':next?'#196ba9':'#321707';
   r.mesh('wager-race-frame-'+signal+'-'+detail,()=>Landmarks.wagerFrame(signal,detail),e.pos,e.scale,rot,46,light);
   const face=V.dot(V.sub(camera.eye,e.pos),rot[2])>=0?.08:-.08;
   if(detail===true&&(active||next)){
    // Burn along both banks, leaving the gaps between the timing cells.
    for(let i=0;i<96;i++){
     if(!active&&i%12>=6)continue;
     const a=(i+.5)*Math.PI/48;
     r.glow(mountToWorld([Math.sin(a)*1.04,Math.cos(a)*1.04,face*.69],e.pos,rot,e.scale),
      active?[.32,.078,.012]:[.012,.122,.25],e.scale*.205);
    }
   }
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,pt=mountToWorld([Math.sin(a)*1.224,Math.cos(a)*1.224,face],e.pos,rot,e.scale);
    const sweep=active?Math.pow(.5+.5*Math.cos(t*3.8-a),4):0;
    const beacon=Math.min(24,Math.max(8,range*.012));
    r.glow(pt,active?'#ff8425':next?'#37bfff':'#ad966e',active?beacon+sweep*6:next?beacon:2.2);
    if(detail!=='far'){
     const lamp=a+.022;
     const mast=mountToWorld([Math.sin(lamp)*1.386,Math.cos(lamp)*1.386,0],e.pos,rot,e.scale);
     r.glow(mast,'#ff4718',e.scale*(.042+.062*Math.pow(.5+.5*Math.cos(t*4.1+i*Math.PI),6)));
    }
   }
   if(active)quayLampCue(e,r,camera.eye,range);
  }return;
 }
 if(e.digQuarter!==undefined){drawSurveyCollar(e,r,rot,range);return}
 if(e.wick||e.wickPart!==undefined){drawWickSurvey(e,r,rot,t);return}
 if(e.evacHeavy){drawChoirLaunchVessel(e,r,rot,t);return}
 if((e.expeditionRole||e.bellFoe)&&e.cloak>0){drawPhasingShip(e,r,rot);return}
 if(e.lairCell){r.mesh('choir-cell',Landmarks.lairCell,e.pos,1,V.basis(t*.3));r.glow(e.pos,'#b697e5',8);return}
 if(e.lairFeed){
  const watch=p.mission?.expeditionState?.plasmaWatch;
  const powered=!watch||watch.contactAt!=null&&watch.clock-watch.contactAt>=1;
  if(e.plasmaFeed)r.mesh('plasma-shield-generator',Landmarks.plasmaGenerator,e.pos,1,rot,
   {mode:0,lights:plasmaFeedLighting(e,rot,powered,t)});
  else r.mesh(powered?'lair-emitter':'lair-emitter-dormant',()=>Landmarks.lairEmitter(powered),e.pos,1,rot);
  if(powered)r.glow(e.plasmaFeed?mountToWorld(plasmaFeedFxSocket,e.pos,rot,1):V.add(e.pos,[0,20,0]),'#c7a8ff',10);
  return;
 }
 if(e.spherePart){drawSpherePart(e,r,t);return}
 if(e.coreChamber){drawLairCore(r,t);return}
 if(e.kind==='lairHull'){
  const chart=!!p.mission?.lairChart;
  const signal=choirShellSignal(p.mission?.expeditionState,V.sub(flight.pos,e.pos));
  r.mesh(chart?'surveyed-lair':'living-lair',()=>Landmarks.choirLair(chart),e.pos,1,V.basis(0),{mode:6,signal},'#ffffff','art/material-choir.webp');
  for(const lower of (chart?[false,true]:[false]))if(lairSealActive(lower))r.mesh('lair-membrane',Landmarks.lairSeal,V.add(e.pos,[0,lairSealHeight(lower),0]),1,V.basis(t*.045,0,lower?Math.PI:0));
  return;
 }
 switch(e.kind){
 case 'kesselFrame':drawFittingSlip(e,r,rot,t,range);break;
 case 'kesselWreck':drawShip(e.model,e.pos,e.scale,rot,'#716956',0,r);break;
 case 'decoy':if(e.flareSpec)r.mesh('decoy-'+e.flareSpec.id,()=>Items.flare(e.flareSpec),e.pos,.22,rot);
 r.glow(e.pos,'#dcf9ff',3+Math.sin(t*24));r.glow(V.sub(e.pos,V.mul(V.unit(e.vel),5)),'#88dfff',2);break;
 case 'planet':{if(e.ashwick){r.mesh(ashwick.name,ashwickMesh,e.pos,e.r,V.basis(),28);break}
 if(e.daybell){r.mesh(daybell.name,daybellMesh,e.pos,e.r,V.basis(),28);break}
 if(e.veil19Star!=null){
  const star=veil19Suns[e.veil19Star];r.mesh(star.name,()=>veil19Photosphere(star),e.pos,e.r,V.basis(),28);break;
 }if(e.gammaStar){drawGammaStar(r,e.gammaStar,e.pos,e.r);break}if(e.texasSun){r.mesh('Cinder Reach photosphere',texasPhotosphere,e.pos,e.r,V.basis(),28);break}if(e.neutronStar){drawRift41Star(r,e.pos,e.r,t);break}if(e.gasGiant)drawVesperRings(e,r);
  const large=r.gl&&e.r>10000,daily=V.basis(e.spin+t*(e.spinRate??.001));
  const globe=e.polarBasis?daily.map(axis=>mountToWorld(axis,[0,0,0],e.polarBasis,1)):daily;
  const island=large&&e.azureHarbour&&Art.image(azureTopo);
  const key=island?'azure-headlands':large?'large-planet':'sphere';
  const build=island?()=>azureTerrainMesh(island):large?()=>sphereMesh(144,96):r.sphere;
  r.mesh(key,build,e.pos,e.scale,globe,1,sys().color||'#5e839e',planetSurfacePath(e,p.system));break}
 case 'torpedo':r.mesh('flying-missile-torpedo',()=>missileBody('torpedo'),e.pos,e.scale,rot);r.glow(V.sub(e.pos,V.mul(rot[2],2.7)),'#ffab62',3.4);break;
 case 'beckfordDebris':r.mesh('beckford-fragment-'+e.part,()=>Landmarks.collectionStation(e.part),e.fragmentOrigin||e.pos,e.scale,rot);break;
 case 'station':if(e.newgatePrison){r.mesh('golden harbor custody',Landmarks.newgateStation,e.pos,1,rot,17);visitNewgateHatch(e,(...part)=>r.mesh(...part));break}if(e.saffronTerminal){visitSaffronTerminal(e,r);break}if(e.lanternMine){visitLanternMine(e,r,rot);break}if(e.prisonWard){r.mesh('prison-ward',Landmarks.prisonWard,e.pos,e.scale,rot);break}if(e.yardGantry){drawYardGantry(e,r,rot,t);break}if(e.beckford){r.mesh('beckford-collectors',()=>Landmarks.collectionStation(),e.pos,e.r*.82,rot);if(e.collectorBattery)drawDefenseBattery(e,r,t);if(e.reachDamage)drawCollectorTrauma(e,r,rot,range);break}if(e.name==='Willard Research Station'){r.mesh('pale-reach-asteroid',()=>Landmarks.researchLab(true),e.pos,e.r*.68,rot,3);r.mesh('pale-reach-lab',()=>Landmarks.researchLab(false),e.pos,e.r*.68,rot);if(e.reachDamage!=null)drawReachFires(r,e,t);break}if(e.wagerShip){drawShip(e.model,e.pos,e.scale,rot,'#6c655c',0,r);r.mesh('wager-gallery',Landmarks.wagerGallery,e.pos,e.scale,rot);break}if(e.carrier){
   const plane=ferryCloakPlane(e);
   if(plane?.fraction===1)break;
   if(plane){
    r.mesh(e.recoveryFerry?'recovery-ferry':'h37#617975',plane.mesh,e.pos,e.scale,rot,0,'#ffffff',null,0,plane);
   }else if(e.recoveryFerry){
    r.mesh('recovery-ferry',Models.recoveryFerry,e.pos,1,rot,0);
    for(const lamp of Models.recoveryFerry().runningLights)r.glow(mountToWorld(lamp.pos,e.pos,rot,1),lamp.side<0?'#e88668':'#92cdaf',1.8);
   }else drawShip(e.model,e.pos,e.scale,rot,'#617975',0,r);
   if(e.batteries||isFerryBerth(e))drawDefenseBattery(e,r,t,plane);break;
  }if(e.special==='arch'){drawArchFortress(e,r,rot,t);break}

 r.mesh('s'+e.model,()=>Models.station(e.model),e.pos,e.scale,rot);
 if(ironmereMoorPort(e))visitIronmereMoors(e,r);
 if(e.asterFreeport){visitAsterDocks(e,r);if(range<2400)drawDefenseBattery(e,r,t)}
 if(e.driftBreach)drawDriftBreach(r,e,rot,t);
 const car=galleryCarPose(e,t);if(car)r.mesh('gallery-car',Models.galleryCar,car.pos,car.scale,car.basis);
 if(e.reachDamage!=null&&range<2800)drawReachFires(r,e,t);break;
 case 'hole':renderGateField(e,r,t);drawCoastPilotLight(e,r,rot,range,t);break;
 case 'gate':case 'ring':case 'lane':{
 if(surveyedBuiltGate(e)){drawBuiltGate(e,r,t);break}
 if(twinLaneRelay(e)){drawTexasRelay(e,r,t);break}
 renderGateField(e,r,t);if(e.choirGate)break;
 if(e.kind==='lane'){
  const offline=!!laneOffline(e),distant=range>e.scale*(fallback?9:36);
  r.mesh('trade-lane-'+offline+'-'+distant,()=>Models.tradeLane(offline,distant),e.pos,e.scale,rot,0,'#ffffff','art/material-hull.webp');
  const side=V.dot(V.sub(camera.eye,e.pos),rot[2])>0?1:-1;
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,at=mountToWorld([1.477*Math.cos(a),1.477*Math.sin(a),side*.72],e.pos,rot,e.scale);
   const flash=offline?.5+.45*Math.cos(5*t):.6+.4*Math.cos(t*3-a);
   r.glow(at,offline?'#ff3920':'#ffb258',e.scale*(.063+.098*flash));
  }
  break;
 }
 const distant=range>e.scale*(fallback?11:42);
 r.mesh(distant?'gate-far':fallback?'gate-compact':'gate',
  distant?Models.distantGate:fallback?Models.compactGate:Models.gate,e.pos,e.scale,rot,0,'#ffffff','art/material-hull.webp');
 const side=V.dot(V.sub(camera.eye,e.pos),rot[2])<0?-1:1;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,point=mountToWorld([1.921*Math.cos(a),1.921*Math.sin(a),side*.393],e.pos,rot,e.scale);
  r.glow(point,e.kind==='ring'?'#ffb575':'#80e8ff',e.scale*.079);
 }
 break}
 case 'isarContact':drawShip(e.model,e.pos,e.scale,rot,null,.8,r);break;
 case 'cruiserDebris':drawRecoverySection(r,recoveryFragmentModel(e.cruiserFragment),e.pos,e.scale,e.fragmentAxes);break;
 case 'isarWreck':r.mesh('isar-fracture-'+e.half,()=>isarHalfMesh(e.half),e.pos,e.scale,rot);break;
 case 'rock':{
  if(e.gikkaRock){drawGikkaRock(e,r);break}
  if(e.texasScrap){r.mesh('texas-scrap-'+e.texasScrap,()=>asteroidMesh(e),e.pos,e.scale,asteroidBasis(e));break}
  if(e.riftFixed){drawRiftFixedRock(e,r,camera,r.riftDetail||riftDebrisQuality(prefs.quality));break}
  if(e.colonyPlate){if(range<2050)r.mesh('alborada-scrap-'+e.model,()=>Landmarks.alboradaScrap(e.model),e.pos,e.scale,asteroidBasis(e),0);break}
  if(e.fieldRock&&range>(fallback?2800:8500))break;
  if((e.prisonIceCell||e.mantleCell||e.outerRockCell)&&fallback&&drawPrisonIceCard(e,r,range))break;
  const key=isWayfarerIce(e)?wayfarerIceKey(e):(e.walkerGeology||'')+(e.waterIce?'drift-ice-':e.siltStone?'silt-shale-':e.prisonIceCell||e.outerRockCell&&e.ice?'frostline-spike':e.mantleCell||e.organicStone?'choir fragment ':e.ice?'ice':e.verdantStone?'greenstone':e.wagerTailings?'tailings':'r')+e.model;
  const gpu=!!r.gl,variant=asteroidVariant(e);
  r.mesh(gpu||!variant?key:e,gpu?()=>asteroidTemplate(e):()=>asteroidMesh(e),e.pos,e.scale,asteroidBasis(e),
   e.ice?10:e.organicStone?7:e.wagerTailings?14:3,e.wickFloe?'#a5ccff':'#ffffff',e.ice?'art/orbital-ice.webp':e.organicStone?'art/material-choir.webp':null,0,null,null,gpu?variant:null);break;
 }
 case 'installation':visitStrikeCore(e,(key,mesh,pos,basis)=>r.mesh(key,mesh,pos,e.scale,basis));break;
 case 'wreck':if(e.cargoDepot){
  if(e.depotKey&&range>1800)break;
  const part=depotPart(e);r.mesh('cold-store-'+part,()=>Landmarks.coldStore(part),e.pos,1,rot,22);
  if(e.driftRack)drawDriftYardLights(r,e,rot,t);
  else if(e.hoshinDepot)r.glow(mountToWorld(naritaLamp,e.pos,rot,1),'#ff4040',3);
  break
 }if(e.foundryWreck){
  r.mesh('transport wreck '+e.model+e.foundryPart+e.paint,()=>vesselHullMesh(e),e.pos,e.scale,rot,{mode:0,hullFinish:e.hullFinish});
  const pulse=(t+(e.foundryPart==='bow'?0:.35))%2.4;
  if(pulse<.12||pulse>.24&&pulse<.36)r.glow(mountToWorld([0,.39,-.53],e.pos,rot,e.scale),'#ffbc73',1.9);
  break;
 }if(e.havenSection){if(range<14000)r.mesh('haven-remnant-'+e.havenSection,()=>havenMesh(e),e.pos,1,rot,23);break}
 if(e.alborada){r.mesh('alborada',Landmarks.alborada,e.pos,1,rot,21);break}if(e.burialSerial){drawDawnWreck(e,r,rot);break}if(e.collectorFragment){r.mesh('beckford-core',()=>Landmarks.collectionStation(-1),e.pos,e.scale,rot);drawCollectorTrauma(e,r,rot,range);break}if(e.supplyArm){r.mesh('abandoned-loading-arm',Landmarks.abandonedLoadingArm,e.pos,e.scale,rot);break}drawShip(e.model,e.pos,e.scale,rot,'#76716c',0,r);break;
 case 'racer':case 'escort':case 'enemy':case 'traffic':
 if(e.reliefFreighter){drawReliefFreighter(r,e.pos,rot,t,V.len(e.vel)>1);break}
 if(e.valeTug){drawValeTug(r,e.pos,rot,t,V.len(e.vel)>1);break}
 if(e.waterTender){drawWaterTender(r,e.pos,rot,t,V.len(e.vel)>1);break}
 if(e.registerHull!=null||e.registerLead){
  drawRegisterHauler(r,registerBerths[e.registerHull??0],e.pos,rot,e.scale,t,range,e);
  break;
 }
 if(foundryBreakupAge(e)!=null){visitFoundryBreakup(e,r);break}if(e.cedarGenerator){
  r.mesh('cedar-shield-generator',Landmarks.cedarGenerator,e.pos,1,rot,17);
  const tip=mountToWorld([0,22,0],e.pos,rot,1),pulse=.5+.5*Math.sin(t*5+e.archFeed*1.8);
  r.glow(tip,'#a6caff',4+2.2*pulse);break;
 }if(e.archFeed!==undefined){r.mesh('arch-feed',Landmarks.yardBattery,e.pos,e.scale,rot);r.mesh('arch-field-emitter',Landmarks.archCoil,V.add(e.pos,[0,6,0]),1,rot);r.glow(V.add(e.pos,[0,17,0]),'#91c7ff',4);break}
 if(e.arrayInstallation){visitArrayHardware(e,r,t);break}
 if(e.rescueDish){r.mesh('wake-tracker',Landmarks.trackingDish,e.pos,e.scale,V.basis(e.yaw+t*.06,.46));break}
 if(e.kesselHull){
  // The unfinished shell shares the collision model. Carry the light
  // down its five vanes in hull space, including on the inverted berths.
  const power=clamp(e.health/e.maxHealth,0,1),phase=t+e.pos[2]*.003;
  const mark=e.forgeScorch,age=mark?Math.max(0,(p.mission?.expeditionState?.forgeSortie?.clock??mark.at)-mark.at):0;
  const heat=mark?.local?.length===3 ? .075+1.25*Math.exp(-age*.72):0;
  const scar=heat?[...mark.local,heat]:null;
  r.mesh('h39',()=>shipMesh(39),e.pos,e.scale,rot,{mode:0,signal:[phase,power,e.shield>0?1:0,-1],scar});
  if(heat>.16&&range<1500)r.glow(mountToWorld(mark.local,e.pos,rot,e.scale),'#ff8738',6*heat);
  if(range<2200)for(const socket of shipMesh(39).exhaust||[]){
   const {x,y,z}=socket;
   r.glow(mountToWorld([x,y,z],e.pos,rot,e.scale),'#b894ff',e.scale*(.048+.028*Math.sin(phase*2+3*x))*power);
  }
  break;
 }
 if(isCedarDestroyer(e)){r.mesh('crown-finch',Landmarks.cedarDestroyer,e.pos,e.scale,rot,0,'#ffffff','art/material-hull.webp');drawDefenseBattery(e,r,t);break}
 if(e.veilFlagship){const wounds=deckWoundKey(e),hull=()=>Landmarks.veilFlagship(e.name);r.mesh('veil-flagship-'+e.name+wounds,wounds?()=>deckWoundMesh(e,hull()):hull,e.pos,e.scale,rot,18);drawDeckWounds(e,r,rot,range,t);drawDefenseBattery(e,r,t);break}
 if(e.helmstead){r.mesh('helmstead',Models.helmstead,e.pos,e.scale,rot,0,'#ffffff','art/material-hull.webp');drawDefenseBattery(e,r,t);drawPrisonHullFires(e,r,rot,t);break}
 if(recoveryBreachedHull(e)){drawRecoveryHull(e,r,t);drawDefenseBattery(e,r,t);drawPrisonHullFires(e,r,rot,t);break}
 if(e.cellGunboat||e.rescueCapital||e.kesselCapital||e.collarCruiser||e.archCruiser){
  if(e.expeditionRole==='strider'&&(chartedFrostline()||chartedPrison()))drawFrostlineRangeLights(e,r,t);
  const thrust=e.driveOut?0:e.model===35?.12+1.25*clamp(V.dot(e.vel||[0,0,0],rot[2])/350,0,1):.25;
  drawShip(e.model,e.pos,e.scale,rot,'#8e715d',thrust,r,false,false,t,null,npcHullFinish(e),0,e);
  drawDeckWounds(e,r,rot,range,t);drawDefenseBattery(e,r,t);if(e.rescueCapital)drawPrisonHullFires(e,r,rot,t);break
 }
 if(e.sortingOffice){
   const sent=!!p.mission?.bounty?.warned;
   r.mesh('sorting-office',Landmarks.sortingOffice,e.pos,1,rot,0,'#ffffff','art/material-hull.webp');
   r.mesh('mail-train',Landmarks.mailTrain,e.pos,1,V.basis(e.yaw+t*.19),0,'#ffffff','art/material-hull.webp');
   const pulse=.5+.5*Math.cos(t*5);
   r.glow(mountToWorld([0,24,0],e.pos,rot,1),sent?'#76f4cf':'#ff8138',sent?3:1+4*pulse);
   break;
 }
 if(isWalkerRig(e)){visitWalkerRig(e,r,rot);break}
 if(e.companyPlatform){visitCompanyPlatform(e,r,t);break}if(e.shelfBattery){visitShelfWorks(e,r,rot,t);break}if(e.yardBattery){r.mesh(e.foundryBattery?'foundry-battery':'yard-battery',e.foundryBattery?Landmarks.foundryBattery:Landmarks.yardBattery,e.pos,e.scale,rot);drawDefenseBattery(e,r,t);break}if(e.expeditionRole==='flag'||e.krellFlag){
   const assault=e.expeditionRole==='flag'&&p.mission?.expeditionState;
   if(assault?.margravineRun?.fuseAt!=null){
    const age=assault.age-assault.margravineRun.fuseAt;
    visitMargravineSections(e,age,(key,build,pos,scale,axes)=>drawMargravineHull(e,r,key,build,pos,scale,axes));
    if(age<3.2&&range<2300){drawDefenseBattery(e,r,t);drawDeckWounds(e,r,rot,range,t)}break;
   }
   if(e.krellFlag)drawSundialHull(p.mission?.expeditionState,e,r,rot);
   else drawMargravineHull(e,r,'ids-margravine',Landmarks.margravine,e.pos,e.scale,rot);
   if(e.krellFlag){
     drawSundialLights(p.mission?.expeditionState,e,r,rot,range);
     drawSundialScars(p.mission?.expeditionState,e,r,rot,range);
     drawDeckWounds(e,r,rot,range,t);
   }else{drawDeckWounds(e,r,rot,range,t);for(const x of [-.69,.69])r.glow(mountToWorld([x,-.13,-3.57],e.pos,rot,e.scale),'#efac65',e.scale*.45)}
   if(range<2300)drawDefenseBattery(e,r,t);break;
 }if(e.gunboat){
   r.mesh('directorate-gunboat-'+e.name,()=>Landmarks.directorateGunboat(e.name),e.pos,e.scale,rot,0,'#ffffff','art/material-hull.webp');
   for(const x of [-.93,.93])r.glow(mountToWorld([x,-.11,-1.95],e.pos,rot,e.scale),'#f8a25e',e.scale*.40);
   if(range<2300)drawDefenseBattery(e,r,t);break;
 }if(e.prisonTransport){
   r.mesh('cinder-transport',Landmarks.prisonTransport,e.pos,e.scale,rot);
   if(e.prisonBatteries)renderNpcEquipment(e,r);
   if(range<2800||p.mission?.intercept?.lamp&&range<7000)drawPrisonBreach(r,e,rot,t);break;
 }if(e.depot){r.mesh('freight-depot',Landmarks.freightDepot,e.pos,e.scale,rot);break}
 if(fixedWatch(e)){
   watchSurface(e,(model,pos,basis,size)=>r.mesh(e.gateWatch?'gate-watch-'+e.model:'weapon-platform',()=>model,pos,size,basis),t);
   if(!e.gateWatch)r.glow(e.pos,'#ff922c',8);
   break;
 }
 if(e.structure){const alien=/nomad/i.test(e.name),asset=alien?'nomad':'platform';r.mesh('weapon-'+asset,()=>Landmarks[asset](),e.pos,e.scale,V.basis(t*.04));r.glow(e.pos,alien?'#ae5cff':'#ff922c',8)}else{
 let kind=e.capital&&/nomad/i.test(e.name)?'nomad':e.kind==='enemy'?'raider':e.kind==='escort'||[7,32,33,34].includes(e.model)?'hauler':'patrol';
 const chosenName=Models.names[e.model]?.toLowerCase(),genuine=imported?.meshes?.has(chosenName);

 const portDriveOut=e.portDriveOut||e.passageRole==='lead'&&p.mission?.passage?.convoyOrders&&p.mission.passage.mineGone;
 if(!genuine&&e.passageRole==='lead'&&e.model===33&&range<850){
  drawPassageStrike(r,e,rot,p.mission?.passage);
  drawFreightLeak(r,e,rot,camera,p.mission?.passage);
 }
 if(e.searchFor&&range<1700){
  const watch=p.foundryWrecks[e.searchFor].watch;
  const pulse=t%1.8;
  if(watch.alongside||pulse<.12||pulse>.22&&pulse<.34){
   r.glow(mountToWorld([0,.49,.12],e.pos,rot,e.scale),watch.alongside?'#bcefff':'#ffb354',1.8);
  }
 }
 if(e.burnEpoch!==undefined)drawPaleGuardFuses(r,e,rot,range);
 if(e.kadeWing)drawCedarLandingLights(e,r,rot,range,t);
 if(e.plasmaEscort)drawReturnWingLights(e,r,rot,range);
 if(vollWingSlot(e)===0&&e.model===15&&!genuine)
  r.mesh('voll-scorch',Models.vollTailDamage,e.pos,e.scale,rot);
 if(e.reliefShip)drawReliefEquipment(e,r);
 drawShip(e.capital&&kind==='nomad'?39:e.model,e.pos,e.scale,rot,skinFor(e),npcDrivePower(e),r,portDriveOut,e.signalFlash||e.sendaTender&&customsKnock(worldClock)||campusFlash(e,worldClock),worldClock,null,npcHullFinish(e),0,e);if(portDriveOut&&range<1600)drawCoolantVent(r,e,rot,t,true);if((e.escapeBattery||e.returnCruiser||e.defenseRole==='guard'||e.paleRepairRole==='guard')&&range<2300)drawDefenseBattery(e,r,t);if(e.huntRole==='ashby'&&brasswaterPatrol()&&range<1600)r.mesh('ashby-cabin-stripe',()=>Models.cabinStripe(shipMesh(e.model)),e.pos,e.scale,rot);if(e.yardTug&&range<800)r.mesh('alder-tug-paint',Landmarks.tugEmblem,e.pos,e.scale,rot);if(e.courierRole==='loader'&&range<2000)drawCourierRack(e,r,rot);if(e.huntRole==='freight0'&&reachPatrol()&&range<1800){drawTugLocator(r,e,rot,t);if(brasswaterPatrol())drawFieldCargo(r,e)}if(e.driveOut&&range<1600)drawCoolantVent(r,e,rot,t);if(e.depotFlight!=null||e.freightSlot!==undefined||['enemy','traffic'].includes(e.kind))renderNpcEquipment(e,r);if(e.borderRole&&range<1500)drawBorderVessel(e,r,rot,t);if(e.arrestRole==='subject'&&range<1500)drawArrestCollar(e,r);if(['carrier','runner'].includes(e.disposalRole)&&range<2200)drawDisposalLoad(e,r,t)}break;
 case 'hazard':if(e.walkerGas){if(e.rechargeAt>(p.walkerGasTime||0)||range>1300)break;const bloom=.87+.13*Math.sin(t*.69+e.id);r.glow(e.pos,'#ab6843',8*bloom);if(range<350)r.glow(V.add(e.pos,[2,-1,3]),'#dd967a',2.2);break}if(e.frostlineCell){drawFrostlineMine(e,r,camera,range,rot,t);break}if(e.oxygenKey){drawVeilOxygen(e,r,t,range);break}if(e.hazardType==='gas'){r.glow(e.pos,'#ae8061',e.r*.7);break}
 case 'salvage':case 'mine':case 'beacon':
 if(e.watchAddress)break; // physical devices are mounted on the landing hall
 if(e.dallasTow)drawDallasTractor(e,r);
 if(e.artifactCase){r.mesh('field-artifact-'+e.artifactCase,()=>Items.commodity({name:e.name,artifact:true}),e.pos,e.scale,V.basis(t*.22,.5));r.glow(e.pos,'#dfa1ff',.55);break}
 if(e.burialSlot!==undefined){drawDawnLot(e,r,t);break}
 if(e.kind==='mine'&&e.mineSpec?.cartridge){
  const forward=V.len(e.vel)>.001?V.unit(e.vel):[0,0,1],right=V.unit(V.cross(Math.abs(forward[1])>.98?[1,0,0]:[0,1,0],forward)),basis=[right,V.cross(forward,right),forward];
  r.mesh('live-mine-'+e.mineSpec.id,()=>Items.mine(e.mineSpec),e.pos,e.scale,basis);
  const lamp=mountToWorld([0,0,1.9],e.pos,basis,e.scale);
  r.glow(lamp,simTime<e.safeUntil?'#74cbd5':'#ff9766',.5+.25*Math.sin(t*13));break;
 }
 if(e.acousticArray){drawAcousticArray(r,e.pos,rot,t,p.mission.arraySite.elapsed);break}
 if(e.acousticSample){drawAcousticSample(r,e.pos,rot,t,e.acousticSample);break}
 if(e.routeRecorder){drawFareRecorder(r,e.pos,rot,t,e.recorded?p.mission.fareRoute.age:-1);break}
 if(e.exchangeRelay){drawAuctionExchange(r,e.pos,rot,t,e.bidRead);break}
 if(e.auctionShell){drawAuctionCase(r,e.pos,rot,t);break}
 if(e.claimWreck||e.sealCell!=null){
  const site=p.mission?.sealSite;
  drawSealHardware(r,e.pos,rot,site?.elapsed??t,e.sealCell,range,site?.readAt);
  break;
 }
 if(e.condenser){drawCondenser(r,e.pos,rot,t);break}
 if(e.bearerSeal){
  r.mesh('ward-seal',()=>Landmarks.ward('seal'),e.pos,e.scale,rot);
  r.glow(mountToWorld([0,0,-.21],e.pos,rot,e.scale),'#70fefb',.46+.16*Math.cos(t*3));break;
 }
 if(e.wardRig||e.wardCase){drawWardHardware(r,e.wardRig||e.wardCase,e.pos,rot,e.scale,t,e.wardOpen);break}
 if(e.crossingMarker){
  if(e.crossingMarker==='approach')drawApproachClock(r,e.pos,rot,t,e.certified,e.scale);
  else if(e.crossingMarker==='clock')drawHarbourClock(r,e.pos,rot,t,e.certified);
  else drawAssemblyBeacon(r,e.pos,rot,t,e.certified);
  break;
 }
 if(e.weatherRelay){drawWeatherRelay(r,e.pos,e.scale,rot,t,e.transmitting);break}
 if(isBorderHardware(e)){drawBorderHardware(e,r,rot,t);break}if(e.arrestLead||e.strikeBearing||e.warrantRole==='lead'){r.mesh('strike-listener',Landmarks.trackingDish,e.pos,e.scale,rot);r.glow(V.add(e.pos,[0,e.scale*1.8,0]),'#93dcec',1.4);break}if(e.arrestPod){drawArrestPod(e,r,rot,t);break}if(isFreightCase(e)){
  if(e.warrantDrum)drawWarrantTow(r,e,t);
  r.mesh(e.criticalId?'critical-case-'+e.criticalId:e.borderSample?'bonded-assay':e.disposalCase!==undefined?'disposal-load-'+e.variant:e.warrantDrum?'warrant-drum':'recovery-case-'+e.variant,()=>freightCaseMesh(e),e.pos,e.scale,rot);
  const lamp=mountToWorld(e.warrantDrum?[-.06,.09,.78]:[.7,.53,.62],e.pos,rot,e.scale);
  r.glow(lamp,e.warrantDrum||e.variant===1?'#96e2ff':'#ffc47e',e.scale*(.38+.19*Math.cos(t*4+(e.recoveryCase||0))));break;
 }if(e.surveySite||e.surveyRecorder){drawSurveyReceiver(e,r,t,range);break}if(e.rescuePod||e.prisoner){const age=e.rescuePod&&recoveringAshby()?p.mission.hunt.recoveryTime:0,basis=rescuePodBasis(e,t);r.mesh('rescue-pod',()=>Landmarks.rescuePod(),e.pos,e.scale,basis);const lamp=V.add(e.pos,V.add(V.mul(basis[1],e.scale*1.05),V.mul(basis[2],-e.scale*1.24)));r.glow(lamp,age>=120?'#ff5743':'#ffae60',e.scale*(.55+.7*Math.max(0,Math.sin(t*4))));break}if(Number.isInteger(e.equipmentIndex)){const weapon=U.guns[e.equipmentIndex];r.mesh('salvage-gun-'+e.equipmentIndex,()=>Items.weapon(weapon),e.pos,e.scale,V.basis(t*.22,.5));r.glow(e.pos,weapon.color,e.scale*1.2);break}
 if(e.reliefBox){drawLooseToolbox(e,r);break}
 if(ordinarySalvage(e)){drawLooseCase(e,r,t,range);break}
 r.mesh('buoy',()=>Models.buoy(),e.pos,e.scale,V.basis(t*.22,e.kind==='salvage'?.9:0));r.glow(V.add(e.pos,[0,e.scale*1.1,0]),Number.isInteger(e.passageMark)?(e.passageMark===0?'#effdff':'#9ee7ff'):e.kind==='salvage'?'#78edc5':'#ffbe62',e.scale*(1+.2*Math.sin(t*3)));break;
 }}
// Warm side light from the mining district. The opposite face of the
// ship picks up the green cloud. Both stay fixed as the pilot banks.
const greenwaterLights=(()=>{
 const rays=[
  {axis:V.unit([-.68,.61,.34]),rgb:[1.68,.95,.48]},
  {axis:V.unit([.48,.19,-.82]),rgb:[.21,.43,.38]}
 ];
 const linear={weight:.87,ambient:[.099,.094,.088],rays};
 const canvas={weight:linear.weight,ambient:linear.ambient.map(Math.sqrt),
  rays:rays.map(r=>({...r,rgb:r.rgb.map(v=>Math.sqrt(v)*.74)}))};
 return {sample:(_,gl)=>gl?linear:canvas};
})();
// The full-screen tunnel covers the receiving system until braking.
// Spend a few milliseconds per frame preparing the actual contact meshes.
// Always draw the complete scene as soon as the aperture starts to open,
// even after a late restore or a skipped frame. Never serialize this cursor.
const receivingDraws=new WeakMap();
function receivingWarmup(t,r){
 if(t?.passagePhase!=='in'||t.age>=holeTunnelIn||!r.gl||!r.drawJumpSpace)return null;
 let pass=receivingDraws.get(t);
 if(!pass){
  pass={next:0,until:0};
  receivingDraws.set(t,pass);
 }else pass.until=performance.now()+3;
 return pass;
}
// Keep the vanes aligned to the actual feed rails until the casing is
// clear. A bank or lateral carrier velocity must not roll the round in
// its carriage. The motor and the body use the same blended heading.
function flyingRoundBasis(b,axis){
 const launch=b.railBasis;
 if(!launch)return lookAt(b.pos,V.add(b.pos,axis)).basis;
 if(b.age<=.028||V.len(axis)<1e-7)return launch;
 const normal=V.cross(launch[2],axis),sin=V.len(normal);
 const turn=Math.atan2(sin,clamp(V.dot(launch[2],axis),-1,1))*smoothStep(clamp((b.age-.028)/.115,0,1));
 const k=sin<1e-7?launch[1]:V.mul(normal,1/sin),s=Math.sin(turn),c=Math.cos(turn);
 return launch.map(v=>V.add(V.add(V.mul(v,c),V.mul(V.cross(k,v),s)),V.mul(k,(1-c)*V.dot(v,k))));
}
function drawFlyingRound(r,b,a=V.unit(b.vel)){
  const spec=b.warhead||U.secondaries[b.missileIndex],body=spec?Items.projectile(spec):missileBody(b.missileKind),basis=flyingRoundBasis(b,a);
  a=basis[2];
  const size=b.roundScale??.22;
  r.mesh('flying-missile-'+(b.warhead?.name??b.missileIndex??b.missileKind),()=>body,b.pos,size,basis);
  // Leave the tube before lighting. A spent motor coasts after its
  // rated burn while the last luminous gas escapes behind the round.
  const ignition=smoothStep(clamp((b.age-.055)/.12,0,1));
  const power=b.burn>0&&b.age>=b.burn?0:ignition;
  drawRocketPlume(r,b.pos,a,body,size,b.missileKind,power,b);
  if(b.witnessVolley&&power>0){
   // The rocket itself stays tube-sized. The hot exhaust is still visible
   // as a point source when its throat is smaller than a cockpit pixel.
   const distance=dist(r.cam.eye,b.pos);
   const flare=clamp(distance*(r.gl?.018:.024),.16,7.8)*power*(.95+.05*Math.cos(b.age*64));
   const nozzle=V.add(b.pos,V.mul(a,contactTree(body).lo[2]*size));
   r.glow(nozzle,'#ff9d45',flare);
   r.glow(nozzle,'#ffedbc',flare*.64);
  }
}
function renderWorld(camera,cinematic=false,foreground=null){
 if(cinematic&&camera.carbon)return renderCarbon(renderer,camera);
 if(cinematic&&camera.fare)return renderFare(renderer,camera);
 if(cinematic&&camera.bid)return renderAuction(renderer,camera);
 if(cinematic&&camera.seal)return renderSeal(renderer,camera);
 if(cinematic&&camera.openingRegister)return renderOpeningRegister(renderer,camera);
 if(cinematic&&camera.crossing)return renderCrossing(renderer,camera);
 if(cinematic&&camera.water)return renderWater(renderer,camera);
 if(cinematic&&camera.ward)return renderWard(renderer,camera);
 if(cinematic&&camera.feed)return renderRegisterFeed(renderer,camera);
 if(cinematic&&camera.reception)return renderReception(renderer,camera);
 const r=renderer,t=worldClock;r.fog=environmentAt(camera.eye);if(surveyedSilentArch())r.fog=silverViewFog(camera.eye,r.fog);else if(chartedLens())r.fog=lensViewFog(camera.eye,r.fog);
 else if(outerSphereActive())r.fog=outerSphereViewFog(camera.eye,r.fog);
 else if(p.system==='California'&&p.copperSurvey)r.fog=copperSurfaceAir(camera.eye,r.fog);
 const ruptures=forgeRuptures(p.mission?.expeditionState?.forgeSortie,camera.eye);
 const strike=greyfinStrike(p.mission?.expeditionState,camera.eye);
 const flash=(strike?.light.reach>25&&strike.light)||(camera.collectorShot==='hull'&&collectorRuptureLight())||detonationLight(ruptures?eventsFX.concat(ruptures):eventsFX,camera.eye);
 if(flash)camera={...camera,blastLight:flash};
 const sphere=step()?.sphere&&p.system==='Omicron Major'&&!outerSphereActive()&&!innerSphereActive(),inside=camera.eye[2]>=120;
 const core=inLairCore(),plasma=inLairPocket()&&p.mission.lairChart&&!core;
 if(core)coreLighting.update(p.mission.expeditionState.plasmaWatch.clock);
 const sky=sphere&&!inside?'omicron':regionArt(),portal=sphere?{z:120,radius:275,sky:'art/sky-'+(inside?'omicron':'dyson')+'.webp'}:
  outerSphereActive()?outerLockWindow(camera.eye):null;
 // New Tokyo uses the same underlying panorama outside the race nebula.
 if(p.system==='Dublin')camera={...camera,greenwater:true};
 if(r.gl&&chartedGreyhavenSky()&&!portal){
  const home=laneRoutePort('Leeds');
  if(home?.texture==='greyhaven'&&home.r>0){
   const offset=V.mul(V.sub(home.pos,camera.eye),1/home.r);
   if(V.dot(offset,offset)>1)camera={...camera,industrialLimb:offset};
  }
 }
 r.spaceDust=chartedFurnace()?'#25170d':chartedForge()?'#28211b':chartedEisenmark()?'#201e20':chartedVeil()?'#123651':surveyedSilentArch()?'#0a192a':chartedBrassSpire()?'#21172d':chartedHeartwater()?'#102a48':p.system==='New Tokyo'&&p.hoshinSurvey?'#071410':p.system==='Kyushu'&&p.azureSurvey?'#132e42':p.system==='Leeds'&&p.greyhavenSurvey?'#321e0a':p.system==='Cambridge'&&p.scholarsReachSurvey?'#281937':p.system==='Omega-3'&&p.riftSurvey?'#19232d':null;
 r.begin(camera,'art/sky-'+sky+'.webp',sys().color||'#3b769c',prefs.quality,portal,plasma||core?null:frontierPrimary()||(chartedFurnace()?furnaceSun:chartedWalker()?walkerLight:chartedDawnWorlds()?dawnSun:innerSphereActive()?innerSun:outerSphereActive()?outerStar:chartedJuniper()?juniperSun:chartedPrison()?frostlineStar:p.system==='Omega-3'&&p.riftSurvey?riftSun:p.system==='Kyushu'&&p.azureSurvey?azureSuns[0]:p.system==='New Tokyo'&&p.hoshinSurvey?hoshinSun:chartedHeartwater()?heartwaterSun:chartedTidehaven()?tidehavenSun:chartedForge()?forgeSun:chartedEisenmark()?eisenmarkSun:chartedVeil()?veilSuns[0]:surveyedSilentArch()?silverSun:chartedBrassSpire()?spireLight:p.system==='Omicron Beta'&&chartedOuterWrecks()?duskLight:null),plasma||core?0:camera.kite ? .25 : camera.greyfin ? .62 : chartedFurnace() ? .53 : chartedVeil() ? .32 : chartedBrassSpire() ? .24 : chartedHeartwater() ? .40 : p.system==='New Tokyo'&&p.hoshinSurvey ? .62 : p.system==='Kyushu'&&p.azureSurvey ? .23 : p.system==='Tau-29'&&p.hollowSurvey ? .40 : 1,core?coreLighting:plasma?plasmaCloudLighting:chartedGreyhavenSky()?ashwickLight:chartedScholarSky()?scholarLighting:chartedVeil19Clouds()?veil19Lighting:chartedVeil()?veil13Lighting:p.system==='Stuttgart'&&p.copperfieldSurvey?copperfieldLighting:mode==='flight'&&chartedGammaStars()?gammaLighting:null);
 if(camera.kite)r.systemLighting=cordonLight(!!r.gl);
 if(camera.collectorShot)r.systemLighting=collectorLights(!!r.gl,camera.eye,r.systemLighting);
 if(camera.greyfin)r.systemLighting=greyfinRelayLight(!!r.gl);
 if(camera.greenwater)r.systemLighting=greenwaterLights;
 if(camera.amber)r.systemLighting=amberRakingLight(camera.amber,!!r.gl);
 const scan=flight.view==='cockpit'&&!cinematic&&projectorOnline();
 r.projectorContacts=scan?new Map():null;
 r.riftDetail=chartedRift5()?riftDebrisQuality(prefs.quality,{ice:true}):chartedRift41()?riftDebrisQuality(prefs.quality):null;
 // At arm's length the probe, near shoes and far shoes interleave in
 // depth. Keep the surrounding sky in the regular Canvas pass.
 const coupling=!r.gl&&r.beginForeground&&lastPortTab==='collarWindow'&&
  (mode==='station'?dockedWalkerRig():flight.sequence?.kind==='launch'&&flight.sequence.mooring&&flight.sequence.t<freightLatchTime+1.8&&flight.sequence.port);
 const warm=!cinematic&&(plasma?coreLockWarmup(p.mission.expeditionState?.plasmaWatch?.lock):receivingWarmup(transit,r));
 // Partial draws behind the closed lock must never feed the wireframe HUD.
 if(warm)r.projectorContacts=null;
 for(let i=warm?warm.next:0;i<world.length;i++){
  if(warm&&performance.now()>=warm.until)break;
  if(warm)warm.next=i+1;
  const e=world[i];
  if(e===camera.interiorPort||e===coupling)continue;
  r.projectorContact=r.projectorContacts?e:null;
  // In Canvas the shell and its attached perimeter installations need the
  // same triangle-depth pass when viewed along the curved surface.
  const lairSurface=p.mission?.lairChart&&(e.plasmaBattery||e.kind==='lairHull'&&!e.coreChamber);
  r.canvasBody=r.gl?null:lairSurface?shellPlatforms:e;
  drawContact(e,r,camera,t);
 }
 r.projectorContact=null;r.canvasBody=null;
 if(portal?.down)drawReceivingCity(r,t);
 if(camera.morning)drawMorningRounds(r,camera.morning);
 if(p.system==='California')drawSunwardBreakup(r);
 if(ruptures)for(const effect of ruptures)drawForgeRupture(r,effect);
 if(chartedVeil())r.glow(veilSuns[1].pos,'#d3f4ff',veilSuns[1].radius*2.8);
 if(p.system==='Kyushu'&&p.azureSurvey){const companion=azureSuns[1];r.glow(companion.pos,'#ffe6c0',companion.radius*2.8)}
 if(chartedPrison()){drawPrisonDrift(r);if(strike)drawGreyfinStrike(r,strike);drawGreyfinWake(r,p.mission?.expeditionState);drawLittleMay(r,p.mission?.expeditionState)}
 if(innerSphereActive())drawInnerDrift(r);
 drawAsterCloudBanks(r,camera,t);drawVeil19Burnthrough(r,camera);drawVeil19Clearing(r,camera);drawSiltSound(r,camera,t);drawPassageIce(r,camera,t);
 if(p.system==='Magellan'&&p.wayfarerSurvey)drawWayfarerTail(r,camera);
 if(r.riftDetail)drawRiftDebris(r,camera);
 if(chartedGikka())drawGikkaField(r,camera,t);
 if(chartedIronmereCarbon())drawIronmereIceSky(r,camera,t);
 drawCressetDust(r,camera,t);drawBarrierVapour(r,camera,t);
 const sortie=p.mission?.expeditionState?.gateSortie;
 if(sortie?.echo)drawGateEcho(r,sortie);
 drawMissionCarrierCloak(r);drawHullBreaks(r);drawDepotFires(r);renderDetonations(r);drawExpeditionSalvo(r);drawIsarSalvo(r);renderBeams(r);
 for(const b of bolts){
  if(b.missileModel)drawFlyingRound(r,b,V.unit(b.vel));
  else drawRoundTip(r,b);
 }
 for(const q of debris){
  const fade=1-q.age/q.ttl;
  if(q.streak)r.beam(q.pos,V.sub(q.pos,V.mul(q.vel,.035)),q.col,q.size*fade*.25);
  r.glow(q.pos,q.col,q.size*fade*2.2);
 }
 if(flight.speed>155&&!cinematic){const b=flight.direction,seed=simTime*(flight.cruise?2:1);for(let i=0;i<44;i++){let angle=i*2.39994,rad=6+(i*7.17)%32,z=(70-((i*4.39+seed*63)%96));let q=V.add(flight.pos,V.add(V.mul(b[0],Math.sin(angle)*rad),V.add(V.mul(b[1],Math.cos(angle)*rad),V.mul(b[2],z))));for(let j=0;j<3;j++)r.glow(V.add(q,V.mul(b[2],j*1.2)),'#91b4cf',.15)}}
 const external=mode!=='station'&&(flight.view!=='cockpit'||cinematic&&dist(camera.eye,flight.pos)>8);
 const jump=jumpPresentation();
 if(transit?.passagePhase==='launch')drawGateLaunchAperture(r,transit);
 if(!(jump?.opacity>0))renderHoleEmergence(r,transit);
 if(coupling){
  r.finish();r.beginForeground();drawContact(coupling,r,camera,t);
 }
 const lock=!cinematic&&p.mission?.expeditionState?.plasmaWatch?.lock;
 const stroke=coreLockStroke(lock);
 let lamps;
 if(stroke){
  r.finish();r.beginForeground();
  lamps=drawCoreLock(r,lock,external?flight.pos:null);
 }
 if(external&&!(jump?.opacity>0))drawExternalPilot(r,jump,lamps,stroke);
 if(camera.opaqueDeck&&!r.gl&&r.beginForeground){r.finish();r.beginForeground()}
 if(foreground){const lights=r.systemLighting;r.systemLighting=null;foreground(r);r.systemLighting=lights}
 r.finish(!!camera.opaqueDeck||!!coupling);r.jumpDrawn=r.drawJumpSpace?.(jump)||false;
 if(r.jumpDrawn&&(external||transit?.passagePhase==='in'&&transit.age>holeTunnelIn)){
  r.beginForeground();renderHoleEmergence(r,transit);if(external)drawExternalPilot(r,jump);r.finish();
 }
}
// How far back the chase lens can sit before a station or rock comes between
// it and the ship. Close in at once and ease back out.
function chaseReach(eye,dt){
 const f=flight,line=V.sub(eye,f.pos),length=V.len(line);
 if(f.sequence||transit||length<9){f.camReach=1;return 1}
 const axis=V.mul(line,1/length);let clear=length;
 for(const e of nearbyFlightScene(f.pos,length+2)){
  if(e.dead||isFlightVessel(e))continue;
  const hit=entityRayHit(f.pos,axis,e);
  if(hit!=null&&hit>1&&hit-.8<clear)clear=hit-.8;
 }
 // Stop just outside the hull. Structure nearer than that is touching it.
 const want=Math.max(pilotModelRadius()+.6,clear)/length,last=f.camReach??1;
 return f.camReach=want<last?want:last+(want-last)*(1-Math.exp(-dt*2.5));
}
function chaseCam(dt){const f=flight,bank=f.controlBank||0,base=V.basis(f.yaw,f.pitch,f.roll-bank),rear=lookingBack(),forward=base[2];if(f.view==='turret'){const yaw=f.turretYaw||0,pitch=f.turretPitch||0,dir=V.unit(V.add(V.mul(base[2],Math.cos(yaw)*Math.cos(pitch)),V.add(V.mul(base[0],Math.sin(yaw)*Math.cos(pitch)),V.mul(base[1],Math.sin(pitch)))));const eye=V.add(f.pos,V.add(V.mul(dir,-17),V.mul(base[1],4)));return lookAt(eye,V.add(f.pos,V.mul(dir,100)),1.08,base[1])}if(f.view==='cockpit'){
 if(rear){
  const [right,up,nose]=V.basis(f.yaw,f.pitch,f.roll-bank*.5);
  return {eye:V.add(f.pos,V.add(V.mul(forward,3),V.mul(base[1],.9))),basis:[V.mul(right,-1),up,V.mul(nose,-1)],fov:1.08};
 }
 const basis=V.basis(f.yaw,f.pitch,f.roll-bank*.5),fov=1.08;
 // Looking down at the center instrument raises the actual forward line in the windshield.
 const angle=(f.consoleLean||0)*Math.atan((overlay.clientWidth<overlay.clientHeight?.20:.64)*Math.tan(fov/2)),c=Math.cos(angle),s=Math.sin(angle);
 const [right,up,nose]=basis;
 return {eye:V.add(f.pos,V.add(V.mul(forward,3),V.mul(base[1],.9))),
  basis:[right,V.add(V.mul(up,c),V.mul(nose,s)),V.sub(V.mul(nose,c),V.mul(up,s))],fov};
 }
 const eye=V.add(f.pos,V.add(V.mul(forward,rear?17:-15.2),V.mul(base[1],4.7)));
 // The camera trails by the distance an easy spring would leave at combat
 // speed. In cruise or on a lane it rides along with the rest of the ship's
 // travel, so the hull neither shrinks away nor snaps back into place.
 if(f.cam&&f.camFrom){
  const moved=V.sub(f.pos,f.camFrom),pace=V.len(moved)/Math.max(dt,1e-4),trail=pace<=120?1:(120+.1*(pace-120))/pace;
  if(trail<1)f.cam=V.add(f.cam,V.mul(moved,1-trail));
 }
 f.camFrom=f.pos.slice();
 // The passage brakes from tunnel speed, so the eye stays fixed to the ship.
 if(!f.cam||transit?.passagePhase||dist(eye,f.cam)>105||p.mission?.expeditionState?.plasmaWatch?.lock)f.cam=eye;
 else f.cam=V.mix(f.cam,eye,1-Math.exp(-dt*14));
 f.fov=(f.fov||1.05)+((f.cruise?1.19:1.05)-(f.fov||1.05))*(1-Math.exp(-dt*3));const reach=chaseReach(f.cam,dt),lens=reach<1?V.add(f.pos,V.mul(V.sub(f.cam,f.pos),reach)):f.cam;let c=lookAt(lens,V.add(f.pos,V.add(V.mul(forward,rear?-32:40),V.mul(base[1],.5))),f.fov,base[1]);if(transit?.e.kind==='gate'&&!transit.passagePhase&&!rear){
  const lock=smoothStep(clamp(transit.age/transit.align,0,1));
  const lockedEye=V.add(f.pos,V.add(V.mul(transit.axis,-16),V.mul(base[1],4.1)));
  c=blendCamera(c,{eye:lockedEye,basis:base,fov:f.fov},lock);f.cam=c.eye.slice();
 }
 if(shake>0)c.eye=V.add(c.eye,[Math.sin(simTime*80)*shake*.6,Math.cos(simTime*91)*shake*.6,0]);return c}
function playScene(frames,chapter,done,resume){if(!frames?.length){done();return}mode='cine';page='';cinema={frames,index:Math.min(frames.length-1,resume?.index||0),age:resume?.age||0,shotAge:resume?.age||0,shotIndex:0,deckAge:resume?.deckAge||0,title:chapter.title,number:chapter.number||0,location:chapter.location||p.system,chapter};sceneDone=done;resetFlightPointer();setBackdrop('');showCine();const first=frames[cinema.index];if(first.inProgress){cinema.age=5.4;return}if(first.line&&!chapter.preparing&&(!(chapter.haven||chapter.hearthArrival)||cinema.age<first.seconds))AudioDeck.speak(first.line,first.speaker,chapter.haven||chapter.hearthArrival?cinema.age:0)}
// The Haven title card waits for its maps. Next there would drop unheard calls.
function advanceScene(skip=false,age=0){if(mode!=='cine'||!skip&&cinema.chapter?.preparing)return;AudioDeck.stopVoice();if(skip||cinema.index+1>=cinema.frames.length){cinema=null;let d=sceneDone;sceneDone=null;d();return}const previous=cinema.frames[cinema.index].shot;cinema.index++;cinema.age=age;
 const changed=previous!==cinema.frames[cinema.index].shot;if(changed){cinema.shotAge=0;cinema.shotIndex=cinema.index}
 if(p.homewardDebrief&&cinema.chapter===ClassicStory[0]){
  Object.assign(p.homewardDebrief,{index:cinema.index,shotAge:cinema.shotAge});save()
 }
 rememberRegisterScene();
 showCine();if(changed)cutPicture();if(p.mission?.transferDeck){saveCustodyDeck();save()}if(cinema.chapter?.haven||cinema.chapter?.hearthArrival)save();const f=cinema.frames[cinema.index];if(f.line&&!cinema.chapter.preparing)AudioDeck.speak(f.line,f.speaker,age)}
function cinemaCam(){let ci=cinema,frame=ci.frames[ci.index],shot=frame.shot,age=ci.shotAge??ci.age,scene=(ci.shotIndex||0)*.7;const first=k=>world.find(e=>e.kind===k&&!e.dead&&!e.docked);
 if(p.slot==='register'&&ci.number===6&&ci.chapter===Story[5])return carbonCamera(ci,age);
 if(p.slot==='register'&&ci.number===5&&ci.chapter===Story[4])return fareCamera(ci,age);
 if(p.slot==='register'&&ci.number===4&&ci.chapter===Story[3])return auctionCamera(ci,age);
 if(p.slot==='register'&&ci.number===3&&ci.chapter===Story[2])return sealCamera(ci,age);
 if(p.slot==='register'&&(ci.number===1||ci.number===2)&&ci.chapter===Story[ci.number-1])return openingRegisterCamera(ci,age);
 if(p.slot==='register'&&ci.number===11&&ci.chapter===Story[10])return waterCamera(ci,age);
 if(p.slot==='register'&&(ci.number===8||ci.number===9)&&ci.chapter===Story[ci.number-1]){
  const view=wardCamera(ci,age);
  if(view)return view;
 }
 if(p.slot==='register'&&(ci.number===7||ci.number===10)){
  const feed=registerFeedCamera(ci,age);
  if(feed)return feed;
 }
 if(p.slot==='register'&&ci.number>=12){
  const arrival=crossingCamera(ci,age)||receptionCamera(ci,age);
  if(arrival)return arrival;
 }
 const planet=first('planet'),hub=first('station')||flight,gate=first('gate');
 // Show the escort that actually took the job, or the same class of
 // working freighter in a pre-departure establishing shot. A fighter
 // picked by spawn order used to stand in for Vale's tug.
 const npc=first('escort')||world.find(e=>e.kind==='traffic'&&!e.dead&&!e.docked&&e.model===7)||first('traffic')||flight;
 const bearing=(ci.number||0)*.94+scene;
 let at,eye;
 const move=1-Math.exp(-age*.075);
 if(shot==='planet'&&!planet)return lookAt(V.add(flight.pos,[-19,7,-23]),flight.pos,.82);
 if(shot==='planet'){const radius=planet.r;at=V.add(planet.pos,[-.24*radius,radius*.25,0]);eye=V.add(planet.pos,[radius*(-1.46+.20*move),radius*(.48+.09*move),-radius*1.69]);return lookAt(eye,at,.92-.09*move)}
 if(shot==='station'){
  // Pale Reach is cut into a rock. The inhabited cut face is on
  // the positive local Z axis and is invisible from the far side.
  if(isResearchBerth(hub)){
   const {basis,scale}=berthFrame(hub);
   const turn=.43*Math.sin(bearing)+.33*move;
   at=mountToWorld([0,-.13,.56],hub.pos,basis,scale);
   eye=mountToWorld([turn,.32+.26*move,3.38-.46*move],hub.pos,basis,scale);
   return lookAt(eye,at,.96);
  }
  const rad=hub.r||55,angle=bearing+.63*move;
  at=V.add(hub.pos,[rad*.09,-rad*.16,0]);
  eye=V.add(hub.pos,[rad*3.36*Math.cos(angle),rad*(.8-.34*move),rad*3.36*Math.sin(angle)]);
  return lookAt(eye,at,.86-.06*move);
 }
 if(shot==='gate'){const q=gate||hub;at=q.pos;eye=V.add(at,[Math.sin(age*.04+scene)*110,29,-145]);return lookAt(eye,at,.95)}
 if(shot==='battle'){const e=first('enemy')||npc;const b=V.basis(e.yaw,e.pitch||0),size=Math.max(6,e.r||6);at=mountToWorld([.19,0,.42],e.pos,b,size);eye=mountToWorld([2.7-.4*move,.77+.34*move,-2.2],e.pos,b,size);return lookAt(eye,at,.81)}
 if(shot==='convoy'){
  const size=npc.scale||3,axes=V.basis(npc.yaw||0,npc.pitch||0,npc.roll||0);
  // Follow from outside the plume and carry the nearest shoulder
  // of the freighter past the lens. Keep the horizon off the caption.
  const turn=1.34+.76*Math.sin(bearing)+.58*move;
  let relative=worldWeaponAxis([Math.sin(turn),.24+.15*Math.cos(bearing),Math.cos(turn)],axes);
  if(p.system==='New Tokyo'&&p.hoshinSurvey){
   const light=V.unit(V.sub(hoshinSun.pos,npc.pos));
   if(V.dot(relative,light)<-.6)relative=V.unit(V.add(relative,V.mul(light,1.65)));
  }
  eye=V.add(npc.pos,V.mul(relative,size*(5.9-.9*move)));
  return lookAt(eye,V.add(npc.pos,[0,-.39*size,0]),.86);
 }
 if(shot==='signal'){
  const q=first('beacon')||first('lane')||hub;
  const size=q.scale||q.r||5,angle=.55*Math.sin(bearing)+.47*move;
  const radius=Math.max(5.2*size,3.1*(q.r||0));
  const axes=V.basis(q.yaw||0,q.pitch||0,q.roll||0);
  at=V.add(q.pos,[0,-.067*radius,0]);
  eye=mountToWorld([Math.sin(angle),.21,-Math.cos(angle)],q.pos,axes,radius);
  return lookAt(eye,at,.94-.08*move);
 }
 // Orbit at a fixed distance. An offset circle could pass through
 // the tail of the pilot's ship, especially on late dialogue cuts.
 const turn=bearing+.5*move,radius=Math.max(16,6*pilotHullScale);
 at=V.add(flight.pos,[0,-.055*radius,0]);
 eye=V.add(flight.pos,[radius*Math.cos(turn),radius*(.25+.16*move),radius*Math.sin(turn)]);
 return lookAt(eye,at,.8)
}
// Single portraits and close crops of the original scene paintings. The
// remaining speakers share the four-face sheets. Keep broadcasts anonymous.
function cinemaPortrait(speaker){
 const single={
  'Marta Yarrow':['marta-yarrow','cover','center'],
  // Kojo Vale's niece. Nell Armitage, the freighter pilot, has her own name.
  'Nell':['nell-vale','cover','center'],
  'Silas Lonner':['lonner-file','cover','center'],
  'Strider':['strider-captain','305% auto','64% 4%'],
  'Freeport survivor':['hearth-kez-arrival','360% auto','60% 24%']
 }[speaker];
 if(single){
  const [file,size,position]=single;
  return 'background-image:url('+Art.url('art/'+file+'.webp')+');background-size:'+size+';background-position:'+position;
 }
 const portraits={'Kade':'0% 0%','Nami Kade':'0% 0%','Kojo Vale':'100% 0%','Ada Linn':'0% 100%','Ena Senda':'100% 100%'};
 const extra={'Elias Rook':['classic','0% 0%'],Ward:['classic','100% 0%'],Orrel:['classic','0% 100%'],'Mara Senet':['classic','100% 100%'],'Denny Hollis':['frontier','0% 0%'],'Rowan Quill':['frontier','100% 0%'],Hasumi:['frontier','0% 100%'],Onda:['frontier','100% 100%']};const face=extra[speaker==='Rook'?'Elias Rook':speaker];
 if(face)return 'background-image:var(--crew-'+face[0]+');background-position:'+face[1];
 return portraits[speaker]?'background-position:'+portraits[speaker]:null;
}
function showCine(){let c=cinema,f=c.frames[c.index];
 if(p.slot==='register'&&c.chapter===Story[0]&&f===Story[0].outro[0]&&!c.playedMinute){
  c.playedMinute=true;sound('missingMinute');
 }
 if(c.chapter?.haven){havenCaption(f);return}
 if(c.chapter?.hearthArrival){openingCaption(f,'Hearth','East apron · Medical arrivals');return}
 if(f.bulletin&&!p.lonnerBulletin){p.lonnerBulletin=true;save()}
 if(f.shot==='receipt')showCustodyReceipt();
 const portrait=f.shot!=='receipt'&&cinemaPortrait(f.speaker);
 ui.className='';ui.innerHTML='<div class="cinemabars"></div><div class="cineinfo"><div class="eyebrow">Chapter '+String(c.number).padStart(2,'0')+' / '+esc(c.location)+'</div><h1>'+esc(c.title)+'</h1>'+cardReason(c)+'</div><div class="cineactions">'+button('Skip scene','skip','smallBtn')+'</div><div class="cinesub">'+(portrait?'<div class="portrait" style="'+esc(portrait)+'"></div>':'')+'<div style="flex:1"><span class="eyebrow">'+esc(f.speaker)+'</span><p>'+esc(f.line)+'</p></div>'+button('Next','next','smallBtn')+'</div>';
 // At the handoffs we're already inside the chapter. Keep the title off
 // Rook's face, the return gauge and the station approach.
 if(p.slot==='classic'&&(p.homewardDebrief||p.mission?.transferDeck))ui.querySelector('.cineinfo')?.remove();
 if(p.mission?.transferDeck||p.homewardDebrief)ui.className='slate-transfer';
 if(p.homewardDebrief){
  const source=f.homeward===10?'Hearth  /  Isar':f.homeward===2||f.homeward===3?'Gamma Six  /  Return flight':'';
  if(source)ui.insertAdjacentHTML?.('beforeend','<div class="eyebrow flightRecord">Playback &nbsp; · &nbsp; '+source+'</div>');
 }
 if(p.slot==='register'&&c.chapter===Story[5]&&f!==c.chapter.scenes[0])ui.querySelector('.cineinfo')?.remove();
 if(p.slot==='register'&&c.chapter===Story[4]&&c.chapter.outro.includes(f))ui.querySelector('.cineinfo')?.remove();
 if(p.slot==='register'&&c.chapter===Story[3]&&!c.chapter.scenes.slice(0,2).includes(f))ui.querySelector('.cineinfo')?.remove();
 if(p.slot==='register'&&((c.chapter===Story[1]||c.chapter===Story[2])&&c.chapter.outro.includes(f)||
  c.chapter===Story[0]&&(f===Story[0].scenes[2]||c.chapter.outro.includes(f))))ui.querySelector('.cineinfo')?.remove();
 // The first two close-ups read directly from the document. A chapter
 // heading across the sheet masks its registry and signature.
 if(p.slot==='register'&&(c.chapter===Story[7]&&c.chapter.outro.includes(f)&&f.shot!=='ship'||c.chapter===Story[8]&&f.shot==='signal'))
  ui.querySelector('.cineinfo')?.remove();
 ensurePadFocus()}
function cutPicture(){
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const canvas=$('#space');canvas.animate?.([{filter:'brightness(.83)'},{filter:'brightness(1)'}],{duration:340,easing:'ease-out'});
}
function resizeOverlay(cockpit=false){
 if(!cockpit&&projectorLayer)projectorLayer.hidden=true;
 const w=overlay.clientWidth,h=overlay.clientHeight,scene=renderer?.canvas;
 const native=prefs.quality==='native'&&scene?.clientWidth&&scene.clientHeight;
 const density=Math.min(devicePixelRatio||1,1.5);
 const width=Math.round(w*(native?scene.width/scene.clientWidth:density));
 const height=Math.round(h*(native?scene.height/scene.clientHeight:density));
 if(overlay.width!==width||overlay.height!==height){overlay.width=width;overlay.height=height}
 pen.setTransform(width/Math.max(1,w),0,0,height/Math.max(1,h),0,0);
 pen.clearRect(0,0,w,h);return [w,h];
}
function displayDistance(d){return d>=1000?(d/1000).toFixed(1)+' km':num(d)+' m'}
function showHUD(){ui.dataset.sphereFilm=String(!!activeSphereFilm());setBackdrop('');ui.className='flight';ui.innerHTML=flightStrip()+policeDemandPanel()+'<section id="rell-link" aria-label="Civilian receiver" hidden></section><div class="flight-broadcast"><span></span>'+button('Return to flight','resumeflightview','smallBtn')+button('Pause','pause','smallBtn film-pause')+'</div><div class="hudtop hudband"><div class="hudlocation"><span class="minilabel">'+esc(sys().house)+' space</span><b>'+esc(p.system)+'</b></div>'+touchControls()+(p.mission?.def?.steps[0]?.kind==='boardTrial'||wagerIsRunning()?'<button type="button" class="courier-clock" data-action="console:Timing" title="Open race timing card" hidden></button>':p.mission?.courier?.variant===1?'<button type="button" class="courier-clock" data-action="flightcmd:cargo" title="Open the medical waybill" hidden></button>':'')+'<div class="util">'+button('Contacts','contacts','iconbtn')+button('Nav map','map','iconbtn')+button('Ⅱ','pause','iconbtn','Pause')+button('Skip docking','skipapproach','iconbtn skip-approach','Skip docking or launch sequence')+'</div></div><div class="obj"><button id="carrier-scan" class="smallBtn" data-action="carrierscan" hidden>Scan Iona’s cargo</button><button id="vale-service" class="smallBtn" title="Optional stop for repairs and supplies" hidden></button><button id="archroute" class="smallBtn" data-action="archroute" hidden>Plot lower service bore</button><div id="objectivebox"></div></div><div class="tele"><div class="shipname">'+esc(ship().name)+'</div>'+['shield','hull','power','thruster'].map(k=>'<div class="meter '+k+'"><span>'+(k==='thruster'?'THRUST':k.toUpperCase())+'</span><span class="bar" id="'+k+'meter" role="progressbar" aria-label="'+k+' reserve" aria-valuemin="0" aria-valuemax="100"><i id="'+k+'bar"></i></span><b id="'+k+'val"></b></div>').join('')+'<button type="button" class="dosimeter" id="dosimeter" data-action="decklamp:caution" hidden></button><div class="speed" id="speedline"></div></div>'+maneuverStrip()+'<div class="external-instruments"><div class="targetpanel"><span class="target-switch"></span><div class="compact-target-tools"></div><div id="sensortarget"></div></div><section class="flight-console" aria-label="Flight controls"></section></div><div class="gear"><span class="status-switch"></span><div class="compact-status-tools"></div><span class="minilabel">Active armament</span><b id="activeGun"></b><small id="missiles"></small><div id="weaponbank"></div></div><div class="comms hidden" id="comms"></div>';updateHUD();if(navigator.maxTouchPoints>0)updateTouchControls()}
function valeBerth(){
 const berth=e=>e&&!e.dead&&!e.mission&&['station','planet'].includes(e.kind)&&!e.uninhabited&&!e.gasGiant&&chartContactVisible(e)&&dockingAllowed(e);
 return berth(target())?target():nearest(world.filter(berth));
}
// The customs job and the last two crossings can start with an empty rack. Offer
// an ordinary paid stop only on the road, never during an engagement.
// Derive the offer from the pilot and live contacts, including on reload.
function valeServiceNeed(){
 const m=p?.mission;
 if(p?.slot!=='register'||m?.source!=='story'||m.index!==p.chapter||
    (m.index!==6&&m.index!==11&&m.index!==12)||p.system===m.system)return;
 const low=Math.floor(ship().repairCapacity/4);
 if(p.bats<=low)return p.bats===1?'1 battery':p.bats+' batteries';
 if(p.bots<=low)return p.bots===1?'1 nanobot':p.bots+' nanobots';
 if(p.hull<maxHull()*.75)return 'Hull at '+Math.floor(100*p.hull/maxHull())+'%';
}
function valeServiceOffer(){
 const need=valeServiceNeed();
 if(!need||p.port||!(mode==='flight'||mode==='menu'&&page==='log')||
    routeEnd&&routeEnd!==p.mission.system||transit||warp||flight.sequence||
    flight.dockingWait||flight.localCourse||flight.releasedCourse||flight.auto!=null)return;
 const berth=valeBerth();
 if(!berth)return;
 const key=[p.chapter,p.mission.step,p.system,berth.id].join('/');
 return {need,berth,label:'Dock · '+DisplayNames.text(berth.name),
  action:'valeservice:'+key,chart:'valeservicechart:'+key};
}
function valeHelmControl(dispatch=valeDispatch()){
 if(p?.slot!=='register'||mode!=='flight'||p.port||transit||warp||flight.sequence||flight.dockingWait)return;
 const m=p.mission,st=step();
 const control=(key,label,e)=>({key,label,id:e.id,action:'valehelm:'+key+'/'+p.chapter+'/'+(m?.step??'port')+'/'+e.id});
 if(!m){
  if(!dispatch||routeEnd||flight.auto!=null||flight.localCourse)return;
  const e=dispatch.berth;
  if(!e)return {key:'radio',label:'Accept by radio',action:'valehelm:radio/'+p.chapter+'/'+p.system};
  return target()===e?control('F3','Dock for Dispatch',e):control('port','Select '+DisplayNames.text(e.name),e);
 }
 if(m.source!=='story'||!st)return;
 const e=obj(),off=m.system!==p.system;
 if(!e||e.dead||e.tractor||flight.localCourse)return;
 // A committed stop owns the helm until the pilot cancels or docks.
 // Revalidate even an old Orders click that preceded the HUD refresh.
 if(off&&flight.autoMode==='dock'&&flight.auto!=null&&flight.auto!==e.id&&
    ['station','planet'].includes(getE(flight.auto)?.kind))return;
 if(!off&&st.kind==='kill'){
  if(target()?.kind!=='enemy')return control('KeyR','Select hostile',e);
  return;
 }
 const order=off?['F3','Cross to '+DisplayNames.text(e.destination)]:{
  scan:['KeyE','Scan target'],salvage:['KeyE','Recover cargo'],escort:['F4','Join formation'],dock:['F3','Dock at '+DisplayNames.text(e.name)]
 }[st.kind];
 if(!order||off&&!e.destination)return;
 if(target()!==e)return control('KeyN','Select '+DisplayNames.text(e.name),e);
 if(flight.auto===e.id&&flight.autoMode===({F3:'dock',KeyE:'use',F4:'formation'})[order[0]])return;
 if(order[0]==='F3'&&dist(flight.pos,e.pos)>12000&&canRouteToBerth(e)){
  const name=DisplayNames.text(off?e.destination:e.name);
  return control('route','Best path to '+name,e);
 }
 return control(order[0],order[1],e);
}
function registerHint(st){
 const following=flight.auto!=null&&flight.auto===objectiveId;
 switch(st.kind){
  case 'scan':
   if(obj()?.acousticArray)return following?'Approaching · Listen for the reference note':'N → E · Calibrate at the dish';
   if(obj()?.routeRecorder)return following?'Approaching · Listen for two knocks':'N → E · Read the route recorder';
   if(obj()?.exchangeRelay)return following?'Approaching · Read the outgoing bid':'N → E · Scan the exchange dish';
   if(obj()?.claimWreck)return following&&flight.autoMode==='use'?'Approaching · Listen for two pulses':'N → E · Read the paired signal';
   if(obj()?.crossingMarker==='approach')return following&&flight.autoMode==='use'?'Approaching · Scan begins in range':'Objective (N) → Interact (E) · Read the beacon clock';
   if(obj()?.crossingMarker){
    const clock=obj().crossingMarker==='clock';
    const action=following&&flight.autoMode==='use'?'Approaching · Auto-scan in range':'N → E · Approach and scan';
    return action+(clock?' · Certify 28 arrivals':' · Listen for Nell’s launch');
   }
   return following&&flight.autoMode==='use'?'Approaching · Scan begins in range':'Nav → Objective (N) → Interact (E) to scan';
  case 'salvage':
   if(carbonLeg(p.mission))return (obj()?.tractor?'Drawing in':'N → E · Recover')+' capsule '+('ABC'[obj()?.acousticSample-1]||'')+' · '+p.mission.n+' / 3 aboard';
   if(auctionLeg(p.mission))return obj()?.tractor?'Receipt tethered · Hold steady':'N → E · Retrieve the orange courier case';
   if(underSealLeg(p.mission))return (obj()?.tractor?'Reeling in':p.mission.n?'N → E · Recover the '+(obj()?.sealCell?'time':'stamp')+' cell':'N → E · Recover one or B for both in range')+' · '+p.mission.n+' / 2 sealed';
   if(waterLeg(p.mission))return (obj()?.tractor?'Reeling in':'N → E · Recover cylinder or B for all in range')+' · '+p.mission.n+' / 3 aboard';
   if(longWardLeg(p.mission))return (obj()?.tractor?'Reeling in':'B · Tractor all in range')+' · '+p.mission.n+' / 3 cases aboard';
   if(bearerLeg(p.mission))return obj()?.tractor?'Receiving bearer seal':'N · Select seal → E · Recover';
   return (following&&flight.autoMode==='use'?'Approaching cargo':'Objective (N) → Interact (E)')+' · '+p.mission.n+' / '+(st.count||1)+' recovered';
  case 'dock':return following&&flight.autoMode==='dock'?'Docking autopilot engaged':'Nav → Objective (N) → Dock (F3)';
  case 'escort':{
   if(p.mission?.source==='story'&&(p.mission.index===1||fareLeg(p.mission)||p.mission.index===6||p.mission.index===8||p.mission.index>=10)){
    const lead=getE(objectiveId);
    const cover=lead&&world.some(e=>e.kind==='enemy'&&!e.dead&&isHostile(e)&&dist(e.pos,lead.pos)<1100);
    if(lead?.reliefFreighter){
     if(lead.progress>=fareBreakaway)return following?'Hold formation to the recorder':'N → F4 · Rejoin the relief freighter';
     if(cover)return following?'R · Target the raider · Keep fire clear of the freighter':'N → F4 · Join, then R to target the raider';
     return (following?'Stay within 500 m':'N → F4 · Rejoin')+' · '+Math.floor(100*lead.progress/fareDuration)+'% of route';
    }
    if(cover&&lead.registerLead&&(lead.valeTug||registerReceptionLeg()))return following?'R · Target the raider · Fire clear of the '+(lead.valeTug?'tug':'convoy'):'N → F4 · Join, then R to target the raider';
    if(cover)return (following?'Cover the lead':'N → F4 · Join formation')+' · R targets hostiles · Stay within 500 m';
   }
   return following&&flight.autoMode==='formation'?'Holding formation · Stay within 500 m':'Objective (N) → Formation (F4) · Stay within 500 m';
  }
  case 'kill':return (carbonLeg(p.mission)?'R · Protect the array · ':auctionLeg(p.mission)?'R · Clear the cutters to release the case · ':claimsFight(p.mission)?'R · Target claims ship · ':crossingMarkerLeg(p.mission)?'R · Target fighters · ':'Nearest hostile (R) · ')+p.mission.n+' / '+(st.count||1)+' cleared';
  default:return '';
 }
}
function updateHUD(){if(!['flight','approach'].includes(mode)||!$('#speedline'))return;
 updateFlightStrip();
 if(mode==='approach'){
  const skip=ui.querySelector('.skip-approach'),title=flight.sequence?.kind==='launch'?'Skip launch':'Skip docking';
  if(skip&&skip.textContent!==title)skip.textContent=title;
 }
 updateRellLink();updateCourierClock();updateManeuverStrip();const broadcast=flightBroadcastName();ui.dataset.broadcast=String(!!broadcast);if(broadcast){leaveDeck();ui.querySelector('.flight-broadcast span').textContent=broadcast;const skip=ui.querySelector('.flight-broadcast button');if(skip)skip.textContent=activeSphereFilm()?'Skip scene':'Return to flight';}const st=step(),off=p.mission&&p.mission.system!==p.system;
 for(let [k,v] of [['shield',100*p.shield/Math.max(1,maxShield())],['hull',100*p.hull/maxHull()],['power',flight.energy],['thruster',flight.thruster]]){let n=Math.ceil(clamp(v,0,100));$('#'+k+'bar').style.width=n+'%';$('#'+k+'meter').setAttribute('aria-valuenow',String(n));$('#'+k+'meter').setAttribute('data-low',String(n<15));$('#'+k+'val').textContent=instrumentText(k,n)}
 updatePolicePanel();updateDosimeter();$('#speedline').innerHTML=num(pilotSpeedReading())+' m/s <small>'+esc(flightDriveStatus())+'</small>'+environmentHUD();
 updateTargetPanel();updateFlightPanelControls();updateWeaponHUD();updateFlightConsole();
 const activeGun=$('#activeGun');if(activeGun){const primary=p.mounts?p.mounts.find(Number.isInteger):p.gun;const label=U.guns[primary]?.name||'No forward guns';if(activeGun.textContent!==label)activeGun.textContent=label}
 $('#missiles').textContent=(U.secondaries[p.secondary]?U.secondaries[p.secondary].name+' × '+p.missiles:'No launcher fitted')+'  /  BOTS '+p.bots+'  BAT '+p.bats;
 let text=off?'Reach '+p.mission.system:st?st.text:routeEnd?'Navigate to '+routeEnd:'Independent flight';
 let hint=off?'Autopilot follows the highlighted jump gate.':!st?'Open Contacts to select a destination.':st.patrol?patrolHint(st):st.convoy&&st.kind!=='kill'?foundryHint():st.kind==='meet'?wardBrief():st.kind==='incident'?isarHint():st.kind==='kill'?'Nearest hostile (R) → Track (F2) → hold J to fire':st.kind==='contraband'?'Fire on marked caches · '+p.mission.n+' / '+st.count+' destroyed':st.kind==='salvage'?'B tractors nearby cargo · E approaches':st.kind==='race'?(p.mission.courierCourse&&!p.mission.n?'Cross the starting gate to start the clock':'Gate '+(p.mission.n+1)+' · '+Math.ceil(ringTime)+' seconds'):st.kind==='escort'?'Objective (N) → Formation (F4) · stay within 500 m':st.kind==='scan'?'E approaches and scans the signal':'Objective (N) → Dock (F3)';
 if(st&&p.slot==='register'&&p.mission.source==='story')hint=off?'Objective (N) → Cross the marked gate (F3)':registerHint(st)||hint;
 const recorder=orderFlightGuide(),wreckGuide=recorder||wreckLeadGuide();
 if(wreckGuide){text=wreckGuide.title;hint=wreckGuide.hint}
 const berthGuide=!wreckGuide&&independentBerthGuide();
 if(berthGuide){text=berthGuide.title;hint=berthGuide.hint}
 const sectorLeg=sectorLegGuide();
 if(sectorLeg){text=sectorLeg.title;hint=sectorLeg.hint}
 const dispatch=!routeEnd&&!flight.localCourse&&valeDispatch();
 if(dispatch){text=dispatch.title;hint=dispatch.hint}
 let spireOrders;
 // Keep the selected salvage search on Orders while working toward a dispatch.
 if(!wreckGuide&&!p.mission&&((p.ondaCourse||p.kesselCourse)&&routeEnd==='Chugoku'||p.ashbyCourse||p.departureCourse&&routeEnd==='New York'||p.quillCourse&&routeEnd==='Cambridge'||p.wagerCourse&&routeEnd==='Dublin'||p.krellCourse&&routeEnd==='Leeds'||p.yardCourse&&routeEnd==='New Tokyo'||!routeEnd&&flight.autoMode!=='formation')){
  const orders=ashbyIntervalOrders()||departureIntervalOrders()||quillIntervalOrders()||wagerIntervalOrders()||krellIntervalOrders()||hasumiIntervalOrders()||ondaIntervalOrders()||kesselIntervalOrders();if(orders){[text,hint]=orders;if(p.chapter===8||p.chapter===9)spireOrders=orders;}
 }
 const letter=secondCopyGuide();
 if(letter){text=letter.title;hint=letter.hint}
 const bidGuide=tradeHelmGuide();
 if(bidGuide){text=bidGuide.title;hint=bidGuide.hint}
 if(!p.mission&&!routeEnd&&flight.autoMode==='formation'){
  const orders=asterFormationOrders()||campusOrders()||longhandOrders();if(orders)[text,hint]=orders;
 }
 if(p.shiftClock&&!p.mission&&!routeEnd&&flight.autoMode!=='formation'){
  const orders=clockOrders();if(orders)[text,hint]=orders;
 }
 const pump=pumpGuidance();
 if(pump){text=pump.title;hint=pump.hint}
 if(p.chalkClass&&!p.mission&&!routeEnd&&flight.autoMode!=='formation'){
  const orders=chalkOrders();if(orders)[text,hint]=orders;
 }
 if(p.ivoryPrint&&!p.mission&&!routeEnd){
  const orders=ivoryOrders();if(orders)[text,hint]=orders;
 }
 if(p.yardBells&&!p.mission&&!routeEnd){
  const orders=yardBellOrders();if(orders)[text,hint]=orders;
 }
 if(!p.mission&&p.fennClaim?.course){text='Meet Nell at the Verdant Reach bar.';hint=p.system==='Colorado'?'Dock at Verdant Reach.':'Take the marked gate to Red Mesa.'}
 if(!p.mission&&(p.willardCourse||!routeEnd&&flight.autoMode!=='formation')){
  const orders=kadeIntervalOrders();if(orders)[text,hint]=orders;
 }
 if(!letter&&!sectorLeg&&!recorder&&!wreckGuide?.control&&(!p.mission||p.slot==='register'&&p.mission.source==='story')&&flight.localCourse){const destination=getE(flight.localCourse.destination);text='Best path · '+DisplayNames.text(destination?.name||'Destination');hint=(flight.localCourse.itinerary.length?'Following trade lanes':'Final approach')+' · Esc cancels the course';}
 if(st?.kind==='crossing'&&!off)hint=p.mission.gateCleared?'Customs key accepted · dock with the Colorado gate':'Fly to the marked gate for the customs check';
 if(st?.kind==='witness'&&!off)[text,hint]=witnessOrders();
 const copperTarget=(st?.kind==='witness'||st?.willardMeeting)&&copperTravelTarget();
 if(st?.kind==='witness'&&off&&p.system==='New York')hint='Copper Reach rendezvous · Objective (N) → Dock (F3) at the Sunward gate';
 if(copperTarget){
  [text,hint]=copperTravelOrders(copperTarget);
  // The button already names the plotted route. Leave room on the
  // Orders glass for the direct-flight alternative.
  if(copperHelmControl()?.key==='course'){
   text=copperTarget.destination?'Follow Kade to Copper Reach.':'Meet Kade at the canteen.';
   hint='Direct flight · N → F3';
  }
 }
 if(['returnPatrol','cruiserRun'].includes(st?.kind)&&!off)[text,hint]=returnOrders();
 const bellGuide=st?.bellFlight&&!off&&bellConvoyGuide();
 if(st?.bellFlight&&!off){
  [text,hint]=bellOrders(bellGuide||null);
  if(bellGuide?.shortHint)hint=bellGuide.shortHint;
 }
 if(st?.bellRoom==='mine'&&!off)[text,hint]=bellLandingOrders();
 const trial=!off&&p.mission?.trial&&trialGuide();
 if(trial){text=trial.title;hint=trial.hint}
 if(st?.kind==='wagerRace'&&!off)[text,hint]=wagerOrders();
 const quill=!off&&quillFlightGuide();
 if(quill){text=quill.title;hint=quill.hint}
 else if(st?.expedition&&!off)[text,hint]=expeditionOrders();
 if(greyhavenApproach()&&!p.port)[text,hint]=greyhavenOrders();
 if(st?.wayfarer&&!off)[text,hint]=outlawOrders();
 if(st?.refugeRoom==='lantern'&&!off)[text,hint]=lanternOrders();
 if(st?.escapeFlight&&!off)[text,hint]=escapeOrders();
 if(st?.stationDefense&&!off)[text,hint]=defenseOrders();
 if(st?.barrera&&!off)[text,hint]=passageOrders();
 if((st?.convoyStop||st?.captainMeeting)&&!off)[text,hint]=researchDockOrders(st.convoyStop?'Pale Reach Station':'Copper Reach');
 if(p.mission?.courier&&!off)[text,hint]=courierOrders();
 if(p.reliefHand){const orders=couplingOrders();if(orders)[text,hint]=orders}
 if(p.chairRun){const orders=chairFlightOrders();if(orders)[text,hint]=orders}
 const convoyOrders=st?.kind==='escortRun'&&!off&&boardEscortOrders();
 if(convoyOrders)[text,hint]=convoyOrders;
 const freight=!off&&p.mission?.recovery&&recoveryGuide();
 if(freight){text=freight.title;hint=freight.hint}
 const strike=!off&&p.mission?.strike&&strikeGuide();
 if(strike){text=strike.title;hint=strike.hint}
 if(borderJob()&&(!off||st.borderReceipt))[text,hint]=borderOrders();
 const custody=arrestJob()&&custodyGuide();
 if(custody){text=custody.title;hint=custody.hint}
 if(st?.kind==='boardDisposal'&&!off)[text,hint]=disposalOrders();
 const warrant=warrantGuide();
 if(st?.kind==='boardWarrant'&&!off)[text,hint]=warrantOrders();
 if(warrant?.hint)hint=warrant.hint;
 if(st?.kind==='bounty'&&!off){
  [text,hint]=bountyOrders();
  const s=p.mission.bounty;
  if(p.mission.def.patrolCall?.mail&&s?.active&&!s.away&&!s.warned&&patrolSortingOffice(st)){
   text='Destroy the platform.';
   hint='Optional · Scan for Els first (O) · '+displayDistance(cargoScannerRange);
  }
 }
 if(st?.kind==='terminalClosing')[text,hint]=[st.text,'Mission terminal'];
 if(st?.kind==='fennFlight'&&!off)[text,hint]=fennOrders();
 if(st?.kind==='fieldSurvey'&&!off)[text,hint]=surveyOrders();
 if(st?.fieldHandoff&&!off)[text,hint]=surveyLandingOrders(st);
 if(st?.livePod&&!off&&p.mission?.fieldSurvey)hint='N → F2 · Shift+B to tractor within 1.5 km.';
 if(st&&!off&&p.slot==='classic'&&p.mission.source==='story'&&p.mission.index===1){
  const orders=ashbyFlightOrders(st);if(orders)[text,hint]=orders;
 }
 if(searchActive()) [text,hint]=searchOrders(p.reliefSearch);
 if(st?.briefing==='ashby'&&!off)hint='Dock at Hearth · visit the arrivals bar';
 if(st&&['assassinate','capture'].includes(st.kind)&&!off){text=p.mission.targetDown?'Recover the wanted pilot escape pod.':st.text;hint=(p.mission.targetDown?'B to tractor · life support ':'Marked target · escape in ')+Math.ceil(p.mission.remaining||0)+' seconds'}
 const escort=!off&&greyhavenEscortGuide();
 if(escort){text=escort.title;hint=escort.hint}
 if(flight.dockingWait){
  const queue=pilotBerthQueue();
  if(queue){text=queue.text;hint=queue.hint}
 }
 if(flight.sequence){
  const s=flight.sequence,launch=s.kind==='launch',align=s.berthRoute&&s.t<s.berthRoute.brake+s.berthRoute.arcTime;
  text=(launch?'Launching from ':'Docking at ')+s.port.name;
  if(s.port.wick)hint=launch?'Automatic launch':align?'Automatic alignment':'Docking beacon locked';
  else hint=launch?'Departure clearance granted':align?'Port control aligning the ship':'Final approach · clearance granted';
 }
 // Keep both choices above the cockpit bezel. The log retains the full brief.
 const university=!p.mission&&p.quillCourse&&text===quillIntervalOrders()?.[0]&&universityControl();
 if(university&&birthdayDiversion()){
  text='Kade · University bar';
  hint=(carryingReply()?'Pip’s reply':'Pip’s cards')+' (optional) · Controls → Nav';
 }
 const service=$('#vale-service'),offer=valeServiceOffer()||(!off&&st?.kessel&&pressDiversion());
 if(service){
  service.hidden=!offer;
  if(offer){
   if(service.dataset.action!==offer.action)service.dataset.action=offer.action;
   if(service.textContent!==offer.label)service.textContent=offer.label;
   service.title=offer.pod?'Leave current course to approach '+offer.pod.name:'Optional stop for repairs and supplies';
   if(!offer.pod)hint=offer.need+' · Service stop';
  }
 }
 const shift=!p.mission&&nightShiftApproach(),wagerLeg=!p.mission&&wagerCourseControl();
 const compactOrders=strike||st?.kind==='wagerRace'||(!p.mission&&p.wagerCourse)||custody||escort||shift||freight||quill&&(st.expedition==='breakout'||st.expedition==='defectors');
 const control=escort?.control||
  (convoyOrders&&text===convoyOrders[0]&&hint===convoyOrders[1]&&convoyOrders[2])||
  (letter&&text===letter.title&&hint===letter.hint&&letter.control)||
  (sectorLeg&&text===sectorLeg.title&&hint===sectorLeg.hint&&sectorLeg.control)||
  (wreckGuide&&text===wreckGuide.title&&hint===wreckGuide.hint&&wreckGuide.control)||
  (berthGuide&&text===berthGuide.title&&hint===berthGuide.hint&&berthGuide.control)||
  (shift&&text===shift.title&&shift.control)||
  (spireOrders&&text===spireOrders[0]&&hint===spireOrders[1]&&spireOrders[2])||
  (wagerLeg&&text===wagerLeg.title&&wagerLeg)||
  (strike&&text===strike.title&&hint===strike.hint&&strike.control)||
  (freight&&text===freight.title&&freight.control)||
  (bidGuide&&text===bidGuide.title&&bidGuide.control)||
  warrant?.control||
  (custody&&text===custody.title&&custody.control)||
  (trial&&text===trial.title&&trial.control)||
  (p.slot==='register'&&valeHelmControl(dispatch))||
  (!off&&p.mission?.index===1&&ashbyHelmControl())||
  (!off&&(st?.barrera||st?.convoyStop||st?.kind==='returnPatrol'||st?.captainMeeting||st?.kind==='cruiserRun')&&passageHelmControl())||
  (copperTarget&&copperHelmControl())||
  (!p.mission&&p.willardCourse&&kadeReturnControl())||
  (!p.mission&&p.chapter===3&&departureHelmControl())||
  university||
  (!off&&st?.birthdayHandoff&&birthdayHelm())||
  (!p.mission&&p.yardCourse&&text===hasumiIntervalOrders()?.[0]&&slateHelmControl())||
  (!off&&st?.kind==='wagerRace'&&wagerControl())||
  (!off&&st?.krell&&krellFlightGuide()?.control)||
  (!off&&st?.yard&&yardHelmControl())||
  (!off&&st?.arch&&archHelmControl())||
  (!off&&st?.kessel&&kesselHelmControl())||
  (!off&&st?.president&&rescueHelmControl())||
  (!off&&st?.lair&&lairHelmControl())||
  (!off&&st?.evac&&evacuationHelmControl())||
  (!off&&st?.sphere&&sphereHelmControl())||
  (p.mission?.courier&&courierHelmControl())||
  (!off&&(st?.wayfarer||st?.refugeRoom==='lantern'||greyhavenApproach())&&wayfarerHelmControl())||
  (!off&&st?.escapeFlight&&escapeHelmControl())||
  (!off&&st?.kind==='bounty'&&patrolHelmControl())||
  (!off&&p.mission?.fieldSurvey&&surveyHelmControl())||
  bellGuide?.control||
  (!off&&(st?.bellFlight==='station'||st?.bellRoom==='mine')&&bellMineControl(st))||
  (!off&&text===st?.text&&wardControl(st))||
  (quill&&text===quill.title&&quill.control)||
  (pump&&text===pump.title&&pumpControl(pump));
 // The order plate offers this control. See task-sources.js.
 flight.order={text,hint,control:control||null};
 // The Orders page keeps the mission's own directions. They name keys, so a
 // phone gets the plate's order there instead.
 const task=currentTask();
 if(task?.orders){text=task.goal;hint=taskLine(task)}
 else if(task&&taskInput()!=='keyboard')hint=taskLine(task);
 else hint=flightHint(hint);
 text=flightHint(text);
 $('#objectivebox').innerHTML='<span class="minilabel'+(compactOrders?' compact-orders':'')+'">'+esc(p.mission?currentDef().title:'Navigation')+'</span><b>'+esc(text)+'</b><small>'+esc(hint)+'</small>'+reasonNote(p.mission||p.recruitment?'':'lead');
 const scan=$('#carrier-scan'),carrier=st?.barrera&&!off&&passageScanCandidate();
 if(scan){
  scan.hidden=!carrier;
  if(carrier){
   scan.disabled=!inInspectionRange(carrier);
   const label=scan.disabled?'Close to 700 m to scan Iona':'Scan Iona’s cargo';
   if(scan.textContent!==label)scan.textContent=label;
  }
 }
 const boreButton=$('#archroute');boreButton.hidden=st?.expedition!=='archAttack'||expeditionState().phase!=='siege';
 if(!boreButton.hidden)boreButton.textContent=expeditionState().boreLeg==null?'Plot lower service bore':'Return to generators';
 const film=activeSphereFilm(),receipt=demandReceiver();
 const message=film?sphereFilmCaption(film.age):radio?.time>0&&(!receipt||radio.speaker!==receipt.speaker)?radio:receipt||reasonCaption();
 let cm=$('#comms');
 cm.classList.toggle('story-why',!!message?.reason);
 cm.classList.toggle('gate-pursuit',!!film&&film.age>=18.062&&film.age<25.695);
 if(message){
  // The radio replaces the orders display while Rusk is calling. Carry the
  // launch name on the receiver for a pilot facing away from the boats.
  const boat=downriverRadio(p.mission?.expeditionState);
  cm.classList.remove('hidden');
  // Keep the same glyphs and scroll position while a transmission plays.
  const markup='<span class="minilabel">'+(message.reason?'Rook / Why':(boat?'':'COMMS / ')+esc(transmissionCaption(message.speaker,message.line)))+
   (boat?' <span class="boat-call">· '+esc(boat)+'</span>':'')+'</span>'+esc(message.line);
  if(cm.lastCallMarkup!==markup){
   cm.innerHTML=markup;cm.lastCallMarkup=markup;
   const roll=ui.deck?.receiverRoll;
   if(roll)roll.scrollTop=0;
   cm.scrollTop=0;
  }
 }else cm.classList.add('hidden');
 updateTaskGuidance();
 updateEvacuationKey(p.mission?.expeditionState);
}
function updateEvacuationKey(s){
 const light=linnetRequest(s),tow=littleMayRequest(s);
 let key=ui.querySelector('.linnet-key');
 if(!light&&!tow){key?.remove();return}
 const host=ui.deck?.center||ui;
 if(!key){
  key=document.createElement('button');key.type='button';key.className='linnet-key';
  fitCockpitSwitch(key);
 }
 if(key.parentNode!==host)host.appendChild(key);
 if(tow){
  const r=s.prisonEscape,gap=dist(tractorOrigin(),expeditionShip('boat2').pos);
  const pulling=tow.fired!=null,close=gap<=tractorReach;
  const closing=flight.autoMode==='goto'&&getE(flight.auto)?.rescueBoat===2;
  const action=pulling?'Pulling '+Math.floor(littleMayPull(r)*100)+'%':close?'Tractor (B)':
   (closing?'Closing · ':'Approach · ')+Math.ceil(gap)+' m';
  const label='Little May · '+action+' · '+Math.ceil(tow.until-r.clock)+'s';
  if(key.textContent!==label)key.textContent=label;
  key.title=label;key.dataset.action='maytow';key.dataset.phase=pulling?'pull':close?'tow':'approach';
  key.disabled=pulling||!!(transit||warp||flight.sequence);
  return;
 }
 key.dataset.action='decklamp:signal';
 const now=s.prisonEscape.clock,waiting=light.replyAt!=null&&now<light.replyAt;
 const stage=waiting?'wait':light.replyAt!=null?'reply':light.count?'second':'first';
 const automatic=light.autoAt!=null;
 const instruction=automatic?(stage==='reply'?'Reply received':stage==='wait'?'Waiting for reply':'Signalling'):
  linnetSequence(light)?'Guide boat · Auto (])':{first:'Flash twice',second:'Flash again',wait:'Wait for reply',reply:'Flash once'}[stage];
 const label='Linnet · '+instruction+' · '+Math.ceil(light.until-now)+'s';
 if(key.textContent!==label)key.textContent=label;
 key.title=label+' · Signal lamp (])';
 key.dataset.phase=stage;
 key.disabled=automatic||waiting||simTime<(flight.signalUntil||0)||!!(transit||warp||flight.sequence);
}
let canopyProjection=null;
// The glass is retained across launches and measured in physical pixels.
// Clear every pixel even when the previous flight used a scaled viewport.
function clearWindshieldBuffer(){
 if(!canopyProjection)return;
 const {ink,layer}=canopyProjection;
 ink.save();ink.setTransform(1,0,0,1,0,0);
 ink.clearRect(0,0,layer.width,layer.height);ink.restore();
}
function windshieldInk(w,h){
 if(!canopyProjection){
  const layer=document.createElement('canvas'),ink=layer.getContext('2d');
  const tile=document.createElement('canvas');tile.width=8;tile.height=6;
  const grain=tile.getContext('2d');
  grain.fillStyle='#fff';grain.fillRect(0,0,8,6);grain.clearRect(0,2,8,1);
  grain.fillStyle='rgba(255,255,255,.66)';grain.fillRect(0,2,8,1);
  grain.clearRect(5,5,1,1);grain.fillStyle='rgba(255,255,255,.72)';grain.fillRect(5,5,1,1);
  canopyProjection={layer,ink,mask:ink.createPattern(tile,'repeat')};
 }
 const {layer,ink}=canopyProjection;
 if(layer.width!==overlay.width||layer.height!==overlay.height){layer.width=overlay.width;layer.height=overlay.height;}
 ink.setTransform(layer.width/w,0,0,layer.height/h,0,0);ink.clearRect(0,0,w,h);
 return ink;
}
function exposeWindshield(w,h,frame,progress,output=pen){
 const {layer,ink,mask}=canopyProjection;
 rasterProjectorInk(ink,w,h,progress);
 const fault=projectorInterference();
 if(fault&&frame)disturbProjectorInk(ink,layer,w,h,cockpitOptics(w,h,frame),layer.width/w,fault);
 ink.save();ink.globalCompositeOperation='destination-in';ink.fillStyle=mask;ink.fillRect(0,0,w,h);ink.restore();
 // Register the entire exposed frame for the final, eye-side composite.
 // This record belongs to one seat frame, never a previous scan or camera.
 if(frame&&output===pen&&projectorOnline()){frame.hudLayer=layer;return}
 compositeFlightInk(output,layer,w,h);
}
function compositeFlightInk(output,layer,w,h){
 // The second, slightly displaced image is a reflection in the outer ply.
 // The primary reticle stays registered to the weapon solution.
 // A previous metal or glass mask must never cut the active sight.
 output.save();output.globalCompositeOperation='source-over';
 output.globalAlpha=.19;output.drawImage(layer,1.7,1.15,w,h);
 output.globalAlpha=.96;output.drawImage(layer,0,0,w,h);output.restore();
}
// Shared by the animation loop and footage capture. A remote camera has its
// own caption and cuts away from the seat, instruments and projected contacts.
function renderFlightFrame(dt){
 pressTouchSwitch=null;
 const gateLead=drawBuiltGateCinema();
 const exteriorPassage=gateLead||!!transit?.passagePhase&&flight.view!=='cockpit';
 if(exteriorPassage){if(!ui.dataset.holeExterior)ui.dataset.holeExterior='true'}
 else if(ui.dataset.holeExterior)delete ui.dataset.holeExterior;
 const white=solarSwitchWhite(transit);
 if(white>0){
  ui.dataset.holeWash='true';$('#game').style.setProperty('--hole-switch-white',String(white));
 }else if(ui.dataset.holeWash){
  delete ui.dataset.holeWash;$('#game').style.setProperty('--hole-switch-white','0');
 }
 const film=activeSphereFilm();if(film){if(ui.dataset.sphereFilm!=='true')ui.dataset.sphereFilm='true';renderSphereFilm(film);return}
 const broadcast=!!flightBroadcastName();
 // The regular HUD tick can lag a cut by 150 ms. Release or remount
 // the live console in the same frame as the glass and camera change.
 if((ui.dataset.broadcast==='true')!==broadcast)updateHUD();
 // Close the permit switch on the same frame as the launch order,
 // including in the cockpit where the broadcast flag never changes.
 const call=p.system==='California'&&witnessAssignment()?.witness?.lastCall;
 if(ui.rellCall!==call){ui.rellCall=call;updateRellLink()}
 renderWorld(flightCamera(dt),broadcast);
 if(broadcast||exteriorPassage)resizeOverlay();else overlayFlight();
}
// Size the ink in the pilot's field of view. On a large desktop the shell
// has fewer phosphor samples than the canvas has pixels. Keep the glass and
// metal in the same coordinates, including sights that straddle their seam.
function projectorScale(w,h){return Math.min(1,Math.max(1440/w,900/h),1920/w)}
function projectorLayout(w,h,frame){
 const scale=projectorScale(w,h);
 if(scale===1)return null;
 const {left,top,width,height}=frame;
 return {w:w*scale,h:h*scale,scale,frame:{...frame,left:left*scale,top:top*scale,width:width*scale,height:height*scale}};
}
function overlayFlight(){
 const canopy=flight.view==='cockpit',[w,h]=resizeOverlay(canopy);
 if(!w||!h)return;
 // A normal instrument tick is longer than a tenth of a second. Sample
 // the drift meter with the glass so their countdowns agree at release.
 if(flight.consolePage==='Helm')updateLateralHelm(ui);
 if(chartedGammaStars())drawGammaLens(renderer,pen,w,h);
 screenEffects(w,h);portalVFX(w,h);drawSphereLockMist(w,h);
 const frame=canopy?pilotPlateFrame(w,h):null;
 const labelProgress=canopy?(projectorOnline()?(projectorIgnition()?.labels??1):0):1;
 const layout=frame&&projectorLayout(w,h,frame);
 if(layout)frame.ink=layout;
 if(labelProgress>0){
  // Rear instruments float over the glass. Share the lamp measurements
  // and map their screen-space bounds onto the projector's smaller raster.
  if(frame?.aft){
   const scale=layout?.scale??1,ink=layout?.frame??frame;
   // The obstacle cache keeps the same array until a panel changes.
   // A moved card must invalidate a retained caption between scan ticks.
   ink.panelBounds=aftProjectorObstacles(w,h,frame);
   // Leave room for the tilted ends of the lettering and its dark outline.
   const pad=10/scale;
   ink.panels=ink.panelBounds.map(b=>({
    left:(b.left+w/2-pad)*scale,right:(b.right+w/2+pad)*scale,
    top:(b.top+h/2-pad)*scale,bottom:(b.bottom+h/2+pad)*scale
   }));
  }else if(frame){
   // Touch controls and unmounted receivers can rise above the painted
   // screen. Exclude their bounds from both the glass and the inner shell.
   const reserve=panel=>{
    const box=panel?.getBoundingClientRect?.();
    if(!box?.width||!box.height)return;
    const ink=layout?.frame??frame,sx=(layout?.w??w)/innerWidth,sy=(layout?.h??h)/innerHeight;
    const left=Math.floor(box.left*sx)-5,right=Math.ceil(box.right*sx)+5;
    const top=Math.floor(box.top*sy)-5,bottom=Math.ceil(box.bottom*sy)+5;
    (ink.panels??=[]).push({left,right,top,bottom});
    ink.panelBounds=(ink.panelBounds||'')+[left,right,top,bottom].join('/')+'|';
   };
   if(flight.consolePage)reserve(ui.querySelector('.deck-center .flight-console[data-open=true]'));
   const call=ui.deck?.receiver;
   if(call&&!call.hidden&&call.parentElement===ui)reserve(call);
   reserve(ui.orderPlate);
   if(p.policeWatch?.order)reserve(ui.querySelector('.police-demand:not([hidden])'));
  }
  if(layout){
   pen.save();pen.scale(1/layout.scale,1/layout.scale);
   drawFlightSymbology(layout.w,layout.h,layout.frame,true,labelProgress);
   pen.restore();
  }else drawFlightSymbology(w,h,frame,canopy,labelProgress);
 }
 paintPilot(w,h,frame);
 seatOrderPlate(frame,w,h); // After the deck, whose open console can move it.
 clearOpenConsole();
 drawFlightFlash(w,h);
}
// The emergency sight has a local gyro and can still read the selected
// bearing. No 3D returns or contact list until backup has synchronised.
function backupSightPower(){
 const left=flight.projectorRestoreAt-simTime;
 return !projectorIntegrity()&&left>0&&flight.projectorLaunchAt==null?
  clamp((projectorBlackout-left-.28)/.22,0,1):0;
}
function drawBackupSight(w,h,frame,output){
 const left=flight.projectorRestoreAt-simTime;
 const aim=frame.aft?null:aimAt(renderer,gun(),flight.pos);
 const visible=windshieldBox(w,h,frame);
 const g=windshieldInk(w,h);
 g.save();g.globalAlpha=backupSightPower();
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const jitter=reduced?0:Math.sin(Math.floor(20*simTime)*13)*left;
 g.shadowColor='#100500';g.shadowBlur=3;
 if(aim){
  g.save();g.translate(aim.x*w,aim.y*h);g.strokeStyle='#ffcf82';g.lineWidth=2;
  g.beginPath();
  for(let i=0;i<4;i++){
   g.moveTo(6,0);g.lineTo(12,0);g.moveTo(15+jitter,0);g.lineTo(17+jitter,0);g.rotate(Math.PI/2);
  }
  g.stroke();g.restore();
 }
 // Isolated amber chevrons retain the bearing on the real contact.
 // Only the scan ticks skip, never the target centre.
 const lock=target(),q=lock&&sensorVisible(lock)&&renderer.project(pilotSightFix(lock));
 const bx=q?.x*w,by=q?.y*h;
 // Only the timer needs a clear pane. Hold the actual lock over any
 // pillar, instrument or switch tray, including in the aft seat.
 const bearing=q?.z>0&&bx>22&&bx<w-22&&by>22&&by<h-22;
 if(bearing){
  g.save();g.translate(bx,by);g.beginPath();
  for(let i=0;i<4;i++){
   g.moveTo(14,-5);g.lineTo(18,0);g.lineTo(14,5);
   if(!i||jitter>-.3){g.moveTo(21,0);g.lineTo(23,0)}
   g.rotate(Math.PI/2);
  }
  g.strokeStyle='#231203';g.lineWidth=4;g.stroke();
  g.strokeStyle='#ffd080';g.lineWidth=1.8;g.stroke();g.restore();
 }
 const size=clamp(w/86,12,17),x=w/2+jitter;
 for(const v of [.325,.435,.24]){
  const y=h*v;
  if(bearing&&Math.abs(x-bx)<6*size&&Math.abs(y-by)<size+24)continue;
  if(visible&&!visible(x,y,6*size,size)||aim&&Math.abs(x-aim.x*w)<6*size&&Math.abs(y-aim.y*h)<size+18)continue;
  g.fillStyle='#ffcf82';g.font='bold '+size+'px ui-monospace,monospace';g.textAlign='center';
  projectedText(g,'AUX HUD  '+left.toFixed(1)+' s',x,y);
  break;
 }
 g.restore();exposeWindshield(w,h,frame,1,output);
}
// The centre console belongs to the speaker during a call. Put the two
// pressure-bridge transponders on the glass while the pilot can still act.
function drawBridgeAir(w,h,g,visible,occupied){
 const s=p?.mission?.expeditionState;
 if(s?.heartwaterFlight&&s.phase==='watch')drawWatchMarks(w,h,g,visible,occupied,s);
 if(!p?.mission?.yardPatients)return;
 const pods=yardPodReadings();
 if(!pods.length)return;
 const heron=p.mission.expeditionState?.heronEscort&&yardShip('heron');
 const margin=heron&&Math.ceil(yardRescueMargin(heron));
 const size=clamp(Math.round(w/110),11,15),line=size+6,half=Math.ceil(size*6.8);
 const press=!!currentPressFlight(),touch=press&&navigator.maxTouchPoints>0;
 const free=press&&pressPodReceiver()&&pods.some(pod=>!pod.tow),ready=free&&pods.some(pod=>pod.ready);
 const course=free&&getE(flight.auto)?.yardTow;
 const guide=free&&!ready&&!course&&!pressRescueTarget();
 const control=touch&&free&&!flight.pickingContact&&(ready?kesselHelmControl():guide?pressDiversion():null);
 const strip=control?36:guide&&!touch?line:0;
 const rows=pods.length+(margin>0?1:0),height=(line*rows+strip)/2+4;
 let x=Math.max(half+6,w*.28),y=h*.345;
 if(visible){
  // Search the clear part of the pane across hulls and console lean.
  let found=false;
  for(const row of [.345,.39,.30,.43,.26]){
   for(const side of press?[.34,.66,.28,.72,.40,.60,.5]:[.28,.72,.34,.66,.40,.60,.5]){
    if(!visible(w*side,h*row,half,height))continue;
    if(press&&occupied.some(q=>Math.abs(w*side-q.x)<half+q.half&&Math.abs(h*row-q.y)<height+(q.clearance||14)))continue;
    x=w*side;y=h*row;found=true;break;
   }
   if(found)break;
  }
 }
 g.save();g.font='700 '+size+'px ui-monospace,monospace';g.textAlign='left';
 if(press){
  g.fillStyle='#021420cd';g.fillRect(x-half,y-height,half*2,height*2);
  g.fillStyle='#ffda93';g.fillRect(x-half,y-height,2,height*2);
  if(strip){
   const center=y+line*rows/2;
   if(control){
    g.fillStyle='#155260';g.fillRect(x-half+3,center-strip/2,half*2-6,strip);
    g.strokeStyle='#8ee5e9';g.lineWidth=1;g.strokeRect(x-half+3,center-strip/2,half*2-6,strip);
    pressTouchSwitch={x:x/w,y:center/h,half:(half-3)/w,height:strip/2/h,action:control.action};
   }
   g.fillStyle='#9cfff0';
   const hint=control?(ready?'TRACTOR ALL':'FLY TO '+control.pod.yardPatient.toUpperCase()):keyCue('KeyN','SHIFT+')+' · SELECT POD';
   g.textAlign='center';projectedText(g,hint,x,center+size*.34);g.textAlign='left';
   occupied.push({x,y:center,half,clearance:strip/2+4});
  }
 }
 for(const [i,pod] of pods.entries()){
  const baseline=y-strip/2+line*(i-(rows-1)/2)+size*.34;
  const state=pod.tow.toUpperCase()||(pod.ready?(touch?'IN RANGE':'['+pilotKey('KeyB')+'] TOW'):pod.meters==null?'…':pod.meters+' m');
  g.fillStyle=pod.air<=20?'#ff9878':'#ffda93';
  projectedText(g,pod.name.toUpperCase()+' '+String(pod.air).padStart(3)+'s',x-half+4,baseline);
  g.fillStyle=pod.ready||pod.tow?'#9cfff0':'#d3e4ed';
  projectedText(g,state,x-half+size*7.1,baseline);
  occupied.push({x,y:baseline,half,clearance:line});
 }
 if(margin>0){
  const baseline=y+line*(rows-1)/2+size*.34;
  g.fillStyle='#ffb783';
  projectedText(g,'HERON EXIT IN '+margin+' m',x-half+4,baseline);
  occupied.push({x,y:baseline,half,clearance:line});
 }
 g.restore();
}
function lockStroke(radius){return clamp(radius*.33,7,13)}
// Keep the center at the actual fix. A hauler broadside can fill most of
// the box horizontally but only a few pixels vertically. Fit each axis to
// its current pose and keep enough clearance for two distinct corners.
function shipLockExtent(e,x,y,w,h,radius){
 const shape=renderer.projectorContacts?.get(e);
 if(!shape||!['traffic','enemy','racer','escort'].includes(e.kind))return [radius,radius];
 let rx=0,ry=0;
 for(const row of projectedHullRows(e,shape))for(const point of row){
  const q=renderer.project(point);
  if(q.z<.2)return [radius,radius];
  rx=Math.max(rx,Math.abs(q.x*w-x));
  ry=Math.max(ry,Math.abs(q.y*h-y));
 }
 // At point-blank range preserve the marker even if the hull fills the view.
 const extent=(size,space)=>clamp(size+8,10,Math.max(10,Math.min(96,space-4)));
 return [extent(rx,Math.min(x,w-x)),extent(ry,Math.min(y,h-y))];
}
// At the last few metres the docking fix passes under the eye. A bearing
// to that point would flip aft even though the ship is still moving in.
function berthLatchReading(e){
 const s=flight.sequence;
 if(s?.berthRoute&&e===s.port&&e.landingRing&&greyhavenLanding(e,s.kind)){
  // The entry fix is on the ring plane, 40 m short of the handoff.
  // Use signed distance so passing it never sends the pilot back out.
  const gap=V.dot(V.sub(flight.pos,e.landingRing),s.berthRoute.frame.axis);
  if(gap<50)return {closure:clamp((50-gap)/62,0,1),caption:gap<=-12?'RING CLEAR':'RING ENTRY'};
 }
 if(s?.iceLift&&e===s.port){
  if(s.kind==='dock'&&s.t>s.iceLift.ringTime+2.2){
   const level=V.dot(V.sub(flight.pos,s.iceLift.origin),s.iceLift.frame.axis)-s.iceLift.deck;
   return {closure:clamp(1-level/140,0,1),caption:level<.6?'PAD SECURE':'PAD  '+Math.ceil(level)+' m'};
  }
  if(s.kind==='launch'&&s.t<s.iceLift.seconds*.63)return {closure:s.t/(s.iceLift.seconds*.63),caption:'PAD LIFT'};
 }
 if(s?.kind!=='dock'||!s.mooring||!s.berthRoute||e!==s.port)return null;
 const remaining=s.berthRoute.duration-s.t;
 if(remaining>0&&dist(flight.pos,s.berthRoute.frame.inside)>6)return null;
 const closure=smoothStep(clamp(-remaining/freightLatchTime,0,1));
 return {closure,caption:remaining>0?'FINAL ALIGN':freightLatchSecure(closure)?'BERTH SECURE':'LATCHING'};
}
function drawBerthLatch(g,w,h,visible,occupied,label,reading){
 const fits=visible&&((x,y,half)=>visible(x,y+3,half,13));
 const slot=flightCaptionSlot(fits,occupied,w/2,h*.34,59,-1,false)||
  flightCaptionSlot(fits,occupied,w/2,h*.34,59,1);
 if(!slot)return;
 const {x,y}=slot,color=freightLatchSecure(reading.closure)?'#98ffd4':'#ffda99';
 slot.clearance=22;
 label(reading.caption,x,y,color,13);
 g.save();
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const dx=x+side*(44-i*8);
  g.fillStyle='#03121bea';g.fillRect(dx-4,y+4,8,6);
  g.fillStyle=i<Math.round(reading.closure*6)?color:'#57757b';g.fillRect(dx-3,y+5,6,4);
 }
 g.restore();
}
// The sight acquires focus as the last interlaced fields arrive. Keep the
// crosshair registered to the aim point, even if the pilot moves the mouse.
function drawSight(g,x,y,color,assist,progress,radius=0){
 g.save();g.translate(x,y);
 const focus=progress<1&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?
  1-smoothStep(clamp((progress-.32)/.68,0,1)):0;
 if(radius>0){
  // The outer ring is centred on the real gun solution. Keep the four
  // open quadrants clear for the lead pip and the silhouette behind it.
  const r=radius;
  g.save();g.beginPath();
  for(let j=0;j<4;j++){
   g.moveTo(r*Math.cos(-.55),r*Math.sin(-.55));g.arc(0,0,r,-.55,.55);
   g.moveTo(.48*r,0);g.lineTo(1.25*r,0);
   for(let k=0;k<3;k++){
    const x=r*(.56+.155*k),tick=(k+1)*r*.026;
    g.moveTo(x,-tick);g.lineTo(x,tick);
   }
   g.rotate(Math.PI/2);
  }
  g.globalAlpha*=.82;g.strokeStyle='#041727';g.lineWidth=2.6;g.stroke();
  g.strokeStyle=color;g.lineWidth=1.15;g.stroke();g.restore();
 }
 g.beginPath();
 if(radius>0&&!assist){
  for(let i=0;i<4;i++){
   g.moveTo(6,0);g.lineTo(0,6);
   g.moveTo(14,0);g.lineTo(i%2?21:32,0);
   g.moveTo(13*Math.cos(.48),13*Math.sin(.48));g.arc(0,0,13,.48,1.09);
   g.rotate(Math.PI/2);
  }
 }else{
  g.arc(0,0,9,0,Math.PI*2);
  g.moveTo(-16,0);g.lineTo(-6,0);g.moveTo(6,0);g.lineTo(16,0);g.moveTo(0,-16);g.lineTo(0,-6);
 }
 g.strokeStyle='#061521ec';g.lineWidth=4;g.stroke();
 g.strokeStyle=color;g.lineWidth=1.8;g.stroke();
 if(focus){
  g.save();g.globalAlpha*=Math.min(1,focus*4);
  const radius=11+focus*7;
  g.beginPath();
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2+focus*.36;
   g.moveTo(radius*Math.cos(angle+.44),radius*Math.sin(angle+.44));
   g.arc(0,0,radius,angle+.44,angle+1.13);
  }
  g.strokeStyle='#061521dc';g.lineWidth=4;g.stroke();
  g.strokeStyle=color;g.lineWidth=2;g.stroke();g.restore();
 }
 if(assist){g.rotate(simTime*2.7);g.strokeRect(-6,-6,12,12)}
 g.restore();
}
// Keep the caution off the aim point and selected hull. Try the same
// pane first every frame so passing traffic cannot move the warning.
function cautionSlot(w,mark,half,visible,occupied,lock){
 const [cx,cy]=mark,offset=Math.min(w*.24,Math.max(w*.16,half+126));
 for(const dy of [0,-32,32,-65,65]){
  const y=cy+dy;
  for(const x of [cx-offset,cx+offset,cx]){
   if(visible&&!visible(x,y-6,half,12))continue;
   if(lock&&Math.abs(x-lock.x)<half+lock.radius+6&&Math.abs(y-6-lock.y)<lock.radius+15)continue;
   if(occupied.some(o=>Math.abs(y-o.y)<(o.clearance||15)+5&&Math.abs(x-o.x)<half+o.half+4))continue;
   return [x,y];
  }
 }
 return mark;
}
function routeLockFit(w,h,x,y,visible){
 const rx=clamp(w*.038,24,38),ry=Math.min(rx*.83,clamp(h*.046,15,32)),bottom=y+ry+19;
 return {rx,ry,bottom,combined:h<460||!!visible&&!visible(x,bottom-4,36,9)};
}
// The selected waypoint sits on the optical image of the fix. Its inner
// facets describe depth. The gun pip is projected independently below.
function drawRouteLock(g,x,y,rx,ry,color){
 g.save();g.translate(x,y);g.scale(rx/32,ry/26);
 g.lineJoin='round';g.lineCap='round';
 const trace=(width,tone)=>{g.lineWidth=width;g.strokeStyle=tone;g.stroke()};
 g.beginPath();
 for(let i=0;i<4;i++){
  for(const [r,start] of [[31,.17],[21,.22],[19,.34]]){
   g.moveTo(r*Math.cos(start),r*Math.sin(start));g.arc(0,0,r,start,Math.PI/2-start);
  }
  for(let j=0;j<11;j++){
   const a=.185+j*.12,c=Math.cos(a),s=Math.sin(a),r=j===5?23:26;
   g.moveTo(r*c,r*s);g.lineTo(27*c,27*s);
  }
  g.rotate(Math.PI/2);
 }
 trace(3.2,'#140e06eb');trace(1.1,color);
 g.beginPath();
 for(let i=0;i<4;i++){
  g.moveTo(17,0);g.lineTo(34,-1.5);g.lineTo(34,1.5);g.closePath();
  g.moveTo(9,0);g.lineTo(0,9);
  g.rotate(Math.PI/2);
 }
 trace(4,'#1b1006e6');g.shadowColor='#ff9c16';g.shadowBlur=5;trace(1.65,color);
 g.beginPath();
 for(let i=0;i<4;i++){
  g.moveTo(22,0);g.lineTo(32,0);g.moveTo(4,0);g.lineTo(0,4);
  g.rotate(Math.PI/2);
 }
 trace(1.4,'#fffbe1');g.restore();
}
// Prefer a free quadrant for the range callout. Leave the straight-ahead
// firing solution clear. On shallow glass the name carries its own range.
function routeRangeSlot(visible,occupied,x,y,rx,ry,w){
 if(!visible||w<960)return;
 const side=x<w/2?-1:1;
 for(const dir of [side,-side]){
  const cx=x+dir*(rx+52),cy=y+ry+9;
  if(!visible(cx,cy-4,40,13)||!visible(x+dir*(rx+6),cy,12,7))continue;
  if(occupied.some(o=>Math.abs(cy-o.y)<(o.clearance||19)&&Math.abs(cx-o.x)<44+o.half))continue;
  const slot={x:cx,y:cy,half:40,dir};
  occupied.push(slot);return slot;
 }
}
function drawRangeLeader(g,x,y,rx,ry,slot){
 const d=slot.dir;
 g.save();g.beginPath();g.moveTo(x+d*.72*rx,y+.72*ry);
 g.lineTo(slot.x-d*36,slot.y+5);g.lineTo(slot.x+d*36,slot.y+5);
 g.lineWidth=3.2;g.strokeStyle='#180e05d6';g.stroke();
 g.lineWidth=1.25;g.strokeStyle='#ffc05e';g.stroke();g.restore();
}
// From the courier study. The outer scales drain one division per
// second. Keep the original four corners fitted to the moving hull.
function drawCourierScope(g,x,y,r,scope){
 const stroke=(width,color)=>{g.lineWidth=width;g.strokeStyle=color;g.stroke()};
 g.save();g.translate(x,y);g.lineCap='round';
 g.beginPath();
 for(const side of [-1,1]){
  g.save();g.scale(side,1);
  for(const k of [1,1.13,2.06]){
   const a=k>2?.62:1.44;
   g.moveTo(r*k*Math.cos(a),-r*k*Math.sin(a));g.arc(0,0,r*k,-a,a);
  }
  for(let i=0;i<=5;i++){
   const a=(i-2.5)*.24;
   g.moveTo(1.9*r*Math.cos(a),1.9*r*Math.sin(a));g.lineTo(2.2*r*Math.cos(a),2.2*r*Math.sin(a));
  }
  g.moveTo(.8*r,0);g.lineTo(2.46*r,0);
  g.moveTo(0,-1.35*r*side);g.lineTo(0,-.86*r*side);
  g.restore();
 }
 stroke(3.2,'#041424dc');stroke(1,'#a2c8cdae');
 for(const side of [-1,1]){
  g.save();g.scale(side,1);
  g.beginPath();
  for(let i=0;i<5;i++){
   const f=clamp(5*scope.fraction-i,0,1);
   if(!f)break;
   const a=.58-.24*i;
   g.moveTo(2.06*r*Math.cos(a),2.06*r*Math.sin(a));
   g.arc(0,0,2.06*r,a,a-.20*f,true);
  }
  g.shadowColor=scope.color;g.shadowBlur=4;stroke(2.6,scope.color);stroke(1,'#ffffff');
  g.beginPath();g.moveTo(1.15*r,0);g.lineTo(1.56*r,-.16*r);g.lineTo(1.49*r,0);g.lineTo(1.56*r,.16*r);g.closePath();
  stroke(2.4,'#08141b');g.fillStyle=scope.color;g.fill();g.restore();
 }
 g.restore();
}
function drawPursuitCue(g,color){
 // Origin and rotation belong to edgeBearing. Keep the tip on the
 // measured bearing, even when the mark slides along a low sill.
 g.lineJoin='round';g.beginPath();
 g.moveTo(-5,-5);g.lineTo(7,0);g.lineTo(-5,5);g.lineTo(-1,0);g.closePath();
 g.strokeStyle='#1c0b11ef';g.lineWidth=3.4;g.stroke();
 g.fillStyle='#e950353a';g.fill();
 g.shadowBlur=3;g.shadowColor=color;g.strokeStyle=color;g.lineWidth=1.8;g.stroke();
 g.shadowBlur=0;g.strokeStyle='#ffe0b9';g.lineWidth=.8;g.stroke();
 g.beginPath();g.moveTo(-3,0);g.lineTo(-10,0);
 g.strokeStyle='#ffad86ce';g.setLineDash([1.5,1]);g.stroke();
}
// A burst should explain its own cutoff, even when the central screen
// is showing orders. Avoid moving a warning over the lead pip or a call.
function gunChargeReadout(craft,t){
 if(craft.cruise||craft.charge>0)return t-(craft.cruiseShotAt??-Infinity)<1.2?{text:flightHint('C · LEAVE CRUISE TO FIRE'),color:'#ffcf87'}:null;
 const limited=t-(craft.gunLimitedAt??-Infinity)<.4;
 const wait=craft.gunWait;
 if(wait&&!limited&&t-wait.at<.18&&t-(craft.gunShotAt??-Infinity)>.38&&
    wait.id===focusId&&(wait.lost?craft.trackedBurst&&keys.has('KeyJ'):keyboardTrackSight()||craft.consoleSight&&consoleHeld('KeyJ'))){
  return {text:flightHint(wait.text),color:'#ffcf87'};
 }
 if(craft.energy>=100)return null;
 const recent=limited||t-(craft.gunLimitedAt??-Infinity)<2||t-(craft.gunShotAt??-Infinity)<2;
 if(!recent)return null;
 const percent=Math.max(0,Math.floor(craft.energy));
 // Distinguish a firing bank on auxiliary power from an actual cutoff.
 const source=pilotAuxiliaryPower(craft.energy)>0?'GUNS AUX ':'GUNS ';
 return {text:limited?'RELEASE TO CHARGE':source+percent+'%',color:limited||percent<20?'#ffbd73':'#95e6ff'};
}
// A target overhead and the sill below can close both vertical slots.
// Check both sides of the sight before looking farther up or down.
function gunChargeSlot(visible,occupied,x,y,offset,half,size,w,h){
 const clearance=Math.ceil((size+8)/2),baseline=(size-2)/2;
 function fit(cx,cy){
  if(cx-half<2||cx+half>w-2||cy-clearance<2||cy+clearance>h-2)return;
  if(visible&&!visible(cx,cy,half+2,clearance+2))return;
  if(occupied.some(o=>Math.abs(cx-o.x)<half+o.half+3&&
    Math.abs(cy-o.y)<clearance+(o.clearance||12)+2))return;
  return {x:cx,y:cy+baseline,half,clearance:clearance+baseline};
 }
 for(const side of [1,-1]){
  const cy=y+side*(offset-size/2);
  const slot=fit(x,cy);
  if(slot)return slot;
 }
 for(const dy of [0,-18,18,-36,36,-54,54])for(const sign of [-1,1]){
  const slot=fit(x+sign*(offset+half),y+dy);
  if(slot)return slot;
 }
 for(const side of [-1,1])for(const shift of [16,32,48]){
  const slot=fit(x,y+side*(offset+shift));
  if(slot)return slot;
 }
}
function placeGunCharge(w,h,aim,radius,visible,occupied){
 const charge=gunChargeReadout(flight,simTime);
 if(!charge)return;
 const size=clamp(Math.round(h*.024),11,15);
 const half=Math.ceil(charge.text.length*size*.32)+5;
 const x=aim.x*w,y=aim.y*h,offset=Math.max(34,radius*1.25+size+8);
 const slot=gunChargeSlot(visible,occupied,x,y,offset,half,size,w,h);
 if(slot)return {charge,slot,half,size};
}
function drawGunCharge(g,reading,label){
 if(!reading)return;
 const {charge,slot,half,size}=reading;
 g.save();g.fillStyle='#061726d9';g.fillRect(slot.x-half,slot.y-size-3,half*2,size+8);
 g.fillStyle=charge.color;g.fillRect(slot.x-half,slot.y+3,half*2*clamp(flight.energy/100,0,1),2);
 label(charge.text,slot.x,slot.y,charge.color,size);g.restore();
}
function drawFlightSymbology(w,h,frame,canopy,labelProgress){
 const cx=w/2,cy=h/2,aft=canopy&&lookingBack(),visible=windshieldBox(w,h,frame);
 const g=canopy?windshieldInk(w,h):pen,occupiedLabels=[];
 drawFlightInstruments(w,h,g,occupiedLabels);g.save();
 // The last second of mist is outside the windshield. Once the helm
 // releases, the pilot needs a full-strength sight on the receiving side.
 g.globalAlpha=transit?1-(jumpPresentation()?.opacity||0):coreLockSignal();
 drawBridgeAir(w,h,g,visible,occupiedLabels);
 // The windshield clips the moving strands at the sill. Keep their real
 // endpoints even when the hull socket lies far below the window.
 if(canopy&&labelProgress>=1)projectTractorLinks(g,{height:h,contact:q=>q.z>.2?[q.x*w,q.y*h]:null});
 if(!aft&&labelProgress>=1)drawChalkFinder(w,h,g,visible,occupiedLabels);
 if(!aft&&searchActive())drawSearchReceiver(w,h,g,visible,occupiedLabels);
 if(!aft&&!flight.cruise&&!flight.charge&&!transit)drawLead(w,h,g);
 if(!aft)drawSteeringCue(g,w,h);
 const label=(s,x,y,col,size=11,align='center')=>{
  g.save();g.translate(x,y);
  if(canopy){const edge=clamp((x-cx)/cx,-1,1);g.transform(1-.045*edge*edge,.048*edge,0,1,0,0);}
  g.font='600 '+size+'px ui-monospace,monospace';g.textAlign=align;g.shadowColor='#01050a';g.shadowBlur=4;
  // Match the wider dark edge on the shell's contact lettering so
  // small labels survive a bright strut passing behind the sight.
  g.fillStyle=col;projectedText(g,DisplayNames.text(s),0,0,canopy?4.2:2.7);g.restore();
 };
 function corners(x,y,r,col,selected=false,ry=r){
  const length=selected?lockStroke(Math.min(r,ry)):6;
  g.beginPath();
  for(const dx of [-1,1])for(const dy of [-1,1]){
   g.moveTo(x+dx*(r-length),y+dy*ry);g.lineTo(x+dx*r,y+dy*ry);g.lineTo(x+dx*r,y+dy*(ry-length));
  }
  if(selected){g.strokeStyle='#03121be6';g.lineWidth=4;g.stroke()}
  g.strokeStyle=col;g.lineWidth=selected?2.2:1.5;g.stroke();
 }
 const edgeContacts=[],designatedLabels=[],tracks=[],passingShips=[];
 function moveLockToGlass(e,x,y,rad,color,d,reserved,health=null,detail=displayDistance(d),half=rad){
  // Leave the marker at its real bearing. Move its whole caption when
  // either the name or the range falls onto the cockpit structure.
  occupiedLabels.length=reserved;
  occupiedLabels.push({x,y,half,clearance:rad+8});
  edgeContacts.push({id:e.id,name:DisplayNames.text(pilotSightName(e)),x,y:Math.min(y-rad-10,h*.5),
   arrowY:y,color,priority:3,detail,onPanel:true,health});
 }
 // The glass and the shell share one name per contact, even when the hull
 // straddles a pillar. The shell still completes the hidden wireframe.
 const printed=frame?(frame.glassLabels=new Set()):null;
 const aim=aft?null:aimAt(renderer,gun(),flight.pos);
 if(aim){
  occupiedLabels.push({x:aim.x*w,y:aim.y*h+4,half:18,clearance:25});
 }
 const lock=target(),mission=obj()||pumpGuidance()?.target,guide=missedFrameGuide()||localCourseGuides()[0];
 if(!aft)drawFrostlinePassage(g,w,h,visible,occupiedLabels,label);
 const echo=gateEchoReading();
 if(echo){
  // Keep the warning steady as the distance loses digits. In a short
  // canopy the usual line can fall below the sill or behind a dial.
  const size=clamp(Math.round(w/92),12,16),half=Math.ceil('ECHO · MOVE 000 M · 0.0 S'.length*size*.32)+6;
  const slot=echoCaptionSlot(w,h,half,visible,occupiedLabels);
  if(slot){
   // Local contrast where the bright crest crosses the text. Fade at
   // both ends so the rest of the window stays transparent.
   const {x,y}=slot,shade=g.createLinearGradient(x-half,y,x+half,y);
   shade.addColorStop(0,'#04122200');shade.addColorStop(.1,'#041222ca');
   shade.addColorStop(.9,'#041222ca');shade.addColorStop(1,'#04122200');
   g.save();g.fillStyle=shade;g.fillRect(x-half,y-size,2*half,size+4);g.restore();
   label(echo.text,x,y,echo.clear?'#92ffe4':echo.left<1.5?'#ffaf88':'#ffe299',size);
  }
 }
 // Keep the escort order readable while a radio or missile warning
 // occupies the console. Reserve the caption before placing ship tags.
 const escort=juniperCoverReading(),strip=fennStatus();
 if(escort||strip){
  const threat=escort?.pursuer;
  const text=strip||'WARD HULL '+escort.hull+'%'+(threat?' ← '+threat.name.replace(/^Prisoner /,'').toUpperCase():'');
  const size=clamp(Math.round(w/104),11,15),half=Math.ceil(text.length*size*.32)+5;
  const x=Math.max(half+12,w*.29);
  for(const center of [x,w-x,cx]){
   const slot=flightCaptionSlot(visible,occupiedLabels,center,h*.31,half,1,false);
   if(!slot)continue;
   label(text,slot.x,slot.y,escort?.hull<=35?'#ff927b':threat?'#ffd195':'#a4fff1',size);
   break;
  }
 }
 const reading=frame&&radiationReading();
 if(reading?.band){
  const optics=cockpitOptics(w,h,frame),mark=optics.field(V.mul(V.unit([0,.19,aft?-1:1]),projectorRadius));
  if(mark){
   const text='☢  '+reading.label,size=clamp(w/85,13,17),half=Math.min(100,Math.ceil(text.length*size*.32))+5;
   const q=lock&&renderer.project(pilotSightFix(lock));
   const box=q?.z>0?{x:q.x*w,y:q.y*h,radius:clamp((lock.landingRing?48:lock.r)*h/(2*renderer.lens[1]*q.z)+7,10,47)}:null;
   const [x,y]=cautionSlot(w,mark,half,visible,occupiedLabels,box);
   g.save();g.globalAlpha*=flight.cautionAcknowledged?.82:.91+.09*Math.cos(simTime*5);
   g.shadowColor='#26110a';g.shadowBlur=3;
   deckText(g,text,x,y,size,reading.band>1?'#ff9a77':'#ffd195','center');
   occupiedLabels.push({x,y,half,clearance:21});
   g.restore();
  }
 }
 // Keep the clearance above the bearing tape. The drive readout is
 // inside the center instrument, too small to read on a short canopy.
 if(canopy&&!aft&&(flight.dockingWait||flight.trafficHold)){
  const hold=pilotHoldCaption();
  if(hold){
   const size=clamp(Math.round(w/72),13,16);
   for(const text of [hold.full,hold.short]){
    const half=Math.ceil(text.length*size*.32)+6;
    const slot=flightCaptionSlot(visible,occupiedLabels,cx,Math.max(24,h*.07),half,1,false);
    if(!slot)continue;
    label(text,slot.x,slot.y,'#ffcf87',size);
    break;
   }
  }
 }
 // Reserve only instruments and the sight. A moving contact caption
 // must not make the bearing arrows jump between frames.
 const instruments=occupiedLabels.slice();
 let routeSight,routeFit,courierDial,combatPlate,powerReading;
 // The selected lock is visited first. Reserve it before arranging the
 // other ships, so a patrol crossing the rim cannot flip the plate.
 function reserveCombatLock(e,x,y,rx,ry,detail){
  const state=combatLockState(e);
  if(!state)return false;
  const mark={x,y,rx,ry,state,name:DisplayNames.text(pilotSightName(e)),detail};
  const slot=combatLockSlot(mark,w,h,visible,occupiedLabels);
  if(!slot)return false;
  combatPlate={mark,slot};
  const leader=lockLeaderClearance(mark,slot);
  occupiedLabels.push(slot,leader,{x,y,half:rx+3,clearance:ry+6});
  instruments.push(slot,leader);
  // The power cue outranks ordinary contact names during a burst.
  if(aim&&!transit&&!warp&&labelProgress>=1){
   powerReading=placeGunCharge(w,h,aim,w>=h?clamp(.080*h,28,86):0,visible,occupiedLabels);
   if(powerReading){
    occupiedLabels.push(powerReading.slot);instruments.push(powerReading.slot);
   }
  }
  printed?.add(e.id);
  return true;
 }
 // The waypoint range belongs to the lock. Protect it even when the
 // pursuing ships precede the waypoint in world order.
 if(visible&&lock?.kind==='waypoint'){
  const q=renderer.project(pilotSightFix(lock)),x=q.x*w,y=q.y*h;
  if(q.z>0&&x>20&&x<w-20&&y>40&&y<h-38){
   routeFit=routeLockFit(w,h,x,y,visible);
   instruments.push({x,y,half:routeFit.rx+3,clearance:routeFit.ry+4});
   const half=DisplayNames.text(lock.name).length*(w>=960?4.3:3.7);
   instruments.push({x,y:y-routeFit.ry-15,half:half+(routeFit.combined?42:4)});
   if(!routeFit.combined)instruments.push({x,y:routeFit.bottom-4,half:36});
  }
 }
 if(guide?.entry)printed?.add(guide.entry.id);
 // Lay out the selected contact before secondary captions, even when
 // the world inserted the survey fixes first. Keep scene order intact.
 for(let index=lock?-1:0;index<world.length;index++){
  const e=index<0?lock:world[index];
  if(index>=0&&e===lock)continue;
  if(!sensorVisible(e))continue;
  if(e.kind==='rock'&&e!==lock){
   // Only trace resolved fragments that the pilot can actually pick.
   if(!canopy||!renderer.projectorContacts?.has(e))continue;
   const q=renderer.project(e.pos),x=q.x*w,y=q.y*h;
   if(q.z<1||q.z>1600||x<20||x>w-20||y<40||y>h-38)continue;
   const radius=e.r*h/(2*renderer.lens[1]*q.z);
   if(radius>=6&&(!visible||visible(x,y,8,8))&&!rockBehindLock(e,lock,renderer.cam?.eye))
    tracks.push({e,x,y,d:dist(flight.pos,e.pos),radius:clamp(radius+4,10,40),color:'#c3e4ea'});
   continue;
  }
  const marked=missionMarked(e),primary=e===lock,important=e===mission||marked,hostile=isHostile(e)||e.kind==='mine';
  if(e.registerHull!=null&&!primary&&!marked||distantCedarGuard(e,primary||important))continue;
  const masked=(primary||e===mission)&&(maskedByPlate(e)||maskedByCityField(e)),color=primary&&canopy&&e.kind==='waypoint'?'#ffcc70':masked?'#ffbd68':contactMarkerColor(e,important,marked);
  if(!hostile&&(e===guide?.entry||e===guide?.entity))continue;
  if(!primary&&!important&&p.hearthSurvey&&step()?.escapeFlight&&!e.mission&&e.kind==='traffic'&&dist(flight.pos,e.pos)>20000)continue;
 if(!primary&&!important&&(e.oreAid||e.oreTip||e.oreEntry||e.wagerGrid)){
  const mine=p.mission?.bellFlight;
  // Unselected ore rings are landmarks on final approach. From the
  // border their five captions otherwise occupy the same few pixels.
  if((e.channelLamp||e.oreFrame!=null||e.oreTip)&&dist(flight.pos,e.pos)>4200)continue;
  if(e.constructionFrame&&dist(flight.pos,e.pos)>8000)continue;
  if(p.mission?.wagerRace?.phase==='lap'||mine?.leg==='station'&&['challenge','battle'].includes(mine.phase)&&dist(flight.pos,e.pos)>1300)continue;
 }
 const group=marked&&!primary&&e!==mission?markedContactGroup(e):null;
 const fix=pilotSightFix(e);
 if(primary){
  syncSightRange(e,fix);
  const latch=berthLatchReading(e);
  if(latch){
   drawBerthLatch(g,w,h,visible,occupiedLabels,label,latch);
   printed?.add(e.id);
   continue;
  }
 }
 const pp=renderer.project(fix);let x=pp.x*w,y=pp.y*h,onscreen=pp.z>0&&x>20&&x<w-20&&y>outsideViewTop(x,primary&&pp.z>0?clamp((e.landingRing?48:e.r)*h/(2*renderer.lens[1]*pp.z)+7,10,47):0)&&y<h-38;
 if(!onscreen){
  if(!primary&&!important&&!hostile)continue;
  const d=V.sub(fix,renderer.cam.eye),right=V.dot(d,renderer.cam.basis[0]),up=V.dot(d,renderer.cam.basis[1]);
  const a=Math.atan2(-up,right),dx=Math.cos(a),dy=Math.sin(a);
  // A steep bearing reaches the sill almost immediately. Slide the cue
  // along that edge, keeping its chevrons pointed at the true bearing.
  const cue=edgeBearing(w,h,dx,dy,visible,primary,instruments,edgeContacts);
  x=cue.x;y=cue.y;
  if(ui.orderPlate&&flight.view!=='cockpit')y=Math.max(y,outsideViewTop(x)); // Below the overhead console.
  g.save();g.translate(x,y);g.rotate(a);g.fillStyle=g.strokeStyle=color;
  g.beginPath();g.moveTo(primary?10:8,0);g.lineTo(-4,primary?-7:-5);g.lineTo(-4,primary?7:5);g.closePath();
  if(primary){
   // Outline the selected bearing against lit rings and bright cloud.
   g.lineJoin='round';g.strokeStyle='#03121bf2';g.lineWidth=3;g.stroke();g.fill();
   g.beginPath();g.moveTo(-11,-8);g.lineTo(-6,0);g.lineTo(-11,8);
   g.lineWidth=5;g.stroke();g.strokeStyle=color;g.lineWidth=2.5;g.stroke();
   // The side arcs separate the selected bearing from a field of ordinary
   // arrows. Stay within the 16 px of clear glass reserved by edgeBearing.
   g.beginPath();
   for(const side of [-1,1]){
    g.moveTo(-5,side*13);g.quadraticCurveTo(3,side*15,9,side*10);
   }
   g.strokeStyle='#03121be6';g.lineWidth=3.5;g.stroke();
   g.strokeStyle=color;g.lineWidth=1.5;g.stroke();
  }
  else if(hostile&&canopy)drawPursuitCue(g,color);
  else g.fill();
  g.restore();
  const detail=primary?((masked?'MASKED  ':'')+(pp.z<=0?(aft?'FWD  ':'AFT  '):'')+displayDistance(dist(flight.pos,fix))):'';
  if(primary&&visible&&hostile&&!masked&&reserveCombatLock(e,x,y,16,16,detail))continue;
  edgeContacts.push({id:e.id,name:DisplayNames.text(pilotSightName(e)),x,y:y+(primary?29:20),arrowY:y,color,priority:primary?3:e===mission?2:important?1:0,formation:group,detail,
   hostile:canopy&&hostile,d:dist(flight.pos,fix)});
  continue;
 }
 const d=dist(flight.pos,fix);
 if(e.kind==='waypoint'){
  if(e.prisonBeacon&&!primary&&!important){
   // Show the channel cross sections without stacking 32 captions.
   // A selected beacon keeps the normal waypoint lock and range.
   if((!visible||visible(x,y,8,8))&&!occupiedLabels.some(o=>
     Math.abs(y-o.y)<(o.clearance||15)+5&&Math.abs(x-o.x)<o.half+7))drawPrisonLightCue(g,e,x,y,w,h);
   continue;
  }
  const ring=primary&&canopy;
  if(!primary&&canopy&&!important&&occupiedLabels.some(o=>
    Math.abs(y-o.y)<(o.clearance||15)+6&&Math.abs(x-o.x)<o.half+8))continue;
  const {rx,ry,bottom,combined}=ring?(routeFit||routeLockFit(w,h,x,y,visible)):{rx:8,ry:8,bottom:y+20};
  if(ring){
   drawRouteLock(g,x,y,rx,ry,color);routeSight={x,y,rx,ry};
  }else{
   g.save();g.beginPath();g.moveTo(x,y-8);g.lineTo(x+8,y);g.lineTo(x,y+8);g.lineTo(x-8,y);g.closePath();
   if(primary){g.strokeStyle='#03121be6';g.lineWidth=4;g.stroke()}
   g.strokeStyle=color;g.lineWidth=primary?2.2:1.5;g.stroke();g.restore();
  }
  const reserved=occupiedLabels.length;
  const size=ring&&w>=960?13:11,top=y-ry-(ring?11:6);
  // Keep the two readings together on a shallow windshield. The sill
  // can cut through the range even when the complete ring fits above it.
  const title=combined?e.name+' · '+displayDistance(d):e.name;
  const name=flightCaptionSlot(visible,occupiedLabels,x,top,DisplayNames.text(title).length*size*.33+3,-1,primary||important);
  const range=primary&&!combined&&(ring&&routeRangeSlot(visible,occupiedLabels,x,y,rx,ry,w)||
   flightCaptionSlot(visible,occupiedLabels,x,bottom,36,1));
  if(primary&&visible&&(!name||(!combined&&!range))){
   moveLockToGlass(e,x,y,ry,color,d,reserved,null,displayDistance(d),rx);continue;
  }
  if(name){label(title,name.x,name.y,color,size);printed?.add(e.id)}
  if(range?.dir)drawRangeLeader(g,x,y,rx,ry,range);
  if(range)label(displayDistance(d),range.x,range.y,range.dir?'#fff1ca':color,size);
  occupiedLabels.push({x,y,half:rx+1,clearance:ry+5});
  continue;
 }
 if(primary||important||hostile){
  const radius=clamp((e.landingRing?48:e.r)*h/(2*renderer.lens[1]*pp.z)+7,10,primary?47:28);
  const sample=primary&&e.surveySite&&flight.surveySample?.id===e.id&&flight.surveySample;
  const tow=primary&&e.tractor&&flight.tractorTargets?.has(e);
  if(sample||tow){
   const size=w>=960?14:11,r=tow?Math.max(19,radius):clamp(Math.max(h*.115,radius+8),26,h*.13);
   const name=pilotSightName(e),distance=displayDistance(d);
   const detail=tow?(e.tractor.haul==null?'LOCK ':'HAUL ')+distance:
    distance+' · '+(Math.ceil((surveySeconds-sample.time)*10)/10).toFixed(1)+' s';
   const reserved=occupiedLabels.length;
   if(tow)drawTractorLock(g,x,y,r,e.tractor.haul);
   else surveyScanDial(g,x,y,r,sample);
   // The sill can run right under the reticle. Prefer the free space
   // beside the lens to lettering over a cockpit screen.
   const title=flightCaptionSlot(visible,occupiedLabels,x,y-r-12,name.length*size*.32+3,-1);
   const half=detail.length*size*.32+3;
   let range;
   for(const sign of [1,-1]){
    const side=x+sign*(r+half+14);
    if(visible&&!visible(side,y,half,10))continue;
    range=flightCaptionSlot(visible,occupiedLabels,side,y+4,half,-1,false);
    if(range)break;
   }
   range??=flightCaptionSlot(visible,occupiedLabels,x,y+r+size+8,half,1,false);
   if(title&&range){
    label(name,title.x,title.y,'#ffdf9b',size);
    label(detail,range.x,range.y,tow?'#e3d4ff':'#afffe8',size);
    occupiedLabels.push({x,y,half:r+8,clearance:r+10});printed?.add(e.id);
   }else moveLockToGlass(e,x,y,r+8,color,d,reserved,null,detail);
   continue;
  }
  const [rx,rad]=primary&&canopy?shipLockExtent(e,x,y,w,h,radius):[radius,radius];
  corners(x,y,rx,color,primary,rad);
  // A hostile can have brackets without a caption. Reserve the whole
  // silhouette so the off-screen lock plate cannot cover another ship.
  if(visible&&!primary&&hostile)passingShips.push({x,y,half:rx+10,clearance:rad+6});
  if(primary||important){
  if(group){
   designatedLabels.push({id:e.id,name:DisplayNames.text(e.name),x,y:y-rad-7,color,d,formation:group});continue;
  }
  if(primary&&visible&&hostile&&!masked&&reserveCombatLock(e,x,y,rx,rad,displayDistance(d)))continue;
  const large=primary&&canopy&&w>=960;
  const nameHalf=DisplayNames.text(pilotSightName(e)).length*(large?4.3:3.7)+3;
  const reserved=occupiedLabels.length;
  const scope=primary&&canopy&&!masked&&courierScope(e);
  // Retain the timed caption when the instrument won't clear a pillar
  // or a nearby hull is wider than the scale.
  const dial=Math.max(large?24:16,Math.hypot(rx,rad)+3);
  const showDial=scope&&dial<=(large?36:23)&&(!visible||visible(x,y,dial*2.5,dial*1.4));
  const height=showDial?dial*1.4:rad,width=showDial?dial*2.5:rx;
  if(showDial){drawCourierScope(g,x,y,dial,scope);courierDial={x,y,width,height}}
  // Fit a single engraved plate above the timing frame when both lines
  // clear the glass. A pilot can read the distance without looking down.
  if(primary&&visible&&w>=720&&(e.wagerGate!=null||e.wagerSurveyGate!=null||e.trialGate!=null)&&!masked){
   const top=y-height-38,half=nameHalf+11;
   if(visible(x,top+3,half,18)&&!occupiedLabels.some(o=>Math.abs(o.y-top-3)<(o.clearance||12)+17&&Math.abs(x-o.x)<o.half+half)){
    const detail=displayDistance(d);
    projectLockPlate(g,x,top,color,half,detail.length*4+9);
    g.save();g.strokeStyle=color;g.lineWidth=1.35;g.beginPath();g.moveTo(x,top+18);g.lineTo(x,y-height);g.stroke();g.restore();
    label(pilotSightName(e),x,top,color,large?14:12);
    label(detail,x,top+15,color,large?13:11);
    printed.add(e.id);occupiedLabels.push({x,y:top+3,half,clearance:27},{x,y,half:width,clearance:height+10});
    continue;
   }
  }
  const name=flightCaptionSlot(visible,occupiedLabels,x,y-height-7,nameHalf,-1);
  const reading=(masked?'MASKED  ':'')+displayDistance(d)+(scope?' · '+scope.text:'');
  const range=flightCaptionSlot(visible,occupiedLabels,x,y+height+14,large?reading.length*4+4:masked||scope?reading.length*3.6+4:36,1);
  if(primary&&visible&&(!name||!range)){
   moveLockToGlass(e,x,y,height,color,d,reserved,hostile?e.health/e.maxHealth:null,reading,width);
   continue;
  }
  if(name){label(pilotSightName(e),name.x,name.y,color,large?14:12);printed?.add(e.id)}
  if(range){
   label(reading,range.x,range.y,scope?.color||color,large?13:11);
   if(hostile){g.fillStyle='#663b40';g.fillRect(range.x-21,range.y+7,42,3);g.fillStyle=color;g.fillRect(range.x-21,range.y+7,42*e.health/e.maxHealth,3)}
  }
  occupiedLabels.push({x,y:y+4,half:width,clearance:height+8});
 }}
 else if(canopy&&e.name&&(e.kind==='station'||e.kind==='planet'||d<2400&&['traffic','escort','salvage'].includes(e.kind))){
  // A passing hauler can extend past a pillar even with its centre
  // hidden. Shield its bow and stern only when placing edge captions.
  let clearance=0;
  if(visible&&(e.kind==='traffic'||e.kind==='escort')){
   const span=clamp(e.r*h/(2*renderer.lens[1]*pp.z),12,90);
   clearance=Math.max(10,span*.65);
   passingShips.push({x,y,half:span*1.7,clearance});
  }
  if(!visible||visible(x,y,6,6))tracks.push({e,x,y,d,color,clearance});
 }else if(d<2400&&e.kind!=='planet'&&e.kind!=='station'){g.strokeStyle=color+'94';g.strokeRect(x-2,y-2,4,4)}
 }
 drawDesignatedFlightLabels(designatedLabels,occupiedLabels,label,visible,printed);
 if(edgeContacts.length)drawEdgeContactLabels(edgeContacts,w,label,visible,occupiedLabels,printed,h,g,passingShips);
 drawCourseGuide(w,h,g,guide,occupiedLabels,visible,printed);drawManeuverDirector(w,h,g);
 // Give nearby neutral tracks whatever room remains after mission and lock cues.
 // Glass Anchor's standby berths share a single clearance. Mark the
 // individual ships without crowding out the controller or Kade's tag.
 const waiting=tracks.filter(q=>q.e.glassStandby!=null&&!q.e.retaliating&&q.d>360);
 if(waiting.length>1){
  const gold='#ffcd85',size=h<480?10:12;
  let high=Infinity,left=w,right=0;
  for(const {x,y,clearance} of waiting){
   const span=clamp(clearance*1.6,10,31);
   high=Math.min(high,y-11);left=Math.min(left,x);right=Math.max(right,x);
   g.save();g.globalAlpha*=.83;
   g.beginPath();
   for(const side of [-1,1]){
    g.moveTo(x+side*(span-4),y-7);g.lineTo(x+side*span,y-7);
    g.lineTo(x+side*span,y+7);g.lineTo(x+side*(span-4),y+7);
   }
   g.strokeStyle=gold;g.lineWidth=1.15;g.stroke();g.restore();
   occupiedLabels.push({x,y,half:span+1,clearance:11});
  }
  const title='FREIGHT QUEUE';
  const slot=flightCaptionSlot(visible,occupiedLabels,(left+right)/2,high-7,title.length*size*.33+4,-1,false);
  if(slot)label(title,slot.x,slot.y,gold,size);
 }
 let spare=w<720?1:3,rocks=w<720?1:2;
 tracks.sort((a,b)=>Number(!!a.radius)-Number(!!b.radius)||a.d-b.d);
 for(const track of tracks){
  if(waiting.length>1&&waiting.includes(track))continue;
  const {e,x,y,d,color,radius,clearance}=track;
  if(radius){
   if(!spare||!rocks||printed?.has(e.id))continue;
   const tag='Rock  '+displayDistance(d),half=tag.length*3.5+4;
   if(occupiedLabels.some(o=>Math.abs(x-o.x)<o.half+radius&&Math.abs(y-o.y)<radius+(o.clearance||14)))continue;
   const slot=flightCaptionSlot(visible,occupiedLabels,x,y-radius-8,half,-1,false)||
    flightCaptionSlot(visible,occupiedLabels,x,y+radius+16,half,1,false);
   if(!slot)continue;
   g.save();g.globalAlpha*=.84;corners(x,y,radius,color);label(tag,slot.x,slot.y,color,11);g.restore();
   occupiedLabels.push({x,y,half:radius,clearance:radius+6});printed?.add(e.id);
   spare--;rocks--;continue;
  }
  if(spare&&!printed?.has(e.id)){
   const name=DisplayNames.text(pilotSightName(e)),half=name.length*3.5+4;
   // Keep the neutral name underneath close traffic so a bearing displaced
   // above it cannot be mistaken for a second line of its own label.
   const slot=(clearance&&flightCaptionSlot(visible,occupiedLabels,x,y+clearance+18,half,1,false))||
    flightCaptionSlot(visible,occupiedLabels,x,y-clearance-12,half,-1,false);
   if(slot){
    corners(x,y,7,color);label(name,slot.x,slot.y,color,11);
    printed?.add(e.id);spare--;continue;
   }
  }
  g.strokeStyle=color+'94';g.strokeRect(x-2,y-2,4,4);
 }
 // Leading and crossing fighters may project brackets in front of the
 // selected name. Print its glass after those ticks, before the sight.
 if(combatPlate)drawCombatLock(g,combatPlate.mark,combatPlate.slot,label);
 if(aim){
  const ax=aim.x*w,ay=aim.y*h;
  const under=world.find(e=>{
   if(!sensorVisible(e)||e.kind==='rock')return false;
   const pp=renderer.project(e.pos);
   return pp.z>0&&Math.hypot(pp.x*w-ax,pp.y*h-ay)<clamp(e.r*h/(2*renderer.lens[1]*pp.z),5,44);
  });
  const color=aim.assist||isHostile(under)||under?.kind==='mine'?'#ff8c7c':under?'#8fe0bd':'#d4eef0ed';
  const onRoute=routeSight&&Math.hypot((ax-routeSight.x)/routeSight.rx,(ay-routeSight.y)/routeSight.ry)<1;
  const radius=canopy&&w>=h&&!onRoute?clamp(.080*h,28,86):0;
  const nearDial=courierDial&&Math.hypot((ax-courierDial.x)/courierDial.width,(ay-courierDial.y)/courierDial.height)<1.2;
  if(nearDial||!aim.assist&&(under?.surveySite&&flight.surveySample?.id===under.id||under?.tractor&&flight.tractorTargets?.has(under))){
   // A single pip keeps the firing point visible inside the scan scale.
   g.save();g.fillStyle=color;g.beginPath();g.arc(ax,ay,2,0,2*Math.PI);g.fill();g.strokeStyle='#08161d';g.lineWidth=1;g.stroke();g.restore();
  }else{
   drawSight(g,ax,ay,color,aim.assist,labelProgress,radius);
   if(!onRoute&&!transit&&!warp&&labelProgress>=1){
    if(!powerReading){
     powerReading=placeGunCharge(w,h,aim,radius,visible,occupiedLabels);
     if(powerReading)occupiedLabels.push(powerReading.slot);
    }
    drawGunCharge(g,powerReading,label);
   }
  }
 }
 if(w>660&&flight.view!=='cockpit'){const rx=cx,ry=h-(w<=960?94:49),rad=32;g.fillStyle='#07151db8';g.strokeStyle='#739aa0a0';g.beginPath();g.ellipse(rx,ry,rad*1.7,rad,0,0,Math.PI*2);g.fill();g.stroke();g.strokeStyle='#85a5aa50';g.beginPath();g.moveTo(rx-rad*1.6,ry);g.lineTo(rx+rad*1.6,ry);g.moveTo(rx,ry-rad);g.lineTo(rx,ry+rad);g.stroke();for(let e of world){if(!sensorVisible(e)||!['enemy','traffic','escort','salvage','torpedo'].includes(e.kind)&&e!==lock)continue;const [right,forward]=radarPosition(e);g.fillStyle=missionMarked(e)?'#ffbe7c':isHostile(e)?'#ff7168':e===lock?'#ffbe7c':'#8cdad5';let sx=right*rad*1.6,sy=forward*rad;g.fillRect(rx+sx-2,ry+sy-2,4,4)}}
 g.restore();
 if(canopy){
  // A rung through the order reads as a struck-out word.
  const order=ui.orderPlate?.box;
  if(order)occupiedLabels.push({x:(order.left+order.right)/2,y:(order.top+order.bottom)/2,half:(order.right-order.left)/2,clearance:(order.bottom-order.top)/2+4});
  drawPitchLadder(w,h,g,occupiedLabels);
  exposeWindshield(w,h,frame,labelProgress);
 }
}
// A mullion can hide the first few letters of a target on the side glass.
// Allow one mask cell and a bracket corner past the text edge. The reticle never moves.
function echoCaptionSlot(w,h,half,visible,occupied){
 const cx=w/2;
 const y=h*.29;
 const high=Math.max(20,Math.min(h*.13,112));
 const placements=w>h&&h<500?[[w*.23,26],[w*.77,26],[cx,24],[cx,high],[cx,y]]:
  [[cx,high],[cx,high+16],[cx,y],[cx,24],[w*.23,32],[w*.77,32]];
 for(const [x,cy] of placements){
  if(x-half<2||x+half>w-2||visible&&!visible(x,cy-5,half,11))continue;
  if(occupied.some(o=>Math.abs(cy-o.y)<(o.clearance||17)&&Math.abs(x-o.x)<half+o.half+4))continue;
  const slot={x,y:cy,half,clearance:19};occupied.push(slot);return slot;
 }
 return flightCaptionSlot(visible,occupied,cx,y,half,-1);
}
function glassCaptionX(visible,x,y,half){
 if(!visible||visible(x,y-4,half,9))return x;
 for(let offset=3;offset<=Math.min(68,half+18);offset+=3){
  if(visible(x-offset,y-4,half,9))return x-offset;
  if(visible(x+offset,y-4,half,9))return x+offset;
 }
 return x;
}
function flightCaptionSlot(visible,occupied,x,y,half,side,allowOverlap=true){
 // Start at the bracket. Move the lettering away from the sight, keeping
 // range and condition on the same side of the selected contact.
 let fallback;
 for(let i=0;i<=3;i++){
  const cy=y+side*i*15,cx=glassCaptionX(visible,x,cy,half);
  if(visible&&!visible(cx,cy-4,half,9))continue;
  const slot={x:cx,y:cy,half};
  fallback??=slot;
  if(occupied.some(o=>Math.abs(cy-o.y)<(o.clearance||15)&&Math.abs(cx-o.x)<half+o.half+4))continue;
  occupied.push(slot);return slot;
 }
 if(!allowOverlap)return;
 if(fallback)occupied.push(fallback);
 return fallback;
}
// Keep every bearing arrow on its true heading. Share a caption when a flight is clustered.
function markedContactGroup(e){
 if(e.outlawFoe&&wayfarerMarked(e))return e.raidPilot?'Lantern attack flight':'warrant flight';
 if(paleBattleMarked(e))return e.returnRole?'relief allies':e.bombRun?'relief bombers':e.gunboat?'relief gunboats':'relief wing '+Math.floor(e.passSlot/3);
 if(!frostlineShipMarked(e))return null;
 return e.gateOriginal?(e.expeditionRole.startsWith('prototype')?'trials':'watch'):'escort';
}
function drawDesignatedFlightLabels(candidates,occupied,label,visible,printed){
 const rows=[];
 for(const row of candidates.sort((a,b)=>a.d-b.d)){
  // Reserve space for a wing count. Every visible hull keeps its own brackets.
  const half=(row.name.length+3)*3.7;
  if(visible){
   row.x=glassCaptionX(visible,row.x,row.y,half);
   if(!visible(row.x,row.y-4,half,9))continue;
  }
  const overlap=occupied.find(o=>Math.abs(o.y-row.y)<(o.clearance||15)&&Math.abs(o.x-row.x)<o.half+half+4);
  if(overlap){if(overlap.formation===row.formation)overlap.others++;continue}
  printed?.add(row.id);row.half=half;row.others=0;occupied.push(row);rows.push(row);
 }
 for(const row of rows)label(row.name+(row.others?' +'+row.others:''),row.x,row.y,row.color);
}
function edgeBearing(w,h,dx,dy,visible,primary,instruments=[],contacts=[]){
 const cx=w/2,cy=h/2,reach=Math.min(.40*w/Math.max(.001,Math.abs(dx)),.34*h/Math.max(.001,Math.abs(dy)));
 const end={x:cx+reach*dx,y:cy+reach*dy};
 const margin=primary?16:11;
 const clear=(x,y)=>!instruments.some(p=>Math.abs(x-p.x)<p.half+margin&&Math.abs(y-p.y)<(p.clearance||14)+margin-2);
 const crowded=(x,y)=>!primary&&visible&&contacts.some(c=>{
  const space=c.priority===3?25:16;
  return Math.abs(c.x-x)<space&&Math.abs(c.arrowY-y)<space;
 });
 const glass=(x,y)=>!visible||visible(x,y,margin,margin);
 let fallback=null;
 if(glass(end.x,end.y)){
  if(clear(end.x,end.y)&&!crowded(end.x,end.y))return end;
  fallback=end;
  // A wing high on the HUD can share one azimuth. Spread its locators
  // along the rim before moving one down across a target or gunsight.
  if(!primary&&visible&&dy<=0&&crowded(end.x,end.y)){
   for(let r=8;r<=72;r+=8)for(const sign of [1,-1]){
    const x=end.x-dy*r*sign,y=end.y+dx*r*sign;
    if(glass(x,y)&&clear(x,y)&&!crowded(x,y))return {x,y};
   }
  }
  // Keep the exact azimuth. Try the space above the heading tape
  // before bringing an arrow closer to the centre of the sight.
  for(let r=reach+8;r<=reach+72;r+=8){
   const x=cx+r*dx,y=cy+r*dy;
   if(x<12||x>w-12||y<12||y>h-12||!glass(x,y))break;
   if(clear(x,y)&&!crowded(x,y))return {x,y};
  }
 }
 let last=end;
 for(let r=reach-8;r>16;r-=8){
  last={x:cx+r*dx,y:cy+r*dy};
  if(glass(last.x,last.y)){
   fallback??=last;
   if(!clear(last.x,last.y)||crowded(last.x,last.y))continue;
   if(!primary||r>=Math.min(w,h)*.17)return last;
   break;
  }
 }
 if(!primary&&visible&&dy>0){
  // On a shallow canopy the whole ray to the sill can be occupied by
  // the sight. Slide along the sill, keeping the triangle's true angle.
  const sign=dx<0?-1:1,base=fallback||last;
  let shared;
  for(let lift=0;lift<=24;lift+=8)for(let shift=8;shift<=144;shift+=8){
   const x=base.x+sign*shift,y=Math.max(cy,base.y-lift);
   if(x<=margin||x>=w-margin||!glass(x,y)||!clear(x,y))continue;
   if(!crowded(x,y))return {x,y};
   shared??={x,y};
  }
  if(shared)return shared;
 }
 if(primary){
  // Pick the closest usable point on the glass outside the sight.
  const sign=dx<0?-1:1;
  for(let j=0;j<8;j++)for(let i=1;i<=14;i++)for(const side of [sign,-sign]){
   const x=cx+side*w*i*.027,y=clamp(end.y,h*.24,h*.51)+(dy>0?-1:1)*j*12;
   if(Math.hypot(x-cx,y-cy)>.17*Math.min(w,h)&&glass(x,y)&&clear(x,y))return {x,y};
  }
 }
 return fallback||last;
}
// Resolve a lock from the live contact each frame. No guessed shield
// capacity for mines or structures, and no stale readout after a kill.
function combatLockState(e){
 if(!e||e.dead||!(e.maxHealth>0)||!Number.isFinite(e.health))return null;
 const hull=clamp(e.health/e.maxHealth,0,1);
 const shield=e.maxShield>0&&Number.isFinite(e.shield)?clamp(e.shield/e.maxShield,0,1):null;
 return {hull,shield};
}
// Keep the bearing exactly where it projects. Search the clear panes
// above and below it before moving the readout sideways. If space runs
// out, let the ordinary split caption fit the remaining glass.
function combatLockSlot(mark,w,h,visible,occupied){
 const {x,y,rx,ry,name,detail}=mark;
 const size=w>=960&&h>=540?15:w>=710?13:12;
 const tall=size+8,half=Math.max(name.length*size*.31+17,detail.length*(size-1)*.31+45);
 if(half*2>w-8)return null;
 const lift=tall+ry+(size===15?27:14);
 const fits=(cx,cy)=>visible(cx,cy,half+2,tall+3)&&
  !occupied.some(o=>Math.abs(cx-o.x)<half+o.half+4&&Math.abs(cy-o.y)<tall+(o.clearance||14)+2);
 const inward=x<w/2?1:-1;
 for(const shift of [0,18,36,60,90,120,158]){
  for(const sign of shift?[inward,-inward]:[1]){
   const cx=x+shift*sign;
   for(const dy of [-lift,lift,-lift-16,lift+16,-lift-32,lift+32]){
    const cy=y+dy;
    if(fits(cx,cy))return {x:cx,y:cy,half,clearance:tall+4,tall,size};
   }
  }
 }
 for(const sign of [inward,-inward]){
  const cx=x+sign*(half+rx+22);
  for(const dy of [0,-18,18,-36,36]){
   if(fits(cx,y+dy))return {x:cx,y:y+dy,half,clearance:tall+4,tall,size};
  }
 }
 return null;
}
// Reserve the leader as well as the plate. A secondary caption between
// them used to make the pointer look like it belonged to another ship.
function lockLeaderClearance(mark,slot){
 const dx=mark.x-slot.x,dy=mark.y-slot.y;
 return {x:slot.x+dx/2,y:slot.y+dy/2,half:Math.abs(dx)/2+7,clearance:Math.abs(dy)/2+8};
}
function combatLockMeter(g,x,y,value,ink,height){
 // Five etched cells. Preserve partial cells so a small hit registers.
 g.save();g.translate(x,y);g.transform(1,0,-.28,1,0,0);
 for(let i=0;i<5;i++){
  const n=clamp(5*value-i,0,1);
  g.fillStyle='#ad9d815c';g.fillRect(i*9-.5,-.5,8,height+1);
  g.fillStyle='#101c28';g.fillRect(i*9,0,7,height);
  if(n){g.fillStyle=ink;g.fillRect(i*9,0,7*n,height)}
 }
 g.restore();
}
function drawCombatLock(g,mark,slot,label){
 const {x,y,half:b,tall:t,size}=slot,{hull,shield}=mark.state;
 const ink='#ff8068',gold='#ffdb96',light='#fff1cf';
 const dx=mark.x-x,dy=mark.y-y;
 // End the hairline outside the actual bracket or bearing arrow.
 const reach=Math.max(Math.abs(dx)/(mark.rx+4),Math.abs(dy)/(mark.ry+4));
 const k=1-1/reach,tx=dx*k,ty=dy*k;
 g.save();g.translate(x,y);g.lineJoin='round';
 g.beginPath();g.moveTo(0,0);g.lineTo(tx,ty);
 g.lineWidth=3;g.strokeStyle='#0c131bc9';g.stroke();
 g.lineWidth=1.25;g.strokeStyle=gold;g.stroke();
 g.fillStyle=gold;g.fillRect(tx-1.6,ty-1.6,3.2,3.2);
 // Faceted glass, with four separate corner lights. The shared projection
 // supplies the moving raster and power interruptions.
 const c=Math.round(t*.52);
 g.beginPath();g.moveTo(c-b,-t);g.lineTo(b-c,-t);g.lineTo(b,-t+c);
 g.lineTo(b-c,t);g.lineTo(c-b,t);g.lineTo(-b,t-c);g.closePath();
 g.fillStyle='#08131ef2';g.fill();g.strokeStyle='#ffc99caa';g.lineWidth=1;g.stroke();
 g.beginPath();
 for(let v=-t+4;v<t-1;v+=3){g.moveTo(c-b,v);g.lineTo(b-c,v)}
 g.strokeStyle='#aecdd411';g.stroke();
 g.beginPath();g.moveTo(15-b,1);g.lineTo(b-15,1);
 for(let i=-2;i<=2;i++){g.moveTo(i*5,-t-2);g.lineTo(i*5,3-t-(i%2?2:0))}
 g.strokeStyle='#ffdc95aa';g.stroke();
 g.beginPath();
 for(const s of [-1,1]){
  g.moveTo(s*(b-c-12),-t);g.lineTo(s*(b-c),-t);g.lineTo(s*b,c-t);
  g.moveTo(s*(b-c-12),t);g.lineTo(s*(b-c),t);g.lineTo(s*b,t-c);
 }
 g.shadowBlur=5;g.shadowColor='#ff402a';g.strokeStyle=ink;g.lineWidth=2;g.stroke();
 g.restore();
 label(mark.name,x,y-3,light,size);
 const gap=13,meterX=x+mark.detail.length*(size-1)*.30+gap/2-21;
 label(mark.detail,x-(43+gap)/2,y+t-5,gold,size-1);
 const top=y+Math.round((t-9)/2);
 if(shield!=null)combatLockMeter(g,meterX,top,shield,'#84eeff',3);
 combatLockMeter(g,meterX,top+(shield==null?1:5),hull,hull<=.25?'#ff7958':'#ffc246',shield==null?8:4);
}
function drawCombatTag(g,x,y,half){
 g.save();g.translate(x,y);
 g.beginPath();g.moveTo(-half+4,-12);g.lineTo(half,-12);g.lineTo(half-4,3);g.lineTo(-half,3);g.closePath();
 g.fillStyle='#080e17b8';g.fill();g.fillStyle='#ff896f';g.fillRect(-half+2,-8,2,7);
 g.restore();
}
function projectLockPlate(g,x,y,ink,b,foot){
 g.save();g.translate(x,y);g.beginPath();
 g.moveTo(-b,-5);g.lineTo(7-b,-13);g.lineTo(b-7,-13);g.lineTo(b,-5);
 g.lineTo(b-7,3);g.lineTo(foot+8,3);g.lineTo(foot,18);
 g.lineTo(-foot,18);g.lineTo(-foot-8,3);g.lineTo(7-b,3);g.closePath();
 g.fillStyle='#02101ed6';g.fill();g.strokeStyle=ink;
 g.lineWidth=1.2;g.shadowColor=ink;g.shadowBlur=5;g.stroke();g.restore();
}
function combatCallsign(name){
 return name.replace(/\s+\d+(?:\s*[·-]\s*\d+)?$/,'');
}
function drawEdgeContactLabels(contacts,width,label,visible,placed=[],printed,height,g,passingShips=[]){
 const rows=[];
 // Keep each bearing. Spend the caption budget on the closest contacts
 // first so distant batteries cannot displace a fighter on the tail.
 let extraTags=width<720?2:width<1100?4:6;
 for(const contact of contacts.sort((a,b)=>b.priority-a.priority||(a.d??Infinity)-(b.d??Infinity))){
  const half=Math.min(width/2-4,(contact.name.length+5)*3.3);
  const x=clamp(contact.x,half+3,width-half-3);
  let y=contact.y;
  for(;;){
   const occupied=rows.find(row=>Math.abs(row.y-y)<14&&Math.abs(row.x-x)<row.half+half+4);
   if(!occupied){rows.push({...contact,arrowX:contact.x,x,y,half,others:0});break}
   if(contact.formation&&occupied.formation===contact.formation){occupied.others++;break}
   if(!contact.priority&&occupied.color===contact.color&&!occupied.priority){
    // Shared bearing does not imply a shared wing. Avoid a fictitious
    // count of generators when a patrol is right behind one.
    if(!contact.hostile||combatCallsign(contact.name)===combatCallsign(occupied.name)){occupied.others++;break}
   }
   y+=15;
  }
 }
 for(const row of rows){
  const tag=visible&&g&&row.hostile&&!row.detail;
  if(tag&&!row.priority&&!extraTags)continue;
  const large=visible&&row.detail&&width>=960;
  const text=row.name+(row.others?' +'+row.others:''),half=row.detail?Math.max(text.length*(large?4.3:3.8),(row.detail.length+3)*(large?4:3.4))+4:tag?text.length*3.4+9:text.length*3.15+3;
  let {x,y}=row;
  if(visible){
   const extra=row.detail?8:0;
   const fits=(cx,cy)=>(!tag||row.priority||Math.abs(cx-row.arrowX)<half+12&&Math.abs(cy-row.arrowY)<48)&&
    visible(cx,cy-4+extra,half,9+extra)&&
    !passingShips.some(p=>Math.abs(cy-4+extra-p.y)<p.clearance+9+extra&&Math.abs(cx-p.x)<half+p.half)&&
    !contacts.some(c=>Math.abs(cy-4+extra-c.arrowY)<(c.priority===3?25:14)+extra&&Math.abs(cx-c.x)<half+(c.priority===3?17:11))&&
    !placed.some(p=>Math.abs(cy+extra-p.y-(tag?4:0))<(p.clearance||14)+extra+(tag?9:0)&&Math.abs(cx-p.x)<half+p.half+4);
   let found=fits(x,y);
   for(let r=1;!found&&r<=12;r++){
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-.5],[1,-.5],[-1,.5],[1,.5]]){
     const cx=row.x+r*12*dx,cy=row.y+r*12*dy;
     if(fits(cx,cy)){x=cx;y=cy;found=true;break}
    }
   }
   if(!found&&row.priority===3&&height){
    // The side glass may admit the arrow but not its caption. Start
    // at the arrow and keep the nearest open spot across all panes.
    let best=Infinity;
    for(let cy=height*.25;cy<height*.75;cy+=12){
     const dy=cy-row.y;
     if(dy*dy>=best)continue;
     for(let step=0;step<width;step+=16){
      const score=step*step+dy*dy;
      if(score>=best)break;
      for(const cx of [row.x-step,row.x+step]){
       if(cx<half+3||cx>width-half-3||!fits(cx,cy))continue;
       x=cx;y=cy;found=true;best=score;break;
      }
     }
    }
   }
   if(!found)continue;
   placed.push({x,y:y+extra-(tag?4:0),half,clearance:tag?9:14+extra});printed?.add(row.id);
  }
  // Keep the lock and range together when the canopy clips a corner.
  // The locator stays at its actual bearing even if the plate has to move.
  if(visible&&g&&row.detail&&row.priority===3&&width>=720){
   const b=Math.min(half+7,x-1,width-x-1),foot=Math.min(b-9,(row.detail.length+3)*(large?4:3.4)+7);
   projectLockPlate(g,x,y,row.color,b,foot);
  }
  if(tag){
   drawCombatTag(g,x,y,half);
   if(!row.priority)extraTags--;
  }
  label(text,x,y,tag?'#ffddbe':row.color,large?14:row.detail?12:tag?11:10);
  if(row.detail){
   let detail=row.detail;
   if(row.onPanel||Math.abs(row.arrowX-x)>half+60){
    // Long labels can shift sideways on small panes. Point from the
    // final caption position to the real lock, including diagonal bearings.
    const direction=Math.round(4*Math.atan2(row.arrowY-y-11,row.arrowX-x)/Math.PI);
    detail='→↘↓↙←↖↑↗'[(direction+8)%8]+'  '+detail;
    if(g&&Number.isFinite(row.health)){
     g.fillStyle='#663b40';g.fillRect(x-21,y+19,42,3);
     g.fillStyle=row.color;g.fillRect(x-21,y+19,42*row.health,3);
    }
   }
   label(detail,x,y+15,row.color,large?13:11);
  }
 }
}
function drawFlightFlash(w,h){
 const g=pen,cx=w/2,cy=h/2;g.save();
 const wash=hitFlashWash(w,h);if(wash){const rim=g.createRadialGradient(cx,cy,wash.inner,cx,cy,wash.outer);for(const [at,colour] of wash.stops)rim.addColorStop(at,colour);g.fillStyle=rim;g.fillRect(0,0,w,h)}if(warp){const t=warp.age/warp.dur,rad=Math.max(w,h),grad=g.createRadialGradient(cx,cy,0,cx,cy,rad*.7);grad.addColorStop(0,'rgba(180,238,255,'+Math.sin(Math.PI*t)**2+')');grad.addColorStop(1,'rgba(43,91,169,.18)');g.fillStyle=grad;g.fillRect(0,0,w,h);g.strokeStyle='#cceeffa8';for(let i=0;i<65;i++){let a=i*2.3999,r=rad*((i*.071+t*1.7)%1);g.beginPath();g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.lineTo(cx+Math.cos(a)*(r+60),cy+Math.sin(a)*(r+60));g.stroke()}}
 g.restore();
}

function drawCourseGuide(w,h,g,guide,occupied,visible,printed){
 if(!guide)return;const point=guide.point||contactFix(guide.entity),pp=renderer.project(point),d=V.sub(point,renderer.cam.eye);
 let x=pp.x*w,y=pp.y*h,off=pp.z<=0||x<40||x>w-40||y<90||y>h-110;
 g.save();g.strokeStyle='#c99aff';g.fillStyle='#e1caff';g.lineWidth=1.5;
 if(visible&&guide.recovery&&!visible(x,y,18,18))off=true;
 if(off){
  const angle=Math.atan2(-V.dot(d,renderer.cam.basis[1]),V.dot(d,renderer.cam.basis[0]));
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const cue=edgeBearing(w,h,dx,dy,visible,true,occupied);
  x=cue.x;y=cue.y;
  if(ui.orderPlate&&flight.view!=='cockpit')y=Math.max(y,outsideViewTop(x)); // Below the overhead console.
  g.save();g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(16,0);g.lineTo(10,-5);g.lineTo(10,5);g.closePath();g.fill();g.restore();
 }
 if(guide.recovery)occupied.push({x,y,half:17,clearance:22});
 g.beginPath();g.moveTo(x,y-12);g.lineTo(x+12,y);g.lineTo(x,y+12);g.lineTo(x-12,y);g.closePath();g.stroke();
 g.font='600 11px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#01050a';g.shadowBlur=4;g.fillText(String(guide.number),x,y);
 const caption=DisplayNames.text((guide.entry||guide.entity).name);
 const range=guide.action+' · '+displayDistance(dist(flight.pos,point));
 const place=(text,cy,side)=>{
  const half=Math.min(135,text.length*3.7+3);
  return flightCaptionSlot(visible,occupied,clamp(x,half+6,w-half-6),cy,half,side,!guide.recovery);
 };
 let name=place(caption,y-26,-1),distance=place(range,y+32,1);
 if((w<h||guide.recovery)&&visible&&!distance){
  // Stack the exit and its distance on clear glass above the dials.
  // Keep the numbered diamond on the actual bearing.
  name??=place(caption,y-86,-1);
  if(name)distance=place(range,name.y-18,-1);
 }
 if(name){g.fillText(caption,name.x,name.y,270);printed?.add(guide.entity.id)}
 if(distance)g.fillText(range,distance.x,distance.y,270);
 g.restore();
}

function pilotHoldCaption(){
 const f=flight;
 if(!f.auto||f.sequence||transit)return;
 if(f.dockingWait){
  const queue=pilotBerthQueue();
  const short='AUTO DOCK · '+(queue?queue.ahead+' AHEAD':'AWAITING CLEARANCE');
  return {short,full:queue?.ship?short+' · '+DisplayNames.text(queue.text):short};
 }
 if(f.trafficHold){
  const ship=getE(f.trafficHold),short='YIELDING TO TRAFFIC';
  return {short,full:ship?.name?'YIELDING · '+DisplayNames.text(ship.name):short};
 }
}
function flightDriveStatus(){
 const f=flight,nav=f.auto?(f.trafficHold?'YIELD · '+(getE(f.trafficHold)?.name||'CROSSING TRAFFIC'):f.dockingWait?(pilotBerthQueue()?.status||'AWAITING CLEARANCE'):f.autoMode==='formation'?(asterQueueGate(getE(f.auto))?'GATE QUEUE':'FORMATION'):f.autoMode==='dock'?'DOCKING':f.autoMode==='track'?'TRACK':f.autoMode==='goto'?(f.followContact===f.auto?'FOLLOW':'GO TO'):'AUTOPILOT'):'';
 let drive=f.sequence?(f.sequence.kind==='dock'?'DOCKING':'LAUNCH'):p.cruiseDisabled>0?'CRUISE OFFLINE '+Math.ceil(p.cruiseDisabled)+'s':transit?(transit.lane?'TRADE LANE':'JUMP TRANSIT'):holdingCruiseCharge(f)?'CRUISE HELD · DEBRIS':f.charge>0?'CRUISE CHARGING '+f.charge.toFixed(1)+'s':f.cruise?(flyingPatrolCourse(getE(f.auto))?'PATROL CRUISE':'CRUISE'):f.boost?'AFTERBURNER':f.engineKill?'ENGINE KILL':f.view==='turret'?'TURRET VIEW':f.mouseFlight?'MOUSE FLIGHT':'FREE AIM';
 const drift=pilotDriftReading(f);
 if(drift)drive+=' · '+drift;
 if(f.boostDrained&&!transit&&!f.cruise&&f.charge<=0)drive+=' · RELEASE BOOST';
 else if(f.thruster<15&&!transit&&!f.cruise&&f.charge<=0)drive+=' · LOW THRUST';
 return (nav?nav+' · ':'')+drive;
}
