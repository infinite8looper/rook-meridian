'use strict';

const contactBands=['Important','Ships','Solars','Loot','All'];
let contactBand='All',statusProjection='Oblique';
function inspectionReceiver(){return surveyedRedMesa()&&step()?.bondedManifest&&p.mission.customs?.phase==='inspect'}
function receiverBands(){return convoyWatch()?['Convoy',...contactBands]:inspectionReceiver()?['Watch',...contactBands]:contactBands}
function frostlineTargeting(){
 const m=p?.mission,s=m?.expeditionState;
 if(m?.index!==10||m.system!==p.system)return null;
 if(s?.leg==='rescuePrison'&&chartedPrison())return s.prisonArrival;
 if(s?.leg==='rescueEscape'&&chartedPrison())return s.prisonEscape;
 if(s?.leg==='rescueHome')return s.prisonReturn;
 return s?.leg==='rescueFence'&&chartedFrostline()?s.vigilArray:null;
}
function frostlineFocusKey(e){
 if(!e)return null;
 if(e.expeditionRole)return 'ship:'+e.expeditionRole;
 if(e.expeditionMark)return 'fix:'+e.expeditionMark;
 if(e.kind==='lane')return 'lane:'+escortLaneKey(e);
 if(['station','planet','gate','hole'].includes(e.kind))return locationKey(e);
 return null;
}
function frostlineShipMarked(e){
 if(!e.expeditionRole||e.dead||e.docked)return false;
 const r=frostlineTargeting();if(!r)return false;
 if(r===p.mission.expeditionState.prisonArrival)return ['kade','ward','strider'].includes(e.expeditionRole);
 if(r===p.mission.expeditionState.prisonReturn){
  return ['kade','ward'].includes(e.expeditionRole)||!!e.recoveryCapital&&r.mouthAt!=null;
 }
 if(r===p.mission.expeditionState.prisonEscape){
  return ['kade','ward','strider','tender'].includes(e.expeditionRole)||!!e.prisonBlockship&&r.blockedAt!=null;
 }
 switch(e.expeditionRole){
  case 'kade':case 'ward':return true;
  case 'strider':case 'tender':return r.convoyAt!=null||r.heard.includes('fence');
  default:return !!e.gateOriginal&&r.gateWatch&&(r.contactAt!=null||p.mission.expeditionState.phase==='prototypes');
 }
}
function wayfarerMarked(e){
 const role=e.outlawRole||e.lanternGuide;
 if((!role&&!e.lanternMine)||e.dead||e.docked||p.system!=='Magellan')return false;
 const s=p.mission?.outlaw;if(!s)return false;
 if(s.raid){
  if(e.lanternMine)return s.age<14&&(p.mission.lanternDeparture?.markedBase??p.mission.lanternDeparture?.branch!=='outside');
  if(role==='inbound')return s.age<2;
  if(role==='kade')return s.age>=14&&!s.open;
  return !!e.outlawFoe&&s.raid.heard.includes('artifact');
 }
 const u=s.ice;if(!u)return false;
 if(e.lanternMine)return u.signalAt!=null;
 if(role==='kade')return !!u.muster;
 if(role==='cutter0')return u.signalAt==null&&u.heard.includes('join');
 return !!e.outlawFoe&&u.heard.includes('answerWrit');
}
function missionMarked(e){return innerSupplyMarked(e)||frostlineShipMarked(e)||plasmaFeedMarked(e)||paleBattleMarked(e)||wayfarerMarked(e)}
function contactObjective(e){return e.id===objectiveId||missionMarked(e)}
function contactDesignation(e){
 if(frostlineShipMarked(e)||paleBattleMarked(e)||wayfarerMarked(e))return e.id===objectiveId?' · marked · objective':' · marked';
 return contactObjective(e)?' · objective':'';
}
function bandContacts(band){
 if(band==='Convoy')return world.filter(e=>convoySlot(e)>=0&&sensorVisible(e)).sort((a,b)=>convoySlot(a)-convoySlot(b));
 const selected=target()?.id,leader=transit?.formation||(flight.autoMode==='formation'?flight.auto:null);
 return world.filter(e=>{
  if(!sensorVisible(e))return false;
  if(band==='Watch')return !!e.watchRole&&!e.watchRaider&&e.watchArrival==null;
  if(band==='Formation')return e.id===leader||(simTime-e.slotTime<.6&&(e.slotLeader==='pilot'||leader!=null&&e.slotLeader===leader));
  if(band==='Important')return e.id===selected||contactObjective(e)||e.mission||isHostile(e)||e.kind==='waypoint';
  if(band==='Ships')return isFlightVessel(e)||e.carrier;
  if(band==='Solars')return ['installation','station','planet','gate','hole','lane'].includes(contactKind(e));
  if(band==='Loot')return e.kind==='salvage'||e.kind==='wreck'&&!e.salvaged;
  return true;
 }).sort((a,b)=>Number(missionMarked(b))-Number(missionMarked(a))||Number(!!b.mission)-Number(!!a.mission)||dist(contactFix(a),flight.pos)-dist(contactFix(b),flight.pos));
}
function selectContact(id){
 const e=getE(+id);if(!e||!sensorVisible(e))return;
 navChoice=e.id;
 const box=$('.contact-summary');if(!box)return;
 box.innerHTML=contactSummary(e);
 for(const row of ui.querySelectorAll('.contact-returns button'))row.setAttribute('aria-pressed',String(row.dataset.action==='contact:'+id));
}
// Only ordinary commodity canisters have a market price. Sealed mission
// freight, equipment, repair supplies and wrecks have their own recovery rules.
function looseFreight(e){
 return ordinarySalvage(e)&&!e.repairSupply&&!Number.isInteger(e.equipmentIndex)&&e.good&&
  (e.amount??1)>0&&U.goods.find(g=>g.name===e.good);
}
function freightPullBlock(e){
 if(e.dallasTow)return 'Under tow by another ship';
 if(demandHasParcel(e))return 'Locked to '+flight.inspector.name;
 if(e.tractor)return e.tractor.haul==null?'Acquiring':'Reeling in';
 if(transit||warp||flight.sequence)return 'Tractor offline during transit';
 if(!tractorRoom(e))return 'Cargo hold full';
 if(!inTractorRange(e))return 'Approach within '+displayDistance(tractorReach)+' of the tractor';
 return '';
}
function freightReadout(e,good){
 if(!good)return '';
 const count=e.amount??1,fit=Math.min(count,Math.max(0,holdSize()-load())),block=freightPullBlock(e);
 // Look up prices only on the paused detail pages, never in the flight loop.
 let bid=null;
 for(const row of surveyedBids(good)){
  if(row.system!==p.system||bid&&bid.price>=row.price)continue;
  const port=laneRoutePort(row.port);
  if(isChartPort(port)&&chartContactVisible(port)&&dockingAllowed(port))bid=row;
 }
 const quote=bid?'Best open local bid · '+esc(DisplayNames.text(bid.port))+' · '+num(bid.price)+' cr each'+
  (fit?' · '+num(fit*bid.price)+' cr for '+fit+' before losses':''):'No confirmed local buyer';
 const capacity=!fit?'No room in hold':fit<count?'Room for '+fit+' · '+(count-fit)+' left adrift':'Room for the full lot';
 return '<section class="status-manifest freight-return"><h3>'+count+' × '+esc(good.name)+'</h3><p>'+capacity+'</p>'+
  (block?'<p class="pull-block">'+esc(block)+'</p>':button('Tractor '+fit+(fit===1?' unit':' units'),'contactpull:'+e.id,'act primary'))+
  '<p>'+quote+'</p>'+perishableInfo(good.name,e.cargoAge)+'</section>';
}
function pullContact(id){
 if(mode!=='menu'||!['contacts','targetstatus'].includes(page)||navChoice!==+id)return;
 const e=getE(+id);
 if(!sensorVisible(e)||!looseFreight(e)||freightPullBlock(e))return;
 stack.length=0;flight.consolePage=null;enterFlight(true,true);
 focusId=e.id;collect(true);
}
function contactSummary(e){
 const faction=e.scanReport?.faction||e.faction||((e.kind==='station'||e.kind==='planet')&&e.owner);
 const affiliation=faction?'<p>'+esc(faction)+' · '+contactDisposition(e)+'</p>':'';
 return '<span class="eyebrow">'+esc(contactClass(e))+'</span><h2>'+esc(e.name)+'</h2><p>'+displayDistance(dist(contactFix(e),flight.pos))+' from your ship.</p>'+affiliation+registryContact(e)+exchangeNotice(e)+freightReadout(e,looseFreight(e))+
 button('Target status','status:'+e.id,'act primary')+button('Go to contact','goto:'+e.id,'smallBtn')+
 (e.destination||guildMoor(e)||['lane','station'].includes(e.kind)||e.kind==='planet'&&hasFixedBerth(e)?button(e.destination?'Use passage':guildMoor(e)?'Request freight mooring':'Dock','contactdock:'+e.id,'smallBtn',null,guildMoor(e)&&!dockingAllowed(e)):'')+
 (!isWalkerRig(e)&&!e.shelfBattery&&!e.companyPlatform&&['traffic','escort'].includes(e.kind)?button('Join formation','contactwing:'+e.id,'smallBtn'):'')+button('Target only','lock:'+e.id,'smallBtn')+scanReportBody(e);
}
function contactsPage(){
 const list=bandContacts(contactBand),e=list.find(q=>q.id===navChoice)||list[0];if(e)navChoice=e.id;
 const tabs=contactBands.map(name=>'<button type="button" data-action="contactband:'+name+'" aria-pressed="'+(name===contactBand)+'">'+name+'</button>').join('');
 const rows=list.map(c=>'<button class="listitem" data-disposition="'+contactDisposition(c).toLowerCase()+'" aria-pressed="'+(c===e)+'" data-action="contact:'+c.id+'">'+esc(c.name)+' <span class="small">'+esc(contactClass(c))+' · '+displayDistance(dist(contactFix(c),flight.pos))+contactDesignation(c)+'</span></button>').join('');
 shell('Neural net / '+p.system,'Contacts','<div class="split contact-browser"><div><h2>Sensor returns</h2><nav class="contact-bands" aria-label="Contact filters">'+tabs+'</nav><div class="listbox contact-returns">'+(rows||'<p>No matching returns.</p>')+'</div></div><article class="card contact-summary">'+(e?contactSummary(e):'')+'</article></div>');
}
function openTargetStatus(id){
 const e=getE(+id);if(!e||!sensorVisible(e))return;
 navChoice=e.id;openPage('targetstatus');
}
function fittingSignal(e){
 if(!sensorVisible(e))return false;
 const distance=dist(flight.pos,contactFix(e))-(e.ringBattery?.bound||e.r||0);
 return distance<=Math.min(shipContactRange,environment.sensorRange);
}
function targetFittingRows(e){
 if(!e)return [];
 if(e.kind==='wreck'){
  if(!fittingSignal(e)||!locationKnown(e))return [];
  return wreckSelectableFittings(e);
 }
 if(!hasTargetableFittings(e)&&!cedarGunLayout(e))return [];
 if(!e.scanReport&&!fittingSignal(e))return [];
 const guns=npcWeaponMounts(e,true),launchers=npcLauncherMounts(e,true);
 const shield=npcShieldMount(e);
 return [...guns,...launchers,...npcDispenserMounts(e),...(shield?[shield]:[])].map(m=>{
  const name=(m.spec||(m.launcher?U.secondaries:U.guns)[m.index]).name;
  const strength=npcFittingConditionScale(m),hp=e.fittingHealth?.[m.key]??strength;
  return {...m,name,integrity:ceilCaseReading(100*hp/strength)};
 });
}
const trackedFittingLabels=new WeakMap();
function targetFittingLabel(e=target()){
 if(!e?.trackedGun)return '';
 const cached=trackedFittingLabels.get(e);
 if(cached?.key===e.trackedGun)return cached.label;
 const row=targetFittingRows(e).find(m=>m.key===e.trackedGun);
 if(row)trackedFittingLabels.set(e,{key:row.key,label:row.label});
 return row?.label||'';
}
function schematicMounts(e){
 const rows=targetFittingRows(e);
 const guns=rows.filter(m=>!m.launcher&&!m.dispenser&&m.key!=='shield');
 return rows.map((m,i)=>{
  const anchor=e.kind==='wreck'?wreckFittingPosition(e,m):m.key==='shield'?npcShieldFrame(e,m).center:m.dispenser?npcDispenserFrame(e,m.key,m.spec).center:m.launcher?npcLauncherRack(e,m.key).pos:npcMountPose(e,m,guns).anchor;
  return {...m,number:i+1,anchor};
 });
}
function selectTargetFitting(e,mount){
 focusId=e.id;e.trackedGun=mount.key;
 trackedFittingLabels.set(e,{key:mount.key,label:mount.label});
 notify('Tracking '+mount.label+' · '+mount.name);
}
function cycleTargetFitting(direction,e=target()){
 if(!sensorVisible(e))return false;
 const rows=targetFittingRows(e).filter(m=>m.integrity!==0);
 if(!rows.length){notify('No fittings resolved');return false}
 const at=rows.findIndex(m=>m.key===e.trackedGun);
 const next=at<0?(direction<0?rows.length-1:0):(at+rows.length+(direction<0?-1:1))%rows.length;
 selectTargetFitting(e,rows[next]);
 return true;
}
function savedFittingSight(){
 const e=target();
 if(p.port||!e?.trackedGun||!['flight','menu'].includes(mode)||warp||transit||flight.sequence)return {};
 return {fittingSight:{contact:chartHelmContact(e),key:e.trackedGun}};
}
function restoreFittingSight(sight){
 if(!sight||typeof sight.key!=='string')return;
 const e=chartHelmEntity(sight.contact);
 if(!e||dist(e.pos,sight.contact.pos)>2||!sensorVisible(e))return;
 const row=targetFittingRows(e).find(m=>m.key===sight.key&&m.integrity!==0);
 if(row){focusId=e.id;e.trackedGun=row.key;trackedFittingLabels.set(e,{key:row.key,label:row.label})}
}
function targetFittingControls(inFlight){
 const prev=inFlight?'flightcmd:prevfitting':'statuscycle:prev',next=inFlight?'flightcmd:nextfitting':'statuscycle:next';
 return '<div class="fitting-selector" role="group" aria-label="Target fitting">'+
  button('‹',prev,'smallBtn','Previous target fitting')+'<span class="fitting-name">Hull</span>'+
  button('›',next,'smallBtn','Next target fitting')+'</div>';
}
function refreshFittingControls(host,e,mounts){
 const group=host.querySelector('.fitting-selector');if(!group)return;
 group.hidden=!mounts.some(m=>m.integrity!==0);
 group.querySelector('.fitting-name').textContent=targetFittingLabel(e)||'Hull';
}
function statusFrame(compact=false){
 return '<div class="status-plot'+(compact?' compact':'')+'"><canvas width="'+(compact?288:820)+'" height="'+(compact?144:410)+'" aria-label="Contact schematic"></canvas><div class="status-pins"></div></div>';
}
function targetStatusPage(){
 const e=getE(navChoice);if(!e||!sensorVisible(e)){shell('Target status','Signal lost','<p>This contact has dropped off sensors.</p>');return}
 const mounts=schematicMounts(e);
 const headings=['Oblique','Plan','Profile'].map(name=>'<button data-action="statusview:'+name+'" aria-pressed="'+(name===statusProjection)+'">'+name+'</button>').join('');
 const parts=mounts.map(m=>'<button class="status-part" data-action="trackgun:'+e.id+':'+m.key+'" '+(m.integrity===0?'disabled':'')+'><span>'+m.number+'</span><b>'+esc(m.label)+'</b><small>'+esc(m.name)+'</small><strong>'+(m.integrity==null?'Mounted':m.integrity?m.integrity+'%':'Lost')+'</strong></button>').join('');
 const report=e.scanReport;
 const readings=[['Range',displayDistance(dist(pilotSightFix(e),flight.pos))],['Contact',contactDisposition(e)]];
 const affiliation=report?.faction||(e.kind==='station'||e.kind==='planet'?e.owner:null);
 if(affiliation)readings.push(['Faction',affiliation]);
 if(report&&e.maxHealth!=null)readings.push(['Hull',Math.ceil(e.health)+' / '+Math.ceil(e.maxHealth)]);
 if(report)readings.push(['Shield',Math.ceil(e.shield||0)+' · '+report.shieldType]);
 if(e.destination)readings.push(['Destination',DisplayNames.text(e.destination)]);
 const readout=readings.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('');
 const freight=looseFreight(e);
 const controls=button(freight?'Target canister':'Target hull','lock:'+e.id,'smallBtn')+(hasShipManifest(e)?button(report?'Refresh scan':'Scan cargo / equipment','contactscan:'+e.id,'smallBtn','Scan selected contact within '+displayDistance(cargoScannerRange),!canScanShip(e)):'');
 const installation=e.companyPlatform||armedDockSolar(e)||e.shelfBerth||e.shelfBattery||isGasRefinery(e)||e.rift5Docks||e.cityGun!=null;
 const details=report&&installation?'<section class="status-manifest"><h3>Gun emplacements</h3>'+report.weapons.map(m=>'<p>'+esc(m.label+' · '+m.name+' · '+m.range+' m')+'</p>').join('')+'</section>':report?'<section class="status-manifest"><h3>Cargo manifest</h3><p>'+esc(cargoReading(e))+'</p>'+[[report.beforeTransfer?'Previous hold':'Trade hold',holdReading(report)],['Magazines',report.magazines],['Permit',report.borderPermit],['Drive registration',report.driveSerial],['Customs seal',report.bond]].filter(([,value])=>value).map(([label,value])=>'<p>'+label+' · '+esc(value)+'</p>').join('')+'</section>':'';
 shell('Target status / '+p.system,e.name,'<div class="status-layout"><section class="status-instrument"><header><span>'+esc(report?.ship||contactClass(e))+'</span><nav class="contact-bands" aria-label="Schematic projection">'+headings+'</nav></header>'+statusFrame()+targetFittingControls(false)+'<dl class="status-readings">'+readout+'</dl></section><aside class="status-equipment"><h2>'+(mounts.length?'Track fitting':'Contact information')+'</h2>'+parts+(!report&&hasShipManifest(e)?'<p>Scan within '+displayDistance(cargoScannerRange)+' to read the cargo and equipment manifest.</p>':'')+details+freightReadout(e,freight)+'<div class="actions">'+controls+'</div></aside></div>');
 refreshFittingControls(ui,e,mounts);
 const host=ui.querySelector('.status-plot');if(host)paintTargetStatus(host,e,statusProjection,mounts);
}

