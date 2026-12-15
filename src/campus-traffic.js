'use strict';

// The teaching hospital and orbital optics lab share a ferry. Both ends
// are real berths. The lab sends medicine down and gets new lenses back.
saffronFactions.campusClinic='Cryer Pharmaceuticals';
saffronFactions.campusWatch='Bretonia Police';
const campusService={
 receiver:'Cambridge Research Station',site:{name:'Cambridge',product:'Optronics'},
 supply:'Pharmaceuticals',load:12,quantity:18,
 route:{key:'campus/dispensary',callsign:'Second Sight',name:'Second Sight',fleet:'campusClinic',
  level:6,playerSlot:[44,22,-74],legs:[[[-6700,280,39940],[-8630,310,36630]]],
  build:(route,pos,slot)=>campusShip(route,pos,slot,true)}
};
function campusShip(route,pos,slot,ferry=false){
 const hull=U.ships.find(h=>h.registry===(route.registry||(ferry?'Clydesdale':'Cavalier')));
 const e=add('traffic',route.name,pos,{model:hull.model,hullIndex:U.ships.indexOf(hull),vesselClass:hull.name,
  faction:saffronFactions[route.fleet],scale:ferry?4.8:2.8,r:ferry?13:6,personality:ferry?'merchant':'patrol',
  patrol:!ferry,fitClass:route.level,fire:2,t0:slot,slow:0,cargo:{}});
 fitRegionalFighter(e,hull,prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1,slot);
 e.maxShield=e.shield;
 return e;
}
function campusSurveyed(){
 return p.system==='Cambridge'&&p.scholarsReachSurvey&&p.scholarsHorizon&&
  (surveyPilotEligible()||p.wickDestroyed);
}
function campusTrafficActive(){
 return campusSurveyed()&&p.mission?.source!=='story';
}
function startCampusFerry(){
 if(!campusTrafficActive()||p.mission||p.saffronPatrols?.campusShift)return;
 const {route,receiver,site}=campusService;
 const origin=laneRoutePort(receiver);
 if(!origin||!laneRoutePort(site.name)||(!p.port&&dist(origin.pos,flight.pos)>7000))return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 state.campusShift=true;
 berthWorksCarrier(state,route,origin,site.name,{campus:true},8);
}

// Patrol paths use the campus altitude datum. The turns sit outside the
// two lane mouths and above the working faces of the three fields.
function campusBeat(key,name,points,height){
 return watchCircuit('campus/'+key,name,points,height);
}
function watchCircuit(key,name,points,height){
 const zones=points.map(([x,z],i)=>{
  const [u,v]=points[(i+1)%points.length];
  return [(x+u)/2,(z+v)/2,Math.atan2(u-x,v-z)*180/Math.PI,Math.hypot(u-x,v-z)];
 });
 return {key,name,fleet:'campusWatch',closed:true,level:7,flat:true,playerSlot:[56,-40,-110],
  order:zones.map((_,i)=>i+1),zones,translate:([x,y,z])=>[x,y+height,z],
  build:(route,pos,slot)=>campusShip(route,pos,slot)};
}
function campusTraffic(routes,state,dt){
 startCampusFerry();startMillShift();
 return populateWatchPairs(routes,state,dt);
}
function populateWatchPairs(routes,state,dt){
 let onWatch=false;
 for(const route of routes){
  const leg=route.legs.findIndex(line=>insideSaffronLeg(line,flight.pos,3500));
  if(leg<0)continue;
  onWatch=true;
  if(world.some(e=>e.saffronPatrol===route.key&&!e.dead))continue;
  state.wait[route.key]=(state.wait[route.key]??0)-dt;
  if(state.wait[route.key]>0)continue;
  // Enter from outside scanner range on the actual circuit. Avoid a
  // pop-in alongside a pilot who has stopped at a turn.
  for(let step=0;step<route.legs.length;step++){
   const at=(leg-step+route.legs.length)%route.legs.length,[a,b]=route.legs[at];
   if(dist(a,flight.pos)<3100)continue;
   const bearing=lookAt(a,b),axis=bearing.basis[2];
   const seats=[a,mountToWorld(saffronWingOffset(1,route),a,bearing.basis,1)];
   if(seats.some(pos=>world.some(e=>!e.dead&&dist(pos,e.pos)<(e.r||0)+65)))continue;
   const group=state.next;
   for(const [place,pos] of seats.entries()){
    const q=createSaffronPatroller(route,route.fleet,state.next++,group,place,at,false,pos.slice());
    q.yaw=Math.atan2(axis[0],axis[2]);q.pitch=0;q.roll=0;q.vel=V.mul(axis,78);
   }
   state.wait[route.key]=75;
   break;
  }
 }
 return onWatch;
}
// Keep routes available to ships already flying when a mission starts.
// The population and the message desk have separate mission guards.
registerFrontierPatrolSurvey('Cambridge',campusSurveyed,[
 campusBeat('steps','College steps',[[-10500,35400],[-5950,35000],[-5450,40100],[-10400,40500]],540),
 campusBeat('assay','Assay patrol',[[26500,-61600],[32700,-66600],[37300,-60500],[30700,-57800]],410),
 campusBeat('south','South ice search',[[19700,23900],[23800,21700],[38300,45200],[34100,47300]],375),
 campusBeat('lantern','Lantern relief',[[3370,-40700],[7850,-41050],[8800,-36600],[3810,-37100]],610),
 campusBeat('amber','Amber pilot guard',[[35300,4960],[40150,5230],[40500,9760],[34700,10100]],740),
 campusBeat('crown','West gate watch',[[-81300,-47400],[-76600,-47500],[-75700,-42700],[-81200,-42100]],560),
 campusBeat('rift','East gate watch',[[75700,-19500],[80900,-19300],[80000,-14400],[75800,-14700]],680),
 campusBeat('border','Border ice watch',[[51300,-2000],[56600,-4800],[77700,-16400],[70700,-9300]],520)
],campusTraffic);
frontierPatrolSurveys.get('Cambridge').byKey.set(campusService.route.key,campusService.route);

