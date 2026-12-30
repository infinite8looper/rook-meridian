'use strict';

const bountyRadio={
 dispatch:'The freighters are holding at the ring. I have the last position their crews reported. Your flight computer has the fix.',
 painted:'Got their drives. I have marked the ships that hit the convoy. Watch your crossfire.',
 second:'The lookout was transmitting. We followed the reply back to the rest of the flight. New position on your chart.',
 relief:'Two more drives just cleared the far side of the sector. They are turning in together. I have them marked.',
 recall:'You are leaving the search area. Turn back or I will have to recall the contract.',
 clear:'All marked drives are down. I am releasing the freight line. Your payment has been transferred.'
};

// The retail vignette arms a local exclusion as the pilot reaches each combat
// objective. Several Meridian jobs first send the pilot to a peaceful clue.
const boardBattleJobs={
 boardStrike:['strike','bearing'],boardWarrant:['warrant','lead'],boardPrisoner:['arrest','lead'],
 freightRecovery:['recovery','log']
};
function boardBattleExclusions(record){
 const m=p.mission;if(!m)return [];
 const st=step(),job=boardBattleJobs[st?.kind],caseState=job&&m[job[0]];
 if(m.system===p.system){
  const disposal=m.disposal;
  const site=st?.kind==='bounty'?m.bounty?.sites?.[st.leg]:
   st?.kind==='boardDisposal'&&disposal?disposal.sites[['outbound','hold'].includes(disposal.phase)?0:1]:
   caseState&&caseState.phase!==job[1]?caseState.sites?.[1]:null;
  if(site&&dist(flight.pos,site)<10000){
   const zones=m[record]??=[];
   if(!zones.some(center=>dist(center,site)<.01))zones.push(site.slice());
  }
 }
 return m[record]||[];
}

function bountySteps(strength){
 const sites=strength===3?[['Outer lookout',1],['Raider rendezvous',2]]:[['Freight interception sector',strength]];
 return sites.map(([site,wing],leg)=>({kind:'bounty',site,wing,leg,reserve:leg===sites.length-1?2:0,text:'Intercept the marked flight at the '+site.toLowerCase()+'.',
  radio:'Lane control — '+(leg?bountyRadio.second:bountyRadio.dispatch)}));
}

function bountyLayout(def){
 if(def.terminalZone)return p.system===def.system?terminalFlightSites(def,def.bountySeed,def.steps.length):null;
 return contractFlightSites(def.issuer,def.bountySeed,def.steps.length);
}
function contractFlightSites(issuer,seed,count){
 const job=p.mission?.def;
 if(job?.terminalZone&&job.key===seed&&p.system===job.system)return terminalFlightSites(job,seed,count);
 const origin=world.find(e=>e.name===issuer),rand=seeded(seed);
 if(!origin)return null;
 // Remote surveys can use an undockable world as their geographic origin.
 // Use the surface facing the inhabited system so a chart never starts inside it.
 let portFix=contactFix(origin);
 if(origin.uninhabited||origin.gasGiant){
  const port=world.find(e=>e.kind==='planet'&&hasFixedBerth(e));
  const radial=V.unit(V.sub(port?contactFix(port):[0,0,0],origin.pos));
  portFix=V.add(origin.pos,V.mul(V.len(radial)>.5?radial:[0,1,0],origin.r+2200));
 }
 const lanes=world.filter(e=>e.kind==='lane'&&getE(e.mate));
 const exits=lanes.filter(e=>dist(portFix,e.pos)>dist(portFix,getE(e.mate).pos)+600)
  .sort((a,b)=>dist(portFix,b.pos)-dist(portFix,a.pos));
 const exit=exits[Math.floor(rand()*Math.min(exits.length,3))];
 let heading=exit?Math.atan2(exit.pos[0]-portFix[0],exit.pos[2]-portFix[2]):rand()*Math.PI*2;
 const solids=world.filter(e=>['planet','station','gate','rock','lane','installation'].includes(e.kind)).map(e=>({
  pos:e.pos,r:e.kind==='planet'||hasFixedBerth(e)?berthBodyRadius(e):Math.max(e.r,e.scale*2)
 }));
 // A gas giant is a sphere with a known surface radius. Doubling a station's
 // model scale is only a fallback for irregular obstacles without a berth.
 for(const zone of hazardZones)if(zone.star)solids.push({pos:zone.pos,r:zone.r});
 const sites=[];let start=exit?.pos||portFix;
 for(let i=0;i<count;i++){
  const range=(sites.length?8500:exit?11500:18500)+rand()*4500,pitch=(rand()-.5)*.4;
  let best,clearance=-Infinity;
  for(let n=0;n<16;n++){
   const axis=V.basis(heading+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/8,pitch)[2],pos=V.add(start,V.mul(axis,range));
   if(!sites.length&&dist(portFix,pos)<range*.85)continue;
   const gap=Math.min(...solids.map(e=>dist(pos,e.pos)-e.r));
   if(gap>clearance){best=pos;clearance=gap}
   if(clearance>2200)break;
  }
  sites.push(best);start=best;heading+=(rand()<.5?-1:1)*1.15;
 }
 return sites;
}

function bountyBrief(def){
 const sites=bountyLayout(def);if(!sites)return '';
 const detail=def.employer+' · '+def.targetFaction+' · '+sites.length+' contact '+(sites.length===1?'sector':'sectors');
 return contractRouteBrief(def.issuer,sites,def.steps.at(-1).site,detail);
}
function contractRouteBrief(issuer,sites,destination,detail){
 const home=world.find(e=>e.name===issuer),{entries,exits}=npcLanePlan(home,{pos:sites[0]},true);
 const route=[contactFix(home),...entries.flatMap((id,i)=>[getE(id).pos,getE(exits[i]).pos]),...sites];
 const km=route.slice(1).reduce((meters,pos,i)=>meters+dist(route[i],pos),0)/1000;
 return '<figure class="bounty-chart"><canvas width="600" height="156" aria-label="Outbound contract route" data-bounty-route="'+
  JSON.stringify(route.map(pos=>[pos[0],pos[2]]))+'" data-sites="'+sites.length+'"></canvas><figcaption>'+
  esc(home.name)+' → '+esc(destination)+' · '+km.toFixed(1)+' km · '+(entries.length?entries.length+' lane '+(entries.length===1?'leg':'legs'):'open space')+
  '</figcaption></figure><p class="small">'+esc(detail)+'</p>';
}