// Use the flight renderer’s mesh submissions, including articulated fittings,
// but project them into a fixed reference frame aligned with the target hull.
function statusGeometry(e,projection,fittings=null){
 const axes=e===flight?flight.direction:e.ringBattery?.basis||V.basis(e.yaw,e.pitch,e.roll),center=e.ringBattery?.origin||e.pos;
 const view=Array.isArray(projection)?projection:projection==='Plan'?[[1,0,0],[0,0,1],[0,-1,0]]:projection==='Profile'?[[0,0,1],[0,1,0],[-1,0,0]]:lookAt([.96,1.22,-1.38],[0,0,0]).basis;
 const camera={eye:V.add(center,[1,2,-3]),basis:view};
 const project=point=>{
  const rel=V.sub(point,center),local=axes.map(axis=>V.dot(axis,rel));
  return view.map(axis=>V.dot(axis,local));
 };
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,field=false;
 const faces=[];
 let fitting;
 const collector={fitting(label,mount){fitting={label,mount}},cam:camera,cache:new Map(),sphere:renderer.sphere,glow(){},beam(){},field(){field=true},
  mesh(key,build,at,size=1,basis=V.basis()){
   const mesh=renderer.cache.get(key)?.m||(typeof build==='function'?build():build);if(!mesh?.p?.length)return;
   if(fitting&&fittings){fittings.push({...fitting,anchor:at});fitting=null}
   const origin=project(at),vectors=(basis||V.basis()).map(axis=>view.map(v=>size*V.dot(v,axes.map(a=>V.dot(a,axis)))));
   const points=mesh.p;
   for(let j=0;j<points.length;j+=9){
    const tri=[];
    for(let k=j;k<j+9;k+=3){
     const pt=origin.map((value,i)=>value+points[k]*vectors[0][i]+points[k+1]*vectors[1][i]+points[k+2]*vectors[2][i]);
     minX=Math.min(minX,pt[0]);maxX=Math.max(maxX,pt[0]);minY=Math.min(minY,pt[1]);maxY=Math.max(maxY,pt[1]);tri.push(pt);
    }
    const normal=V.unit(V.cross(V.sub(tri[1],tri[0]),V.sub(tri[2],tri[0])));
    const light=.25+.66*Math.abs(V.dot(normal,[-.34,.56,-.75]));
    faces.push({tri,depth:(tri[0][2]+tri[1][2]+tri[2][2])/3,light});
   }
  }};
 if(e===flight){
  const hull=ship();
  collector.mesh('pilot-hull',()=>shipMesh(hull.model,hull.livery),flight.pos,pilotHullScale,flight.direction);
  visitPlayerEquipment(flight,collector);
 }else if(e.ringBattery)renderPlanetRing(e,berthFrame(e),collector,worldClock);
 else drawContact(e,collector,camera,worldClock);
 faces.sort((a,b)=>b.depth-a.depth);
 return {faces,project,minX,maxX,minY,maxY,field};
}
function paintTargetStatus(host,e,projection,mounts){
 const canvas=host.querySelector('canvas'),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 bindSchematicPlot(host,e,projection);
 const frame=statusGeometry(e,host.rotation||projection),compact=host.classList.contains('compact');
 g.clearRect(0,0,w,h);const pins=host.querySelector('.status-pins');pins.innerHTML='';
 if(!frame.faces.length){
  g.strokeStyle='#80cec2';g.lineWidth=2;
  for(const r of [h*.10,h*.19]){g.beginPath();g.arc(w/2,h*.43,r,0,Math.PI*2);g.stroke()}
  g.fillStyle='#abdbce';g.font='14px monospace';g.textAlign='center';g.fillText(frame.field?'Passage field':'Signal position',w/2,h*.78);return;
 }
 const scale=Math.min(.67*w/Math.max(.001,frame.maxX-frame.minX),.83*h/Math.max(.001,frame.maxY-frame.minY));
 const x=v=>w/2+(v-(frame.minX+frame.maxX)/2)*scale,y=v=>h/2-(v-(frame.minY+frame.maxY)/2)*scale;
 g.lineWidth=compact?.35:.58;
 for(const {tri,light} of frame.faces){
  const shade=Math.round(light*100);
  g.fillStyle='rgb('+Math.round(shade*.70)+','+(shade+36)+','+(shade+37)+')';g.strokeStyle='rgba(140,219,201,.32)';
  g.beginPath();g.moveTo(x(tri[0][0]),y(tri[0][1]));g.lineTo(x(tri[1][0]),y(tri[1][1]));g.lineTo(x(tri[2][0]),y(tri[2][1]));g.closePath();g.fill();g.stroke();
 }
 const labels=mounts.map(m=>{const [mx,my]=frame.project(m.anchor);return {m,x:x(mx),y:y(my)}});
 for(const left of [true,false]){
  const side=labels.filter(label=>(label.x<w/2)===left).sort((a,b)=>a.y-b.y);
  side.forEach(({m,x:px,y:py},i)=>{
   const endX=w*(left?.085:.915),endY=h*(i+1)/(side.length+1);
   g.strokeStyle=m.integrity===0?'#ed8a76':e.trackedGun===m.key?'#ffc979':'#73d7bd';g.fillStyle=g.strokeStyle;g.lineWidth=compact?.95:1.65;g.beginPath();g.moveTo(px,py);g.lineTo(endX+(left?1:-1)*w*.04,endY);g.lineTo(endX,endY);g.stroke();g.beginPath();g.arc(px,py,compact?1.8:3.5,0,Math.PI*2);g.fill();
   const pin=document.createElement('button');pin.className='status-pin';pin.textContent=m.number;pin.title=m.label+' · '+m.name+(m.integrity==null?'':' · '+m.integrity+'%');pin.setAttribute('aria-label',(compact?'Inspect ':'Track ')+pin.title);pin.dataset.action=(compact?'inspectmount:':'trackgun:')+e.id+':'+m.key;pin.setAttribute('aria-pressed',String(e.trackedGun===m.key));pin.disabled=!compact&&m.integrity===0;pin.style.left=endX/w*100+'%';pin.style.top=endY/h*100+'%';pins.appendChild(pin);
  });
 }
}

