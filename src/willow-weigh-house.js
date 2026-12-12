'use strict';

// Rell named the old weighing room on the approach to Sunward. Even a pilot
// who comes back after the pardon can still follow that invitation.
function weighHouseHere(){
 return p.slot==='classic'&&!!p.sunwardWitness&&p.system==='California'&&p.port==='Los Angeles';
}
function weighHouseNote(){
 const s=p.weighHouse;
 if(!s?.sent)return 'Milo named the old fish market at Willow Reach in Sunward. Ask for the weigh house at the bar.';
 if(s.sent==='desk')return 'The weigh house kept the tally. In the morning there were six marks in chalk beside the door. Somebody had drawn a little handle on each one.';
 if(s.collected)return 'The sixth fare was used. A cup came back to the arrivals bar at Hearth, wrapped in the ticket stub.';
 return 'The relief office accepted the corrected count. Check the arrivals bar at Hearth for the sixth fare.';
}
function atFareDesk(){
 return p.slot==='classic'&&p.weighHouse?.sent==='fare'&&p.system==='New York'&&p.port==='Manhattan';
}
function weighHouseBody(tab){
 if(tab==='bar'&&atFareDesk()&&p.weighHouse.collected)return '<details class="section sixth-fare"><summary>Hearth · The sixth fare</summary>'+
  '<p>On the back of the stub, in pencil. “I took the early boat. The clerk let me through without asking where I’d been. I’m home.”</p></details>';
 if(tab==='bar'&&atFareDesk())return '<article class="leftcard section"><span class="eyebrow">Hearth · Relief office</span><h2>One way</h2>'+
  '<p>The bartender slides a cup across the counter. A ticket stub is wound around the handle. The punch went right through the passenger’s name.</p>'+
  button('Unroll the stub','weigh:stub','act')+'</article>';
 if(!weighHouseHere())return '';
 const s=p.weighHouse,alive=p.sunwardWitness==='saved';
 if(tab==='concourse')return s?.sent?'':'<article class="leftcard section"><span class="eyebrow">Willow Reach · Fish market</span><h2>The weigh house</h2>'+
  button('Ask about the scales at the bar','dock:bar','act')+'</article>';
 if(tab!=='bar')return '';
 let body;
 if(s?.sent){
  body='<p>'+esc(weighHouseNote())+'</p><p>'+(alive?'Milo keeps a mug here now. It has two handles, one for each of us.':
    'They put Milo’s cup back on the hook by the scales. The woman behind the counter washes it with the others every night.')+'</p>';
 }else if(!s){
  body='<p>'+(alive?'Milo has a roll of damp paper on his lap. He’s working on a knot in the string with a fish knife. “Would you hold this end?”':
    'The woman at the scales brings out a packet tied with blue string. “He left this here before he took the lighter out. He said the man who came for it would know why there’s a cup in it.”')+'</p>'+
    button(alive?'Take the string':'Untie the packet','weigh:open','act primary');
 }else if(!s.counted){
  const clue=alive?'Milo puts a dented cup on the scales. “Remember? I dropped mine. You held the next one to my mouth.”':
    'There’s a dent in the rim. I remember it hitting the deck. When they gave Milo another one I held it for him.';
  body='<p>'+clue+'</p><div class="rell-record"><b>HAVEN · RESCUE LAUNCH · AFT BENCH</b>'+
    'Passenger ledger · 5 admitted to the ward<br>Galley · 7 cups issued, one per passenger<br>Returns · 1 crushed, exchanged at the hatch</div>'+
    '<p>How many people actually sat on our bench?</p>'+
    (s.tried?'<p role="status">'+(s.tried===5?'The ward counted people who came through its door. What did the galley count?':'One man needed two cups. We only count him once.')+'</p>':'')+
    '<div class="actions">'+[5,6,7].map(n=>button(n+' passengers','weigh:'+n,'act')).join('')+'</div>';
 }else{
  body='<p>Six aboard. Five admitted. A thumbprint runs through the empty line. Somebody walked off the launch before the ward party arrived.</p>'+
    '<p>'+(p.rellStatement?.signed?'Kade has the signed account from the gate. I can send the bare count on the same channel.':
     'The relief office accepts the count with a pilot’s signature. I can leave the names here.')+'</p>'+
    '<div class="actions">'+button('Send the count for a relief fare','weigh:fare','act primary')+button('Leave the tally here','weigh:desk','act')+'</div>';
 }
 return '<article class="leftcard section weigh-house"><span class="eyebrow">Willow Reach · The weigh house</span><h2>A cup for the crossing</h2>'+body+'</article>';
}
function weighHouseAction(key){
 if(mode!=='station'||lastPortTab!=='bar')return;
 if(key==='stub'&&atFareDesk()&&!p.weighHouse.collected){
  p.weighHouse.collected=true;
  log('Hearth · '+weighHouseNote());
  save();refreshStation();const stub=ui.querySelector('.sixth-fare');if(stub)stub.open=true;return;
 }
 if(!weighHouseHere()||p.weighHouse?.sent)return;
 const s=p.weighHouse;
 if(!s&&key==='open')p.weighHouse={};
 else if(s&&!s.counted&&['5','6','7'].includes(key)){
  if(key==='6'){s.counted=true;delete s.tried}
  else s.tried=Number(key);
 }else if(s?.counted&&['desk','fare'].includes(key)){
  s.sent=key;
  log('Willow Reach · '+weighHouseNote());
 }else return;
 save();refreshStation();ui.querySelector('.weigh-house')?.scrollIntoView?.({block:'center'});
}
