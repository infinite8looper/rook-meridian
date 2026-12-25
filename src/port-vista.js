'use strict';
// Lay out a receiving quay in local metres. The landing camera stays on this
// deck when changing counters, and returns to the same spot on the next visit.
function portVistaPlan(system,port,record={}){
 const rand=seeded(JSON.stringify([system.name,port.name])),surface=port.kind==='planet';
 const name=port.name.toLowerCase(),owner=String(port.owner||record.owner||'').toLowerCase();
 const structure=surface?'surface':port.carrier?'ship':
  port.shelfBerth||port.cedarRetreat||port.special==='arch'||port.lanternMine||port.bellStation||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest||port.verdantGate||isResearchBerth(port)?'asteroid':'built';
 let role='freight';
 if(structure==='ship')role=port.wagerShip?'racing':'naval';
 else if(port.prisonWard||/prison|penitentiary/.test(name))role='custody';
 else if(port.yardGantry||/shipyard|dockyard|construction/.test(name))role='yard';
 else if(port.beckford||/research|laborator|observatory|institute|university|survey/.test(name))role='research';
 else if(port.shelfBerth||port.lanternMine||port.bellStation||port.silverSpire||port.brassSpire||port.badlandsQuay||port.amberRest||/mine|mining|quarry|excavation|gas miner/.test(name+' '+owner))role='mine';
 else if(port.carrier||record.carrier||/battleship|military|barracks|fort |army|navy|police|border|outpost|academy/.test(name+' '+owner))role='naval';
 else if(/farm|food|agricult|terraform/.test(name+' '+owner))role='grower';
 else if(/refin|foundry|industrial|chemical|fuel|smelt/.test(name+' '+owner)||port.texture==='greyhaven'||name==='pittsburgh'||name==='leeds')role='refinery';
 const resort=system.name==='Stuttgart'&&name==='baden-baden'&&port.orbitalChart;
 const surfaceType=resort?'ember-rest':name==='manhattan'?'capital':name==='leeds'||(name==='new berlin'||name==='stuttgart')&&port.orbitalChart?'industrial':({greyhaven:'industrial',dyson:'sphere',gas:'cloud',jade:'cloud',cobalt:'cloud',amethyst:'cloud',terran:'terran',ocean:'ocean',ice:'ice',volcanic:'volcanic',desert:'desert'})[port.texture]||'terran';
 let frame=({custody:'naval',naval:'naval',racing:'race',research:'lab',grower:'grower',yard:'yard',mine:'ore',refinery:'ore'})[role]||'trade';
 if(structure==='asteroid'&&role!=='research')frame='rock';
 if(port.cedarRetreat||port.special==='arch')frame='cedar';
 if(surface)frame=role==='refinery'&&surfaceType!=='cloud'?'ore':'surface';
 const fleet=Regions.profile(system)[role==='naval'||role==='custody'?'policeModels':'civilianModels'];
 const face=rand(),mirror=rand()<.5,frameScale=1+rand()*.19,frameX=.42+.16*rand(),pan=rand(),zoom=.75+rand()*.22;
 const handed=rand()<.5?-1:1;
 const near=47+rand()*28;
 // Keep the pressure valve on the gallery side and all four sill dogs
 // in view. The desk and its sign occupy the other side of the deck.
 const cedar=frame==='cedar';
 return {structure,surface,role,frame,pan:resort ? .88 : pan,zoom:resort?1:zoom,face,
  mirror:cedar?false:mirror,frameScale:cedar?1:frameScale,frameX:cedar?.71:frameX,handed,
  horizon:surfaceType==='sphere'&&surface?'art/sky-dyson.webp':surface?'art/horizon-'+surfaceType+'.webp':null,plate:'art/apron-'+frame+'.webp',
  ship:fleet[Math.floor(rand()*fleet.length)],berthNumber:isFragmentDock(port)?cobaltBaySlot(flight,port)+1:port.saffronTerminal?saffronBaySlot(port)+1:1+Math.floor(rand()*68),shipZ:near+rand()*12,trafficPhase:rand()};
}

