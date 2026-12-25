'use strict';

// Ew04_01_Base in mbases.ini. The two hunters' work is independent of the mission terminal.
const quietGuild='Bounty Hunters Guild',quietHost='Zoners',quietPrivateers='Corsairs';
const quietHuntRows=[[133201,2],[133202,2],[133203,3],[133204,2],[133205,3],[133206,3],[134319,3]];
const quietPrivateerRows=[[133207,2],[133208,2],[133209,3],[133210,2],[133211,2],[133212,3],[133213,2],[133214,3]];
const quietStationRows=[[133216,1],[133217,1],[133218,1],[133219,1],[133220,2],[133221,2]];
const quietHunters={faction:quietGuild,bribes:[quietHost,quietGuild],misn:[8.110100,15.197413]};
const quietSmugglers={faction:quietPrivateers,bribes:[quietPrivateers,quietHost],rumors:quietPrivateerRows};
const quietResidents=[
 {id:'ew0401_fix_bartender',name:'Oren Pell',role:'Bartender',faction:quietHost,rumors:quietStationRows,bribes:[quietPrivateers,'Red Hessians',quietHost,quietGuild],intro:'Leave your glass on the brass strip when you’re done. If somebody moves it back to you, they’ve bought the next one.'},
 {id:'ew0401_bounty_001_f',name:'Sela Ward',role:'Hunter',...quietHunters,rumors:[...quietHuntRows,[134313,3],[134314,3]],tip:true,intro:'I leave a chair empty when I’m working. Sit down. I’ve got a few minutes before the next shift comes in.'},
 {id:'ew0401_bounty_002_f',name:'Mina Arata',role:'Tracker',...quietHunters,rumors:[...quietHuntRows,[134319,3]],intro:'Move the lamp a little? My night vision takes ages to come back, and I’m due out again soon.'},
 {id:'ew0401_corsairs_001_f',name:'Isla Corven',role:'Quartermaster',...quietSmugglers,intro:'I had three crates of filters when I left the ship. I’ve traded two before I’ve even ordered a drink.'},
 {id:'ew0401_corsairs_002_f',name:'Leda Varo',role:'Pilot',...quietSmugglers,intro:'That seat rocks on one foot. Tuck this coaster under it. There. Now we can talk.'},
 {id:'ew0401_corsairs_003_m',name:'Tomas Rell',role:'Deck chief',...quietSmugglers,rumors:quietPrivateerRows.filter(([id])=>id!==133212),intro:'You can hear an outbound tug through this wall. It rattles the glass before the board even calls its slot.'},
 {id:'ew0401_zoners001_m',name:'Ansel Vale',role:'Survey hand',faction:quietHost,rumors:quietStationRows,tip:true,intro:'I used to spend shore leave looking out those windows for my ship. Funny how long it takes to stop doing that.'},
 {id:'ew0401_zoners002_m',name:'Daro Keene',role:'Freight pilot',faction:quietHost,rumors:quietStationRows,intro:'You can tell the greenhouse crew by the soil in their cuffs. Best smell in the place when they get off shift.'}
];
const quietResidentById=new Map(quietResidents.map(person=>[person.id,person]));
const residentReplies={
 returning:'Good to see you again.',
 coldFirst:'You fly with people I don’t trust. Find another seat.',
 coldReturn:'I remember you. We still have nothing to discuss.',
 mission:{
  active:'Your assignment is still open. I’ll be here when the work is done.',
  success:'I got the receipt. You brought that assignment in cleanly.',
  failed:'The report came in. We lost that one.',
  abandoned:'The watch sent your assignment back unsigned. I had to find another pilot.'
 },
 alreadyKnown:'You already have these coordinates.',
 shortPayment:'Come back with the full amount and we can finish the deal.',
 baseReport:'Your copy is on the base directory.',
 coordinates:'There. The exact approach is on your nav map now.',
 introduction:faction=>'I’ve made the call. You can check your transponder with '+DisplayNames.text(faction)+'.'
};
// Original floor X/Z in metres. Orientation is the native forward row (X,Z).
const quietBarSeats={
 counter:[-5.665466,1.541412,.554862,.831942],
 '4-01':[-1.725534,3.375890,1,.000402], '4-02':[-11.266341,-1.061173,-.009922,.999951],
 '5-01':[-1.721720,-4.249398,.999998,.001737], '5-02':[3.369936,-4.242280,.999998,.001737],
 '5-03':[11.236045,2.730559,-.002920,.999996]
};
const quietRumorLines={
 133201:'Running west? Cut through the broken rock to Rift-41. A Privateer patrol could still pick you up there, but at least you can keep clear of their home system.',
 133202:'The medical freighters paid for my last sortie. Their watch had been looking for Castaways. The ships that actually hit their loading bay wore Privateer colors.',
 133203:'There’s a passage to Hollow Crown under that southern cloud. Turn off any work lights you don’t need. Some of the returns down there follow you.',
 133204:'I’ve got a face from an old arrest sheet and a name nobody wants to say. Varo Noll. His engine was serviced here two docks ago.',
 133205:'My brother filed his first southern warrant. I know because he sent our mother the receipt. I’m hoping to catch him here before he flies it alone.',
 133206:'Under the Legion I used to watch this same lane through a gun sight. I left when the officers started selling protection. The Guild pays me for the watch now.',
 133207:'Veil-17 is where we break the seal on artifact cargo. The eastern cloud has the passage. A crate with a jade chalk mark goes through a second fence aboard the liner.',
 133208:'Those little figures in the southern cloud fed my grandparents. Leave them for the crews with a claim, or be ready to explain what they’re doing in your hold.',
 133209:'You’ll find our way home under the southern cloud. Hailing before you enter is polite. Getting an answer before you enter is wise.',
 133210:'We buy enough food here to fill a tender. The council wants growing domes of its own. Somebody still has to teach us to keep a tomato alive.',
 133211:'See the fine marks on that cylinder? Directorate tooling. The scrappers bring our yard engine seals from the same shops. I can give you the yard’s name.',
 133212:'I’ve still got both my sons’ launch tags. One went down on a Legion run. The other followed a faulty range reading on his proving flight. I check my instruments twice.',
 133213:'A lone hauler has to cross a lot of empty sky before the harbor watch can read its number. I’d keep that cargo manifest folded if I were you.',
 133214:'House rule here. If I recognize a hunter who’s shot at me, he can finish his drink. Once he clears the traffic lights, he has to watch behind him again.',
 133216:'Our greenhouse shifts start before the docks wake up. By breakfast the freight crews have boxed the first crop for Veil-17 and Rift-41.',
 133217:'Half the drives around this table would be waiting on parts without the scrappers. Their last tug brought seal kits and a whole pallet of kettles.',
 133218:'The medical port buys our sealed specimens and polymers. On the way back we give its medicines a whole refrigerated locker, even on a short run.',
 133219:'Rift-41 got fertilizer through when one of our harvests went bad. Next time they need hose couplings or a warm berth we’ll remember who showed up.',
 133220:'People ask me where the Privateer passage opens. I tell them our clocks skip in the southern cloud. Take the hint.',
 133221:'The artifacts on those scopes already have owners. One of our crews brought a piece home once. It cost them a month’s freight just getting it back where it belonged.',
 134313:'An old Guild skipper had served on a Privateer ship. He could predict where a wing would turn. A scout found his empty cockpit in the southern cloud.',
 134314:'The first survey sent a case of odd stones back to the university. The courier made it. The survey ship went into the eastern cloud and never filed another report.',
 134319:'There was a hunter out on Rift-41 who could read an entire patrol by its engine noise. His last transmission was a pressure alarm. Nobody heard a shot.'
};

