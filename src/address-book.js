'use strict';

// Conversations and landing stamps are already part of the pilot record.
// Rebuild the directory from those, without generating anyone's next shift.
let addressView='people';
let addressSearch='';
// Older pilots knew the topic but kept the attribution only in the last
// fifty log entries. A topic can be shared by several people and ports.
function recoverBarNotes(){
 const sources=new Map(),ports=new Set();
 const landed=Object.values(p.notebook||{});
 // A docked legacy pilot can resume before the first notebook landing stamp.
 if(p.port)landed.push({name:p.port,system:p.system,landed:true});
 for(const base of landed){
  if(!base?.landed||!p.residentHistory?.[base.name]||ports.has(base.name))continue;
  const room=residentRoomAt(base.system,base.name);
  if(!room)continue;
  ports.add(base.name);
  for(const person of room.people){
   if(!p.residentHistory[base.name][person.id]?.talks)continue;
   for(const [id] of person.rumors){
    if(!p.residentHeard[id]||!room.lines[id])continue;
    const text=person.name+' · '+room.lines[id];
    sources.set(text,sources.has(text)?null:[base.name,person.id,id]);
   }
  }
 }
 p.barNotes=[];
 for(const text of new Set(p.log||[])){
  const source=sources.get(text);
  if(source)p.barNotes.push(source);
 }
}
function pilotAddresses(){
 const people=[],introductions=new Map(),ports=new Set(),rooms=new Map();
 function lead(faction,location,person){
  if(!introductions.has(faction))introductions.set(faction,[]);
  introductions.get(faction).push({location,person});
 }
 for(const [key,base] of chartBaseEntries()){
  if(!base.landed)continue;
  const {system,name}=base,port=systemByName(system).ports?.find(site=>site.name===name);
  if(!port||ports.has(name))continue;
  ports.add(name);
  const room=residentRoomAt(system,name);
  const location={key,system,name,closed:factionDisposition(factionStanding(port.owner))==='Hostile'};
  if(!room||room.publicBroker){
   for(const faction of brokerOffers(name))lead(faction,location);
  }
  const school=p.swimSchool;
  if(school&&name===swimPorts.slate[1]&&system===swimPorts.slate[0]){
   people.push({location,person:{name:'Ora Pell',role:'Freight foreman'},note:school.told?
    (school.class==='night'?'Booked her second lesson.':'First name on the list for the next class.'):'Spent her first shore leave on a towel with her boots on.'});
  }
  if(school?.class&&name===swimPorts.indigo[1]&&system===swimPorts.indigo[0]){
   people.push({location,person:{name:'Tavi Sess',role:'Swimming instructor'},note:school.class==='night'?'Keeps a key to the gallery shutters.':'His oldest pupil was eighty.'});
  }
  if(room===hearthResidentRoom&&p.hearthPost?.card){
   people.push({location,person:{name:'Bess Lask',role:'Sorting clerk'},note:postcardNote(p.hearthPost.card)});
  }
  if(!room)continue;
  rooms.set(name,{room,location});
  for(const [id,memory] of Object.entries(p.residentHistory?.[name]||{})){
   const person=room.byId.get(id);
   if(!person||!memory?.talks)continue;
   const note=memory.introduced===false?'They wouldn’t talk to me.':
    id===haroSeat&&p.hearthPost?.card?.delivered?'He brought the sorting lamp from Hearth. '+postcardNote(p.hearthPost.card):
    room===quietResidentRoom&&person===quietResidents[0]&&p.lastOrders?orderNotes():
    (person===liftOperator||room===liftRoom&&id==='mo')&&p.liftBook?liftNote():
    room===yardBellRoom&&id==='arlen'&&p.yardBells?controlText(yardBellNote()):
    room===laundryRoom&&id==='hettie'&&laundryOpen()?laundryNote():
    room===quayRoom&&id==='wynn'&&quayNote()?quayNote():
    room===scholarRoom&&id==='denby'&&(nightClassState()||bicycleNote())?
     [bicycleNote(),nightPlateNote(),paperNote()].filter(Boolean).join(' '):
    memory.missionTitle?memory.missionTitle+' · '+(memory.missionResult||'on file'):
    room===anchorRoom&&id==='paz'&&anchorRelief()?'I saw him get a hot breakfast.':
    room===anchorRoom&&id===p.anchorBell?'Took the lift bell for Paz.':person.intro;
   people.push({location,person,note});
   for(const faction of person.bribes||[]){
    if(memory.introductions?.includes(faction))lead(faction,location,person);
   }
  }
  if(room===anchorRoom&&breakfastPilot()&&p.anchorBreakfast){
   people.push({location,person:{name:'Dima Tavel',role:'Night clerk'},note:p.anchorTold?'Her dad takes the Sunday shift.':'She kept the hotel copy of the breakfast bill.'});
  }
  if(room===hearthResidentRoom&&breakfastPilot()&&['post','send'].includes(p.anchorBreakfast)){
   people.push({location,person:{name:'Ilan Tavel',role:'Retired porter'},note:p.anchorTold?'He can still get the staff fare.':breakfastNote()});
  }
 }
 // A moving carrier may have left its original system. Retain a receipt
 // without inventing a permanent chart destination for the customer.
 for(const name of Object.keys(p.introductionReceipts||{})){
  if(!introductions.has(name)&&factionLedgerIndex.has(name)&&introductionReceipt(name))introductions.set(name,[]);
 }
 const tips=[];
 for(const entry of p.barNotes||[]){
  if(!Array.isArray(entry))continue;
  const [port,speaker,id]=entry,source=rooms.get(port);
  const person=source?.room.byId.get(speaker);
  if(!person||!p.residentHistory?.[port]?.[speaker]?.talks||!p.residentHeard?.[id]||
     !person.rumors.some(([topic])=>topic===id))continue;
  const line=source.room.lines[id];
  if(line)tips.push({location:source.location,person,line,clip:VoiceBank.clips[VoiceBank.key(line,person.name)]});
 }
 return {people,introductions,tips};
}
function addressLink(location){
 const {name,system,key,closed}=location;
 const disabled=!knownSystems().has(system)||system===p.system&&!world.some(e=>e.name===name&&isChartPort(e)&&chartContactVisible(e));
 return '<div class="address-place"><span>'+esc(name)+' · '+esc(system)+(closed?' · Hostile port':'')+'</span>'+
  button(system===p.system?'Local chart':'Sector chart','addressmap:'+encodeURIComponent(key),'smallBtn','Show '+name+' · '+system+' on chart',disabled)+'</div>';
}
function addressBookPage(reset){
 const {people,introductions,tips}=pilotAddresses();
 if(reset){addressView=people.length?'people':'brokers';addressSearch=''}
 const atBar=addressView==='people',heard=addressView==='tips';
 const tabs='<div class="tabs">'+[['people','People',people.length],['tips','Bar notes',tips.length],['brokers','Introductions',introductions.size]].map(([key,title,count])=>
  button(title+' · '+count,'addressview:'+key,'tab'+(addressView===key?' active':''))).join('')+'</div>';
 const cards=heard?tips.map(({location,person,line,clip},index)=>
  '<article class="card"><span class="eyebrow">'+esc(person.role)+'</span><h3>'+esc(person.name)+'</h3>'+
  '<p class="small">'+esc(person.faction)+'</p><p class="address-quote">“'+esc(line)+'”</p>'+
  (clip&&prefs.voice?'<div class="actions">'+button('Listen','addressplay:'+index,'smallBtn','Listen to '+person.name)+
   button('Stop','addressplay:stop','smallBtn','Stop playback')+'</div>':'')+addressLink(location)+'</article>'):
  atBar?people.map(({location,person,note})=>
  '<article class="card"><span class="eyebrow">'+esc(person.role)+'</span><h3>'+esc(person.name)+'</h3>'+
  (person.faction?'<p class="small">'+esc(person.faction)+' · '+standingText(factionStanding(person.faction))+'</p>':'')+
  '<p>'+esc(note)+'</p>'+addressLink(location)+'</article>'):
  [...introductions].sort(([a],[b])=>factionStanding(a)-factionStanding(b)||DisplayNames.text(a).localeCompare(DisplayNames.text(b))).map(([name,leads])=>{
   const rep=factionStanding(name),price=reconciliationCost(name),short=price-p.credits,paid=introductionReceipt(name);
   return '<article class="card"><span class="eyebrow">'+factionDisposition(rep)+' · '+standingText(rep)+'</span><h3>'+esc(name)+'</h3>'+
    (paid?'<p>Last introduction · '+esc(paid.source)+' at '+esc(paid.port)+' · '+num(paid.price)+' cr paid</p>':'')+
    '<p>'+(!leads.length?'Prior payment only · no current contact on file':rep>=brokerStanding?'Already friendly':num(price)+' cr to reach +60'+(short>0?' · '+num(short)+' cr short':''))+'</p>'+
    leads.map(({location,person})=>'<div class="small">'+(person?esc(person.name)+' · previous offer':'Bar broker')+'</div>'+addressLink(location)).join('')+'</article>';
  });
 const line=heard?'Things people told me over a drink, newest first. The chart shows where we spoke.':
  atBar?'People I’ve spoken to in port. The regulars work different shifts.':
  'Public desks at ports I’ve landed at and offers I’ve heard in person. Check the price and rival factions before paying at the bar.';
 const search=cards.length?'<input class="address-search" type="search" aria-label="Search address book" placeholder="'+(heard?'Words, speaker or port':'Name, port or faction')+'" maxlength="70" value="'+esc(addressSearch)+'">':'';
 shell('Pilot log','Address book',search+'<p class="small">'+line+'</p><div class="address-cards">'+
  (cards.join('')||'<article class="card">'+(heard?'Ask around at a bar. I’ll keep the rumors here.':atBar?'Talk to someone at the bar to add a name.':'Visit a broker or ask around at the bar.')+'</article>')+'</div>'+
  '<p class="address-empty" role="status" hidden>No matching entries.</p>','',tabs);
 const field=ui.querySelector('.address-search');
 if(field&&cards.length){
  // On Back the search runs before the presentation-name observer.
  // Translate each field separately so adjacent text cannot swallow a name.
  const rows=Array.from(ui.querySelectorAll('.address-cards article'),card=>({
   card,text:Array.from(card.querySelectorAll('h3,p,span,.small'),e=>DisplayNames.text(e.textContent)).join(' ').toLowerCase()
  }));
  const filter=()=>{
   addressSearch=field.value;
   const query=addressSearch.trim().toLowerCase();
   let shown=0;
   for(const {card,text} of rows){
    card.hidden=!text.includes(query);
    if(!card.hidden)shown++;
   }
   ui.querySelector('.address-empty').hidden=!!shown;
  };
  field.addEventListener('input',()=>{if(heard)AudioDeck.stopConversation();filter()});
  if(addressSearch)filter();
 }
}
function addressBookAction(action,key){
 if(mode!=='menu'||page!=='addresses')return;
 if(action==='addressplay'){
  if(addressView!=='tips')return;
  if(key==='stop'){AudioDeck.stopConversation();return}
  if(!prefs.voice||!/^\d+$/.test(key))return;
  const tip=pilotAddresses().tips[key];
  if(tip?.clip)AudioDeck.playConversation(tip.person.name,[tip.line]);
  return;
 }
 if(action==='addressview'){
  if(!['people','brokers','tips'].includes(key))return;
  if(addressView==='tips')AudioDeck.stopConversation();
  addressView=key;addressSearch='';addressBookPage(false);setFocusAction(action+':'+key);return;
 }
 const base=chartBaseEntries().find(([id])=>encodeURIComponent(id)===key)?.[1];
 if(!base?.landed||!knownSystems().has(base.system))return;
 const here=base.system===p.system,port=here&&world.find(e=>e.name===base.name&&isChartPort(e)&&chartContactVisible(e));
 if(here&&!port)return;
 mapChoice=base.system;
 Object.assign(chart,{level:here?'local':'sector',selected:port?.id,filter:'all',query:'',offset:[0,0],placingWaypoint:false});
 chart.zoom=chartOverviewZoom();
 openPage('map');
}
