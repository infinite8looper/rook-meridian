'use strict';

// The receiving pilot is still at the release position when the new
// traffic is drawn. Take one sensor reading there, before the tunnel
// camera moves the ship. Keep a separate report for each actual mouth.
function passageObservation(e,system=p.system){
 if(!e||!['gate','hole'].includes(e.kind))return;
 const entry=p.notebook?.[JSON.stringify([e.kind,[system,e.name]])];
 if(entry?.type===e.kind&&entry.system===system)return entry;
}
function watchReport(entry){
 const rows=entry?.arrivalWatch;
 if(!Array.isArray(rows)||typeof entry.system!=='string'||!['gate','hole'].includes(entry.type))return;
 if(rows.every(q=>typeof q?.faction==='string'&&q.faction&&Number.isSafeInteger(q.count)&&q.count>0&&
    Number.isSafeInteger(q.hostile)&&q.hostile>=0&&q.hostile<=q.count))return rows;
}
function receivingObservation(entry){
 if(typeof entry?.receivingKey!=='string')return;
 const other=p.notebook?.[entry.receivingKey];
 if(other?.type===entry.type&&other.system!==entry.system)return other;
}
function recordArrivalWatch(receiving,from,previous){
 if(p.mission||!surveyPilotEligible())return;
 const flags=new Map(),range=environmentAt(flight.pos).sensorRange;
 for(const e of world){
  if(!isFlightVessel(e)||e.foundryWreck||!e.faction||e.cloak>=.99||
     dist(e.pos,flight.pos)>Math.min(range,shipContactRange+(e.r||0))||!sensorVisible(e))continue;
  const flag=flags.get(e.faction)||{faction:e.faction,count:0,hostile:0};
  flag.count++;
  if(isHostile(e))flag.hostile++;
  flags.set(e.faction,flag);
 }
 observeContact(receiving,'Arrival scan');
 const entry=passageObservation(receiving);
 if(!entry)return;
 const crews=[...flags.values()].sort((a,b)=>b.hostile-a.hostile||b.count-a.count);
 entry.arrivalWatch=crews;
 const departure=passageObservation(from,previous);
 if(departure)departure.receivingKey=JSON.stringify([entry.type,entry.id]);
 return crews;
}
function arrivalWatchCount(crews){
 return crews.reduce((n,row)=>n+row.hostile,0);
}
function watchWarning(t){
 if(t.arrivalOrder||t.watchWarned||t.age<1.5||t.age>=t.duration||p.mission||!surveyPilotEligible())return;
 t.watchWarned=true;
 const crews=watchReport(passageObservation(t.e));
 if(!crews?.length)return;
 const count=arrivalWatchCount(crews);
 if(count)notify(count+' hostile '+(count===1?'ship':'ships')+' at exit · Nav map to queue a course',5000);
}
function arrivalWatchList(crews){
 return crews.map(q=>q.count+' × '+DisplayNames.text(q.faction)+(q.hostile?' ('+q.hostile+' hostile)':'')).join(' · ');
}
function watchNotebook(entry){
 if(entry.type!=='gate'&&entry.type!=='hole')return '';
 const crews=watchReport(entry),other=receivingObservation(entry),remote=watchReport(other);
 const report=(name,list)=>'<h3>Last arrival · '+esc(DisplayNames.text(name))+'</h3><p>'+
  (list.length?esc(arrivalWatchList(list)):'No identified ships in scanner range.')+'</p>';
 return (crews?report(entry.system,crews):'')+(remote?report(other.system,remote):'');
}
function watchAtDestination(e){
 const other=receivingObservation(passageObservation(e));
 const crews=other&&other.system===e.destination&&watchReport(other);
 if(!crews?.length)return '';
 const rivals=crews.filter(q=>factionDisposition(factionStanding(q.faction))==='Hostile');
 return '<span>Last arrival</span><b>'+esc(DisplayNames.text(e.destination))+' · '+esc(arrivalWatchList(crews))+'</b>'+
  (rivals.length?'<span>Hostile now</span><b>'+esc(rivals.map(q=>DisplayNames.text(q.faction)).join(', '))+'</b>':'');
}
function exitPortOptions(origin){
 // Use the actual release position and the same lane costs as Best Path.
 // A port twice as far away can be much easier to reach by relay.
 const options=[];
 for(const e of world){
  if(!isChartPort(e)||!canRouteToBerth(e)||isHostile(e)||
     arrivalDestination({target:chartHelmContact(e),kind:'lanedock'})!==e)continue;
  const plan=npcLanePlan({pos:origin},{pos:navigationPoint(e)},true);
  const legs=chartCourseSegments({destination:e.id,itinerary:plan.entries,exits:plan.exits},origin);
  const risk=chartExposure(legs);
  options.push({port:e,cost:plan.cost,risk,lanes:plan.entries.length});
 }
 return options.sort((a,b)=>a.risk.peak-b.risk.peak||a.cost-b.cost);
}
function arrivalWatchPanel(){
 if(transit?.passagePhase!=='in'||p.mission||!surveyPilotEligible())return '';
 const crews=watchReport(passageObservation(transit.e));
 const count=crews&&arrivalWatchCount(crews);
 if(!count){
  if(!pendingCourier())return '';
  return '<section class="arrival-watch"><strong>Courier formation</strong><p>Rejoining on exit. Choosing another course leaves courier formation.</p></section>';
 }
 const order=transit.arrivalOrder;
 let action;
 if(order)action='Queued · '+esc(DisplayNames.text(order.target.name));
 else{
  const next=exitPortOptions(transit.end)[0],mouth=transit.e;
  const note=p.walkerTraffic?.rejoin!=null?'Leaves courier formation. ':p.ternPost?.rejoin?'Leaves Tern formation. ':p.mailRejoin?'Leaves Longhand formation. ':
   p.asterTraffic?.rejoin!=null||p.asterCrossing?.received&&p.asterCrossing.jump?'Leaves convoy formation. ':'';
  action=note?'<p>'+note+'</p>':'';
  if(count>=5)action+='<p><strong>Heavy patrol</strong> · Autopilot will fly the route under fire. It won’t evade.</p>';
  if(next){
   const via=next.lanes?next.lanes+(next.lanes===1?' lane':' lanes'):'Direct';
   const risk=next.risk.peak?(next.risk.heat?' · Heat risk':' · Radiation risk'):'';
   action+='<p>'+via+risk+'</p>'+button('After exit · Dock at '+DisplayNames.text(next.port.name),'lanedock:'+next.port.id,'smallBtn');
  }else action+='<p>No eligible ports. Choose a flight target on the local chart.</p>';
  if(mouth.destination&&arrivalDestination({target:chartHelmContact(mouth),kind:'contactdock'})===mouth){
   action+='<p>Turning back exposes your ship until you re-enter the '+(mouth.kind==='gate'?'gate':'jump hole')+'.</p>'+
    button('After exit · Return to '+DisplayNames.text(mouth.destination),'contactdock:'+mouth.id,'smallBtn');
  }
 }
 return '<section class="arrival-watch"><strong>Exit traffic · '+esc(DisplayNames.text(p.system))+'</strong><p>'+
  esc(arrivalWatchList(crews))+'</p>'+action+'</section>';
}