function toggleApronView(){
 const saloon=atWillowSaloon(lastPortTab)||lastPortTab==='bar'&&riftRoomAt(p?.system,p?.port);
 if(mode!=='station'||(!saloon&&(lastPortTab!=='concourse'||!dockVista)))return;
 const panel=ui.querySelector('.panel');
 if(!panel)return;
 const viewing=ui.classList.toggle('apron-view');
 panel.inert=viewing;
 if(viewing){
  const inspect=dockVista?.parked?button('Inspect ship','aproninspect','smallBtn'):'';
  ui.insertAdjacentHTML('beforeend','<div class="apron-actions">'+inspect+button(saloon?'Return to bar':'Return to concourse','apron','smallBtn apron-return')+'</div>');
  ui.querySelector('.apron-return').focus({preventScroll:true});
 }else{
  ui.querySelector('.apron-actions')?.remove();
  if(dockVista?.pendingReceipt){
   delete dockVista.pendingReceipt;
   refreshStation();
  }
  ui.querySelector('[data-action="apron"]')?.focus({preventScroll:true});
 }
}
// Measure fittings in the same metre coordinate system and pose used on the pad.
function apronInspectionParts(craft){
 const group=label=>({label,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],corners:[]});
 const whole=group('Entire ship');
 const groups=[whole];let current=whole;
 function include(mesh,pos,scale,basis){
  const {lo,hi}=contactTree(mesh);
  current.seat??=pos;
  for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){
   const point=mountToWorld([x,y,z],pos,basis,scale);
   whole.corners.push(point);if(current!==whole)current.corners.push(point);
   for(let k=0;k<3;k++){
    whole.lo[k]=Math.min(whole.lo[k],point[k]);whole.hi[k]=Math.max(whole.hi[k],point[k]);
    current.lo[k]=Math.min(current.lo[k],point[k]);current.hi[k]=Math.max(current.hi[k],point[k]);
   }
  }
 }
 include(shipMesh(ship().model),craft.pos,pilotHullScale,craft.direction);
 visitPlayerEquipment(craft,{
  fitting(label,mount){
   const item=mount&&(mount.key==='launcher'?U.secondaries:U.guns)[mount.index];
   current=group(item?label+' · '+item.name:label);groups.push(current);
  },
  mesh(key,make,pos,scale,basis){include(make(),pos,scale,basis)}
 });
 const hull=shipMesh(ship().model);
 return groups.map(({label,lo,hi,corners,seat})=>{
  let center=V.mul(V.add(lo,hi),.5);
  // The brackets under a canted launcher stretch its box into the hull.
  // Orbit the carriage itself when the middle of that box is buried.
  if(label.startsWith('Launcher')){
   const span=dist(seat,center);
   if(span>1e-6&&orientedMeshContact(hull,craft.pos,craft.direction,pilotHullScale,seat,V.unit(V.sub(center,seat)),span))center=seat;
  }
  const orbitEnvelope=corners.map(([x,y,z])=>({low:y-center[1],high:y-center[1],radius:Math.hypot(x-center[0],z-center[2])}));
  return {label,center,orbitEnvelope};
 });
}
// Keep the model canvas transparent. A separate, defocused layer lets
// the inspector remain legible without blurring fittings or their controls.
function inspectionBackdrop(el,plan=dockVista?.plan){
 if(!plan){
  const port=world.find(q=>q.name===p.port&&(q.kind==='planet'||q.kind==='station'));
  if(port)plan=portVistaPlan(sys(),port,portVistaRecord(port.name));
 }
 if(!el.style?.setProperty)return;
 // CSS custom properties resolve a relative URL at the consuming rule
 // in src/. Anchor the two plates to the game page, including on Pages.
 const image=path=>'url('+JSON.stringify(new URL(Art.url(path),document.baseURI).href)+')';
 el.style.setProperty('--inspection-room',image(plan?.plate||'art/dock.webp'));
 el.style.setProperty('--inspection-view',image(plan?.horizon||'art/sky-'+regionArt()+'.webp'));
 el.style.setProperty('--inspection-frame',(plan?.frameX??.5)*100+'%');
 el.style.setProperty('--inspection-pan',(plan?.pan??.5)*100+'%');
 el.style.setProperty('--inspection-side',plan?.mirror?'-1':'1');
}
function openApronInspection(){
 const v=dockVista,actions=ui.querySelector('.apron-actions');
 if(!v?.parked||!actions||counter.view?.apron||!ui.classList.contains('apron-view'))return;
 const craft={pos:[0,0,0],direction:v.parked.direction},parts=apronInspectionParts(craft);
 const previous={heading:counter.heading,tilt:counter.tilt,zoom:counter.zoom,spin:counter.spin};
 const forward=craft.direction[2];
 Object.assign(counter,{heading:Math.atan2(forward[0],forward[2])+.92,tilt:.36,zoom:1,spin:false});
 const options=parts.map((part,i)=>'<option value="'+i+'">'+esc(part.label)+'</option>').join('');
 actions.hidden=true;
 ui.insertAdjacentHTML('beforeend','<section class="apron-inspection" aria-label="Ship inspection"><header><h2>'+esc(ship().name)+'</h2><div class="apron-part">'+button('‹','aproninspect:prev','smallBtn','Previous fitting')+'<select aria-label="Inspect a fitting">'+options+'</select>'+button('›','aproninspect:next','smallBtn','Next fitting')+'</div></header>'+modelViewerControls('Hangar inspection')+button('Back to apron','aproninspect:back','smallBtn')+'</section>');
 const section=ui.querySelector('.apron-inspection'),el=section.querySelector('.modelbox');
 inspectionBackdrop(el,v.plan);
 attachModelCanvas(el);
 if(modelRenderer.cache.size>6)modelRenderer.clearMeshes();
 bindModelControls(el);
 const cv=counter.view={el,apron:v,craft,parts,part:parts[0],previous};
 const select=section.querySelector('select');
 select.onkeydown=e=>{if(e.code==='Escape'){e.preventDefault();e.stopPropagation();closeApronInspection()}};
 select.onchange=()=>{
  cv.part=parts[select.selectedIndex];counter.zoom=1;setModelSpin(false);
  if(cv.part!==parts[0]){
   const view=apronFittingBearing(cv);
   counter.heading=view.heading;counter.tilt=view.tilt;
  }
  viewerFrame(0);
 };
 viewerFrame(0);el.focus({preventScroll:true});
}
function changeApronPart(step){
 const select=ui.querySelector('.apron-inspection select');if(!select)return;
 select.selectedIndex=(select.selectedIndex+step+select.length)%select.length;
 select.onchange();
}
function closeApronInspection(){
 if(!counter.view?.apron)return;
 Object.assign(counter,counter.view.previous,{view:null});
 ui.querySelector('.apron-inspection')?.remove();
 const actions=ui.querySelector('.apron-actions');
 if(actions){actions.hidden=false;actions.querySelector('[data-action="aproninspect"]')?.focus({preventScroll:true})}
}
// Choose the first clear bearing nearest the socket's outward direction. A
// recessed mount can look through an adjacent wing even with the lens outside.
function apronFittingBearing({craft,part,parts}){
 const normal=V.unit(V.sub(part.center,parts[0].center)),heading=Math.atan2(normal[0],normal[2]);
 const tilt=clamp(Math.asin(normal[1]),-1.37,1.37),hull=shipMesh(ship().model);
 const extent=contactTree(hull).radius*pilotHullScale+dist(part.center,craft.pos)+1;
 function bearing(yaw,pitch){
  const c=Math.cos(pitch),axis=[Math.sin(yaw)*c,Math.sin(pitch),Math.cos(yaw)*c];
  return {heading:yaw,tilt:pitch,axis,proximity:V.dot(normal,axis)};
 }
 function clear(view){
  const eye=V.add(part.center,V.mul(view.axis,extent));
  return !orientedMeshContact(hull,craft.pos,craft.direction,pilotHullScale,eye,V.mul(view.axis,-1),extent);
 }
 const radial=bearing(heading,tilt);
 if(clear(radial))return radial;
 const alternatives=[];
 for(const pitch of [-1.37,-.94,-.47,0,.47,.94,1.37,tilt]){
  for(let step=0;step<16;step++)alternatives.push(bearing(heading+step*Math.PI/8,pitch));
 }
 alternatives.sort((a,b)=>b.proximity-a.proximity);
 return alternatives.find(clear)||radial;
}
function apronInspectionCamera(cv){
 const {craft,part}=cv;
 const ct=Math.cos(counter.tilt);
 let range=inspectionRange({el:cv.el,orbitEnvelope:part.orbitEnvelope,orbitCenterY:0},ct);
 const ray=[Math.sin(counter.heading)*ct,Math.sin(counter.tilt),Math.cos(counter.heading)*ct];
 if(part!==cv.parts[0]){
  // Approach the selected fitting from outside. A turn under the wing must
  // keep the lens clear of the belly even when the fitting disappears behind it.
  const hull=shipMesh(ship().model),extent=contactTree(hull).radius*pilotHullScale+dist(part.center,craft.pos)+1;
  const start=V.add(part.center,V.mul(ray,extent));
  const hit=orientedMeshContact(hull,craft.pos,craft.direction,pilotHullScale,start,V.mul(ray,-1),extent);
  if(hit)range=Math.max(range,extent-hit.distance+.36);
 }
 return lookAt(V.add(part.center,V.mul(ray,range)),part.center,.84);
}
function renderApronInspection(cv){
 const r=modelRenderer,{craft,apron}=cv,cam=apronInspectionCamera(cv),eye=cam.eye;
 cam.closeupDetail=true;
 const side=apron.plan.mirror?-1:1,light={pos:V.add(eye,[side*-8,15,-3]),directional:true};
 r.apronProbe=apronReflection(apron);r.roomPlate=apron.plan.plate;r.roomLight=side*(apron.plan.surface?2:1);
 r.begin(cam,null,'#778998',prefs.quality,null,light,1,apron.surfaceLights);
 drawShip(ship().model,craft.pos,pilotHullScale,craft.direction,ship().livery||null,0,r,false,false,worldClock,null,pilotHullFinish());
 visitPlayerEquipment(craft,r);r.finish();
 r.apronProbe=null;r.roomPlate=null;r.roomLight=0;
}
function portApronCamera(port,plan,windowTilt){
 if(plan.surface&&port.texture==='dyson')return {eye:[0,0,0],basis:V.basis(plan.face*2*Math.PI,.08,0),fov:1.03};
 if(plan.surface)return {eye:[0,0,0],basis:V.basis(),fov:1.03,surfacePan:plan.pan,surfaceZoom:plan.zoom};
 const berth=port.unmapped?{axis:flight.direction[2],basis:flight.direction,inside:flight.pos}:berthFrame(port);
 // The doors in the painting belong to an adjacent viewing bay. Never
 // stand on the launch rail. The long freighter's stern extends 59 m
 // beyond the pad when docking, so it must clear the jamb in reverse too.
 const sill=berth.mouth||berth.inside;
 const bodies=world.filter(e=>e.kind==='planet'&&e.r/dist(berth.inside,e.pos)>.18);
 let eye,direction,best=-Infinity;
 const gallery=plan.mirror?1:-1;
 // At the through-freight terminals, look diagonally from the far end
 // of the concourse. The stern crosses the side of the aperture more
 // slowly while the pilot can still see the turn into the muster line.
 const express=port.name===asterDeliveryPort(p.system);
 const inward=express ? .42 : plan.structure==='built' ? .33 : .24;
 // Some mooring collars project out of the door instead of stopping
 // inside it. Extend the near side of the widest viewing cone to the
 // far end of a 59 m stern, allowing 14 m either side of the rail.
 const maxHorizontalLens=1.22,setback=3;
 const reach=V.dot(V.sub(berth.inside,sill),berth.axis)+setback+59;
 // The concourse is a lower deck. Looking up slightly keeps outbound
 // traffic in the opening while cross traffic passes above the observer.
 const drop=express?88:plan.structure==='built'?56:40,tilt=windowTilt??(.20+.03*plan.pan);
 // Pitch adds projected depth at the top of a tall ship. Keep the
 // upper corner behind the same jamb as the keel, even at shallow locks.
 const edge=((maxHorizontalLens+inward)*reach+maxHorizontalLens*tilt*(drop+14))/(1-maxHorizontalLens*inward);
 // Leave room to see the bow clear the jamb before the rest of the
 // carriage swings out. Preserve the real flight and clearance clocks.
 const lateral=Math.max(express?244:plan.structure==='built'?168:126,14+edge);
 for(const side of [gallery,-gallery]){
  const origin=mountToWorld([side*lateral,-drop,-setback],sill,berth.basis,1);
  const ray=V.unit(mountToWorld([-side*inward,tilt,1],[0,0,0],berth.basis,1));
  let clearance=.7;
  for(const body of bodies){
   const delta=V.sub(body.pos,origin);
   clearance=Math.min(clearance,Math.acos(clamp(V.dot(ray,V.unit(delta)),-1,1))-Math.asin(clamp(body.r/V.len(delta),0,1)));
  }
  if(clearance>best){eye=origin;direction=ray;best=clearance}
  if(clearance>=.7)break;
 }
 // The long transport is removed only once it is fully behind the
 // jamb. Keep that edge outside the frustum even on 32:9 monitors.
 return {...lookAt(eye,V.add(eye,direction),1.03,berth.basis[1]),interiorPort:port,maxHorizontalLens};
}

