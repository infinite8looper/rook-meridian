'use strict';

// One order, two possible uses for the last cold sleeve. Nobody has to
// remain on the same shift while the pilot is out over the broken line.
const winterLines={
 orla:{
  offer:'My daughter brought her fellow in to measure his finger. I had to tell her there were twelve names ahead of his.',
  ask:'Those dead relays used the same brass. Could you find us a sleeve? It has to be sound, and stone cold.',
  flying:'Mind the little pulses. Some of those old rings still carry the distress call.',
  back:'You got the prints. Take them round to the parts window. Uli can read the old marks better than I can.',
  solid:'My daughter’s moved up the list. She wants me to cut the first one. I’ll have to borrow her glasses.',
  school:'She came home with a blister and a ring she made herself. There’s a join. You can just feel it with a fingernail.'
 },
 uli:{
  offer:'Orla’s looking for brass for the wedding bands. If you see her, ask about those old relays.',
  flying:'Six, seven and eight. I need all three readings. They wired the emergency circuit across the whole run.',
  compare:'Look for the sleeve with an unbroken wall and no current. Tell me which number to put on the salvage order.',
  fracture:'See the second echo? That’s a split down the middle. It’ll open as soon as we turn it.',
  pulse:'There it is again. A quarter of an amp. Somebody’s still depending on that line.',
  choose:'One piece gives us twenty-four bands. Or I can teach twelve kids to join the scraps. Half as many rings, but next year they can do it without me.',
  solid:'Two winters, all in one piece. Here, keep the test ring. I left the old number on the inside.',
  school:'Twelve places at the bench. I’m going to need more stools. Take this one. It’s the first joint that held.',
  kin:'My sister sent over a spoon for the little one to practise on. I could tell whose it was by the dents.'
 },
 ren:{
  flying:'Sound metal gives you one clean echo. If you see two, there’s a crack you can’t see from the outside.',
  solid:'I cut a new gauge for the wedding bands. My thumb fits the notch exactly.',
  school:'The first girl at the bench was left handed. She picked up my old jig as if I’d made it for her.'
 }
};