function updateLiveSchematic(host,e){
  const plot=host.querySelector('.status-plot');
  const stores=e.burialWeapon&&graveState(e);
  const stamp=[e.id,e.model,e.trackedGun,e.scanReport?.time,fittingSignal(e),!!(e.salvaged||stores?.open),JSON.stringify(stores?.podDamage),e.cargoDepot&&(e.bays?.join()||e.podHP),JSON.stringify(e.fittingHealth),e.cloak==null?'':Math.ceil((1-e.cloak)*12)].join('/');
  if(plot.dataset.stamp!==stamp){const mounts=schematicMounts(e);paintTargetStatus(plot,e,'Oblique',mounts);refreshFittingControls(host,e,mounts);plot.dataset.stamp=stamp}
}

function updateLiveReturns(host){
 const list=host.querySelector('.live-returns'),band=flight.sensorBand||'Important';
 const contact=target(),selected=contact?.id;
 if(band==='Convoy'){
  const orders=host.querySelector('[data-passage-order]');
  if(orders){
   const s=passageState(),note=passageRosterStatus(s);
   const urgency=s.outside||s.phase==='meet'&&passageClock(s)<=60?'urgent':'normal';
   if(orders.dataset.passageOrder!==urgency)orders.dataset.passageOrder=urgency;
   if(orders.textContent!==note)orders.textContent=note;
  }
  const join=host.querySelector('[data-action="flightcmd:convoywing"]');
  const attached=contact&&flight.auto===contact.id&&flight.autoMode==='formation';
  const refusal=passageRefusal(contact);
  const label=attached?'Break away':refusal?'Slot closed':'Form up';
  if(join.textContent!==label)join.textContent=label;
  if(join.title!==refusal)join.title=refusal;
  join.disabled=!convoyFormation(contact);
  join.setAttribute('aria-pressed',String(!!attached));
  const cover=host.querySelector('[data-action="flightcmd:cover"]');
  if(cover){
   const available=passageCoverAvailable(contact);
   const covering=!!available&&p.mission.passage.cover===contact.passageRole;
   const label=covering?'Split cover':'Call cover';
   if(cover.textContent!==label)cover.textContent=label;
   cover.disabled=!available;cover.setAttribute('aria-pressed',String(covering));
  }
  const report=host.querySelector('[data-action="flightcmd:report"]');
  if(report){
   const threat=reportedAttacker(contact);
   const label=threat?'Mark #'+(threat.passSlot+1):'Mark threat';
   if(report.textContent!==label)report.textContent=label;
   report.disabled=!threat;
   report.setAttribute('aria-label',threat?'Mark '+threat.name+' attacking '+contact.name:'No attacker reported');
  }
  const scan=host.querySelector('[data-action="carrierscan"]');
  if(scan){
   const iona=passageScanCandidate();
   scan.disabled=!iona||!inInspectionRange(iona);
   const status=p.passageScanned?'Scan filed':!iona?'Scan offline':scan.disabled?'Iona · 700 m':'Scan Iona';
   if(scan.textContent!==status)scan.textContent=status;
  }
 }
 if(inspectionReceiver()){
  const readout=host.querySelector('.watch-readout'),scan=host.querySelector('[data-action="flightcmd:KeyO"]');
  if(readout&&scan){
   const eligible=contact?.watchRole&&!contact.watchRaider&&contact.watchArrival==null;
   const watch=p.mission.customs;
   const message=eligible&&contact.scanReport?.bond?scanCargoText(contact.scanReport):
     watch.release==null?inboundWatchStatus(watch):
     contact?.watchRole!=='survey'?'Ward has the freighters · Select the gray escort':
     !inInspectionRange(contact)?'Close to 700 m · '+displayDistance(dist(flight.pos,contact.pos))+' away':'In range · Scan the escort’s declaration';
   if(readout.textContent!==message)readout.textContent=message;
   scan.disabled=!eligible||!canScanShip(contact)||!inInspectionRange(contact);
  }
 }
 // At approach speed the carrier can cross the scan threshold between
 // regular sensor sweeps. Keep its displayed range in step with the switch.
 const refresh=band==='Convoy'&&passageWatch() ? .1 : .4;
 if(list.band===band&&list.selected===selected&&worldClock-list.lastUpdate<refresh)return;
 list.lastUpdate=worldClock;list.band=band;list.selected=selected;
 for(const tab of host.querySelectorAll('[data-action^="liveband:"]'))tab.setAttribute('aria-pressed',String(tab.dataset.action==='liveband:'+band));
 if(band==='Loot'){
  const locked=!!(transit||warp||flight.sequence);
  host.querySelector('[data-action="flightcmd:tractorone"]').disabled=locked||!contact||
   !['salvage','wreck'].includes(contact.kind)||!!(contact.tractor||contact.dallasTow||contact.salvaged)||!inTractorRange(contact)||
   !!(looseFreight(contact)&&(demandHasParcel(contact)||!tractorRoom(contact)));
  host.querySelector('[data-action="flightcmd:KeyB"]').disabled=locked||
   !world.some(e=>areaTractorCargo(e)||areaTractorWreck(e));
 }
 const visible=bandContacts(band);
 if(band==='Watch'&&inspectionReceiver()){
  // Show approaching ships as read-only until each clears the ring. Do
  // not expose them through targeting or allow inspection during transit.
  for(const spec of watchConvoy()){
   const e=watchShip(spec.role);
   if(e&&e.watchArrival!=null)visible.push(e);
  }
 }
 const prior=new Map(Array.from(list.children,row=>[row.dataset.action,row]));
 // Retain button nodes while the pilot taps or double-clicks a moving contact.
 let freeHold;
 visible.forEach((e,i)=>{
  const action='livereturn:'+e.id;
  let row=prior.get(action);
  if(!row){row=document.createElement('button');row.dataset.action=action;const name=document.createElement('span');name.textContent=DisplayNames.text(e.name);row.appendChild(name);row.appendChild(document.createElement('small'))}
  prior.delete(action);
  if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null);
  row.setAttribute('aria-pressed',String(e.id===selected));row.dataset.disposition=contactDisposition(e).toLowerCase();
  const inbound=band==='Watch'&&e.watchArrival!=null;
  if(row.disabled!==inbound)row.disabled=inbound;
  let tow='';
  if(band==='Loot'&&e.tractor)tow=e.tractor.haul==null?' · acquiring':' · reeling in';
  if(band==='Loot'&&e.dallasTow)tow=' · under tow by another ship';
  if(band==='Loot'&&looseFreight(e)){
   const count=e.amount??1,room=freeHold??=Math.max(0,holdSize()-load());
   if(!tow&&demandHasParcel(e))tow=' · locked';
   if(!tow&&room<count)tow=room?' · room '+room:' · hold full';
   tow=' · ×'+count+tow;
  }
  const eta=inbound?watchArrivalSeconds(e):null;
  const reading=inbound?(eta==null?'Inbound':'Exit · '+eta+' s'):band==='Convoy'?convoyReading(e):displayDistance(dist(pilotSightFix(e),flight.pos))+contactDesignation(e)+tow;
  if(band==='Convoy')row.dataset.damage=e.driveOut||convoyHull(e)<40?'critical':convoyHull(e)<70?'damaged':'sound';
  else delete row.dataset.damage;
  if(row.lastChild.textContent!==reading)row.lastChild.textContent=reading;
 });
 for(const row of prior.values())row.remove();
 list.dataset.empty=String(!visible.length);
}