let dockVista=null,hangarRenderer=null;
// Locate the fittings on passing hulls during setup. Otherwise a ship
// entering the 650 m detail range can stall the whole window as the
// first deck probes build the surface tree and fit each mounting shoe.
function prepareGalleryTraffic(camera){
 const collect={mesh(){}};
 for(const e of world){
  if(e.kind!=='traffic'||e.mission||e.capital||!isFlightVessel(e)||!Number.isInteger(e.model))continue;
  const range=dist(e.pos,camera.eye);
  if(range>650&&range<=1400&&!e.claimTrain)visitNpcEquipment(e,collect);
 }
}
// The apron and the saloon are mutually exclusive. Move one transparent
// surface between the two so repeated visits never allocate a WebGL context.
function getHangarRenderer(){
 if(!hangarRenderer){
  const canvas=document.createElement('canvas');canvas.className='apron-craft';canvas.setAttribute('aria-hidden','true');
  hangarRenderer=new SpaceRenderer(canvas,true);hangarRenderer.showroom=true;
 }
 return hangarRenderer;
}
function portVistaRecord(name){
 return [...(sys().ports||[]),...campaignPortRecords()].find(o=>o.name===name);
}
// The station enclosing the camera is deliberately absent from the bay
// draw. Put its own hull in the flight renderer before that first frame
// out of the door. Do not submit geometry or touch the apron's lighting.
function stageDepartureHull(port,space){
 if(port.lensDocks){prepareLensDeparture(port,space);return}
 if(!space?.gl||!space.prepareMesh||port.kind!=='station'||!Number.isInteger(port.model)||
  port.carrier||port.wagerShip||port.special==='arch'||port.newgatePrison||port.prisonWard||
  port.beckford||port.yardGantry||port.saffronTerminal||port.lanternMine||isResearchBerth(port))return;
 const model=port.model,key='s'+model;
 if(!space.cache.has(key))space.prepareMesh(key,()=>Models.station(model));
}
function openPortVista(receivingPort=null){
 const name=receivingPort?.name||p.port||sys().base,record=portVistaRecord(name);
 // Old saves can still name a planetary port since removed from the flight chart.
 const port=receivingPort||world.find(e=>e.name===name&&['planet','station'].includes(e.kind))||{
  name,kind:record?.type||record?.kind||(name===sys().planet?'planet':'station'),texture:'terran',
  pos:flight.pos,r:50,scale:20,carrier:!!record?.carrier,unmapped:true
 };
 const plan=portVistaPlan(sys(),port,record),camera=portApronCamera(port,plan);
 const frame=document.createElement('div');frame.className='port-apron';
 frame.style.backgroundImage='url("'+Art.url(plan.plate)+'")';
 frame.style.backgroundPosition=(plan.frameX*100)+'% 94%';
 frame.style.transform='scale('+(plan.mirror?-plan.frameScale:plan.frameScale)+','+plan.frameScale+')';
 backdrop.appendChild(frame);
 const sign=document.createElement('span');sign.className='apron-stencil';
 const registry=DisplayNames.text(port.name).replace(/^Battleship /,'').split(/[ ’'-]+/).map(word=>word[0]).join('').slice(0,3).toUpperCase();
 sign.textContent=registry+' / '+(isFragmentDock(port)?'ABCDE'[cobaltBaySlot(flight,port)]:String(plan.berthNumber).padStart(2,'0'));
 sign.setAttribute('aria-hidden','true');backdrop.appendChild(sign);
 backdrop.style.setProperty('--hangar-exposure',plan.surface?'.92':plan.structure==='asteroid'?'.73':'.81');
 const prepared=arrivalDecks.get(port);
 arrivalDecks.delete(port);
 const deck=prepared?.parked&&JSON.stringify(prepared.plan)===JSON.stringify(plan)?prepared:null;
 const shadows=deck?.shadows||document.createElement('canvas');shadows.className='apron-shadows';backdrop.appendChild(shadows);
 if(renderer?.canvas?.getContext){
  backdrop.appendChild(getHangarRenderer().canvas);
  if(camera.interiorPort){
   prepareGalleryTraffic(camera);
   stageDepartureHull(port,renderer);
  }
 }
 Art.cache(plan.plate);if(plan.horizon)Art.cache(plan.horizon);
 if(port.name==='Stuttgart'&&plan.surface)Art.cache('art/copperfield-works.webp');
 const surfaceLights=plan.horizon==='art/horizon-ember-rest.webp'?emberRestApronLights:chartedVeil19Clouds()&&plan.surface&&port.landingRing?veil19SurfaceLighting(port):null;
 // When resuming directly inside a hangar, bring the exterior into
 // view together. Never put this exposure change over a landing rail.
 const windowSky=!plan.surface&&mode==='station'&&renderer?.skyJob?.path;
 dockVista={plan,camera,port,frame,shadows,surfaceLights,windowSky,elapsed:plan.surface?(p.quayClock||0):0,clock:0,
  layoutKey:deck?.layoutKey,parked:deck?.parked};
 renderPortVista();
}
function drawSurfaceTraffic(r,v){
 const flight=v.camera.atmosphere?.surfaceFlight;
 if(flight)return drawHarborAircraft(r,v,flight);
 if(harborAirRoutes[v.plan.horizon])return;
 const {plan,camera}=v,basis=camera.basis;
 const at=(x,y,z)=>mountToWorld([x,y,z],camera.eye,basis,1);
 // The whole lighter must clear the widest window before the next pass.
 // Keep the same course when switching between a phone and desktop.
 const phase=(plan.trafficPhase+v.elapsed/79)%1;
 const dir=plan.handed,z=plan.shipZ+80;
 const span=2*((z+10)*Math.max(2.1,r.lens[0])+18);
 const x=dir*(phase-.5)*span;
 v.lighterVisible=Math.abs(x)<=(z+10)*r.lens[0]+16;
 if(!v.lighterVisible)return;
 const rise=2*Math.PI*Math.cos(phase*Math.PI);
 const nose=V.unit(V.add(V.mul(basis[0],dir*span),V.mul(basis[1],rise)));
 const right=V.mul(basis[2],-dir);
 const shipBasis=[right,V.cross(nose,right),nose];
 // Planetary docks keep their own clock while the orbital simulation sleeps.
 // Advance the nozzle particles and lamps on the same pass as the hull.
 drawShip(plan.ship,at(x,3+Math.sin(phase*Math.PI)*2,z),2.2,shipBasis,null,.24,r,false,false,v.elapsed);
}
// Clear deck rectangles and floor vanishing heights, measured on the 1672 × 941
// plates. Stay inside the cable runs, planter, rails and pit equipment at the edges.
const hangarDecks={
 cedar:[.395,.796,.825,.972,.563],
 yard:[.30,.80,.76,.95,.65],ore:[.28,.80,.76,.94,.66],grower:[.30,.80,.77,.95,.64],
 trade:[.32,.78,.84,.95,.63],naval:[.18,.75,.82,.94,.62],lab:[.27,.79,.78,.96,.64],
 race:[.20,.80,.75,.96,.68],rock:[.38,.83,.82,.965,.71],surface:[.27,.76,.79,.94,.62]
};
function hangarDeckOnScreen(plan,aspect){
 const [left,back,right,front,horizon]=hangarDecks[plan.frame];
 const imageAspect=1672/941,w=Math.max(1,imageAspect/aspect),h=Math.max(1,aspect/imageAspect);
 const x=u=>.5+(plan.mirror?-1:1)*plan.frameScale*((1-w)*plan.frameX+w*u-.5);
 const y=v=>.5+plan.frameScale*((1-h)*.94+h*v-.5);
 const a=x(left),b=x(right);
 return {left:Math.max(.035,Math.min(a,b)),right:Math.min(.965,Math.max(a,b)),
  back:Math.max(.04,y(back)),front:Math.min(.975,y(front)),horizon:y(horizon)};
}
const gearSockets=new WeakMap();
function parkedGearSockets(mesh){
 if(gearSockets.has(mesh))return gearSockets.get(mesh);
 const {lo,hi}=contactTree(mesh),width=hi[0]-lo[0],length=hi[2]-lo[2],sockets=[];
 for(const [side,along] of [[0,.71],[-1,.31],[1,.31]]){
  let point;
  for(const shift of [0,.065,-.065,.15,-.15]){
   const z=lo[2]+length*(along+shift);
   for(const spread of [.24,.18,.13,.085,.05,0]){
    const start=[(lo[0]+hi[0])*.5+side*width*spread,lo[1]-.2,z];
    const hit=meshContact(mesh,start,[0,1,0]);
    if(hit){point=V.mul(V.add(start,[0,hit.distance,0]),pilotHullScale);break}
   }
   if(point)break;
  }
  if(point)sockets.push(point);
 }
 gearSockets.set(mesh,sockets);return sockets;
}
function boardingSteps(hull,clearance,side){
 if(!hull.boardingSill)return null;
 const [x,y,z]=V.mul(hull.boardingSill,pilotHullScale),height=clearance+y-.45;
 return {mesh:Landmarks.boardingStair(height,side),at:[side*(x+.43),0,z],key:'boarding steps '+height.toFixed(3)+' '+side};
}
function drawBoardingSteps(r,steps,floor,direction,travel=0){
 const origin=mountToWorld(V.add(steps.at,[travel,0,0]),floor,direction,1);
 r.mesh(steps.key,steps.mesh,origin,1,direction);
 // Each contact point has zero speed against the deck. Derive roll from
 // signed travel so loading mid-shot also restores the marks on the tyres.
 const wheels=V.basis(0,0,-travel/.079).map(axis=>mountToWorld(axis,[0,0,0],direction,1));
 for(const centre of steps.mesh.wheelCentres){
  r.mesh('boarding stair wheel stripes',steps.mesh.treadMark,mountToWorld(centre,origin,direction,1),1,wheels);
 }
 return origin;
}
function parkedEnvelope(direction){
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 function include(mesh,origin,k,axes){
  const box=contactTree(mesh);
  for(const x of [box.lo[0],box.hi[0]])for(const y of [box.lo[1],box.hi[1]])for(const z of [box.lo[2],box.hi[2]]){
   const q=mountToWorld([x,y,z],origin,axes,k);
   for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}
  }
 }
 const craft={pos:[0,0,0],direction};
 include(shipMesh(ship().model),craft.pos,pilotHullScale,direction);
 visitPlayerEquipment(craft,{mesh(key,build,pos,k,axes){include(build(),pos,k,axes)}});
 const clearance=Math.max(1.45,.58-lo[1]);
 lo[1]+=clearance;hi[1]+=clearance;
 const steps=boardingSteps(shipMesh(ship().model),clearance,direction[0][2]>0?-1:1);
 if(steps)include(steps.mesh,mountToWorld(steps.at,[0,0,0],direction,1),1,direction);
 return {lo,hi,clearance,steps};
}
function parkedLayout(v,aspect){
 const {plan}=v,pad=hangarDeckOnScreen(plan,aspect);
 const fov=.84,ly=Math.tan(fov/2),lx=ly*aspect;
 const basis=lookAt([0,0,0],[0,(pad.horizon*2-1)*ly,1]).basis;
 const direction=V.basis((plan.mirror?-1:1)*(.82+plan.face*.66),0,0);
 const envelope=parkedEnvelope(direction),{lo,hi}=envelope;
 // Park service equipment outside the fitted ship, inside the surveyed clear deck.
 const serviceSide=plan.mirror?1:-1;
 const type=['mine','refinery','custody'].includes(plan.role)?'bottles':
   ['research','grower','freight'].includes(plan.role)?'samples':'power';
 const finish=plan.berthNumber%4,mesh=Landmarks.apronServiceCart(type,finish),bounds=contactTree(mesh);
 const x=serviceSide<0?lo[0]-.48-bounds.hi[0]:hi[0]+.48-bounds.lo[0];
 const offset=[x,0,lo[2]+(hi[2]-lo[2])*.34];
 const service={type,finish,mesh,offset};
 const left=Math.min(lo[0],x+bounds.lo[0]),right=Math.max(hi[0],x+bounds.hi[0]);
 const back=Math.min(lo[2],offset[2]+bounds.lo[2]),front=Math.max(hi[2],offset[2]+bounds.hi[2]);
 const cx=pad.left+(pad.right-pad.left)*.56,cy=(pad.back+pad.front)*.5;
 const ray=mountToWorld([(2*cx-1)*lx,(1-2*cy)*ly,1],[0,0,0],basis,1);
 // Fit the entire fitted hull and its ground footprint to the marked area.
 // Moving the viewpoint with the pad preserves the plate's vanishing line.
 let depth=16;
 for(let i=0;i<70;i++,depth*=1.06){
  const eye=[0,-ray[1]*depth,0],floor=V.add(eye,V.mul(ray,depth));
  const cam={eye,basis,fov},project=pt=>SpaceRenderer.prototype.project.call({cam,lens:[lx,ly]},pt);
  let fits=true;
  for(const x of [left,right])for(const z of [back,front]){
   const foot=project(V.add(floor,[x,0,z])),top=project(V.add(floor,[x,hi[1],z]));
   if(foot.x<pad.left||foot.x>pad.right||top.x<pad.left||top.x>pad.right||
    foot.y<pad.back||foot.y>pad.front||top.y<.22)fits=false;
  }
  if(fits)return {cam,floor,direction,envelope,pad,service};
 }
 return null;
}
// A triangle soup repeats the same rim and panel vertices many times. Project
// each one once per frame, including when the aircraft rolls over the deck.
const apronCasterCache=new WeakMap();
function apronCaster(mesh){
 let caster=apronCasterCache.get(mesh);
 if(caster)return caster;
 // Index exact positions without allocating a slice and three formatted
 // coordinates for every repeated triangle corner.
 const p=mesh.p,points=[],indices=new Uint32Array(p.length/3),seen=new Map();
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2];
  let row=seen.get(x);
  if(!row)seen.set(x,row=new Map());
  let column=row.get(y);
  if(!column)row.set(y,column=new Map());
  let index=column.get(z);
  if(index===undefined){index=points.length;column.set(z,index);points.push([x,y,z])}
  indices[i/3]=index;
 }
 caster={points,indices,projected:new Float32Array(points.length*2)};
 apronCasterCache.set(mesh,caster);
 return caster;
}
function apronLightAt(v,floor){
 if(!v.surfaceLights)return [v.plan.mirror?8:-8,15,-3];
 // Keep the landing and parked shadows on the same dominant light.
 let strongest=0,light=null;
 for(const ray of v.surfaceLights.sample(floor).rays){
  const strength=V.dot(ray.rgb,[.2126,.7152,.0722])*ray.axis[1];
  if(strength>strongest){strongest=strength;light=ray.axis}
 }
 return light;
}
// Rasterize directly into the small deck receiver. Appending thousands of
// overlapping triangles to one Canvas path can take longer than the flight frame.
function apronShadowTriangle(mask,width,height,xy,a,b,c){
 // A low sun can send the entire silhouette past the camera. The receiver
 // is well in front of the eye, so discard facets crossing the eye plane.
 if(!Number.isFinite(xy[a]+xy[b]+xy[c]))return;
 if(xy[a+1]>xy[b+1])[a,b]=[b,a];
 if(xy[b+1]>xy[c+1])[b,c]=[c,b];
 if(xy[a+1]>xy[b+1])[a,b]=[b,a];
 const ax=xy[a],ay=xy[a+1],bx=xy[b],by=xy[b+1],cx=xy[c],cy=xy[c+1];
 const first=Math.max(0,Math.ceil(ay-.5)),end=Math.min(height,Math.ceil(cy-.5));
 if(first>=end)return;
 const long=(cx-ax)/(cy-ay),upper=by>ay?(bx-ax)/(by-ay):0,lower=cy>by?(cx-bx)/(cy-by):0;
 for(let row=first;row<end;row++){
  const y=row+.5,left=ax+long*(y-ay),right=y<by?ax+upper*(y-ay):bx+lower*(y-by);
  const start=Math.max(0,Math.ceil(Math.min(left,right)-.5));
  const stop=Math.min(width,Math.ceil(Math.max(left,right)-.5));
  for(let x=start;x<stop;x++)mask[(row*width+x)*4+3]=255;
 }
}
function apronShadowBuffer(placement,width,height){
 const prior=placement.shadowBuffer;
 if(prior&&prior.canvas.width===width&&prior.canvas.height===height)return prior;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d'),image=context.createImageData(width,height);
 for(let i=0;i<image.data.length;i+=4){
  image.data[i]=8;image.data[i+1]=12;image.data[i+2]=17;
 }
 return placement.shadowBuffer={canvas,context,image};
}
function drawHangarShadow(canvas,r,placement,sockets,light,motion=null){
 const {floor,direction,envelope,pad,service}=placement,scale=Math.min(1,900/r.canvas.clientWidth);
 const w=Math.max(1,Math.round(r.canvas.clientWidth*scale)),h=Math.max(1,Math.round(r.canvas.clientHeight*scale));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const g=canvas.getContext('2d');
 g.clearRect(0,0,w,h);
 if(!light)return;
 const pos=motion?.body||V.add(floor,[0,envelope.clearance,0]),heading=motion?.heading||direction;
 const lift=Math.max(0,pos[1]-floor[1]-envelope.clearance);
 const softness=smoothStep(clamp(lift/8,0,1)),contact=1-smoothStep(clamp(lift/.55,0,1));
 const cart=V.add(floor,service.offset);
 g.save();g.beginPath();g.rect(pad.left*w,pad.back*h,(pad.right-pad.left)*w,(pad.front-pad.back)*h);g.clip();
 const left=Math.floor(w*pad.left),top=Math.floor(h*pad.back),width=Math.ceil(w*pad.right)-left,height=Math.ceil(h*pad.front)-top;
 const buffer=apronShadowBuffer(placement,width*2,height*2);
 const {image}=buffer,mask=image.data;
 function cast(mesh,origin,size,basis){
  const {points,indices,projected}=apronCaster(mesh);
  // The light projection is linear in local coordinates. Cache the three
  // projected axes and defer division by camera depth until the last step.
  function project(p){
   const drop=(p[1]-floor[1])/light[1];
   const d=V.sub([p[0]-drop*light[0],floor[1],p[2]-drop*light[2]],r.cam.eye);
   const [right,up,forward]=r.cam.basis,depth=V.dot(d,forward);
   // Keep signed depth here. The renderer's screen-space project() clamps
   // negative depths, which would stretch off-camera shadows over the deck.
   return [(w-2*left)*depth+w*V.dot(d,right)/r.lens[0],
    (h-2*top)*depth-h*V.dot(d,up)/r.lens[1],depth];
  }
  const base=project(origin);
  const [x,y,z]=basis.map(axis=>V.sub(project(V.add(origin,V.mul(axis,size))),base));
  for(let i=0;i<points.length;i++){
   const p=points[i],depth=base[2]+p[0]*x[2]+p[1]*y[2]+p[2]*z[2];
   if(depth<=.01){projected[i*2]=NaN;continue}
   projected[i*2]=(base[0]+p[0]*x[0]+p[1]*y[0]+p[2]*z[0])/depth;
   projected[i*2+1]=(base[1]+p[0]*x[1]+p[1]*y[1]+p[2]*z[1])/depth;
  }
  for(let i=0;i<indices.length;i+=3){
   apronShadowTriangle(mask,image.width,image.height,projected,indices[i]*2,indices[i+1]*2,indices[i+2]*2);
  }
 }
 function fill(blur,alpha){
  buffer.context.putImageData(image,0,0);
  g.filter='blur('+blur+'px)';g.globalAlpha=alpha;
  g.drawImage(buffer.canvas,left,top,width,height);
  g.globalAlpha=1;
  for(let i=3;i<mask.length;i+=4)mask[i]=0;
 }
 const penumbra=Math.max(.8,h*.0024);
 cast(service.mesh,cart,1,V.basis());
 if(envelope.steps){
  const at=motion?.stairPos||mountToWorld(envelope.steps.at,floor,direction,1);
  cast(envelope.steps.mesh,at,1,direction);
 }
 fill(penumbra,.38);
 // Once clear of the pad only the cart and the rolling stair remain on it.
 const opacity=1-smoothStep(clamp((lift-7)/9,0,1));
 if(opacity>0){
  cast(shipMesh(ship().model),pos,pilotHullScale,heading);
  visitPlayerEquipment({pos,direction:heading},{mesh(key,build,p,k,axes){cast(build(),p,k,axes)}});
  fill(penumbra+softness*4,opacity*(.38-.2*softness));
 }
 g.filter='none';
 function shadow(point,rx,ry,strength){
  const q=r.project(point);g.save();g.translate(w*q.x,h*q.y);
  g.scale(w*.5*rx/(r.lens[0]*q.z),h*.5*ry/(r.lens[1]*q.z));
  const tone=g.createRadialGradient(0,0,0,0,0,1);tone.addColorStop(0,'rgba(6,8,10,'+strength+')');tone.addColorStop(1,'transparent');
  g.fillStyle=tone;g.fillRect(-1,-1,2,2);g.restore();
 }
 shadow(cart,.84,.27,.56);
 if(contact>0){
  const foot=[pos[0],floor[1],pos[2]];
  shadow(foot,(envelope.hi[0]-envelope.lo[0])*.56,1,.47*contact);
  for(const [x,,z] of sockets)shadow(mountToWorld([x*1.08,0,z*1.035],foot,heading,1),.64,.15,.92*contact);
 }
 g.restore();
}
function apronPowerLead(service,sockets,basis){
 const cart=service.offset,plug=V.add(cart,[.055,.58,-.81]);
 let end,collar,distance=Infinity;
 for(const [x,,z] of sockets)for(const side of [-1,1]){
  const socket=mountToWorld([x*1.08+side*.19,.18,z*1.035],[0,0,0],basis,1);
  const d=dist(plug,socket);if(d<distance){distance=d;end=socket;collar=V.add(end,V.mul(basis[0],side*.095))}
 }
 if(!end)return [];
 // Outside the front axle, the heavy cable drops onto the deck. The slack
 // approaches the nearest gear socket below the hull and its fitted equipment.
 const out=V.add(cart,[-.02,.032,-1.18]),near=V.mix(out,collar,.88);
 near[1]=.032;
 const belly=V.mix(out,near,.48);
 belly[2]-=Math.min(.44,distance*.055);
 return [plug,V.add(cart,[-.04,.47,-1.00]),V.add(cart,[-.08,.17,-1.13]),out,belly,
   near,collar,end];
}
// Pay the cable out from the cart along its measured path. Keep the plug
// short even on a long straight run, and keep the slack down on the deck.
function apronCablePath(path,paid){
 if(!path.length||paid<=0)return [];
 if(paid>=1)return path;
 const lengths=path.slice(1).map((end,i)=>dist(path[i],end));
 const plug=lengths.at(-1),total=lengths.reduce((a,b)=>a+b,0);
 let remaining=paid*(total-plug);
 const points=[path[0]];
 for(let i=0;i<lengths.length-1;i++){
  const axis=V.unit(V.sub(path[i+1],path[i]));
  if(remaining<=lengths[i]){
   const start=V.add(path[i],V.mul(axis,remaining));
   if(remaining>1e-6)points.push(start);
   const end=V.mix(path[i+1],path[i+2],clamp((remaining+plug-lengths[i])/lengths[i+1],0,1));
   // The tip can pivot over the lip of the cart. Extrapolating the last
   // sloping segment would drive the connector through the floor.
   let aim=V.unit(V.sub(end,start));
   const minimum=(.052-start[1])/plug;
   if(aim[1]<minimum){
    const flat=V.unit([aim[0],0,aim[2]]);
    aim=V.mul(flat,Math.sqrt(1-minimum*minimum));aim[1]=minimum;
   }
   points.push(V.add(start,V.mul(aim,plug)));
   break;
  }
  points.push(path[i+1]);remaining-=lengths[i];
 }
 return points;
}
function drawApronLead(r,layout,sockets,paid){
 const {service,direction,floor}=layout;
 if(service.type!=='power'||paid<=0)return;
 const cable=apronCablePath(apronPowerLead(service,sockets,direction),paid);
 for(let i=1;i<cable.length;i++){
  const delta=V.sub(cable[i],cable[i-1]),span=V.len(delta),axis=V.unit(delta),plug=i===cable.length-1;
  const axes=V.basis(Math.atan2(axis[0],axis[2]),Math.asin(axis[1]));
  r.mesh('apron cable '+plug,()=>Landmarks.apronCable(plug),V.add(floor,cable[i-1]),[1,1,span],axes);
 }
}
// Capture the outside-facing lining and the wall behind the ship separately.
// A reflection follows its world ray, including when the frame artwork is mirrored.
// The panoramic map is shared by the parked hull, fittings and software glazing.
function apronReflection(v){
 if(v.reflection)return v.reflection;
 const {plan}=v;
 if(!plan.horizon?.startsWith('art/horizon-'))return null;
 const lining=Art.image(plan.plate),horizon=Art.image(plan.horizon);
 if(!lining||!horizon)return null;
 const w=256,h=128,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const sw=horizon.width*plan.zoom,sh=horizon.height*plan.zoom;
 g.drawImage(horizon,(horizon.width-sw)*plan.pan,(horizon.height-sh)*.54,sw,sh,0,0,w,h);
 function liningLayer(){
  g.save();g.translate(w*.5,h*.5);g.scale((plan.mirror?-1:1)*plan.frameScale,plan.frameScale);
  g.drawImage(lining,-w*.5,-h*.5,w,h);g.restore();
 }
 liningLayer();
 const front=g.getImageData(0,0,w,h).data;
 // The rear wall and ceiling receive indirect light. The exposed view only
 // contributes in the forward hemisphere, where the apron actually opens.
 g.fillStyle='#252b30';g.fillRect(0,0,w,h);liningLayer();
 const back=g.getImageData(0,0,w,h).data,out=g.createImageData(w,h);
 projectApronReflection(front,back,out.data,w,h);
 g.putImageData(out,0,0);
 return v.reflection={canvas,pixels:out.data,w,h};
}
function projectApronReflection(front,back,pixels,w,h){
 for(let y=0;y<h;y++){
  const latitude=Math.PI*(.5-(y+.5)/h),radius=Math.cos(latitude);
  const row=Math.min(h-1,Math.floor((.5-.495*Math.sin(latitude))*h));
  for(let x=0;x<w;x++){
   const angle=2*Math.PI*((x+.5)/w-.5);
   const col=Math.floor((.5+.495*radius*Math.sin(angle))*w);
   const blend=smoothStep(clamp(.5+radius*Math.cos(angle)*2.5,0,1));
   const src=4*(row*w+col),dst=4*(y*w+x);
   for(let k=0;k<3;k++)pixels[dst+k]=back[src+k]+(front[src+k]-back[src+k])*blend;
   pixels[dst+3]=255;
  }
 }
}
// The parked craft has its own WebGL context. Keep the last complete
// frame visible while late plate, relief and hull uploads take turns.
// A resize or refit must still redraw immediately at the new dimensions.
function stageHangarMaterials(r,paths,ready){
 const budget=r.apronUploads={remaining:3};
 try{
  for(let i=0;i<paths.length;i++){
   if(!ready[i]||r.images.has(paths[i]))continue;
   r.tex(paths[i]);
   if(budget.remaining<=0)return false;
  }
  return true;
 }finally{r.apronUploads=null}
}
const bayMaterials=['art/material-hull-surface.webp','art/material-hull.webp',
 'art/deck-engineering.webp','art/hearth-motor-pool-metals.webp'];