function atQuietHollow(){return p?.port==='Freeport 9'&&p.system==='Omicron Theta'}
const quietResidentRoom={key:'quietBar',arrivals:'quietBarArrivals',seats:quietBarSeats,people:quietResidents,byId:quietResidentById,density:4,
 weights:[[quietPrivateers,30],[quietHost,50],[quietGuild,20]],lines:quietRumorLines,bounds:[-14,14,-6,5]};
const hearthResidentRoom={key:'hearthBar',arrivals:'hearthBarArrivals',seats:hearthResidentSeats,people:hearthResidents,byId:new Map(hearthResidents.map(q=>[q.id,q])),
 density:7,weights:hearthBarFactionWeights,lines:hearthResidentLines,bounds:[-5.4,.8,-3,8.3]};
function residentRoomAt(system,port){
 if(system==='Omega-7'||system==='Omega-11')return riftRoomAt(system,port);
 if(system==='Alaska'&&port===yardBellRoom.port&&(p.slot==='free'||p.slot==='classic'&&p.chapter>=13))return yardBellRoom;
 if(system==='Alaska'&&port===laundryRoom.port)return laundryRoom;
 if(system==='Cambridge'&&port==='Cambridge')return scholarRoom;
 if(system==='Leeds'&&port==='Leeds')return quayRoom;
 if(system==='Omicron Theta'&&port==='Freeport 9')return quietResidentRoom;
 if(system==='Galileo'&&port==='Padua Base')return tankRoom;
 if(system==='Galileo'&&port===ivoryRoom.port&&surveyPilotEligible())return ivoryRoom;
 if(system==='Kepler'&&port==='Ames Research Station')return spindleRoom;
 if(system==='Shikoku'&&port===liftRoom.port)return liftRoom;
 if(system==='Cortez'&&port==='Curacao')return anchorRoom;
 if(system==='Colorado'&&port==='Pueblo Station')return verdantRoom;
 if(system==='Colorado'&&port==='Denver')return bellowsRoom;
 if(system!=='New York')return null;
 if(port==='Manhattan')return hearthResidentRoom;
 return meridianResidentRoomFor(port);
}
function residentRoom(){return residentRoomAt(p?.system,p?.port)}
function residentVisit(){
 const room=residentRoom(),visit=room&&p[room.key];
 return room?.port&&visit?.port!==room.port?null:visit;
}
function quietResidentJobZones(){
 return (residentVisit()?.regulars||[]).flatMap(r=>r.offer?.job?.terminalZone?[r.offer.job.terminalZone.id]:[]);
}
function residentMissionOutcome(job,outcome){
 const issuer=job?.barPatron;if(!issuer)return;
 if(outcome==='success')recordPlatformHearing(job);
 const book=(p.residentHistory??={}),people=(book[issuer.base]??={}),entry=(people[issuer.id]??={talks:0});
 if(issuer.base===quayRoom.port&&outcome==='success'&&quayRoom.byId.get(issuer.id)?.misn)entry.quayReference=true;
 // An earned invitation survives the next posting, including on old saves
 // whose only record of a paid shift is the previous outcome.
 if(issuer.base==='Curacao'&&['dev','nel'].includes(issuer.id)&&
    (outcome==='success'||entry.missionResult==='success'))entry.harborWatch=true;
 if(issuer.base==='Padua Base'&&issuer.id==='pad'&&!entry.blackout){
  // Preserve the lead on older pilots before a fresh assignment replaces the title.
  if(blackoutStage()||(outcome==='success'&&job.terminalType==='recover'&&job.steps?.[0]?.criticalId===57))
   entry.blackout='report';
 }
 entry.missionResult=outcome;entry.pendingResult=outcome;entry.missionTitle=job.title;
}
function quietCanTalk(person){return person===residentRoom()?.people[0]||factionStanding(person.faction)>=0}
function quietIntroduction(faction){
 const gain=brokerStanding-factionStanding(faction);
 return gain>0?{kind:'bribe',faction,price:reconciliationCost(faction),gain}:null;
}
function quietAvailableOffer(person,offer){
 if(!offer||!quietCanTalk(person)||p.residentHistory?.[p.port]?.[person.id]?.pendingResult==='active')return null;
 if(offer.kind!=='bribe')return offer;
 // Two people can offer the same introduction. A settlement at another
 // table also changes the price for that faction's allies and rivals.
 return person.bribes?.includes(offer.faction)?quietIntroduction(offer.faction):null;
}
function residentReportKnown(id){
 return marketReportKnown((residentRoom()?.reports||hearthBaseReports)[id]);
}
function quietDraw(rows,weight,roll){
 const die=Math.floor(roll()*32768)/32768;
 let ticket=Math.fround(die*rows.reduce((sum,row)=>sum+weight(row),0));
 return rows.find(row=>(ticket-=weight(row))<=0)||rows.at(-1);
}
function quietAssignOffer(person,roll,key){
 const own=factionStanding(person.faction),bribes=(person.bribes||[]).filter(f=>factionStanding(f)<brokerStanding);
 const stage=hearthRumorStage();
 const rumors=person.rumors.filter(([id,level,first=0,last=42])=>stage>=first&&stage<=last&&own>=level*20&&!p.residentHeard?.[id]&&person.rumorActive?.(id)!==false);
 const rumorWeight=([,level,first=0,last=42])=>first>0&&last<42?64:(level+1)*5;
 const knowledge=(person.knowledge||(person.tip?[[252714,50000,2]]:[])).filter(([id,,level])=>own>=level*20&&!p.residentHeard?.[id]&&!residentReportKnown(id));
 const categories=[];
 if(person.misn)categories.push(['mission',30]);
 if(bribes.length)categories.push(['bribe',20]);
 if(knowledge.length)categories.push(['knowledge',15]);
 if(rumors.length)categories.push(['rumor',Math.max(...rumors.map(rumorWeight))]);
 if(!categories.length)return null;
 const [kind]=quietDraw(categories,row=>row[1],roll);
 if(kind==='mission'){
  if(p.recruitment)return null; // The first ship is issued at Equipment.
  const job=residentMissionOffer(person,roll,key,quietResidentJobZones());
  return job?{kind,job}:null;
 }
 if(kind==='bribe')return quietIntroduction(bribes[Math.floor(roll()*bribes.length)]);
 if(kind==='knowledge'){const [id,price]=knowledge.length===1?knowledge[0]:knowledge[Math.floor(roll()*knowledge.length)];return {kind,price,id}}
 return {kind,id:quietDraw(rumors,rumorWeight,roll)[0]};
}
function quietEnterRoom(tab){
 if(tab!=='bar')AudioDeck.stopConversation?.();
 const room=residentRoom();if(!room)return;
 let visit=residentVisit(),changed=false;
 if(!visit){
  const counters=room.port?(p.regionalBarArrivals??={}):p,arrivalKey=room.port||room.arrivals;
  const arrival=(counters[arrivalKey]||0)+1;counters[arrivalKey]=arrival;
  if(room===yardBellRoom&&p.yardBells?.ending==='wire')sound('yard-bell',{notes:p.yardBells.pins.map(i=>yardBellKeys[i])});
  if(room===verdantRoom)advanceSupper(arrival);
  if(room===bellowsRoom)platformArrival(arrival);
  bellowsArrival(room);
  if(room===scholarRoom)nightClassReturn(arrival);
  if(room===quayRoom)quayLetter(arrival);
  if(room===quietResidentRoom&&p.lastOrders?.ending&&!p.lastOrders.encore&&arrival>p.lastOrders.arrival){
   p.lastOrders.encore=true;log('Last orders · '+orderNotes());
  }
  if(room===anchorRoom&&p.harborWatch?.claim==='book'){
   p.harborWatch.claim='settled';
   log('The early boat · Six pay envelopes came in for the night crews. Nel and Dev will want to see me.');
  }
  const key=p.port+'/'+arrival+'/'+p.hullRegistry;
  const person=room.people[0];
  visit=p[room.key]={key,entries:0,counter:{id:person.id,seat:'counter',offer:quietAssignOffer(person,seeded(key+'/counter'),key+'/counter')}};
  if(room.port)visit.port=room.port;
  changed=true;
 }
 // The mission and news terminals are physical hotspots in this same room.
 if(!['bar','dispatch','news'].includes(tab)){
  if(visit.regulars){delete visit.regulars;delete visit.paged;delete visit.selected;delete visit.greeting;delete visit.reply;delete visit.tab;delete visit.glasses;delete visit.bellScene;changed=true}
 }else{
  if(!visit.regulars){
   const key=visit.key+'/room/'+(++visit.entries),roll=seeded(key);
   const reserved=room===hearthResidentRoom?hearthReservedPlaces():[];
   const seats=Object.keys(room.seats).filter(seat=>seat!=='counter'&&!reserved.includes(seat));
   const onLift=liftShift(room),crew=onLift?[...room.people,liftOperator]:room.people;
   let pools=room.weights.map(([faction,weight])=>({
    weight,people:crew.filter((person,index)=>index>0&&person.faction===faction)
   }));
   visit.regulars=[];
   const waiting=onLift&&!p.liftBook.met?liftOperator.id:room===bellowsRoom&&visit.entries===1&&platformGuest();
   for(let i=0;i<room.density-1&&seats.length&&pools.length;i++){
    const guest=i===0&&waiting&&room.byId.get(waiting);
    const group=guest?pools.find(g=>g.people.includes(guest)):quietDraw(pools,g=>g.weight,roll);
    const person=group.people.splice(guest?group.people.indexOf(guest):Math.floor(roll()*group.people.length),1)[0];
    const seat=seats.splice(Math.floor(roll()*seats.length),1)[0];
    visit.regulars.push({id:person.id,seat,offer:quietAssignOffer(person,roll,key+'/'+person.id)});
    if(room.shareShift){
     for(const pool of pools)pool.people=pool.people.filter(other=>room.shareShift(person,other));
    }
    pools=pools.filter(q=>q.people.length);
   }
   changed=true;
  }
  if(visit.tab!==tab){visit.tab=tab;changed=true}
 }
 if(changed)save();
}
function quietOccupants(){
 const v=residentVisit();
 if(v.paged&&(residentRoom()===anchorRoom||residentRoom()===verdantRoom))return [v.counter,...v.regulars,v.paged];
 return p.recruitment?.bar===0?[...v.regulars]:[v.counter,...v.regulars];
}
function quietReveal(id){
 const room=residentRoom();
 if(room.fixes&&revealMeridianResidentFix(room,id))return;
 if(room===hearthResidentRoom||room.reports){hearthResidentReveal(id,room.reports);return}
 const flags=(p.residentMapFlags??={});
 const destination=({133201:'Omega-41',133203:'Omicron Gamma',133207:'Sigma-17',133209:'Omicron Gamma',133211:'Omicron Gamma',252714:'Omicron Gamma'})[id];
 if(!destination)return;
 const mask=id===252714?3:1;
 flags[p.system]=(flags[p.system]||0)|1;flags[destination]=(flags[destination]||0)|(id===133211?1:mask);
 p.knownSystems=[...new Set([...(p.knownSystems||[]),destination])];
 if(id===133211){
  const base='Tripoli Shipyard';flags[base]=(flags[base]||0)|1;recordObservation('station',[destination,base],base,'Local dockworker',{},destination);return;
 }
 const passage=passageKey(p.system,destination);flags[passage]=(flags[passage]||0)|mask;
 const e=world.find(e=>e.kind==='hole'&&e.destination===destination&&!e.dead);
 if(e){rememberLocation(e,id===252714?'Purchased coordinates':'Resident report');observeContact(e,id===252714?'Purchased coordinates':'Resident report')}
 else learnPassagePath([p.system,destination]);
}
// Rebuild the current exchange from the open seat. Replaying it must never
// consume an offer, roll a new shift or advance a mission reply.
function residentDialogue(person,seat){
 const visit=residentVisit(),room=residentRoom(),offer=quietAvailableOffer(person,seat.offer);
 const quote=offer?.kind==='bribe'?person.bribeLines?.[offer.faction]:
  offer?.kind==='knowledge'?person.reportLines?.[offer.id]||room.fixes?.[offer.id]?.quote:null;
 const witness=offer?.job?.platformSlip&&{speaker:'Ora Linn',line:platformLines.ora.check};
 return [visit.greeting,visit.reply||person.intro,...(room.speech?.(person)||[]),...breadSpeech(person),quote,witness]
  .filter(take=>take&&VoiceBank.clips[VoiceBank.key(take.line||take,take.speaker||person.name)]);
}
function quietTalk(resident){
 const person=residentRoom().byId.get(resident.id),visit=residentVisit(),book=(p.residentHistory??={}),people=(book[p.port]??={});
 const memory=(people[person.id]??={talks:0}),met=memory.talks++;
 visit.selected=person.id;delete visit.greeting;meetFaction(person.faction);
 const introduced=memory.introduced??!!met;
 if(quietCanTalk(person))memory.introduced=true;
 else memory.introduced=introduced;
 let reply=introduced?(person.returning||residentReplies.returning):person.intro;
 if(!quietCanTalk(person))reply=person.refusal?.[met?1:0]||(met?residentReplies.coldReturn:residentReplies.coldFirst);
 else if(memory.pendingResult&&person.misn){
  reply=person.missionReplies?.[memory.pendingResult]||residentReplies.mission[memory.pendingResult]||reply;
  if(memory.pendingResult!=='active')delete memory.pendingResult;
 }else if(resident.offer?.kind==='rumor'&&person.rumorActive?.(resident.offer.id)!==false){
  const id=resident.offer.id;reply=residentRoom().lines[id];if(!introduced)visit.greeting=person.intro;
  if(!p.residentHeard?.[id]){
   (p.barNotes??=[]).unshift([p.port,person.id,id]);
   (p.residentHeard??={})[id]=true;quietReveal(id);log(person.name+' · '+reply);
   for(const other of quietOccupants())if(other!==resident&&other.offer?.kind==='rumor'&&other.offer.id===id)other.offer=null;
  }
 }
 // A completed job can occupy the spoken reply while an introduction
 // is still visible under it. Remember exactly what Rook could see.
 const offer=quietAvailableOffer(person,resident.offer);
 if(offer?.kind==='bribe'){
  const offers=memory.introductions??=[];
  if(!offers.includes(offer.faction))offers.push(offer.faction);
 }
 if(person===liftOperator)liftWitness(person);
 if(residentRoom()===verdantRoom)supperVisit(person);
 if(residentRoom()===laundryRoom&&person.id==='hettie'&&['ears','receipt'].includes(laundryStage()))p.wardPost.shown=true;
 if(residentRoom()===scholarRoom&&person.id==='denby'){
  const plates=nightClassState();
  if(plates&&['dawn','echo'].includes(plates.phase)&&!plates.told){
   plates.told=true;log('One light less · '+nightPlateNote());
  }
 }
 visit.reply=reply;save();
 AudioDeck.playConversation(person.name,residentDialogue(person,resident));
}
function quietAccept(resident){
 const person=residentRoom().byId.get(resident.id),offer=quietAvailableOffer(person,resident.offer),visit=residentVisit();
 if(!offer)return;
 AudioDeck.stopConversation();delete visit.greeting;
 if(offer.kind==='mission'){
  const restriction=residentMissionRestriction(offer.job);
  if(restriction){visit.reply=restriction;save();return}
  const job=offer.job;resident.offer=null;startMission('job',0,job);
  if(p.mission?.def?.key!==job.key)resident.offer=offer;
  save();return;
 }
 if(offer.kind!=='bribe'&&offer.kind!=='knowledge')return;
 function confirm(line){visit.reply=line;save();AudioDeck.playConversation(person.name,[line])}
 if(offer.kind==='knowledge'&&(p.residentHeard?.[offer.id]||residentReportKnown(offer.id))){resident.offer=null;confirm(residentReplies.alreadyKnown);return}
 if(p.credits<offer.price){confirm(residentReplies.shortPayment);return}
 p.credits-=offer.price;
 if(offer.kind==='bribe'){
  changeReputation(offer.faction,offer.gain,'Introduction from '+person.name);
  recordIntroduction(offer.faction,offer.price,person);
  if(p.dispatchRevision||p.arrivalStandings){p.dispatchRefresh=(p.dispatchRefresh||0)+1;boardSeed=p.dispatchRefresh;terminalJobs()}
  visit.reply=person.receipts?.[offer.faction]||residentReplies.introduction(offer.faction);
  log(person.name+' · '+offer.faction+' introduction · '+num(offer.price)+' cr');
 }else{
  (p.residentHeard??={})[offer.id]=true;quietReveal(offer.id);
  for(const other of quietOccupants())if(other.offer?.kind==='knowledge'&&other.offer.id===offer.id)other.offer=null;
  const report=(residentRoom().reports||hearthBaseReports)[offer.id];
  visit.reply=person.reportReceipts?.[offer.id]||(report?residentReplies.baseReport:residentReplies.coordinates);
  log(person.name+' · '+(report?report[1]+' base report':(residentRoom().fixes?.[offer.id]?.title||'Hollow Crown passage')+' coordinates')+' · '+num(offer.price)+' cr');
 }
 resident.offer=null;save();
 AudioDeck.playConversation(person.name,residentDialogue(person,resident));
}