const winterTests=[
 {n:6,echoes:[24,67],current:0,alert:'fracture'},
 {n:7,echoes:[67],current:.25,alert:'pulse'},
 {n:8,echoes:[67],current:0}
];
function winterOrder(){
 const w=p?.cedarWinter;
 if(!w||!Number.isInteger(w.scans)||w.scans<0||w.scans>7)return;
 if(w.chosen!==undefined&&(w.chosen!==true||w.scans!==7))return;
 if(w.use!==undefined&&(!w.chosen||!['solid','school'].includes(w.use)))return;
 return w;
}
function winterRelay(e){
 if(e?.kind!=='brokenRelay'||!chartedAster()||!breakfastPilot())return;
 const w=winterOrder();
 if(w&&!w.use)return winterTests.find(t=>t.n===e.sparIndex+1);
}
function winterScanned(t){return !!(winterOrder()?.scans&(1<<(t.n-6)))}
function winterSignal(t){
 const pulses=t.echoes.map(x=>'M'+(x-6)+' 26l4 -3 2 -18 3 25 3 -4').join('');
 const amps=t.current?'M6 42H34V35H42V42H84V35H92V42H114':'M6 42H114';
 return '<svg width="118" height="46" viewBox="0 0 120 48" aria-hidden="true" style="vertical-align:middle;background:#061a21">'+
  '<path stroke="#23404b" d="M6 12H114M6 26H114M25 4V46M50 4V46M75 4V46M100 4V46"/>'+
  '<path fill="none" stroke="#94ede0" stroke-width="1.6" d="M6 26H114'+pulses+'"/>'+
  '<path fill="none" stroke="#ffc174" stroke-width="1.6" d="'+amps+'"/></svg>';
}
function winterReading(t){
 return t.echoes.length+(t.echoes.length===1?' echo':' echoes')+' · '+t.current+' A';
}
function winterSheet(inFlight=false,atCounter=false){
 const w=winterOrder(),home=inFlight&&laneRoutePort('Ames Research Station');
 let sheet='<p>Find a sound, cold sleeve for Orla. One echo means solid brass. Zero current means the sleeve is safe to lift.</p>';
 if(w.scans!==7)sheet+='<p>In Aster, go to each relay. Slow below 40 m/s within 600 m, then use Scan ('+esc(pilotKey('KeyO'))+'). Keep it selected for three seconds.</p>';
 for(const t of winterTests){
  const e=inFlight&&world.find(o=>winterRelay(o)===t);
  sheet+='<p><b>Relay '+t.n+'</b> · '+(winterScanned(t)?
   winterReading(t)+'<br>'+winterSignal(t):
   e?button('Go to relay '+t.n,'goto:'+e.id,'smallBtn'):'Awaiting scan')+'</p>';
 }
 if(w.scans===7&&!atCounter)sheet+='<p>Show the three traces to Uli Sorn at the Cedar Anchor parts window in Aster.</p>'+
  (inFlight&&home?button('Return to Cedar Anchor','contactdock:'+home.id,'act'):'');
 return sheet;
}
function winterLog(){
 const w=winterOrder();
 if(!w||w.use||!breakfastPilot())return '';
 const local=chartedAster(),flying=local&&!p.port&&!flight.sequence&&!warp&&!transit;
 return '<article class="card"><h3>Two more winters</h3>'+(local?'':'<p>Return to Aster to finish the survey.</p>')+winterSheet(flying)+'</article>';
}
function winterNotes(w){
 return w.use==='school'?'Two short pieces, one silver seam. I can feel exactly where the apprentice lifted the file. Twelve people at the bench can show the next twelve how to make these.':
  'I picked the solid sleeve. The little eight stamped inside is the relay number. Two winters of weddings on the books now, including Orla’s daughter.';
}
function winterBody(person,spoken=[]){
 if(!breakfastPilot()||residentRoom()!==spindleRoom||!quietCanTalk(person))return '';
 const id=person.id,lines=winterLines[id],w=winterOrder();
 if(!lines||!chartedAster())return '';
 const say=key=>{spoken.push(lines[key]);return '<p>“'+lines[key]+'”</p>'};
 const ask=(key,label)=>button(label,'winter:'+key,'act');
 const heading='<h3>Two more winters</h3>';
 if(!w){
  if(id==='uli'&&!knockState())return say('offer');
  if(id!=='orla')return '';
  const tradition=spindleRoom.lines.spindleScrap;
  if(residentVisit()?.reply!==tradition)spoken.push(tradition);
  return heading+(residentVisit()?.reply===tradition?'':'<p>“'+tradition+'”</p>')+say('offer')+say('ask')+'<p>Survey three abandoned relays in eastern Aster. Uli’s yard crew will collect the brass. You can keep your current assignment.</p>'+
   '<p class="small">Radiation in the debris field damages the hull. Check repairs and nanobots before the trip.</p>'+
   ask('take','Take the three survey marks');
 }
 if(w.use)return heading+say(w.use)+(id==='uli'&&w.use==='school'&&knockState()?.done?say('kin'):'')+ask('inspect','Inspect the test ring');
 if(w.scans!==7)return heading+say('flying')+'<p>Launch, then open Flight menu › Pilot log. Go to each marked relay and use Scan within 600 m. '+winterTests.filter(winterScanned).length+' of 3 recorded.</p>';
 if(id!=='uli')return id==='orla'?heading+say('back'):'';
 if(w.chosen)return heading+say('choose')+'<div class="actions">'+ask('solid','Turn 24 seamless bands')+ask('school','Teach 12 apprentices')+'</div>';
 return heading+say(['fracture','pulse'].includes(w.retry)?w.retry:'compare')+winterSheet(false,true)+
  '<div class="actions">'+winterTests.map(t=>ask('pick'+t.n,'Salvage '+t.n)).join('')+'</div>';
}
function winterAction(key){
 if(!breakfastPilot()||mode!=='station'||lastPortTab!=='bar'||residentRoom()!==spindleRoom||!chartedAster())return;
 const person=spindleRoom.byId.get(residentVisit()?.selected),w=winterOrder();
 if(!person||!winterLines[person.id]||!quietCanTalk(person)||!quietOccupants().some(s=>s.id===person.id))return;
 if(key==='inspect'&&w?.use){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','winter-ring']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 if(key==='take'&&!w&&person.id==='orla'){
  p.cedarWinter={scans:0};
  log('Two more winters · Survey relays 6, 7 and 8 in Aster for Orla. Select each one from the pilot log in flight.');
 }else if(person.id==='uli'&&w?.scans===7&&!w.use){
  const t=winterTests.find(t=>key==='pick'+t.n);
  if(!w.chosen&&t){
   if(t.alert)w.retry=t.alert;
   else{w.chosen=true;delete w.retry}
  }else if(w.chosen&&['solid','school'].includes(key)){
   w.use=key;
   recordObservation('artifact','winter-ring','Cedar test ring','Uli Sorn · Cedar Anchor',{},'Kepler');
   log('Two more winters · '+winterNotes(w));
  }else return;
 }else return;
 AudioDeck.stopConversation();save();stationPage('bar');
 const speech=[];winterBody(person,speech);AudioDeck.playConversation(person.name,speech);
}