async function warmBayMaterials(bay,space){
 if(!bay.gl)return;
 // The common trade bay is also the backdrop at both busy freight
 // galleries. Leave specialized linings for their own approaches.
 const flightMaterials=['art/nebula-filaments.webp','art/material-hull.webp','art/material-hull-surface.webp',
  'art/material-rock.webp','art/material-rock-surface.webp'];
 for(const [r,paths] of [[bay,[...bayMaterials,'art/apron-trade.webp']],[space,flightMaterials]])for(const path of paths){
  if(mode!=='home'||document.hidden)return;
  Art.cache(path);
  try{await Art.images.get(path).decode()}catch{continue}
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(mode!=='home'||document.hidden)return;
  if(!r.images.has(path))r.tex(path);
 }
}
function hangarLayoutKey(width,height,finish){
 return JSON.stringify([width,height,devicePixelRatio,prefs.quality,p.ship,finish,
  p.mounts||[p.gun],p.turretMounts,p.secondary,Math.min(p.missiles,missileRackCapacity()),p.hardware]);
}
// Keep the flight view live while the next deck is prepared. Never
// attach the upcoming canvas to the display or serialize it into a save.
const arrivalDecks=new WeakMap();
// Collect only immutable geometry. Visiting a whole second scene during
// docking would also run effects, animate cargo and disturb the HUD scan.
function galleryAssets(port,plan,space){
 const camera=portApronCamera(port,plan),lens=[camera.maxHorizontalLens,Math.tan(camera.fov/2)];
 const builds=new Map(),miners=[],maps=new Set();
 const mesh=(key,build)=>{if(!space.cache.has(key))builds.set(key,build)};
 for(const e of world){
  if(e===port||e.dead||e.docked||e.mission||distantContactOutside(e,camera,lens))continue;
  if(Number.isInteger(e.walkerRig)&&!e.walkerPlatform){
   miners.push(e);
   if(surveyedOreMoor(e))for(const size of ['medium','large'])
    mesh('ore transfer head '+size,()=>Landmarks.oreTransferHead(size==='large'));
  }else if(e.kind==='gate'&&surveyedBuiltGate(e)){
   for(const part of ['body','rotor','leaf'])mesh('built-jump-gate-'+part,()=>Models.builtGate(part));
   maps.add('art/built-gate-cladding.webp');
  }else if(e.kind==='traffic'&&isFlightVessel(e)&&!e.capital&&Number.isInteger(e.model)){
   const index=e.model,tint=skinFor(e);
   mesh('h'+index+(tint||''),()=>shipMesh(index,tint||undefined));
  }
 }
 for(const path of maps)if(!space.images.has(path))Art.cache(path);
 return {buffers:[...builds],miners,maps};
}
function prepareArrivalDeck(port){
 const r=hangarRenderer;
 if(!r?.gl||!renderer?.gl||port.kind!=='station')return;
 let v=arrivalDecks.get(port);
 if(!v){
  const plan=portVistaPlan(sys(),port,portVistaRecord(port.name)),paths=[plan.plate,...bayMaterials];
  arrivalDecks.set(port,{plan,paths});
  for(const path of paths)Art.cache(path);
  return;
 }
 if(v.complete)return;
 if(!v.layoutKey){
  const {clientWidth:w,clientHeight:h}=renderer.canvas;
  if(!w||!h)return;
  v.layoutKey=hangarLayoutKey(w,h,pilotHullFinish());
  v.parked=parkedLayout(v,w/h);
  v.width=w;v.height=h;
  return;
 }
 if(v.parked&&!v.shadows){
  const {cam,floor}=v.parked,light=apronLightAt(v,floor),ly=Math.tan(cam.fov/2);
  const projection={cam,canvas:{clientWidth:v.width,clientHeight:v.height},
   lens:[ly*v.width/v.height,ly],project:SpaceRenderer.prototype.project};
  v.shadows=document.createElement('canvas');
  drawHangarShadow(v.shadows,projection,v.parked,parkedGearSockets(shipMesh(ship().model)),light);
  v.parked.parkedShadow=JSON.stringify(light);
  return;
 }
 // Use the same fitted craft as the live draw. Submit only geometry to
 // the detached context, leaving the first visible frame for lighting.
 if(v.parked&&r.prepareMesh&&!v.buffers){
  const builds=new Map();
  visitParkedCraft({cache:new Map(),mesh(key,build){
   if(!r.cache.has(key))builds.set(key,build);
  }},v.parked,pilotHullFinish());
  v.buffers=[...builds];
  return;
 }
 if(v.buffers?.length){
  r.prepareMesh(...v.buffers.pop());
  return;
 }
 // One ready texture per frame. Late downloads use the usual repaint path.
 let pending=false;
 for(const path of v.paths)if(!r.images.has(path)){
  if(Art.image(path)){r.tex(path);return}
  pending=true;
 }
 // The window looks back along the approach. Stage one completed hull
 // at a time in the space context, never in the separate parked-ship GL.
 if(renderer.prepareMesh){
  const gallery=v.gallery??=galleryAssets(port,v.plan,renderer);
  while(gallery.buffers.length){
   const [key,build]=gallery.buffers.pop();
   if(!renderer.cache.has(key)){renderer.prepareMesh(key,build);return}
  }
  for(const path of gallery.maps)if(!renderer.images.has(path)){
   if(Art.image(path)){renderer.tex(path);return}
   pending=true;
  }
  for(const e of gallery.miners){
   const key=minerHullKey(e);
   if(renderer.cache.has(key))continue;
   const hull=Landmarks.preparedMiner(e.walkerRig,e.saffronStacked);
   if(hull){renderer.prepareMesh(key,hull);return}
   if(minerBuild)pending=true;
  }
 }
 v.complete=!pending;
}
function visitParkedCraft(r,placement,finish){
 const {floor,direction,envelope,service}=placement,up=V.add(floor,[0,envelope.clearance,0]);
 r.mesh('apron service '+service.type+service.finish,service.mesh,V.add(floor,service.offset),1,V.basis());
 if(envelope.steps)drawBoardingSteps(r,envelope.steps,floor,direction);
 const sockets=parkedGearSockets(shipMesh(ship().model));
 drawApronLead(r,placement,sockets,1);
 const gearKey='landed-'+ship().model+'-'+envelope.clearance.toFixed(3);
 r.mesh(gearKey,()=>Landmarks.parkedUndercarriage(sockets,envelope.clearance),floor,1,direction);
 drawShip(ship().model,up,pilotHullScale,direction,ship().livery||null,0,r,false,false,worldClock,null,finish);
 visitPlayerEquipment({pos:up,direction},r);
 return sockets;
}
function drawHangarInterior(v){
 const r=hangarRenderer;if(!r)return;
 const width=r.canvas.clientWidth,height=r.canvas.clientHeight;if(!width||!height)return;
 // The static foreground can survive a display change while the CSS size
 // stays fixed. Repaint its fittings, shadow and wear together after a refit.
 const finish=pilotHullFinish();
 // Plate and metal textures finish decoding on different frames. Their
 // arrival changes the finish, but never the deck footprint or casters.
 const layoutKey=hangarLayoutKey(width,height,finish);
 const paths=[v.plan.plate,...bayMaterials];
 const ready=paths.map(path=>Art.image(path)!=null);
 const key=layoutKey+JSON.stringify([v.plan.horizon&&Art.image(v.plan.horizon)!=null,...ready]);
 if(v.interiorKey===key)return;
 if(v.interiorKey&&v.layoutKey===layoutKey&&v.parked&&!v.plan.surface&&mode==='station'&&r.gl&&globalThis.performance?.now&&
    !stageHangarMaterials(r,paths,ready))return;
 v.interiorKey=key;
 if(v.layoutKey!==layoutKey){
  v.parked=parkedLayout(v,width/height);
  v.layoutKey=layoutKey;
 }
 const placement=v.parked;
 if(!placement){r.canvas.style.visibility='hidden';v.shadows.width=1;return}
 r.canvas.style.visibility='visible';
 const {cam,floor}=placement;
 cam.closeupDetail=true;
 r.roomPlate=v.plan.plate;r.apronProbe=apronReflection(v);
 const side=v.plan.mirror?-1:1,light=apronLightAt(v,floor);
 r.roomLight=side*(v.plan.surface?2:1);
 r.begin(cam,null,'#778998',prefs.quality,null,light?{pos:V.add(cam.eye,light),directional:true}:null,1,v.surfaceLights);
 const sockets=visitParkedCraft(r,placement,finish);
 const shadowKey=JSON.stringify(light);
 if(placement.parkedShadow!==shadowKey){
  drawHangarShadow(v.shadows,r,placement,sockets,light);
  placement.parkedShadow=shadowKey;
 }
 r.finish();
}
function exposeGallery(v){
 if(!v.windowSky)return;
 // The colour sits behind the transparent opening of the painted frame.
 // The ship, its shadow and the room remain visible. Bound the wait even
 // if a slow or unsupported decoder has to fall back to the image loader.
 const style=v.frame.style;
 if(v.elapsed<.3&&mode==='station'&&!renderer.images.has(v.windowSky)){
  style.backgroundColor='#060d14';return;
 }
 if(style.backgroundColor){
  if(mode==='station')style.transition='background-color 180ms ease-out';
  style.backgroundColor='transparent';
 }
 v.windowSky=null;
}
function renderPortVista(){
 const v=dockVista;if(!v||!renderer)return;
 if(v.canteen){renderWorld(v.camera,true);return}
 // The apron always looks out of the port. The external mooring camera
 // looks back at the hull and belongs to the arrival sequence.
 const surfaceShot=flight.sequence?.surfaceAge!=null;
 const climbing=surfaceShot&&flight.sequence.kind==='launch';
 const stage=surfaceShot&&!climbing?surfacePadStage(v,flight.sequence):null;
 if(v.plan.surface){
  if(v.plan.frame==='surface'&&v.frame){
   const plate=Art.image(v.plan.plate);
   if(plate){
    if(!v.planters){
     v.planters=prepareAtmosphere(plate,apronPlanters,v.port.name+'/planters');
     const layer=v.planters.canvas;layer.style.cssText='width:100%;height:100%;object-fit:cover;display:block;object-position:'+(v.plan.frameX*100)+'% 94%';
     v.frame.appendChild(layer);v.frame.style.backgroundImage='none';
    }
    animatePortHorizon(v.planters,v.elapsed);
   }
  }
  const kind=v.plan.horizon?.replace('art/horizon-','').replace('.webp',''),profile=portAtmospheres[kind];
  if(profile){
   const image=Art.image(v.plan.horizon);
   const copperfield=v.port.name==='Stuttgart',quayKey='art/copperfield-warehouse-quay.webp';
   const quay=copperfield?Art.image(quayKey):null;
   if(image&&(!copperfield||quay||Art.faults.has(quayKey))){
    v.camera.atmosphere??=prepareAtmosphere(image,profile,p.system+'/'+v.port.name,copperfield,quay,
     kind==='industrial'&&p.system==='New Berlin'&&v.port.name==='New Berlin');
    if(kind==='ember-rest')v.camera.atmosphere.bay??=Art.image('art/ember-open-bay.webp');
    if(copperfield)v.camera.atmosphere.works??=Art.image('art/copperfield-works.webp');
   }
  }
  const climb=climbing?surfaceClimbCamera(v,flight.sequence):null;
  const atmosphere=v.camera.atmosphere;
  if(atmosphere){
   const air=harborFlightPose(v.plan,v.elapsed);
   const eye=harborLiftOffset(v.port,climb?.pose);
   const route=harborAirRoutes[v.plan.horizon];
   const lift=climb&&route?{eye,route}:null;
   atmosphere.skyline=harborLiftSkyline(v.camera,lift);
   atmosphere.surfaceFlight=air;
   if(air&&climb){
    const offset=harborParallax(lift,air.pos[2]),local=V.sub(air.pos,offset);
    if(local[2]<10||local[1]<-local[2]*.7-15)atmosphere.surfaceFlight=null;
    else{
     air.range=dist(air.pos,[eye[0],eye[1]+route.eye,eye[2]]);
     if(atmosphere.skyline)air.fromSeat=V.sub(air.pos,eye);
     Object.assign(air,{pos:local,elevation:offset[1]});
    }
   }
   if(route&&atmosphere.water&&atmosphere.boat&&hasCopperfieldLanding(v.port)){
    // The hull, its emitted wake and the channel markers all observe the
    // same camera. None of this changes the quay clock or the vessel route.
    atmosphere.water.lift=atmosphere.boat.lift=lift;
    atmosphere.piers??=harborPierModels(route.profile);
    atmosphere.pierViews=atmosphere.piers.map(pier=>harborPierView(pier,route,lift,v.elapsed)).filter(Boolean);
   }
  }
  if(climbing)renderer.projectorContacts=null;
  else if(surfaceShot&&v.port.name==='Leeds'){
   const u=clamp(flight.sequence.surfaceAge/greyhavenQuayCut,0,1);
   v.camera.surfacePan=v.plan.pan-.29*(1-u);
   v.camera.surfaceZoom=v.plan.zoom*(.86+.14*u);
   document.getElementById('game').style.setProperty('--landing-crop','1');
  }else if(surfaceShot&&v.port.name==='Baden-Baden'){
   const t=flight.sequence.surfaceAge,tracking=t>=2.75&&t<12.812;
   const u=tracking?smoothStep(emberProgress(t,2.655,14.281)):0;
   v.camera.surfacePan=clamp(v.plan.pan+(tracking?-.24+.24*u:t<2.75?.18:0),0,1);
   v.camera.surfaceZoom=Math.min(1,v.plan.zoom*(tracking?.91+.09*u:1));
   document.getElementById('game').style.setProperty('--landing-crop','1');
  }else if(flight.sequence?.surfaceAge!=null){
   const age=flight.sequence.surfaceAge,wide=age<copperfieldLandingCut;
   const track=smoothStep(clamp((age-2.062)/3.937,0,1)),lower=smoothStep(clamp((age-6.343)/4.059,0,1));
   v.camera.surfacePan=wide?clamp(v.plan.pan-.28+.22*track,0,1):v.plan.pan;
   v.camera.surfaceZoom=wide?v.plan.zoom*(.83+.10*track):v.plan.zoom;
   // Move the frame and its live contents together during the lower camera's pan.
   document.getElementById('game').style.setProperty('--landing-crop',wide?'1':String(1+.09*(1-lower)));
  }
  renderer.fog=null;renderer.spaceDust=null;
  renderer.begin(v.camera,v.plan.horizon,sys().color||'#8196a1',prefs.quality,null,null,1,v.surfaceLights,v.elapsed);
  if(climb)drawBerthLights(renderer,v,climb);
  const clip=drawSurfaceTraffic(renderer,v);renderer.finish();
  if(clip)clip.restore();
  if(climbing)return drawSurfaceClimb(v,flight.sequence,climb);
 }else if(v.interiorKey&&v.parked&&renderer.gl&&mode==='station'&&!surfaceShot&&globalThis.performance?.now){
  // The two WebGL contexts share the same frame. A static repaint of
  // the parked hull can wait while the moving scene uploads its maps.
  const uploads=renderer.apronUploads={remaining:3};
  try{renderWorld(v.camera,true)}finally{renderer.apronUploads=null}
  if(uploads.remaining<=0){exposeGallery(v);return}
 }else renderWorld(v.camera,true);
 exposeGallery(v);
 if(surfaceShot)drawCopperfieldLanding(v,stage);else drawHangarInterior(v);
}
function apronTrafficMoving(v,e){
 if(!isFlightVessel(e))return false;
 if(e.npcPort?.port===v.port.id)return true;
 const {eye,basis,fov,maxHorizontalLens}=v.camera;
 const delta=V.sub(e.pos,eye),r=e.r||0;
 if(V.len(delta)<Math.max(1200,r*32))return true;
 // A ship at cruise can cross a whole hull length between 24 Hz draws
 // even beyond the near field. Check projected travel, including motion
 // toward the viewer off the optical axis. Leave an empty sky at idle.
 if(!e.vel)return false;
 const z=V.dot(delta,basis[2]);
 // Even a small escort beyond 600 radii can traverse several pixels
 // between idle draws. Test angular travel all the way to the horizon.
 if(z<=0)return false;
 const x=V.dot(delta,basis[0]),y=V.dot(delta,basis[1]),lens=Math.tan(fov/2);
 if(Math.abs(x)>z*maxHorizontalLens+2*r||Math.abs(y)>z*lens+2*r)return false;
 const radial=V.dot(e.vel,basis[2])/z;
 const dx=V.dot(e.vel,basis[0])-x*radial,dy=V.dot(e.vel,basis[1])-y*radial;
 // More than half a pixel per idle draw, including the expanding
 // silhouette of an oncoming hull. Keep native 4K windows smooth too.
 const limit=12*lens*Math.max(1,z-r)/(Math.max(1080,renderer?.canvas?.height||0)/2);
 if(Math.hypot(dx,dy)+Math.abs(radial)*r>limit)return true;
 // A tug can turn almost in place. Estimate how far the ends swept
 // even when its velocity is zero. Only sample slow, visible ships.
 const poses=v.slowTraffic??=new WeakMap(),old=poses.get(e),now=v.elapsed;
 const yaw=e.yaw||0,pitch=e.pitch||0,roll=e.roll||0;
 if(!old){
  poses.set(e,{now,yaw,pitch,roll});
  return false;
 }
 const dt=now-old.now;
 if(!(dt>0))return false;
 const sweep=r*Math.hypot(normAngle(yaw-old.yaw),pitch-old.pitch,normAngle(roll-old.roll));
 old.now=now;old.yaw=yaw;old.pitch=pitch;old.roll=roll;
 return sweep>limit*dt;
}
function updatePortVista(dt,advanceTraffic){
 if(!dockVista)return;
 if(advanceTraffic&&!dockVista.plan.surface){
  ageAsterDispatches(dt);
  worldClock+=dt;
  for(const npc of world){
   if(npc.kind!=='traffic'||npc.mission||npc.structure||npc.dead||updateNpcPort(npc,dt)||updateNpcLane(npc,dt))continue;
   if(npc.asterTrade)flyAsterTrade(npc,dt);else if(npc.saffronPatrol)flySaffronPatrol(npc,dt);else if(npc.claimTrain||npc.claimEscort)advanceParkedClaim(npc,dt);else if(npc.walkerPacket)flyWalkerPacket(npc,dt);else if(npc.shelfRole)sailShelfPilot(npc,dt);else updateNpcRoute(npc,dt);
  }
  ageNpcCruiseDisruptions(dt);
 }
 if(dockVista.port.saffronTerminal)p.walkerGasTime=(p.walkerGasTime||0)+dt;
 dockVista.elapsed+=dt;dockVista.clock+=dt;
 if(dockVista.plan.surface)p.quayClock=dockVista.elapsed;
 // At 8 Hz a transport covered over six metres between consecutive
 // views of the same door. Present nearby flight on every display frame.
 const active=dockVista.plan.surface?
  dockVista.lighterVisible||dockVista.camera.atmosphere?.continuousTraffic||
   dockVista.camera.atmosphere?.surfaceFlight:
  world.some(e=>apronTrafficMoving(dockVista,e));
 if(active){
  dockVista.clock=0;renderPortVista();return;
 }
 const interval=dockVista.camera.atmosphere?.water||dockVista.camera.atmosphere?.boat?1/24:dockVista.plan.surface?1/12:1/24;
 if(dockVista.clock+1e-9>=interval){dockVista.clock=Math.max(0,dockVista.clock-interval)%interval;renderPortVista()}
}