function quietSeatName(seat){
 const label=residentRoom()?.seatNames?.[seat];if(label)return label;
 if(seat==='counter')return 'Bar counter';
 if(seat.startsWith('table')||seat.startsWith('floor')){
  const [spot,index]=seat.split('-');return spot.startsWith('table')?'Window table · seat '+Number(index):'Aisle '+spot.at(-1)+' · place '+Number(index);
 }
 return 'Table '+seat[0]+' · seat '+Number(seat.slice(2));
}
function quietSeatPlan(){
 const occupants=quietOccupants(),room=residentRoom(),[left,right,bottom,top]=room.bounds;
 return '<div class="quiet-plan" aria-label="Bar seating plan">'+Object.entries(room.seats).map(([seat,[x,z,forwardX,forwardZ]])=>{
  const resident=occupants.find(q=>q.seat===seat),style='left:'+((x-left)/(right-left)*100)+'%;top:'+((top-z)/(top-bottom)*100)+'%;--seat-direction:'+Math.atan2(forwardX,forwardZ)+'rad';
  if(!resident)return '<span aria-hidden="true" class="quiet-seat empty" style="'+style+'"></span>';
  const person=residentRoom().byId.get(resident.id);
  return '<button type="button" class="quiet-seat" style="'+style+'" data-action="talkresident:'+person.id+'" title="'+esc(person.name+' · '+quietSeatName(seat))+'" aria-label="'+esc('Talk to '+person.name+' at '+quietSeatName(seat))+'">'+esc(person.name.split(' ').map(n=>n[0]).join(''))+'</button>';
 }).join('')+'</div>';
}
function quietOfferBody(person,assigned){
 const offer=quietAvailableOffer(person,assigned);
 if(!offer)return '';
 let title,desc,label,disabled=false;
 if(offer.kind==='bribe'){
  title='Introduction · '+offer.faction;
  desc=(person.bribeLines?.[offer.faction]||'I can put your name in front of the right people.')+' My price is '+num(offer.price)+' credits.';
  label='Pay '+num(offer.price)+' cr';disabled=p.credits<offer.price;
 }else if(offer.kind==='knowledge'){
  const report=(residentRoom().reports||hearthBaseReports)[offer.id];
  const fix=residentRoom().fixes?.[offer.id];
  title=report?'Base report · '+report[1]:fix?.title||'Hollow Crown passage';
  desc=person.reportLines?.[offer.id]||(report?'I can get you the local directory, sector and trade report for '+report[1]+'.':fix?.quote||'I have the approach fix for the southern cloud. Fifty thousand credits buys the coordinates for your nav computer.');
  label=(report?'Buy report · ':'Buy coordinates · ')+num(offer.price)+' cr';disabled=p.credits<offer.price;
 }else if(offer.kind==='mission'){
  const job=offer.job,reason=residentMissionRestriction(job);
  title=job.title;desc=job.brief+' '+(reason||('Difficulty '+job.difficultyLevel+' · '+num(job.reward)+' cr'));
  label='Accept assignment';disabled=!!reason;
 }else return '';
 const terms=offer.kind==='bribe'?introductionTerms(offer.faction,offer.price):'';
 return '<div class="quiet-offer"><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p>'+terms+platformEvidence(offer.job)+button(label,'residentaccept:'+person.id,'act primary','',disabled)+'</div>';
}
function quietBarBody(){
 const visit=residentVisit(),occupants=quietOccupants(),seat=occupants.find(q=>q.id===visit.selected);
 const person=seat&&residentRoom().byId.get(seat.id);
 if(visit.glasses&&ordersAtBar())return orderPanel();
 const place=residentRoom(),hearth=place===hearthResidentRoom,windowArt=place.horizon||null;
 // The talk with Marr is at the counter, and the others sit along the room.
 const painting=hearth?hearthRain.plate('art/hearth-'+(!seat?'entrance':/counter/i.test(quietSeatName(seat.seat))?'counter':'aisle')+'.webp'):null;
 const service=p.recruitment?button('Return to the arrivals bar','hearth:residents-back','act'):'<div class="actions">'+button(atQuietHollow()?'Mission terminal':'Job board','dock:dispatch','smallBtn')+button('News terminal','dock:news','smallBtn')+'</div>';
 const art=painting?'<div class="quiet-room-art hearth-bar-room" style="background-image:url('+Art.url(painting)+')" role="img" aria-label="The Hearth arrivals bar, with the port beyond its tall windows"></div>':windowArt?'<div class="quiet-room-art hearth-arrivals-window '+(place.windowStyle||'')+'" style="background-image:url('+Art.url(windowArt)+')" role="img" aria-label="'+esc(place.vista||'The harbor skyline through the windows of the Hearth arrivals bar')+'"><i></i><i></i></div>':'<div class="quiet-room-art" role="img" aria-label="The station bar looks over the illuminated traffic docks"></div>';
 const room=place.liveBar?'':'<section class="quiet-room">'+art+
  '<div class="quiet-room-directory"><div class="quiet-floor"><h3>Bar floor</h3>'+quietSeatPlan()+'</div><div class="quiet-terminals">'+service+'</div></div></section>';
 const list='<article class="quiet-conversation leftcard"><h2>At the bar</h2><div class="quiet-people">'+occupants.map(r=>{
  const q=residentRoom().byId.get(r.id);return '<button type="button" class="quiet-person" data-action="talkresident:'+r.id+'"><b>'+esc(q.name)+'</b><small>'+esc(q.role+' · '+quietSeatName(r.seat))+'</small></button>';
 }).join('')+'</div></article>';
 const voice=person&&prefs.voice&&residentDialogue(person,seat).length?
  button('Replay','residentreplay:'+person.id,'smallBtn','Replay dialogue')+button('Stop','residentstop:'+person.id,'smallBtn','Stop dialogue'):'';
 const talk=person?'<article class="quiet-conversation leftcard" aria-live="polite"><span class="eyebrow">'+esc(person.role+' / '+quietSeatName(seat.seat))+'</span><h2>'+esc(person.name)+'</h2><span class="small">'+esc(person.faction)+'</span>'+(visit.greeting?'<p>'+esc(visit.greeting)+'</p>':'')+'<p>'+esc(visit.reply||person.intro)+'</p>'+(ordersAtBar()?orderButton(p.lastOrders?'Last orders':'Ask about the two glass rings','ask'):'')+breadCard(person)+(place.aside?.(person)||'')+quietOfferBody(person,seat.offer)+'<div class="actions">'+button('Back to the bar','residentleave','act')+voice+'</div></article>':list;
 if(place.liveBar)return place.liveBar(person,talk,service);
 return '<div class="quiet-bar'+(windowArt||hearth?' hearth-residents':'')+'">'+room+talk+'</div>'+(p.recruitment?'':'<details class="quiet-survey"><summary>Station survey desk</summary>'+chartBrokerBody()+'</details>');
}
function quietBarAction(action,id){
 if(!['talkresident','residentaccept','residentleave','residentreplay','residentstop'].includes(action))return false;
 if(mode!=='station'||lastPortTab!=='bar'||!residentVisit()?.regulars||p.recruitment&&!p.recruitment.patrons)return true;
 const visit=residentVisit();
 if(action==='residentleave'){AudioDeck.stopConversation();delete visit.selected;delete visit.paged;delete visit.greeting;delete visit.reply;delete visit.glasses;delete visit.bellScene;save()}
 else{
  const resident=quietOccupants().find(r=>r.id===id);if(!resident)return true;
  if(action==='residentreplay'||action==='residentstop'){
   if(visit.selected!==id||!prefs.voice)return true;
   const person=residentRoom().byId.get(id);
   if(action==='residentstop')AudioDeck.stopConversation();
   else AudioDeck.playConversation(person.name,residentDialogue(person,resident));
   return true;
  }
  if(action==='talkresident'){delete visit.glasses;quietTalk(resident)}
  else if(visit.selected===id)quietAccept(resident);
 }
 if(mode==='station'&&lastPortTab==='bar'){
  stationPage('bar');
  if(action==='talkresident'&&id==='wynn'&&p.quayPair?.lamps?.reply&&globalThis.innerHeight<=540){
   ui.querySelector('.quiet-conversation .quay-letter[open]')?.scrollIntoView?.({block:'start',behavior:'instant'});
  }
 }
 return true;
}