function winterScanReady(e){
 return mode==='flight'&&!transit&&!warp&&!flight.sequence&&dist(flight.pos,e.pos)<=600&&V.len(flight.vel)<40;
}
function startWinterScan(e){
 const t=winterRelay(e);if(!t)return false;
 if(winterScanned(t))notify('Relay '+t.n+' · '+winterReading(t)+' · Filed in Pilot log');
 else if(!winterScanReady(e))notify('To scan, slow below 40 m/s within 600 m of the relay.');
 else if(!flight.winterScan){
  flight.winterScan={number:t.n,elapsed:0};sound('scan');notify('Reading sleeve · hold this target for three seconds',3000);
 }
 return true;
}
function updateWinterScan(dt){
 const scan=flight.winterScan,e=target(),t=winterRelay(e);
 if(!t||scan.number!==t.n||winterScanned(t)||!winterScanReady(e)){
  delete flight.winterScan;notify('Sleeve scan interrupted · slow down and reacquire the relay');return;
 }
 scan.elapsed+=dt;
 if(scan.elapsed<3)return;
 delete flight.winterScan;
 const w=winterOrder();w.scans|=1<<(t.n-6);
 const result='Relay '+t.n+' · '+winterReading(t);
 const next=w.scans===7?'Return to Uli at Cedar Anchor':'Choose the next relay in Pilot log';
 log('Two more winters · '+result);notify(result+' · '+next,7000);sound('scan');save();
}

// Sample along the surviving upper arc of the fractured ring. The amber
// return is the live emergency circuit. It pulses even before a scan.
function drawWinterPickup(r,e,basis,t){
 const sample=winterRelay(e),scan=flight.winterScan;
 const face=V.dot(V.sub(r.cam.eye,e.pos),basis[2])<0?-1:1;
 const rim=(a,radius=2.04,z=.49)=>mountToWorld([radius*Math.sin(a),radius*Math.cos(a),face*z],e.pos,basis,e.scale);
 if(sample.current)r.glow(rim(.49),'#ffb654',2+6*Math.max(0,Math.cos(t*4))**12);
 if(scan?.number!==sample.n)return;
 for(let i=0;i<6;i++){
  const f=scan.elapsed/3-i*.02;
  if(f<0)continue;
  const a=f*2.48;
  r.beam(rim(a,1.77),rim(a,2.33),'#9ffff1',.68-i*.11);
  r.glow(rim(a),'#96f6f0',8-i);
  if(i===0)r.beam(rim(a,2.33),rim(a,2.33,-.49),'#a0f9f4',.62);
 }
}