// The window in the Willow Landing painting spans (881,87) to (1553,405).
// The window and the brass frame share one cover scale at every aspect ratio.
function atWillowSaloon(tab){
 return tab==='bar'&&p?.system==='Kyushu'&&p.port==='Tsushima Depot';
}
function openWillowSaloon(){
 const room=document.createElement('div');
 room.className='willow-saloon';room.style.backgroundImage='url("'+Art.url('art/willow-saloon.webp')+'")';
 room.setAttribute('aria-hidden','true');
 backdrop.appendChild(room);
 if(!renderer?.canvas?.getContext||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const traffic=world.filter(e=>e.kind==='traffic'&&!e.dead&&!e.driveOut&&Number.isInteger(e.model)&&e.scale>0).sort((a,b)=>b.r-a.r);
 if(!traffic.length)return;
 const pane=document.createElement('div');pane.className='willow-pane';room.appendChild(pane);
 const r=getHangarRenderer();
 r.roomPlate=null;r.apronProbe=null;r.roomLight=0;
 pane.appendChild(r.canvas);
 portMotion={el:pane,drawRoom:drawWillowTraffic,traffic,cam:{eye:[0,0,0],basis:V.basis(),fov:.4}};
 drawWillowTraffic(portMotion);
}
function willowFlight(t){
 // An outbound freighter drifts away from the window. Returning ships
 // pass higher and farther out. Reverse direction only outside the gasket.
 const pass=Math.floor(t/24),age=t-pass*24;
 // The far return crosses an increasingly wide slice of space. Continue
 // past the centre's exit until the long stern and its drive clear too.
 if(age>=18)return null;
 const dir=pass%2?-1:1,u=(age-.75)/14;
 const velocity=[dir*340,dir*18,134];
 const pos=[0,dir===1?-8:12,dir===1?191:239].map((v,i)=>v+(u-.5)*velocity[i]);
 return {pass,pos,basis:V.basis(Math.atan2(velocity[0],velocity[2]),Math.asin(velocity[1]/V.len(velocity)))};
}
function drawWillowTraffic(c){
 const r=hangarRenderer;
 // Keep the clock through a rumor, a round, or opening Neri’s letter.
 const t=gameClock+3,craft=willowFlight(t);
 if(!craft){r.canvas.style.visibility='hidden';return}
 // Sampling at 45 Hz on a 60 Hz display alternated single and double
 // steps. Draw each moving pose once, then idle between passes.
 const pilot=c.traffic[craft.pass%c.traffic.length];
 r.canvas.style.visibility='visible';
 // Light the upper plates from the sunlit limb. Two short clearance
 // flashes on the actual hull fittings separate the ship from the stars.
 const beat=t%3.2,flashing=beat<.105||beat>.28&&beat<.38;
 r.begin(c.cam,null,'#6da1ca',prefs.quality,null,{pos:[146,80,134],directional:true});
 drawShip(pilot.model,craft.pos,pilot.scale,craft.basis,skinFor(pilot),.42,r,false,flashing,t,null,npcHullFinish(pilot));
 r.finish();
}