// The ward keeps copies even when newer flights displace old notebook slips.
function signCampusRun(e,port){
 const up=port.name===campusService.receiver;
 if(p.campusLights?.choice){
  if(e.cedarHaul.window||e.cedarHaul.signal)p.campusLights.flown=true;
  return;
 }
 const good=up?campusService.site.product:campusService.supply;
 if(!(e.scanReport?.cargo?.[good]>0&&npcCargo(e)[good]>0))return;
 const s=p.campusLights??={};
 s[up?'glass':'medicine']=true;
 if(s.medicine&&s.glass&&!s.ready){
  s.ready=true;log('Twelve moons · Neri Row left a message at both dispensary desks.');
  if(!p.port)notify('Both loads signed · Meet Neri at either dispensary desk',5000);
 }
}
function campusOrders(){
 const e=getE(flight.auto),plan=e?.cedarHaul;
 if(plan?.shift)return [e.name+' · '+DisplayNames.text(plan.to),!e.scanReport?'Scan within 2 km and stay for unloading':scanCargoText(e.scanReport)+' · Follow to the berth'];
 if(plan?.mill){
  const order=plan.case?'Case nine · '+plan.case:e.patrolReverse?'Beryllium':'Mining machinery';
  return ['Turnstile · '+DisplayNames.text(plan.to),!e.scanReport?'Scan within 2 km':millOffer(e)?'Answer Nel in the Pilot log':order+' · Hold formation'];
 }
 if(!plan?.campus)return;
 const course='Second Sight · '+DisplayNames.text(plan.to);
 if(plan.signal)return [course,e.patrolReverse?'Two short flashes · Lenses':'One long flash · Medicine'];
 if(plan.window&&!plan.entered)return [course,'Passing the eye ward at low speed'];
 if(!e.scanReport)return [course,'Scan within 2 km before unloading'];
 return [course,'Hold formation until the shuttle requests clearance'];
}
function campusMessage(){
 const s=p.campusLights;
 if(s?.choice==='lights')return s.flown?'Elsie got the signal right with the curtains half shut. She’s started calling the arrivals for the whole ward.':'We agreed on one long flash for medicine. Two short ones for lenses. Watch the wing lamps after the next launch.';
 if(s?.choice==='window')return s.flown?'Elsie spotted her brother waving from the second seat. We had to get him a bigger handkerchief.':'The pilot will take a slower turn past the ward on the next medicine run. I’ll wheel the beds down to the glass.';
 if(s?.ready)return 'You saw both slips. Elsie knew which way the shuttle was going before I opened either one. The pilot offered us a signal code or a slower pass by the ward. What would you ask for?';
 if(s?.medicine)return 'The medicine’s here. Watch Second Sight leave the university with the new lenses. Scan it again and follow it until the lab signs.';
 if(s?.glass)return 'I have the slip for the lenses. Watch Second Sight leave the lab with the medicine. Scan the hold and follow it down to the university.';
 return 'Elsie counted twelve moons from the eye ward. We thought she was counting lamps. Now she says one moon brings our medicine and takes the new lenses back. Will you check both flights for us?';
}
function campusDesk(){
 if(!campusTrafficActive()||!p.saffronPatrols?.campusShift||![campusService.receiver,campusService.site.name].includes(p.port))return '';
 const s=p.campusLights;
 const controls=s?.ready&&!s.choice?
  button('Give the pilot a signal code','campus:lights','act')+button('Ask for a slower pass','campus:window','smallBtn'):
  button('Read the shift board','log','act');
 return '<article class="leftcard section"><span class="eyebrow">Neri Row · Campus dispensary</span><h2>Twelve moons</h2>'+
  '<p>'+esc(campusMessage())+'</p>'+(!s?.choice?'<p>Launch and open the Pilot log. Scan Second Sight within 2 km on both flights. Stay for each unloading. Return to either desk for 1,800 cr.</p>':'')+controls+'</article>';
}
function campusChoice(key){
 const s=p.campusLights;
 if(mode!=='station'||lastPortTab!=='concourse'||!campusDesk()||!s?.ready||s.choice||!['window','lights'].includes(key))return;
 s.choice=key;p.credits+=1800;
 log('Twelve moons · '+(key==='lights'?'The pilot agreed to signal each load.':'The pilot agreed to turn past the ward.')+' · 1,800 cr');
 save();stationPage('concourse');notify('Dispensary fee · 1,800 cr');
}
function campusFlash(e,t){
 if(!e?.cedarHaul?.signal||e.docked)return false;
 const phase=t%3;
 return e.patrolReverse?phase<.21||phase>=.46&&phase<.67:phase<.78;
}
function campusNote(entry){
 return entry.cargo+'. '+(p.campusLights?.choice==='window'?'I asked the pilot to take it slowly past the lift. I can pick out the beds behind the glass now.':
  p.campusLights?.choice==='lights'?'One long flash for the medicine, two short ones for the lenses. I can read it from the back of the queue.':
  p.campusLights?.ready?
  'Neri has both slips. I can reach her from the desk at either end.':
  p.campusLights?.medicine?'The clinic porter signed for the medicine on the steps. He had a case of lenses waiting on his knee.':
  p.campusLights?.glass?'The cases still have little brass labels from the observatory. The lab kept the labels.':
  'A pair of spectacles hangs from the latch. I thought it was a joke until I read the cargo slip.');
}
