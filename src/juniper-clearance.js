'use strict';

// The cell learned the governor at pickup. A model name alone can't tell
// two copies of the same ship apart, even with identical loadouts.
function juniperEngine(){
 return {name:ship().name,id:hash(['governor',p.hullRegistry??p.slot,p.hullSerial||0,p.ship].join('/'))};
}
function juniperPlate(engine){
 return engine?esc(engine.name)+' · '+(engine.id>>>0).toString(16).toUpperCase().padStart(8,'0'):'Cradle recording';
}
function openRidgePass(){
 // Older pilots may already have visited the dealer. Don't invent either
 // a transaction history or a recovery hull when opening a late bookmark.
 return p.ridgePass??={number:'JB–'+(10000+hash('Ivers/'+(p.hullRegistry??p.slot))%90000),
  partial:!!(p.evacDeferred||p.mission)};
}
function signRidgePass(){
 const pass=openRidgePass();
 if(!pass.signed){
  pass.signed=juniperEngine();
  pass.ready={hull:Math.floor(100*p.hull/maxHull()),bats:p.bats,bots:p.bots};
 }
}
function ridgeTrace(engine,compare){
 // Punch one hole per bit so two copies can be checked by eye.
 const bars=Array.from({length:32},(_,i)=>{
  const y=(engine.id>>>i)&1?5:18;
  const changed=compare&&((compare.id^engine.id)>>>i&1);
  return '<circle'+(changed?' class="different"':'')+' cx="'+(4+i*8)+'" cy="'+y+'" r="2.45"/>';
 }).join('');
 return '<svg aria-hidden="true" viewBox="0 0 256 23" fill="currentColor">'+bars+'</svg>';
}
function ridgeSlip(key){
 const pass=openRidgePass(),sealed=key==='docket',fitting=key==='confirm';
 const engine=fitting?juniperEngine():pass.signed||juniperEngine(),source=p.cradleEngine;
 const total=serviceCharges(pass).reduce((sum,row)=>sum+row.paid,0);
 const status=!source?'Senet has the cradle copy':engine.id===source.id?'Original governor · direct link':'New governor · transfer required';
 return '<article class="ridge-slip'+(sealed?' sealed':fitting?' fitting':'')+'">'+
  '<header>Juniper Beacon <b>'+esc(pass.number)+'</b></header>'+
  '<section><small>Recovery · tractor cradle</small><strong>'+juniperPlate(source)+'</strong>'+
  (source?ridgeTrace(source,fitting&&engine):'')+'<small>Ridge flight · E. Rook</small><strong>'+juniperPlate(engine)+'</strong>'+
  ridgeTrace(engine,fitting&&source)+'<em role="status">'+(fitting&&source?(engine.id===source.id?'Live engine matches':'Cradle copy available'):status)+'</em></section>'+
  '<footer><div>'+(pass.partial?'On file':'Yard charges')+' · '+num(total)+' cr<br>'+
  (pass.signed?'E. Rook · signed':'Hull '+Math.floor(100*p.hull/maxHull())+'% · '+(p.bats||0)+' batteries')+'</div>'+
  (sealed||pass.cleared?'<b>Ivers · Cleared<br>'+esc(pass.number)+'</b>':'')+'</footer></article>';
}
function ridgePassLog(){
 const pass=p.ridgePass;
 if(p.slot!=='classic'||!pass)return '';
 const source=p.cradleEngine;
 let report=source?'The cradle took a reading from the governor when I picked up the cell. '+juniperPlate(source)+'.':'Senet kept a copy of the engine signal on the cradle.';
 if(pass.signed)report+=' I signed out in '+juniperPlate(pass.signed)+'.';
 if(pass.ready)report+=' Hull '+num(pass.ready.hull)+'% · '+num(pass.ready.bats)+' batteries · '+num(pass.ready.bots)+' nanobots.';
 if(pass.coupled){
  if(pass.guided)report+=' Senet made the connection for me.';
  report+=pass.direct?' I felt the cell answer the engine through the deck.':
   ' Senet ran the old signal through the copper ring. For a second I could hear two engines idling together.';
  if(pass.coupled.id!==pass.signed?.id)report+=' Fitted aboard '+juniperPlate(pass.coupled)+'.';
 }
 return '<details class="section" id="ridge-pass"><summary>Juniper Beacon · '+esc(pass.number)+(pass.cleared?' · Cleared':' · Requisition')+'</summary>'+
  '<p>'+report+'</p>'+serviceReceipt(pass,pass.partial?'Juniper · Recorded charges only':'Juniper · Purchases before signing')+'</details>';
}
