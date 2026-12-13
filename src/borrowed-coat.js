'use strict';

// The borrowed coat travels with the pilot. Only exposed seconds in the
// actual Courier Veil count, independent of combat damage and repairs.
function coatState(){
 const badge=p.coatBadge;
 if(badge&&['inside','outside'].includes(badge.side)&&Number.isFinite(badge.seconds)&&badge.seconds>=0&&
    Number.isFinite(badge.loss)&&badge.loss>=0)return badge;
}
function recordCoatExposure(dt,reading){
 const badge=coatState();
 if(!badge||badge.done||mode!=='flight'||p.system!=='Galileo'||flight.sequence||transit||warp||!(dt>0)||
    reading.band<1||environment.stellarDamage||!environment.labels.includes('Courier Veil · radiation')||
    environment.labels.includes('Courier Veil berth shielding · radiation'))return;
 badge.seconds+=dt;
 badge.loss+=dt*(badge.side==='outside'?environment.radiation:reading.loss);
 if(Number.isFinite(badge.rail)&&Number.isFinite(badge.cabin)){
  badge.rail+=dt*environment.radiation;
  badge.cabin+=dt*reading.loss;
 }
}
function coatRate(badge,value){return (60*value/badge.seconds).toFixed(1)}
function fileCoatBadge(){
 if(coatState())recordObservation('artifact','veil-badge','Courier Veil passage badge','San Orel · Sable Anchor',{},'Galileo');
}
function coatNotes(badge){
 const mark=badge.side==='outside'?'Two bites in the tab. I fastened it to the outer rail.':
  'One hole in the tab. I kept it inside the shield, clear of the seal.';
 const report=badge.done?' Jen cleared San’s relief for the early run. I kept a scan of the strip.':
  badge.seconds<10?' I need ten seconds in the red. Nothing changes while the berth is shielding us.':
  ' Enough for a reading. Jen Mota has the reader at Cedar Anchor in Aster.';
 return mark+report;
}
function coatComparator(badge){
 const strip=(label,value)=>{
  const percent=clamp(value/badge.seconds/.6*100,0,100);
  return '<div><span>'+label+'</span><i><b style="width:'+percent+'%"></b></i><strong>'+coatRate(badge,value)+'</strong></div>';
 };
 return '<figure class="veil-strips"><figcaption>Veil recorder · hull loss / min</figcaption>'+
  (Number.isFinite(badge.rail)&&Number.isFinite(badge.cabin)?
   strip('Inner gauge',badge.cabin)+strip('Outer gauge',badge.rail):'')+
  strip('Your strip',badge.loss)+'</figure>';
}
function coatStrip(badge){
 const fill=Math.min(100,Math.floor(badge.seconds*10));
 return '<p><b>Passage badge · '+(badge.side==='outside'?'Outer rail':'Inside the shield')+'</b><br>'+
  'Veil exposure · '+Math.floor(badge.seconds)+' s · '+badge.loss.toFixed(1)+' hull equivalent</p>'+
  (fill<100?'<progress max="100" value="'+fill+'" aria-label="Exposure sample"></progress>':coatComparator(badge));
}
function coatLog(){
 const badge=coatState();
 if(!badge||badge.done)return '';
 const note=badge.seconds<10?'Record ten seconds outside berth shielding in the Courier Veil, Lens Reach.':
  'Take San’s badge to Jen Mota in the bar at Cedar Anchor, Aster. Try another shift if she’s out surveying.';
 return '<article class="card"><h3>The borrowed coat</h3>'+coatStrip(badge)+'<p>'+note+'</p>'+
  button('Inspect badge','coat:inspect','smallBtn')+'</article>';
}
const coatLines={
 san:{
  paid:'You’re on the list now. Put your money away.',
  relief:'My relief wore this on the Aster run. Her strip came back black. They won’t let her fly again.',
  request:'Jen at Cedar Anchor thinks the clip caught on the outside rail. Take a clean strip through the Veil for her? She needs ten seconds in the red.',
  cleared:'She took the early run. I slept till noon.',
  inside:'Inside the shield. Keep it away from the door seal, would you?',
  outside:'On the outer rail. Watch the latch on that clip.',
 },
 jen:{
  paid:'I checked your registry. Somebody already put you through.',
  reader:'I can put the ship’s two gauges up beside it. Where was the clip?',
  retry:'Try the clip mark in your pilot log.',
  outside:'There. Same scratches from the rail. I sent the comparison to the watch. She’s cleared for the early run.',
  inside:'Yours is lighter. That’s the shield doing its job. Hers spent the crossing outside. I sent the comparison to the watch. She’s cleared for the early run.',
  equal:'I had to go by the pinholes. Her strip has two holes from the rail. The inside clips leave one. I sent the comparison to the watch. She’s cleared for the early run.',
 },
};
function coatProof(badge){
 const lines=coatLines.jen;
 if(badge.side==='outside')return lines.outside;
 return Number.isFinite(badge.rail)&&Number.isFinite(badge.cabin)&&
  coatRate(badge,badge.rail)!==coatRate(badge,badge.cabin)?lines.inside:lines.equal;
}
// Collect only the words actually quoted on this visit. The ledger and
// physical action are silent even when the station name changes.
function coatBody(person,spoken=[]){
 const san=residentRoom()===tankRoom&&person.id==='san',jen=residentRoom()===spindleRoom&&person.id==='jen';
 if(!(san||jen)||!quietCanTalk(person))return '';
 const badge=coatState(),receipt=introductionReceipt(person.faction);
 const say=line=>{spoken.push(line);return '“'+line+'”'};
 if(badge?.done)return san?'<p>Two coats hang over the rail. The new one has a badge sewn into the lining. '+say(coatLines.san.cleared)+'</p>':
  '<p>'+say(coatProof(badge))+'</p>';
 if(badge&&san)return '<p>'+say(coatLines.san[badge.side])+'</p>'+coatLog();
 if(badge&&badge.seconds<10)return coatLog();
 const paid=receipt&&factionStanding(person.faction)>=brokerStanding;
 const greeting=paid?(san?say(coatLines.san.paid):
  'Jen finds the stamp from '+esc(DisplayNames.text(receipt.port))+'. '+say(coatLines.jen.paid)):'';
 const act=(key,label)=>button(label,'coat:'+key,'act');
 if(!badge){
  if(!san||!chartedLens())return greeting?'<p>'+greeting+'</p>':'';
  return '<h3>The borrowed coat</h3><p>'+greeting+' San shakes a second badge out of the cuff. '+say(coatLines.san.relief)+'</p>'+
   '<p>'+say(coatLines.san.request)+'</p>'+
   '<div class="actions">'+act('inside','Clip inside the shield')+act('outside','Clip to the outer rail')+'</div>';
 }
 return '<h3>The borrowed coat</h3><p>'+greeting+' Jen threads your strip into the reader. '+say(coatLines.jen.reader)+'</p>'+
  coatComparator(badge)+
  (badge.missed?'<p>Jen checks the pinholes. '+say(coatLines.jen.retry)+'</p>':'')+
  '<div class="actions">'+act('check-inside','Inner strip')+act('check-outside','Outer strip')+act('inspect','Inspect badge')+'</div>';
}
function coatAction(key){
 if(key==='inspect'&&coatState()&&(mode==='menu'&&page==='log'||mode==='station'&&lastPortTab==='bar')){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','veil-badge']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar')return;
 const room=residentRoom(),id=residentVisit()?.selected,badge=coatState();
 if(room===tankRoom&&id==='san'&&chartedLens()&&!badge&&quietCanTalk(room.byId.get(id))&&['inside','outside'].includes(key)){
  p.coatBadge={side:key,seconds:0,loss:0,rail:0,cabin:0};
  fileCoatBadge();
  log('The borrowed coat · Record ten seconds in the Courier Veil on the way to Jen Mota at Cedar Anchor.');
 }else if(room===spindleRoom&&id==='jen'&&quietCanTalk(room.byId.get(id))&&badge&&!badge.done&&badge.seconds>=10&&['check-inside','check-outside'].includes(key)){
  if(key==='check-'+badge.side){
   badge.done=true;delete badge.missed;
   log('The borrowed coat · Jen identified the strip. San’s relief is cleared for the early run.');
  }else badge.missed=true;
 }else return;
 AudioDeck.stopConversation();save();stationPage('bar');
 const line=id==='san'?coatLines.san[key]:badge.done?coatProof(badge):coatLines.jen.retry;
 AudioDeck.playConversation(room.byId.get(id).name,[line]);
}