function paintBountyCharts(){
 for(const chart of ui.querySelectorAll('[data-bounty-route]')){
  const points=JSON.parse(chart.dataset.bountyRoute),w=chart.width,h=chart.height,ctx=chart.getContext('2d');
  const xs=points.map(pos=>pos[0]),ys=points.map(pos=>pos[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.min((w-55)/(maxX-minX||1),(h-30)/(maxY-minY||1));
  ctx.clearRect(0,0,w,h);ctx.strokeStyle='#22465a';ctx.lineWidth=1;ctx.beginPath();
  for(let x=0;x<w;x+=30){ctx.moveTo(x,0);ctx.lineTo(x,h)}
  for(let y=0;y<h;y+=30){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
  const sectorStart=points.length-Number(chart.dataset.sites);
  const screen=points.map(([x,z])=>[w/2+(x-(minX+maxX)/2)*scale,h/2-(z-(minY+maxY)/2)*scale]);
  for(let i=1;i<screen.length;i++){
   const inLane=i<sectorStart&&i%2===0;
   ctx.setLineDash(inLane?[]:[5,4]);ctx.lineWidth=inLane?4:2;ctx.strokeStyle=inLane?'#65d7ec':'#c4d8cd';
   ctx.beginPath();ctx.moveTo(...screen[i-1]);ctx.lineTo(...screen[i]);ctx.stroke();
  }
  ctx.setLineDash([]);ctx.lineWidth=2;
  screen.forEach(([x,y],i)=>{
   if(i>=sectorStart){
    ctx.strokeStyle='#ffab76';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+8,y);ctx.lineTo(x,y+8);ctx.lineTo(x-8,y);ctx.closePath();ctx.stroke();
    ctx.fillStyle='#ffd1a2';ctx.font='bold 16px monospace';ctx.textAlign=x>w-54?'right':'left';
    ctx.fillText(String(i-sectorStart+1),x+(x>w-54?-11:11),y+5);
   }else if(i){
    ctx.strokeStyle='#7bdeed';ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.stroke();
   }else{ctx.fillStyle='#f8ecbd';ctx.fillRect(x-5,y-5,10,10)}
  });

 }
}

function bountyFlight(st){
 const s=p.mission.bounty;
 if(s.leg!==st.leg)Object.assign(s,{leg:st.leg,active:false,relief:false,ships:{},away:0});
 return s;
}

function snapshotBounty(){
 const m=p?.mission,s=m?.bounty;
 if(!s?.active||m.system!==p.system)return;
 if(m.def.terminal)saveTerminalSupport(s);
 for(const e of world){
  if(e.bountyLeg!==s.leg||e.dead)continue;
  s.ships[e.bountySlot]=combatShipSnapshot(e);
 }
}
function combatShipSnapshot(e){
 const data=npcDriveSnapshot(e);
 if(e.perimeterWatch){
  data.batteries=e.batteries;data.batteryReload=e.batteryReload;data.batteryTube=e.batteryTube;
 }
 if(e.mountAim&&(Models.names[e.model]==='Armored Transport'||e.weaponBank?.company))data.mountAim=e.mountAim;
 for(const key of ['model','pos','vel','yaw','pitch','roll','health','maxHealth','shield','hullBirth','damageId','damageContributors','zoneExposure','gunIndex','fire','t0','slow','pass','cmStock','cmCooldown','disruptorStock','rackFeed','weaponBank','fittingHealth','scanned','scanReport']){
  if(e[key]!==undefined)data[key]=e[key];
 }
 return JSON.parse(JSON.stringify(data));
}

// Vignette 328, two hostile groups with no employer wing between them. The
// signed counts/ship slots also identify the branch on pre-upgrade pilots.
function terminalTwoFlights(st){
 return p.mission?.def.terminalType==='ships'&&st.reserve>0&&!st.terminalSupport;
}

function terminalFlightOffset(local){
 return V.sub(chartJumpHolePoint(local),chartJumpHolePoint([0,0,0]));
}
function terminalFighterSeat(index,faction=p.mission.def.targetFaction){
 const seats=faction==='Junkers'||faction==='Hogosha'
  ?[[0,0,0],[-43,10,0],[26,8,21],[53,-10,52],[-56,-5,50],[-23,15,77],[-15,4,49],[24,5,70]]
  :[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26],[-135,0,40],[135,0,40],[0,-50,105]];
 // Retail counts the player slot in its eight-ship budget but leaves its NPC
 // unassigned. Use the actual vacant eighth position to avoid overlapping hulls.
 return terminalFlightOffset(seats[index]||[(index%2?-1:1)*45*Math.ceil(index/2),0,14*Math.ceil(index/2)]);
}
function terminalFlightEntry(center,entries,key,count,faction){
 if(entries[key])return entries[key];
 const first=key==='firstEntry',roll=seeded(p.mission.def.bountySeed+'/'+key),clearance=first?50:1000;
 const solids=world.filter(e=>!e.dead&&(isFlightVessel(e)||e.structure||['planet','gate','station','lane','rock'].includes(e.kind)));
 const blockers=solids.concat(hazardZones.filter(z=>z.star),flight).map(e=>({
  pos:e.pos,r:e.kind==='station'&&hasFixedBerth(e)?berthBodyRadius(e):e===flight?pilotModelRadius():e.r||1
 }));
 const seats=Array.from({length:count},(_,i)=>terminalFighterSeat(i,faction));
 // GetEmptyPos draws ten candidates before doubling the search radius.
 for(let radius=first?350:2625;;radius*=2){
  for(let attempt=0;attempt<10;attempt++){
   const angle=first?0:roll()*Math.PI*2;
   const offset=!first?[0,Math.cos(angle)*radius,Math.sin(angle)*radius]:[roll()*radius,roll()*radius,roll()*radius];
   const anchor=V.add(center,terminalFlightOffset(offset));
   const clear=seats.every(seat=>{
    const pos=V.add(anchor,seat);
    return blockers.every(body=>dist(pos,body.pos)>clearance+body.r);
   });
   if(clear){
    entries[key]=anchor;return anchor;
   }
  }
 }
}
function admitTerminalReserve(st,s){
 if(!st.reserve||s.relief)return null;
 const living=world.filter(e=>!e.dead&&e.bountyLeg===st.leg);
 if(living.length>1)return null;
 s.relief=true;
 s.reliefAt=s.support?.elapsed||0;
 const lead=spawnBountyWing(st,s,'reserve');
 if(lead)notify('Hostile reinforcement flight · '+st.reserve+' contacts'+(p.mission.def.patrolCall&&!s.warned?' · clearance expired':''));
 return lead;
}

// Terminal platforms draw power from a fixed emplacement. The salvageable
// yard gun keeps its own range when removed from this installation.
function perimeterRange(level){
 return 1600+100*clamp(Math.floor((level-12)/3),0,3);
}
function spawnBountyWing(st,s,group=s.relief?'reserve':'first'){
 const at=s.sites[st.leg],prefix=['Kestrel','Pike','Jackdaw','Gannet'][hash(p.mission.def.bountySeed+st.leg)%4];
 const later=group!=='first',late=group==='late',first=late?st.wing+st.reserve:later?st.wing:0;
 const count=late?st.terminalLateFlight.count:later?st.reserve:st.wing;
 const ships=[],total=first+count,formed=terminalTwoFlights(st)||terminalAssistedBattle(st);
 const key=late?'lateEntry':later?'reliefEntry':'firstEntry';
 const anchor=formed?terminalFlightEntry(at,s,key,count,p.mission.def.targetFaction):later?s.reliefEntry:at;
 for(let i=first;i<total;i++){
  const saved=s.ships[i];if(saved?.down)continue;
  // Legacy relief already implied a fully destroyed first flight. Its old
  // saves may have no record at all for a retired seat.
  if(formed&&s.relief&&!later&&!saved)continue;
  const slot=i-first,pos=V.add(anchor,formed?terminalFighterSeat(slot):[(slot%2?1:-1)*(125+135*slot),80*slot,110*slot]);
  const target=st.terminalTargets?.[i],spec=target?{...target,posted:true}:{enemyName:prefix+' '+(i+1),model:saved?.model};
  // The Navy support wing shares makeEnemy. Only the marked flights
  // and their reserves get the veteran contract's reinforcement.
  const e=makeEnemy(pos,true,i,p.mission.def.veteranPatrol?{...spec,veteranPatrol:true}:spec);
  if(i===0&&e.structure&&st.perimeterWatch&&!p.mission.def.patrolCall?.mail){
   const level=p.mission.def.difficultyLevel;
   Object.assign(e,{perimeterWatch:true,foundryBattery:true,yardBattery:true,
    scale:15,r:30,yaw:seeded(p.mission.def.bountySeed+'/perimeter')()*Math.PI*2,vesselClass:'Perimeter platform',
    gunIndex:U.guns.findIndex(g=>g.registry==='Liberty platform turret')});
   const gun=U.guns[e.gunIndex];
   e.perimeterGun={...gun,refire:1/gun.rate,range:perimeterRange(level)};
   e.maxHealth=e.health=Math.round(e.health*clamp(1.25+level*.08,2,2.65));
   e.shield=Math.round(e.shield*3);
   if(st.fortified)fortifyPlatform(e,terminalPlatformSeconds(level));
  }else if(i===0&&e.structure&&p.mission.def.patrolCall?.mail){
   e.sortingOffice=true;
   e.vesselClass='Converted sorting office';
   // The two reinforced decks take longer to clear than the free-standing
   // platform. Snapshot restoration below preserves previously earned damage.
   e.maxHealth=e.health*=5;
  }else if(i===0&&e.structure&&st.fortified)fortifyPlatform(e,terminalPlatformSeconds(p.mission.def.difficultyLevel));
  e.passSlot=i;e.bountyLeg=st.leg;e.bountySlot=i;
  e.bountyRegistry=JSON.stringify([s.registry??'legacy',p.mission.def.bountySeed,st.leg,i]);
  if(formed&&!saved){
   const nose=terminalFlightOffset([0,0,-1]);
   e.yaw=Math.atan2(nose[0],nose[2]);
  }
  if(saved)Object.assign(e,saved);
  ships.push(e);
 }
 return nearest(ships);
}

function buildBounty(st){
 const m=p.mission;
 m.bounty??={sites:bountyLayout(m.def)};
 const s=bountyFlight(st);
 if(!s.sites&&m.def.terminalZone)s.sites=bountyLayout(m.def);
 if(s.active){
  let lead=spawnBountyWing(st,s);
  if(terminalTwoFlights(st)||terminalAssistedBattle(st)){
   const other=s.relief?spawnBountyWing(st,s,'first'):null;
   const late=s.lateArrived?spawnBountyWing(st,s,'late'):null;
   const next=terminalAssistedBattle(st)?updateTerminalFleet(st,s,0,true):admitTerminalReserve(st,s);
   lead=nearest([lead,other,late,next].filter(Boolean));
  }else if(st.terminalSupport)updateTerminalSupport(st,s,0);
  return lead;
 }
 return add('waypoint',st.site,s.sites[st.leg].slice(),{r:10,mission:true,bountyFix:true});
}

function updateBounty(dt){
 const st=step();if(st?.kind!=='bounty'||p.system!==p.mission.system||mode!=='flight'||flight.sequence||p.port)return;
 const s=p.mission.bounty;if(!s)return;
 const range=dist(flight.pos,s.sites[st.leg]);
 if(s.active){
  if(terminalAssistedBattle(st))updateTerminalFleet(st,s,dt);
  else if(st.terminalSupport)updateTerminalSupport(st,s,dt);
  const request=p.mission.def.patrolCall;
  if(request?.spire)updateSpireRequest(st,s,request,dt);
  const pursuit=world.some(e=>e.bountyLeg===st.leg&&!e.dead&&dist(e.pos,flight.pos)<2500);
  if(range<=5500||pursuit){s.away=0;return}
  if(!s.away)say(bountyRadio.recall,'Lane control',2);
  s.away+=dt;if(s.away>=35)failContract('The freighters recalled the intercept.');
  return;
 }
 if(range>2350||warp||transit)return;
 const fix=world.find(e=>e.bountyFix);
 if(fix&&(flight.auto===fix.id||flight.localCourse?.destination===fix.id)){
  flight.auto=null;flight.autoMode=null;flight.localCourse=null;flight.cruise=false;flight.charge=0;
 }
 if(fix)fix.dead=true;
 s.active=true;const lead=spawnBountyWing(st,s);objectiveId=focusId=lead.id;
 const call=p.mission.def.patrolCall;
 if(call?.mail)notify('Els Venn · Scan the platform (O) within '+displayDistance(cargoScannerRange)+' before it goes down',9000);
 else if(call?.spire)notify(bountyOrders().join(' · '),6500);
 else if(call)notify(call.ship+' · Scan (O) within '+displayDistance(cargoScannerRange)+' to warn the crew',9000);
 else if(p.mission.def.terminalType==='installation')notify(bountyOrders().join(' · '),5000);
 else say(bountyRadio.painted,'Lane control',2);
 if(terminalAssistedBattle(st))updateTerminalFleet(st,s,0);
 else if(terminalTwoFlights(st))admitTerminalReserve(st,s);
 save();
}

function bountyLoss(e){
 const st=step();
 if(st?.kind!=='bounty'||e.bountyLeg!==st.leg)return false;
 const s=p.mission.bounty;s.ships[e.bountySlot]={down:true};
 if(terminalAssistedBattle(st))updateTerminalFleet(st,s,0);
 else if(terminalTwoFlights(st))admitTerminalReserve(st,s);
 const next=nearest(world.filter(q=>q.bountyLeg===st.leg&&!q.dead));
 if(next){objectiveId=next.id;if(focusId===e.id)focusId=next.id;save();return true}
 if(st.reserve&&!s.relief){
  // Approach from the far side of the engagement. Pick clear space for the
  // turn-in so the relief flight cannot materialize inside a planet or station.
  const at=s.sites[st.leg],back=V.sub(at,flight.pos),heading=V.len(back)>1?Math.atan2(back[0],back[2]):flight.yaw;
  let clearance=-Infinity;
  const solids=world.filter(q=>!q.dead&&['planet','station','gate','lane','rock'].includes(q.kind));
  for(let i=0;i<12;i++){
   const candidate=V.add(at,V.mul(V.basis(heading+i*Math.PI/6,.16)[2],4900));
   const gap=Math.min(...solids.map(q=>dist(candidate,q.pos)-(hasFixedBerth(q)?berthBodyRadius(q):Math.max(q.scale*2,q.r))),dist(candidate,flight.pos));
   if(gap>clearance){clearance=gap;s.reliefEntry=candidate}
   if(clearance>1900)break;
  }
  s.relief=true;const lead=spawnBountyWing(st,s);
  focusId=objectiveId=lead.id;say(bountyRadio.relief,'Lane control',2);save();return true;
 }
 const last=p.mission.step===p.mission.def.steps.length-1;
 progressStage();
 if(p.mission?.terminalClosing)return true;
 if(last)say(bountyRadio.clear,'Lane control',3);
 else say(bountyRadio.second,'Lane control',2);
 return true;
}

function bountyOrders(){
 const st=step(),s=p.mission.bounty;
 if(!s)return [st.text,'Dispatch is plotting the contact sector.'];
 if(!s.active)return [st.text,'Controls → Nav → Plot intercept · '+displayDistance(dist(flight.pos,s.sites[st.leg]))+' to contact sector'];
 if(s.away)return ['Return to the interception sector.',Math.ceil(35-s.away)+' s until dispatch recalls the contract'];
 const remaining=world.filter(e=>e.bountyLeg===st.leg&&!e.dead).length;
 const {patrolCrew:crew,patrolCall:call}=p.mission.def;
 if((!call||call.spire)&&p.mission.def.terminalType==='installation'){
  const platform=world.find(e=>e.bountyLeg===st.leg&&e.structure&&!e.dead);
  if(platform){
   if(!platform.perimeterGun)return [st.text,'Strafe across the platform’s fire (A / D).'];
   const guns=npcWeaponMounts(platform).length;
   if(call?.spire)return [st.text,spireStrikeHint(call,s,guns,platform)];
   if(!guns)return [st.text,'Turrets disabled · target the hull.'];
   const reach=displayDistance(platform.perimeterGun.range);
   if(!platform.scanReport&&!fittingSignal(platform)&&!canScanShip(platform))
    return [st.text,'Guns reach '+reach+' · Scan within '+displayDistance(cargoScannerRange)+' (O)'];
   return [st.text,guns+' / 4 guns · range '+reach+' · Strafe (A / D)'];
  }
 }
 if(call?.mail){
  const office=patrolSortingOffice(st);
  if(!office)return ['Clear the marked flight · '+remaining+' remaining',s.warned?'Els has the forwarding list':'The forwarding list went down with the platform'];
  return [st.text,s.warned?'Els has the forwarding list':'Optional · Scan the platform (O) within '+displayDistance(cargoScannerRange)+' for Els before it goes down'];
 }
 if(call?.ward&&!s.warned&&!s.relief)return ['Warn '+call.ship+' before reinforcements arrive.',
  'Scan a marked ship within '+displayDistance(cargoScannerRange)+' (O) · '+remaining+' remaining'];
 if(crew){
  const {sent,lost}=patrolRoll(p.mission);
  const support=sent?(sent-lost.length)+' of '+sent+' still flying':patrolArrival(st.terminalSupport);
  const extra=st.reserve&&!s.relief?' · '+st.reserve+' in reserve':'';
  const status=call?.ward?call.ship+(s.warned?' warned':' turned back')+' · ':'';
  // Enemy reserves belong with the hostile count, never on the allied roll.
  return ['Clear the marked flight · '+remaining+' hostile'+(remaining===1?'':'s')+extra,
   status+'Allies · '+crew.name+' · '+support];
 }
 const hint=call?(s.warned?call.ship+' warned · '+(s.relief?'second flight on station':st.reserve+' inbound'):
  s.relief?call.ship+' turned back':'Scan a marked ship to warn '+call.ship+' before reinforcements arrive'):st.site+' · '+p.mission.def.targetFaction;
 return ['Clear the marked flight · '+remaining+' remaining',hint];
}

// The dispatcher's fix and the marker in space must agree. Supplement the
// posted job without consuming any of the vendor's formation rolls.
function briefLocalPatrol(job,index,seed,crewIndex=0){
 if(!['ships','installation'].includes(job.terminalType)||job.system!==p.system)return;
 const home=laneRoutePort(job.issuer),site=bountyLayout(job)?.[0];
 if(!home||!site)return;
 const km=(dist(contactFix(home),site)/1000).toFixed(1);
 const marks=world.filter(q=>!q.dead&&['lane','gate','station','planet'].includes(q.kind));
 const rangeTo=q=>dist(site,contactFix(q));
 const near=marks.reduce((a,b)=>rangeTo(a)<=rangeTo(b)?a:b,home);
 job.patrolFix={km,mark:near.name,offset:(rangeTo(near)/1000).toFixed(1)};
 const st=job.steps[0];
 if(job.terminalType==='installation'){
  job.title='Platform near '+near.name;
  job.brief+=' '+(st.terminalSupport?'A relief wing will join you.':'You’ll be flying alone.');
  return;
 }
 const ward=atPaleWatch()&&p.paleWatch.rescue&&!p.paleWatch.transfer&&!p.paleWatch.ferry&&index===0;
 // A relief wing can cover the pilot while the ferry waits for clearance.
 // Keep the vendor's formation, timing, pay and named crew on the offer.
 if(st.terminalSupport){
  briefPatrolCrew(job,hash(seed)+crewIndex);
  if(!ward)return;
 }
 if(!st.reserve||st.wing<2)return;
 const routes=[
  ['First Chair','The school ferry has a clearance for a closed lane. Twelve children are already strapped in.','The class made the crossing. Their teacher sent me a drawing of my ship with twelve pilots in it.','The ferry turned back. The class spent the night in the ticket hall.'],
  ['Salt Glass','The cold store sent two different berths to the ice boat. Her pumps have six hours left.','The ice boat unloaded with frost on the hatches. The fish market opens at dawn.','The ice boat missed the auction. The crew spent the night salting the catch.'],
  ['Red Pencil','The relief shift has orders to board at a relay with no platform. The night crew is still on the line.','The relief shift caught the last launch. The foreman crossed out a whole page of overtime.','The launch turned back. The night crew worked through breakfast.'],
  ['Three Bells','A pilot boat has a false call from a stranded liner. Its real passengers are waiting on the outer buoy.','The pilot collected the waiting crew. The last passenger rang the ship’s bell all the way in.','The pilot returned empty. The crew drew lots for the two bunks on the buoy.'],
  ['The Understudy','Someone booked the theatre barge into a breakers’ yard. Her matinee starts in two hours.','They got the stage up in time. The carpenter played the king in his work boots.','The barge had to turn back. The company played the first act over the ship radio.'],
  ['Night Jar','A dairy tender has been sent to the wrong lock. The nursery kitchen has one bottle left.','Cook heard the tender coming in. She had the water hot before they tied up.','The tender went home. Cook borrowed three tins from the long-haul crews.'],
  ['Loft Six','A racing club has clearance to open its bird loft in a freight lane. The release is meant to be inside the dome.','The club found the dome. All but one pigeon beat the ferry home.','The loft stayed shut. The skipper says he won’t carry birds again.'],
  ['Linotype','A stop order has reached the newspaper boat. A hundred bundles are still warm from the press.','The morning edition made the first shift. Our correction ran above the fold.','The first shift got yesterday’s paper. The editor took the lot back for pulp.'],
  ['Thin Blue','A glassworks tug has a tow order for an occupied cabin. The demolition crew is already waiting.','The tug pulled the empty cabin. The family next door watched from their kitchen.','The tow was called off. The crew spent the night chalking numbers on the doors.']
 ];
 const [ship,...opening]=ward?
  ['Morning Rounds','The hospital ferry has two clearances in the same hand. Agnes Olt is taking Jori home on her.','Agnes called from home. “Dad set a place for you. I told him you were still up there.”','The ferry turned back. Agnes gave her chair to a night nurse and slept on the floor beside Jori.']:
  routes[(hash(seed)+index)%routes.length];
 // Receipts stay at the hiring port. Crews can meet Rook anywhere,
 // including before anyone has carried their letter to the notebook.
 const calls=ward?[]:[...(p.patrolPost||[]),p.lastPatrolCall].filter(n=>n?.ship===ship&&typeof n.early==='boolean');
 const [brief,early,late]=(calls.length&&returnClearance(ship,calls,near.name))||opening;
 job.patrolCall={ship,early,late,ward:!!ward};
 job.title=ship+' · False clearance';
 const warning='Scan any of its first '+st.wing+' ships before reinforcements arrive to warn '+ship+'.';
 job.brief=job.patrolCrew?brief+' Scan a marked ship before reinforcements arrive to warn '+ship+'. '+job.brief:
  brief+' Clear the marked flight. '+warning;
}

function returnClearance(ship,calls,mark){
 const last=calls.at(-1).early;
 if(calls.length>1){
  // Later runs use local landmarks. Don't tell the first two stories twice.
  const bridge=last?'The mate still has your frequency.':'The mate wants you to check this one personally.';
  return calls.length%2===0?
   [bridge+' Someone has cleared '+ship+' across the tug channel near '+mark+' during a heavy tow.',
    'We held at the lights. The tow took nine minutes to clear. I timed it on the galley clock.',
    'We had to come back stern first. The tugs used up every word I knew and a couple I didn’t.']:
   [bridge+' The relief pilot is waiting near '+mark+'. Someone has diverted '+ship+' to an empty mooring.',
    'She took the controls with a minute to spare. The old man was asleep before she reached the lock.',
    'We ran out of hours. The relief pilot brought us supper in a launch.'];
 }
 switch(ship){
  case 'The Understudy':return [
   (last?'The carpenter’s playing the king again. His whole shop booked seats.':'The night watch heard act one on the radio. They’ve hired the barge for act two.')+' Her clearance puts the audience on the wrong side of a pressure door.',
   'The king forgot his first line. Forty voices gave it back to him through the door as it opened.',
   'The door stayed shut. We played to the little red eye on the intercom. At curtain call somebody on the other side knocked for an encore.'];
  case 'Three Bells':return [
   (last?'The passenger who rang the bell is taking her pilot test.':'One of the crew who slept on the buoy is taking her pilot test.')+' The examiner sent a course through a sealed lock. He swears it isn’t his.',
   'She landed clean. We gave her the bell rope. She made us all jump anyway.',
   'They scrubbed the test. She stayed up in the wheelhouse practising the turns with a dinner plate.'];
  case 'First Chair':return [
   (last?'Your twelve little pilots have a flying lesson.':'The children brought blankets this time.')+' The ferry’s been booked into a hangar with no air.',
   'Each child got a turn on the trainer. I had to fly home the way they showed me.',
   'We made a cockpit out of chairs in the ticket hall. The teacher had to be the storm.'];
  case 'Salt Glass':return [
   (last?'The fish auction paid for a new pump.':'The crew sold enough salt fish to buy a pump.')+' The delivery boat has orders to drop it at a scrap chute.',
   'We fitted it at lunch. So quiet down here you can hear the little bones ticking in the filter.',
   'We missed the delivery. The old pump runs if you sit on it. I’ve got the first watch.'];
  case 'Red Pencil':return [
   (last?'The foreman kept his word. Tonight they’re all off.':'The night shift put their overtime together.')+' They’ve chartered a launch for a wedding. Each family got a different gate.',
   'Both families made it. The foreman walked her down the aisle in a clean pair of welding gloves.',
   'We held the ceremony over the gate phones. The bride threw her bouquet to the dispatcher.'];
  case 'Night Jar':return [
   (last?'Cook saved you the last bottle cap.':'Cook has three borrowed tins to pay back.')+' The tender is bringing the nursery staff home. Their landing pass expired before it was issued.',
   'All ashore. Cook slept through the landing and the children put her coat over her.',
   'We stayed aboard. Cook taught me how to warm milk on the back of the radio.'];
  case 'Loft Six':return [
   (last?'The last pigeon came in with an old brass band.':'The skipper gave the pigeons to his daughter.')+' A freight order sends the loft to quarantine. The vet says she signed a release.',
   'The birds went up together. For a moment their shadows made the whole dome blink.',
   'Another night in quarantine. The vet brought a bag of peas and sat down among them.'];
  case 'Linotype':return [
   (last?'The correction brought in a sack of letters.':'The editor kept one copy out of the pulp.')+' The printer’s apprentice has found a forged customs seal on the next run.',
   'The apprentice set her own name under the story. I bought the first copy off the boat.',
   'Customs held the edition. The apprentice stood on a packing case and read her story aloud.'];
  case 'Thin Blue':return [
   (last?'The family who watched us tow the cabin hired us.':'The family kept the chalk number on their door.')+' They’re moving house. Our tow docket lists the whole row.',
   'One cabin, safely berthed. They had the kettle on before we got our hooks back.',
   'The row stayed put. We carried their things over one box at a time.'];
 }
}

// These requests belong to the shift Rook met at Quiet Landing. Keep the
// posting, the optional result and its reply together through a reload.
const spireRequests=[
 {spire:'guns',ship:'The third launch',
  brief:'Sumi has two launches home. The third is towing a dead engine across the gun line. Optional · Disable two guns to open a path for the tug. Scan, choose Find exposed gun and steady your aim before firing.',
  early:'Sumi left the tug key on the counter. “You took two guns off the watch. My daughter drove straight through the gap. She wants to know if you saw her.”',
  late:'Sumi folded up the tow schedule. “They had to cut the engine loose to beat the blast. All three crews are home. I’ll tell the owner.”'},
 {spire:'copy',ship:'Six seconds of tape',
  brief:'The apprentice’s brother was on the last outbound tug. Its last transmission is in the platform’s short-range buffer. Optional · Scan, then spend six seconds within 900 m to copy it before destroying the platform. You can break away and resume.',
  early:'The apprentice sent six seconds of engine noise. “Hear that knock? He’s tapping the rail with his ring. That’s how he used to wake me without waking Mum.”',
  late:'The apprentice brought the empty spool back to the quay. “We’ll try the tug company. They keep a second log if the pilot paid for it.”'},
 {spire:'seal',ship:'The missing hour',
  brief:'The yard docked everyone an hour for leaving their posts. The platform clock carries the evacuation order. Optional · Scan while the platform hull is undamaged, then destroy it.',
  early:'A pay envelope arrived with a pencil mark. Sumi wrote, “They called it an accounting error. We got the hour back. Even the apprentices.”',
  late:'Sumi has the night roll out again. “The platform clock went with it. I’ll take statements from the crew. Start with the ones on leave.”'}
];
function briefSpireRequests(jobs){
 if(!p.heronSecured||!atOndaMeeting()||p.mission)return;
 const done=new Set(reliefReceipts().map(n=>n.spire));
 const waiting=spireRequests.filter(r=>!done.has(r.spire));
 for(const job of jobs){
  if(!waiting.length)break;
  if(!job.patrolFix||job.patrolCall||!job.steps[0]?.perimeterWatch)continue;
  const {brief,...request}=waiting.shift();
  job.patrolCall=request;
  job.title=request.ship;
  job.brief=brief+' '+job.brief+' Check crew mail at the Brass Spire bar afterwards.';
 }
}
// Test the line of fire on demand. The nearest breech can be behind the
// deck or another carriage. Keep manual locks and actual muzzle travel.
function selectSpireGun(platform){
 const mounts=npcWeaponMounts(platform);
 const clear=[];
 for(const mount of mounts){
  const aim=npcMountPose(platform,mount,mounts).targetPoint;
  const ray=V.unit(V.sub(aim,flight.pos));
  const hit=weaponRayContact(flight.pos,ray,platform,dist(flight.pos,aim)+platform.r);
  if(hit?.mount?.key===mount.key)clear.push({mount,distance:hit.distance});
 }
 const best=clear.sort((a,b)=>a.distance-b.distance)[0];
 if(!best){notify('Guns masked · Rise above the deck or dive below it',4000);return}
 selectTargetFitting(platform,best.mount);
}
function finishSpireRequest(s,call){
 if(s.warned)return;
 s.warned=true;
 const message={guns:'Tow lane clear',copy:'Transmission copied',seal:'Evacuation order copied'}[call.spire];
 log(call.ship+' · '+message);
 notify(message+' · Finish the strike',4500);
 save();
}
function updateSpireRequest(st,s,call,dt){
 if(s.warned||s.clockLost)return;
 const e=world.find(q=>q.bountyLeg===st.leg&&q.perimeterWatch&&!q.dead);
 if(!e)return;
 if(call.spire==='guns'&&npcWeaponMounts(e).length<=2)finishSpireRequest(s,call);
 if(call.spire==='seal'&&e.health<e.maxHealth)s.clockLost=true;
 if(call.spire==='copy'&&s.tape!=null&&dist(e.pos,flight.pos)<=900){
  s.tape=Math.min(6,s.tape+dt);
  if(s.tape>=6-1e-8){s.tape=6;finishSpireRequest(s,call)}
 }
}
function spireStrikeHint(call,s,guns,platform){
 if(s.warned)return 'Request complete · '+(guns===1?'1 gun left':guns+' guns left')+' · Crew mail at the bar';
 if(call.spire==='guns'){
  if(guns<=2)return 'Tow lane clear · Finish the strike';
  if(!platform.scanReport)return 'Optional · Scan (O) and disable 2 guns for the tug';
  return 'Optional · '+(guns===3?'1 more gun':'2 guns')+' for the tug · '+(platform.shield>0?'Drop shields first':platform.trackedGun?'Steady your aim':'Lock a barrel');
 }
 if(call.spire==='seal')return s.clockLost?'Clock lost · Finish the strike':'Optional · Scan before hull damage (O)';
 if(s.tape==null)return 'Optional · Scan (O), then stay within 900 m for 6 s';
 const active=dist(platform.pos,flight.pos)<=900;
 return (active?'Copying · Stay within 900 m':'Copy stopped · Return within 900 m')+' · '+(Math.floor(s.tape*10)/10).toFixed(1)+' / 6 s';
}

// One old sorting office per board. Keep the vendor's draw, support and
// price intact. Signing snapshots the errand even after the board refreshes.
function briefDeadLetters(jobs){
 if(p.system!=='Leeds'||p.port!=='Leeds'||!p.noonCopy||p.noonCopy.mail)return;
 const local=jobs.filter(j=>j.terminalType==='installation'&&j.patrolFix);
 const job=local.sort((a,b)=>b.reward-a.reward)[0];
 if(!job)return;
 job.title='Dead letters';
 job.brief='Els Venn · “That platform used to sort the post. I’ve got a drawer full of letters for Beckford with nowhere to send them. Can you scan its forwarding list before it goes?” '+job.brief;
 job.patrolCall={ship:'Dead letters',mail:true,
  early:'Els called. “I found a forwarding address for the boy who swept the lab. His mum’s been sending him a birthday card every year. There are four here.”',
  late:'Els bought a box of envelopes. She’s sending the letters back with a note in each one to say where she looked.'};
}

function patrolSortingOffice(st){
 return world.find(e=>e.bountyLeg===st.leg&&e.bountySlot===0&&e.structure&&!e.dead&&!e.docked);
}
function patrolHelmControl(){
 const m=p?.mission,s=m?.bounty,st=step();
 if(mode!=='flight'||!s||st?.kind!=='bounty'||m.system!==p.system||m.terminalClosing||p.port||
    warp||transit||flight.localCourse||flight.sequence||flight.dockingWait||flight.berthQueued||flight.gateQueued||heldDockOrder())return;
 const offer=(key,label,e)=>({key,label,id:e.id,action:'patrolhelm:'+key+'/'+m.step+'/'+e.id});
 if(!s.active){
  const fix=contractCourseTarget();
  if(fix?.bountyFix&&!fix.dead&&!flight.auto)return offer('course','Plot intercept',fix);
  return;
 }
 const call=m.def.patrolCall;
 if((!call||call.spire)&&m.def.terminalType==='installation'&&!s.away){
  const platform=obj();
  if(!platform?.structure||platform.dead||platform.bountyLeg!==st.leg||!sensorVisible(platform))return;
  if(target()!==platform)return offer('select','Select platform',platform);
  if(call?.spire==='guns'&&platform.scanReport&&!s.warned&&npcWeaponMounts(platform).length>2)
   return offer('exposed','Find exposed gun',platform);
  if(platform.perimeterGun&&!platform.scanReport&&canScanShip(platform))
   return offer('battery',call?.spire==='copy'?'Scan tape':call?.spire==='seal'&&!s.clockLost?'Scan clock':'Scan turrets',platform);
  return;
 }
 if(!call||s.warned||s.away)return;
 if(call.mail){
  const office=patrolSortingOffice(st);
  if(!office||!sensorVisible(office)||flight.auto&&flight.auto!==office.id)return;
  if(target()!==office)return offer('select','Select sorting office',office);
  if(canScanShip(office))return offer('scan','Scan for Els',office);
  if(!flight.auto)return offer('goto','Approach sorting office',office);
  return;
 }
 if(s.relief)return;
 const eligible=e=>e?.bountyLeg===st.leg&&e.bountySlot<st.wing&&canScanShip(e);
 const selected=target();
 if(eligible(selected))return offer('scan','Scan for '+call.ship,selected);
 const ship=nearest(world.filter(eligible));
 if(ship)return offer('select','Select ship to scan',ship);
}
function interceptPatrolCall(e){
 const m=p.mission,s=m?.bounty,call=m?.def?.patrolCall,st=step();
 if(!call||!s?.active||st?.kind!=='bounty'||e.bountyLeg!==st.leg||e.bountySlot>=st.wing)return false;
 if(call.spire){
  if(!e.perimeterWatch||s.warned)return false;
  if(call.spire==='seal'&&!s.clockLost&&e.health>=e.maxHealth){
   finishSpireRequest(s,call);return true;
  }
  if(call.spire==='copy'&&s.tape==null){
   s.tape=0;notify('Tape located · Stay within 900 m for 6 seconds',5000);save();return true;
  }
  return false;
 }
 if(call.mail){
  if(!e.structure||e.bountySlot!==0)return false;
  e.scanReport.activity='Beckford · Forwarding list';
  if(s.warned)return false;
  s.warned=true;
  log('Dead letters · Sent the sorting office’s forwarding list to Els.');
  notify('Forwarding list sent · Els Venn acknowledged',5000);
  save();return true;
 }
 if(s.relief&&!s.warned)return false;
 e.scanReport.activity='False clearance · '+call.ship;
 if(s.warned)return false;
 s.warned=true;
 log(call.ship+' · Matched the forged clearance to '+e.name+'. Sent the correction to the bridge.');
 notify(call.ship+' warned · '+st.reserve+' more drives on the channel',6000);
 save();return true;
}
function settlePatrolCall(m){
 const call=m.def?.patrolCall;
 if(!call)return;
 const early=!!m.bounty?.warned;
 const receipt={ship:call.ship,line:early?call.early:call.late,early,port:m.def.issuer,system:m.def.origin};
 if(call.spire)receipt.spire=call.spire;
 recordPatrolMail(receipt);
 if(call.ward&&p.paleWatch)p.paleWatch.ferry=receipt;
 if(call.mail&&p.noonCopy)p.noonCopy.mail=receipt;
 log(call.ship+' · '+receipt.line);
}
// Keep the newest receipt in its old save field. Store earlier letters before
// another posting can displace them, including a pilot's pre-archive receipt.
function recordPatrolMail(receipt){
 if(p.lastPatrolCall)(p.patrolPost??=[]).push(p.lastPatrolCall);
 p.lastPatrolCall=receipt;
}
function localPatrolMail(){
 const local=note=>note&&!note.filed&&p.port===note.port&&p.system===note.system;
 if(local(p.lastPatrolCall))return p.lastPatrolCall;
 return p.patrolPost?.findLast(local);
}
function patrolMailId(note){
 return note===p.lastPatrolCall?(p.patrolPost?.length||0):p.patrolPost.indexOf(note);
}
function patrolMail(){
 const note=localPatrolMail();
 if(!note)return '';
 return '<article class="leftcard section crew-receipt"><span class="eyebrow">'+esc(note.ship)+' / Crew mail</span><p>'+esc(note.line)+'</p>'+searchReport(note)+
  button('File in the port notebook','patrolmail:'+patrolMailId(note),'smallBtn')+'</article>';
}
function filePatrolMail(index){
 if(mode!=='station'||lastPortTab!=='bar')return;
 const note=localPatrolMail();
 if(!note||index!==String(patrolMailId(note)))return;
 // Pilots can collect a stack newest first. Open the one they just put away.
 note.filing=1+(p.patrolPost||[]).filter(n=>n.filed).length+(p.lastPatrolCall?.filed?1:0);
 note.filed=true;stationPage('bar');save();
}
function patrolMailArchive(e){
 if(!['station','planet'].includes(e.type))return '';
 const notes=[...(p.patrolPost||[]),p.lastPatrolCall].filter(note=>
   note?.filed&&note.port===e.name&&note.system===e.system);
 if(!notes.length)return '';
 return '<section class="section crew-archive"><h3>Crew mail</h3>'+notes.reverse().sort((a,b)=>(b.filing||0)-(a.filing||0)).map((note,i)=>
  '<details'+(i?'':' open')+'><summary>'+esc(note.ship)+'</summary><p>'+esc(note.line)+'</p>'+searchReport(note)+'</details>').join('')+'</section>';
}


// Relief callsigns travel. The next shift knows the result even when Rook
// has yet to collect the previous letter at its issuing port.
const returningPatrolCrews={
 Latchkey:['The eldest is on the radio course now. She’ll read us our clearance if you can spare a minute.',
  'She brought us all the way to the door. I had to ask twice before she’d call me Dad.',
  'Her instructor took the handset for the last count.'],
 Sparrow:['Day shift put felt on the bell. Now we’ve slept through two changes of watch.',
  'We brought them back a cheap clock. They’ve hung it over my bunk.',
  'They took the felt off. The bell’s been going all afternoon.'],
 Chalk:['One of my students has my old chair. I’ve got to sit in the back and keep quiet.',
  'Counted every turn under my breath. She did the whole circuit in one less than I used to.',
  'She made me sit with her while she wrote to the families.'],
 Breadline:['Cook gave me the key to the pantry. First time in nine years. Mind how you fly.',
  'I cut the loaf. I know now why she always kept the heel.',
  'I handed the key back. She wrapped up what was left for the search crew.'],
 Tumbler:['Our old fitter sent a parcel. His apprentice won’t open it until we get back.',
  'A diamond pencil, worn nearly to the ferrule. She put her name under his on my canopy.',
  'She left the parcel tied up. She’s in the loft with the flight recorder.'],
 Whistle:['Somebody wrote our tune on the tower wall. The new controller wants the second verse.',
  'We made up a verse about the controller. She made us sing it twice.',
  'She kept the channel open all the way to the lock.'],
 Spindle:['My sister sent a recording of a bad coil. She wants me to listen for it on the way out.',
  'Caught it in a tug on the next frequency. You could hear the shiver in his voice when he thanked her.',
  'I took her the whole recording. She’s going through it a second at a time.'],
 Cinder:['The pot’s down to three coins and a shirt button. Somebody keeps betting on you.',
  'Your backer turned out to be the woman who makes the coffee. She wants her button back.',
  'They passed the tin again at the gate. We can cover another day of fuel.'],
 'Tin Roof':['The apprentice has her own paint shop now. There’s a waiting list to get a number done.',
  'She got us in by the back door. Still does the curves without a guide.',
  'She shut up early. We took the spare paint down to mark the search buoys.']
};
function returningPatrolLines(name,calls){
 const last=calls.find(n=>missingSeats(n).length)||calls.findLast(n=>n.searchAfter===calls.length)||calls.at(-1);
 if(!last)return;
 if(!last.sent)return ['We were still on the rail when you finished last time. Save us some flying.',
  'Got the wheels off the rail this time. The launch clerk came out to check for himself.',
  'Launch still has the last clearance on the board. Nobody wants to wipe it off.'];
 if(missingSeats(last).length){
  const missing=calls.flatMap(missingSeats).map(n=>name+' '+n).join(', ');
  return ['I’ve got the old roster here. '+missing+'. Those numbers stay on the board until the search desk calls.',
   'Everyone on this shift signed the search book. I left a line for you.',
   'We had to turn the page in the search book.'];
 }
 if(last.returned?.length)return ['The search desk rang back. '+last.returned.map(n=>name+' '+n).join(', ')+' cleared to fly again.',
  'The last one through the door signed twice. Once for the watch and once to make me laugh.',
  'We have someone here who knows the search pattern from both sides.'];
 if(last.drill)return ['We tried your crossing on the night shift. The new pilot heard the second tone before any of us.',
  'The trainee wants to take the next search. I put her down beside you.',
  'I gave the search desk your training plot. The crew has already set out.'];
 if(calls.length===1)return returningPatrolCrews[name];
 return ['I’m taking the lead today. Dispatch says you’ve brought this call sign home before.',
  'I signed the watch out myself. Kept a copy for the next lead.',
  'First time I’ve had to leave a space on the sheet.'];
}
// A shift belongs to a posting. Keep its words on the signed contract
// so editing the pool later cannot change a pilot's homecoming.
function briefPatrolCrew(job,index){
 const shifts=[
  ['Latchkey','The school run ends at six. We trade the early pass between us.','The children had their noses up against the glass. They counted us in twice.','The school sent a car. I rode back with the children on my knees.'],
  ['Sparrow','We share a bunkroom with the day crew. Go easy on the bell when you call us.','Left our boots in the lock. First time in a month we got in without waking anybody.','The day crew were up when we got in. They’d made all the beds.'],
  ['Chalk','I teach approach work. You’ll hear me counting the turns out loud.','My students timed the last pass. I owe six of them an apology.','I had to teach the lesson on breaking formation again this morning.'],
  ['Breadline','The cook keeps our end of the table till the last drive comes in.','She’d saved us the heel of the loaf. We fought over it the whole way down the stairs.','Cook set a place for every number on the board. Left the plates out till morning.'],
  ['Tumbler','Our fitter signed the inside of every canopy. He retires tonight.','We flew the old man down the apron once more. You should have seen him wave.','He’s staying on a week. Wants to go through the recordings himself.'],
  ['Whistle','We used to sing to check the mics. Dispatch had complaints.','Tried it again on the way in. Somebody in the tower knew the harmony.','We came in on the private band. Nobody felt much like singing.'],
  ['Spindle','My sister winds these drive coils. She knows our ships by ear.','She heard us coming before the scope did. Had the kettle on.','She knew before the clerk came down to tell her.'],
  ['Cinder','Our yard has a sweep on the landing order. Last one in buys coffee.','The yard lost the bet. We came in abreast.','The yard put the whole pot toward the search.'],
  ['Tin Roof','Watch the paint. The apprentice did our numbers freehand this morning.','She met us with the paint still open. Touched up every nick.','She kept the stencils. Says those numbers are taken.']
 ];
 const [name,...first]=shifts[index%shifts.length];
 const calls=[...(p.patrolPost||[]),p.lastPatrolCall].filter(n=>n?.ship===name&&Number.isInteger(n.sent));
 const [request,safe,missing]=returningPatrolLines(name,calls)||first;
 const st=job.steps[0],spec=st.terminalSupport;
 job.patrolCrew={name,safe,missing};
 // Slots index formation data. Keep the actual radio numbers on the
 // contract so a search or a later letter cannot renumber a saved wing.
 const missingNumbers=new Set(calls.flatMap(missingSeats));
 if(missingNumbers.size){
  const numbers=job.patrolCrew.numbers=[];
  for(let n=1;numbers.length<spec.arrivals.length*spec.count;n++)if(!missingNumbers.has(n))numbers.push(n);
 }
 job.title=name+' patrol';
 job.brief=name+' lead · “'+request+'” Clear the convoy route. '+st.wing+' on the first pass'+(st.reserve?', '+st.reserve+' in reserve':'')+'.'+
  (st.terminalLateFlight?' Expect another flight if the fight drags on.':'');
}
function patrolArrival(spec){
 return spec.arrivals.length===3?'three waves after the reserve':spec.arrivals[0]===60?'one minute after contact':'at first contact';
}
function patrolRoll(m){
 const support=m.bounty?.support,spec=m.def.steps[0].terminalSupport;
 const sent=(support?.joined||[]).filter(at=>at!=null).length*spec.count;
 const lost=[];
 for(let slot=0;slot<sent;slot++)if(support.ships[slot]?.down)lost.push(m.def.patrolCrew?.numbers?.[slot]??slot+1);
 return {sent,lost};
}
function filePatrolRoll(m){
 const crew=m.def.patrolCrew,{sent,lost}=patrolRoll(m);
 const line=!sent?'We were still on the rail when you called it clear. They gave us the rest of the watch off.':
  lost.length?'Missing on return · '+lost.map(number=>crew.name+' '+number).join(', ')+'. '+(lost.length===sent?'The launch desk has asked for your flight recording.':crew.missing):
  sent+' of '+sent+' returned. '+crew.safe;
 const fixes={};
 for(const [slot,record] of Object.entries(m.bounty?.support?.ships||{})){
  if(record.down&&record.system===m.def.origin&&record.fix)fixes[crew.numbers?.[slot]??Number(slot)+1]=record.fix.slice();
 }
 recordPatrolMail({ship:crew.name,port:m.def.issuer,system:m.def.origin,sent,lost,line,...(Object.keys(fixes).length?{fixes}:{})});
 log(crew.name+' · '+line);
}
