'use strict';

// The receipt is historical. A later search adds a separate entry and
// releases the number for future crews without rewriting that day's roll.
function missingSeats(note){
 return (note.lost||[]).filter(n=>!note.returned?.includes(n));
}
function reliefReceipts(){return [...(p.patrolPost||[]),p.lastPatrolCall].filter(Boolean)}
function searchOffer(){
 if(!p.port||p.mission||p.reliefSearch)return;
 const calls=reliefReceipts(),local=calls.filter(n=>n.sent>0&&n.port===p.port&&n.system===p.system);
 const loss=local.find(n=>missingSeats(n).length);
 if(loss)return {note:loss,number:missingSeats(loss)[0]};
 const crew=local.findLast(n=>!n.lost?.length&&!calls.some(other=>other.ship===n.ship&&(other.drill||missingSeats(other).length)));
 if(crew)return {note:crew,number:0};
}
function searchReport(n){
 const line=n.returned?.length?'Search desk · Returned to duty · '+n.returned.map(k=>n.ship+' '+k).join(', '):
  n.drill?'Search desk · Practice capsule recovered. The next shift has your two bearings.':'';
 return line?'<p>'+esc(line)+'</p>':'';
}
function searchAtHome(s){return p.system===s.system&&p.port===s.port}
function searchBrief(s){
 if(s.phase==='home')return (s.number?s.name+' is aboard.':'Practice capsule aboard.')+' Return to the bar at '+s.port+' for handover.';
 if(p.system!==s.system)return 'Return to '+s.system+' to resume '+s.name+'’s search.';
 if(s.phase==='pod')return 'Fly to the cross fix. Use the tractor (B) within 1.5 km of the capsule.';
 if(s.phase==='cross')return 'Cross the first bearing by at least 35°. Follow the second marker or choose your own crossing. Slow below 80 m/s for two seconds.';
 return 'Fly to the first marker. Stay within 500 m and below 80 m/s for two seconds to take a bearing.';
}
function searchLog(){
 const s=p.reliefSearch;
 return s?'<section class="section"><h2>Search desk · '+esc(s.name)+'</h2><p>'+esc(controlText(searchBrief(s)))+
  ' Use Controls → Nav in flight.'+(p.mission?' Search paused during your assignment.':'')+'</p></section>':'';
}
function searchDesk(){
 if(p.mission||residentVisit()?.selected)return '';
 const s=p.reliefSearch,offer=searchOffer();
 if(!s&&!offer||s&&!searchAtHome(s))return '';
 const panel=(title,body)=>'<article class="leftcard section search-desk"><span class="eyebrow">Search desk · Relief crews</span><h2>'+
  esc(title)+'</h2>'+body+'</article>';
 if(s){
  const home=s.phase==='home';
  return panel(s.name,'<p>'+esc(controlText(searchBrief(s)))+'</p>'+(home?
   button(s.number?'Sign the pilot back in':'Return the practice capsule','reliefsearch:handover','act primary'):
   '<p>Launch and choose Controls → Nav → Search.</p>'+button('Leave the watch with Dispatch','reliefsearch:leave','smallBtn')));
 }
 const {note,number}=offer,title=note.ship+(number?' '+number:' · Recovery drill');
 const message=number?'We left that number blank on the board. A capsule is still calling on the watch channel. Two bearings should tell us where to send you.':
  'Every seat came home. Before the next shift, will you try finding a practice capsule with its main transmitter out?';
 return panel(title,'<p>'+esc(message)+'</p><p>Launch, open Controls → Nav and choose Search. Take two bearings at low speed, tractor the capsule and return here. No cargo space needed.</p>'+
  button(number?'Take the search':'Fly the drill','reliefsearch:take','act'));
}
function searchSweepClear(origin,cross,pod){
 // Leave a listening area around each fix and a narrower path between
 // them. The outbound and homeward journeys still use normal navigation.
 const margin=Math.max(30,pilotModelRadius()+12);
 const blocks=(pos,r)=>dist(origin,pos)<r+800||dist(cross,pos)<r+800||dist(pod,pos)<r+800||
  segmentGap(origin,cross,pos)<r+margin||segmentGap(cross,pod,pos)<r+margin;
 for(const z of hazardZones)if(z.star&&blocks(z.star.lethalCenter||z.pos,Math.max(z.r,z.star.lethalRadius||0)))return false;
 for(const e of world){
  // The live basalt cache covers only the pilot's current neighbourhood.
  // Survey those cells below so the result is independent of the cache.
  if(e.dead||e.spireCell||!['planet','star','sun','gate','hole','station','installation','rock','lane'].includes(e.kind))continue;
  const body=e.kind==='station'&&hasFixedBerth(e)?berthBodyRadius(e):0;
  if(blocks(e.pos,Math.max(e.r||0,e.avoidRadius||0,body||0)))return false;
 }
 return !chartedBrassSpire()||!spireLegBlocked(origin,cross,margin)&&!spireLegBlocked(cross,pod,margin);
}
function searchLayout(note,number){
 const home=laneRoutePort(note.port),loss=note.fixes?.[number];
 if(!home)return;
 const rand=seeded([note.ship,number,patrolMailId(note),note.system,p.hullRegistry].join('/'));
 const heading=rand()*2*Math.PI;
 const base=home.kind==='planet'?navigationPoint(home):home.pos;
 const outward=V.sub(base,home.pos);
 // An older letter may predate flight recorder positions. Use the
 // rescue service's sweep area for those cases and practice flights.
 // A basalt field often rules out most headings. Try more bearings
 // before moving a known signal, then try a nearby offset and a sweep.
 const fixed=loss?64:0,nearby=loss?fixed+32:0;
 for(let i=0;i<nearby+64;i++){
  const a=heading+i*2.4,ray=[Math.sin(a),0,Math.cos(a)],right=[ray[2],0,-ray[0]];
  const recorded=i<nearby;
  if(!recorded&&V.dot(ray,outward)<0)continue;
  const origin=recorded?V.add(loss,V.mul(right,i<fixed?0:1200)):V.add(base,V.mul(ray,6800+rand()*5100));
  const distance=3500+2000*rand(),height=rand()*1400-700;
  const pod=V.add(V.add(origin,V.mul(ray,distance)),[0,height,0]);
  const cross=V.add(V.add(origin,V.mul(right,distance*1.33)),[0,height*.5+600,0]);
  if(searchSweepClear(origin,cross,pod))return {origin,cross,pod};
 }
}
function searchAction(key){
 const s=p.reliefSearch;
 if(mode==='flight'){
  if(key!=='plot'||flight.consolePage!=='Nav'||!searchActive()||warp||transit)return;
  const mark=searchMark(s);
  if(!mark)return;
  setConsolePage('close');focusId=mark.id;
  // Outside an earning interval the campaign only allows direct docking.
  if(s.phase==='home'&&!canRouteToBerth(mark))maneuver('dock',mark);
  else if(!plotLocalCourse(mark,s.phase==='home'))notify('Search course unavailable · Check the selected contact');
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||p.mission||residentVisit()?.selected)return;
 if(!s){
  const offer=searchOffer();
  if(!offer||key!=='take')return;
  const {note,number}=offer,layout=searchLayout(note,number);
  if(!layout){notify('No clear sweep area near this port');return}
  const name=note.ship+(number?' '+number:' drill');
  p.reliefSearch={name,number,letter:patrolMailId(note),system:p.system,port:p.port,phase:'origin',...layout};
  log('Search desk · '+name+' · '+searchBrief(p.reliefSearch));
 }else if(searchAtHome(s)){
  if(key==='leave'&&s.phase!=='home'){
   log('Search desk · Dispatch has the watch for '+s.name+'.');clearSearchMarks();delete p.reliefSearch;
  }else if(key==='handover'&&s.phase==='home'){
   const note=reliefReceipts()[s.letter];
   if(!note||note.system!==s.system||note.port!==s.port)return;
   if(s.number){
    if(!missingSeats(note).includes(s.number))return;
    (note.returned??=[]).push(s.number);
   }else note.drill=true;
   note.searchAfter=reliefReceipts().filter(n=>n.ship===note.ship&&Number.isInteger(n.sent)).length;
   log(s.number?s.name+' signed the search book in person. That number can fly again.':
    s.name+' · The next shift is using my track for their first lesson.');
   notify(s.number?s.name+' · Back on the roster':'Practice capsule handed over');
   delete p.reliefSearch;sound('scan');
  }else return;
 }else return;
 refreshStation();save();
}
function searchActive(){
 return p.reliefSearch&&p.system===p.reliefSearch.system&&!p.mission;
}
function searchNav(){
 const s=p.reliefSearch;
 return searchActive()?button('Search · '+(s.phase==='home'?'Return to '+s.port:s.name),'reliefsearch:plot','receiver-open'):'';
}
function clearSearchMarks(){
 for(const e of world)if(e.reliefFix&&!e.dead){
  if(flight.auto===e.id||flight.localCourse?.destination===e.id)manualFlight(false);
  e.dead=true;flight.tractorTargets?.delete(e);
  if(focusId===e.id)focusId=null;
 }
}
function searchMark(s){
 if(s.phase==='home')return laneRoutePort(s.port);
 const present=world.find(e=>e.reliefFix===s.phase&&!e.dead);
 if(present)return present;
 const label={origin:'First bearing',cross:'Second bearing',pod:'Cross fix'}[s.phase];
 return add('waypoint',s.name+' · '+label,s[s.phase].slice(),{r:8,reliefFix:s.phase});
}
function searchCapsule(s){
 return world.find(e=>e.reliefFix==='capsule'&&!e.dead)||
  add('salvage',s.name+' · '+(s.number?'Escape pod':'Practice pod'),s.pod.slice(),
   {reliefFix:'capsule',rescuePod:true,r:4,scale:2.6});
}
// Keep the moving pod with the current flight, separate from the fixed
// intersection of the bearings. Docking ends a tow but preserves the fix.
function savedReliefContact(){
 if(!searchActive()||warp||transit)return {};
 const pod=world.find(e=>e.reliefFix==='capsule'&&!e.dead);
 return {reliefContact:{focus:target()?.reliefFix,pos:pod?.pos.slice(),tractor:pod?.tractor}};
}
function restoreReliefContact(record){
 if(!searchActive()||p.port||p.reliefSearch.phase==='home')return;
 const s=p.reliefSearch,mark=searchMark(s);
 flight.searchWatch=true;
 if(record?.focus===s.phase)focusId=mark.id;
 if(s.phase!=='pod')return;
 const pod=searchCapsule(s);
 if(record?.pos?.length===3&&record.pos.every(Number.isFinite)){
  pod.pos=record.pos.slice();restoreTractorPull(pod,record.tractor);
 }
 if(record?.focus==='capsule')focusId=pod.id;
}
function searchBearing(s){
 const a=V.unit(V.sub(s.pod,s.first)),b=V.unit(V.sub(s.pod,flight.pos));
 return Math.acos(clamp(Math.abs(V.dot(a,b)),0,1))*180/Math.PI;
}
function searchEligible(s){
 return s.phase==='origin'?dist(flight.pos,s.origin)<=500:
  dist(flight.pos,s.first)>=1500&&dist(flight.pos,s.pod)<=9600&&searchBearing(s)>=35;
}
function searchOrders(s){
 if(s.phase==='home')return [s.name+' · Return to '+s.port,'Open the bar to sign the search book.'];
 if(s.phase==='pod')return [s.name+' · Recover the capsule','Use B within 1.5 km · Controls → Nav → Search'];
 const cross=s.phase==='cross',near=searchEligible(s);
 const title=s.name+(cross?' · Crossing '+Math.floor(searchBearing(s))+'° / 35°':' · First bearing');
 return [title,near?V.len(flight.vel)>=80?'Slow below 80 m/s':'Listening · '+Math.floor(50*(s.listen||0))+'%':
  cross?'Fly across the signal · Controls → Nav → Search':'Reach the marker within 500 m · Controls → Nav → Search'];
}
function drawSearchReceiver(w,h,g,visible,occupied){
 const s=p.reliefSearch;
 if(s.phase==='home'||flight.sequence||transit||warp)return;
 const size=clamp(Math.round(w/109),11,15),half=Math.ceil(size*7.1);
 const slot=[[.30,.34],[.70,.34],[.5,.28],[.5,.38]].find(([x,y])=>
  x*w>half&&(1-x)*w>half&&(!visible||visible(x*w,y*h,half,size*2)));
 if(!slot)return;
 const x=slot[0]*w,y=slot[1]*h;
 let status,caption,level;
 if(s.phase==='pod'){
  const pod=world.find(e=>e.reliefFix==='capsule'&&!e.dead);
  if(!pod)return;
  const range=dist(flight.pos,pod.pos);
  caption='CAPSULE · '+Math.ceil(range)+' m';
  status=pod.tractor?'HAULING':inTractorRange(pod)?'TRACTOR ['+pilotKey('KeyB')+']':'CLOSE TO 1.5 km';
  level=pod.tractor?1-(pod.tractor.haul??1):0;
 }else{
  const cross=s.phase==='cross',ready=searchEligible(s);
  caption=cross?'CROSS · '+Math.floor(searchBearing(s))+'° / 35°':'BEARING 1 / 2';
  level=(s.listen||0)/2;
  status=ready?V.len(flight.vel)>=80?'SLOW BELOW 80 m/s':'LISTENING':
   !cross?'CLOSE TO 500 m':dist(flight.pos,s.first)<1500?'MOVE 1.5 km AWAY':
   dist(flight.pos,s.pod)>9600?'RETURN TO SIGNAL':'CROSS THE SIGNAL';
 }
 g.save();g.textAlign='center';g.font='700 '+size+'px ui-monospace,monospace';
 for(const [text,dy,ink] of [[caption,-.5,'#dbecf9'],[status,1.45,level?'#85fce6':'#ffca7c']]){
  g.fillStyle=ink;projectedText(g,text,x,y+size*dy);
  occupied.push({x,y:y+size*dy,half,clearance:size+5});
 }
 for(let i=0;i<12;i++){
  g.fillStyle=i<12*level?'#85fce6':'#456477';
  g.fillRect(x+(i-6)*size,y,size-2,3);
 }
 g.restore();
}
function updateReliefSearch(dt){
 const s=p.reliefSearch;
 if(!s||mode!=='flight'||warp||transit||flight.sequence)return;
 if(!searchActive()){if(flight.searchWatch)clearSearchMarks();delete flight.searchWatch;return}
 if(s.phase==='home')return;
 flight.searchWatch=true;
 const mark=searchMark(s);
 if(s.phase==='pod'){
  const pod=searchCapsule(s);
  if(focusId===mark.id&&inTractorRange(pod))focusId=pod.id;
  return;
 }
 if(!searchEligible(s)||V.len(flight.vel)>=80){s.listen=0;return}
 s.listen=(s.listen||0)+dt;
 if(s.listen<2)return;
 if(s.phase==='origin'){s.first=flight.pos.slice();s.phase='cross'}else s.phase='pod';
 const tracking=focusId===mark.id||flight.auto===mark.id;
 clearSearchMarks();delete s.listen;
 const next=searchMark(s);
 if(tracking)focusId=next.id;
 sound('scan');notify((s.phase==='cross'?'First bearing recorded':'Capsule located')+' · Controls → Nav → Search',5000);
 log(s.name+' · '+searchBrief(s));save();
}
function carryReliefPilot(e){
 const s=p.reliefSearch;
 if(!searchActive()||s.phase!=='pod'||e.dead||e.reliefFix!=='capsule')return false;
 clearSearchMarks();s.phase='home';
 notify(s.name+' aboard · Return to '+s.port+' bar',5500);
 log(searchBrief(s));sound('scan');save();return true;
}
