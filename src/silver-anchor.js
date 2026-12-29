'use strict';

// Silver Anchor's hotel keeps a copy of every room charge. The receipt
// aboard the lighter has the guest's changes in the margin.
function breakfastPilot(){
 return p.slot==='free'||p.slot==='classic'&&p.chapter===13&&p.pardonGranted;
}
function breakfastWreck(){
 return p.system==='Cortez'&&world.find(e=>!e.dead&&e.kind==='wreck'&&e.outerWreck&&e.name==='Sinking Fund');
}
function breakfastDesk(){
 if(!breakfastPilot())return;
 if(p.port==='Curacao'&&breakfastWreck())return p.anchorBreakfast?'away':'offer';
 if(p.port==='Manhattan'&&p.system==='New York'&&p.anchorBreakfast==='slip')return 'deliver';
 if(p.port==='Manhattan'&&p.system==='New York'&&anchorRelief())return 'roster';
}
function breakfastBody(tab){
 const desk=breakfastDesk();if(!desk)return '';
 if(['offer','away'].includes(desk)&&residentVisit()?.selected)return '';
 if(desk==='away'&&tab!=='bar')return '';
 const note=(by,title,text,keys)=>'<article class="leftcard section"><span class="eyebrow">'+by+'</span><h2>'+title+'</h2>'+
  text.map(line=>'<p>'+line+'</p>').join('')+'<div class="actions">'+keys+'</div></article>';
 const title='Breakfast for six';
 if(desk==='roster'){
  if(tab==='concourse')return p.anchorTold?'':note('Left luggage · Hearth','A message for Ilan',[],button('Find Ilan','dock:bar','act'));
  if(tab!=='bar')return '';
  return note('Ilan Tavel · Left luggage','Ten minutes off',p.anchorTold?[
   '“Thirty years. I used to eat standing up in that lift.” He turns a menu over and rules seven columns across the back.',
   '“Dima can put me down for Sundays. I still get the staff fare.”'
  ]:['“Did they put the chair out?” He waits until I’ve put my bag down. “Did anybody get to sit in it?”'],
  p.anchorTold?'':button((p.anchorBell==='rook'?'I':anchorRelief())+' took the bell for Paz','breakfast:roster','act primary'));
 }
 if(tab==='concourse')return note(desk==='offer'?'Staff notice · Silver Anchor':'Personal mail · Arrivals',title,[],
  button(desk==='offer'?'Read the night clerk’s note':'Find Dima’s father','dock:bar','act'));
 if(tab!=='bar')return '';
 if(desk==='offer')return note('Dima Tavel · Night clerk',title,[
  ...(p.anchorSupplied?['You brought the shipment? I’ll tell the laundry. You’ve saved me a hundred calls tonight. Can I ask you something else?']:[]),
  'My father ran the breakfast cart at this hotel for thirty years. The week he retired, the Sinking Fund went missing. The papers printed the weight of the gold twice. Nobody thought to ask him how many places he’d laid.',
  'He’s at Hearth now. He says he packed six breakfasts. The hotel charged for five. I’ve got the cart’s last delivery fix. Could you see if the lighter still has its half of the bill?'
 ],button('Take the cart’s bearing','breakfast:fix','act primary'));
 if(desk==='deliver')return note('Ilan Tavel · Left luggage','The sixth place',[
  '“Dima said you’d be coming.” He takes the slip by the edges. Five names down one side. A thumbprint on the other.',
  p.cartRead?'I ask about the salt. “Doctor told me to give it up. I thought the cook was the only one I’d told.” He smooths the paper against his sleeve.':
   'He turns it over. “One for the man who brings the cart.” He reads the line a second time, much more quietly.',
  '“We ate on the ramp. I told Dima I’d had breakfast with the captain and she never believed me. Could we send her that side?”'
 ],button('Send Dima the handwritten side','breakfast:send','act primary')+button('Give him the slip to post himself','breakfast:post','act'));
 const returned=['send','post'].includes(p.anchorBreakfast);
 if(!returned)return note('Dima Tavel · Night clerk',title,[
  p.anchorBreakfast==='fix'?'The cart reader runs off its own cell. If you can get within seven hundred metres, you should be able to read the slip.':
   'You found it? Dad’s at the arrivals bar on Hearth. Look for the man straightening the cutlery at other people’s tables.'
 ],'');
 return note('Dima Tavel · Table by the lift','One more place',[
  p.anchorBreakfast==='send'?'I’ve pinned your print above the charging stand. The porters read it while they wait for the batteries.':
   'He sent it folded inside a menu. He’d circled the price of eggs. I’ll have to write back and explain what freight costs now.',
  p.anchorTold?'Dad takes the first shuttle every Sunday. They still let him ride up front.':
   anchorRelief()?'Paz got to finish his breakfast. If you see Dad, tell him that.':'There’s a chair at the end of the table now. Whoever brings the cart gets first pick. Ask Paz how he likes it.'
 ],'');
}
function breakfastNote(){
 return ({fix:'Dima gave me the last breakfast delivery fix. Plot Sinking Fund in Solstice and scan the wreck within 700 m. Use Read breakfast slip or press '+pilotKey('KeyO')+'. The freight can stay where it is.',
  slip:'I copied the breakfast slip off the cart reader on Sinking Fund. Five names and a sixth order on the back. '+(p.cartRead?'They knew how he took his eggs.':'Turn it over in Controls › Nav › Cart slip.')+' Find Dima’s father at the Hearth arrivals bar.',
  send:'I sent Dima the back of the slip. The captain ordered a sixth breakfast for the man who brought the cart. I kept the passenger names off the wire.',
  post:'I gave Ilan Tavel the slip to send to his daughter himself. He went looking for an envelope big enough to hold a menu.'})[p.anchorBreakfast];
}
function breakfastLog(){
 const note=breakfastPilot()&&breakfastNote();
 const bell=anchorBellNote();
 return note?'<section class="section"><h2>Breakfast for six</h2><p>'+esc(note)+'</p>'+(bell?'<p>'+esc(bell)+'</p>':'')+'</section>':'';
}
function cartReaderAvailable(){
 return p.anchorBreakfast==='slip'&&breakfastPilot();
}
function cartReader(){
 if(!cartReaderAvailable())return '';
 const back=flight.cartReverse;
 return '<section class="larch-reader cart-reader"><header>Silver Anchor · cart 08</header>'+
  '<output aria-live="polite">'+(back?
   '<i>One for the man who brings the cart. No salt on his eggs.</i>':
   'SINKING FUND · 05:40<br>LIN / ITO / ROA / TEY / ORR<br>5 × ramp breakfast')+'</output>'+
  '<div class="larch-keys">'+button(back?'Front':'Turn over','breakfast:turn')+
  button('Close','console:close')+'</div></section>';
}
function breakfastAction(key){
 if(key==='turn'&&mode==='flight'&&flight.consolePage==='Cart'&&cartReaderAvailable()){
  flight.cartReverse=!flight.cartReverse;
  if(flight.cartReverse&&!p.cartRead){
   p.cartRead=true;log('The back of the slip says no salt on his eggs. They knew him.');save();
  }
  updateFlightConsole();return;
 }
 if(mode!=='station'||lastPortTab!=='bar')return;
 const desk=breakfastDesk();
 if(desk==='roster'&&key==='roster'&&!p.anchorTold){
  p.anchorTold=true;log(anchorBellNote());stationPage('bar');save();return;
 }
 if(desk==='offer'&&key==='fix'){
  const wreck=breakfastWreck();
  if(!locationKnown(wreck))rememberLocation(wreck,'Hotel delivery fix',true);
  p.anchorBreakfast='fix';
 }else if(desk==='deliver'&&['send','post'].includes(key))p.anchorBreakfast=key;
 else return;
 log(breakfastNote());stationPage('bar');save();
}
function breakfastReader(wreck){
 return p.anchorBreakfast==='fix'&&breakfastPilot()&&wreck?.kind==='wreck'&&wreck===breakfastWreck();
}
function breakfastRange(wreck){return Math.min(700,discoveryRange(wreck))}
function scanBreakfastSlip(wreck){
 if(!breakfastReader(wreck))return false;
 if(dist(flight.pos,wreck.pos)>breakfastRange(wreck)){
  notify('Cart reader · move within 700 m and scan again');return true;
 }
 rememberLocation(wreck);observeContact(wreck,'Cart reader');
 p.anchorBreakfast='slip';log(breakfastNote());
 sound('scan');notify('Breakfast slip copied · Controls › Nav › Cart slip',6000);save();return true;
}

// A public request from the hotel gives a pilot at Hearth a reason to seek
// out Solstice. It quotes one item without surveying the distant market.
function anchorOrder(good){
 if(good?.name!=='Luxury Consumer Goods'||!breakfastPilot()||p.anchorBreakfast||
    p.system!=='New York'||p.port!=='Manhattan')return;
 const cost=counterQuote(good).buy,bid=quoteAt(good,systemByName('Cortez'),'Curacao').sell;
 return bid>cost?{cost,bid}:null;
}
function anchorOrderNote(good){
 const order=anchorOrder(good);
 if(!order)return '';
 const units=Math.min(holdSize()-load(),Math.floor(p.credits/order.cost));
 const margin=order.bid-order.cost;
 return '<section class="section"><span class="eyebrow">Silver Anchor · Solstice</span>'+
  '<p>“The laundry has started issuing one bathrobe per room. Half our guests are on honeymoon. Please send what you can.”</p>'+
  '<p class="small">Dima Tavel · Night desk · Via Sunward</p><p>Hotel bid '+num(order.bid)+' cr · '+num(margin)+' cr margin per unit'+
  (units>0?' · '+num(units*margin)+' cr on '+units+' units before expenses':'')+'</p></section>';
}
