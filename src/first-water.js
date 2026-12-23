'use strict';

// The three station desks share one school register. Freight is ordinary
// market stock. No dispatch slot, price override or mission cargo is needed.
const swimLines={
 notice:'I was twenty-six the first time I saw water without a lid on it. Spent my whole shore leave sitting on a towel with my boots on.',
 offer:'Tavi’s teaching the pit crews to swim. His first tank’s in Northwake. We sell water here. Any chance you’re going that way?',
 waiting:'I ask every pilot that comes in. Is there an age limit?',
 home:'Did anybody my age get in?',
 water:'The old ore tank passed inspection. All I need now is something to put in it.',
 class:'My oldest pupil was eighty. Made me swear I’d lock the gallery before she’d so much as take her socks off.',
 private:'I’ve got the key to the shutters.',
 public:'I’ve put your name down to help with the line.',
 collection:'I called off the collection. I’ll save your friends two seats.',
 quiet:'Just as you asked. I’ll keep the names off the board.',
 crew:'Two places on the late shift. They’ll cover half the rent.',
 tank:'We’re opening a second pool at Sable Anchor. A public lesson gets us a free tank. For the price of one water drum we can have it after shift, with the shutters down.'
};
const swimPorts={
 slate:['Magellan','Freeport 4'],indigo:['Hudson','Dawson Base'],sable:['Galileo','Padua Base'],home:['New York','Manhattan'],
 silver:['Shikoku','Deshima Station'],cedar:['Kepler','Ames Research Station']
};
function swimPort(){
 if(!breakfastPilot()||!p.port)return;
 return Object.keys(swimPorts).find(k=>swimPorts[k][0]===p.system&&swimPorts[k][1]===p.port);
}
function swimBid(name,key){
 const [system,port]=swimPorts[key];
 return quoteAt(U.goods.find(g=>g.name===name),systemByName(system),port).sell;
}
function swimWarning(key){
 const [system,port]=swimPorts[key],owner=systemByName(system).ports.find(b=>b.name===port).owner;
 const closed=factionDisposition(factionStanding(owner))==='Hostile';
 const warning=[];
 if(closed)warning.push(DisplayNames.text(owner)+' will refuse you at the dock. Check introductions in the pilot log.');
 if(key==='sable'&&ship().mooring==='large')warning.push('Bring a fighter or a medium freighter. The rock has no large berth.');
 return warning.length?'<p class="small">'+esc(warning.join(' '))+'</p>':'';
}
function swimOrder(name){
 if(!['Water','Diamonds','Consumer Goods','Mining Machinery','Engine Components'].includes(name)||!breakfastPilot())return;
 const school=p.swimSchool;
 if(!school&&p.system==='New York'&&p.port==='Fort Bush'&&name==='Mining Machinery')return ['slate','Via Wayfarer gate. Ask for Ora Pell at the bar.'];
 const port=swimPort();
 if(['silver','cedar'].includes(port)&&name==='Engine Components'&&school?.crossed&&!school.told&&!school.motor){
  return ['slate',(port==='silver'?'Go via Aster, then Red Mesa and Meridian.':'Go via Red Mesa and Meridian.')+' Sell at the regular counter before reporting to Ora.'];
 }
 if(port==='slate'&&name==='Water'&&!school?.water)return ['indigo','Via Meridian and Cinder Reach. Ask Ora Pell about the tank at the bar.'];
 if(port==='indigo'&&name==='Diamonds'&&school?.class&&!school.floats)return ['home','The tool shops buy industrial stones. Pick up floats in Consumer Goods on the way back out.'];
 if(port==='home'&&name==='Consumer Goods'&&school?.class&&!school.floats)return ['sable','Via Red Mesa. The school needs a case of cork floats.'];
}
function swimQuote(good){
 const order=swimOrder(good.name);
 if(!order)return '';
 const [key,hint]=order,[system,port]=swimPorts[key],bid=swimBid(good.name,key);
 return '<section class="section"><span class="eyebrow">'+esc(port+' · '+system)+'</span><p>Bid '+num(bid)+' cr · '+num(bid-counterQuote(good).buy)+' cr per unit before expenses</p><p class="small">'+hint+'</p>'+swimWarning(key)+'</section>';
}
function swimSale(name){
 const s=p.swimSchool;
 if(!s)return;
 const port=swimPort();
 if(port==='indigo'&&name==='Water'&&!s.water){s.water=true;log('First water · Tavi Sess is waiting at the bar.')}
 if(port==='sable'&&name==='Consumer Goods'&&s.class&&!s.floats){s.floats=true;log('First water · Meet the instructor at the Sable Anchor bar.')}
 if(port==='slate'&&name==='Engine Components'&&s.crossed&&!s.told&&!s.motor){
  s.motor=true;log('First water · Freight matched your delivery with an hour in the motor shop.');
 }
}
function swimReturnOffers(){
 const s=p.swimSchool;
 if(!s?.crossed||s.told||s.motor||!breakfastPilot())return '';
 const at=swimPort(),name='Engine Components',good=U.goods.find(g=>g.name===name);
 const bid=swimBid(name,'slate');
 if(at==='slate'||p.cargo[name]>0)return '<p class="small">Slate Anchor pays '+num(bid)+' cr per unit of Engine Components. Sell before you see Ora and freight will cover the winch repair.</p>';
 const quotes=['cedar','silver'].map(key=>{
  const [system,port]=swimPorts[key];
  const buy=quoteAt(good,systemByName(system),port).buy;
  const short=key==='cedar';
  const survey=short&&at==='sable'&&!knownPassage('Galileo','Kepler')&&chartOffers().some(s=>s.name===system)?chartPrice(system):0;
  const via=short?'Aster hole':'Four Winds gate, then Aster';
  return '<p class="small">'+via+' · '+esc(port)+' · '+num(buy)+' cr per unit'+
   (survey?' · Aster survey at the bar, '+num(survey)+' cr':'')+'</p>'+swimWarning(key);
 });
 return '<details class="section"><summary>Freight for Ora · Two ways home</summary>'+
  '<p>The winch motor at the next pool is seized. Slate Anchor pays '+num(bid)+' cr per unit of Engine Components. Bring in a shipment before you see Ora and freight will give the school an hour in the motor shop.</p>'+
  quotes.join('')+'<p class="small">Both routes continue through Red Mesa and Meridian to Wayfarer. Check radiation on the way out.</p></details>';
}
function swimLead(){
 const s=p.swimSchool;
 if(!s||s.told||!breakfastPilot())return '';
 if(s.crossed)return 'Tell Ora Pell how the lesson went at Slate Anchor Station in Wayfarer.';
 if(s.floats)return 'At the Sable Anchor bar in Lens Reach, let the instructor take the line or work the reel yourself.';
 if(s.class)return 'Sell Consumer Goods at Sable Anchor Station in Lens Reach. Hearth sells the floats. Go via Red Mesa.';
 if(s.water)return 'Find Tavi Sess at the Indigo Rest bar in Northwake.';
 return 'Sell Water at Indigo Rest Station in Northwake. From Wayfarer go via Meridian and Cinder Reach.';
}
function swimInstructions(){
 const s=p.swimSchool;
 return '<p>'+swimLead()+'</p>'+(p.swimSchool.mail==='new'&&!s.class?'<p class="small">Tavi left freight mail. In flight, open Controls › Nav › Freight mail.</p>':'')+(!s.water?swimWarning('indigo'):s.class&&!s.floats?swimWarning('sable'):'');
}
function swimLog(){
 const lead=swimLead();
 return lead?'<article class="card"><h3>First water</h3>'+swimInstructions()+swimReturnOffers()+'</article>':'';
}
function swimDesk(){
 const port=swimPort(),s=p.swimSchool;
 if(port==='slate')return !s?'notice':s.crossed?'home':'waiting';
 if(port==='indigo'&&s)return !s.water?'water':s.class?'signed':'class';
 if(port==='sable'&&s?.class)return !s.floats?'floats':s.crossed?'finish':'line';
}
function swimSpeech(desk){
 const s=p.swimSchool,l=swimLines;
 switch(desk){
  case 'notice':return ['Ora Pell',[l.notice,l.offer]];
  case 'waiting':return ['Ora Pell',[l.waiting]];
  case 'home':return !s.told&&['Ora Pell',[l.home]];
  case 'water':return ['Tavi Sess',[l.water]];
  case 'class':return ['Tavi Sess',[l.class,l.tank,...(s.mail==='crew'?[l.crew]:s.mail==='quiet'?[l.quiet]:[])]];
  case 'signed':return ['Tavi Sess',s.class==='night'?[l.private]:s.mail==='crew'?[l.collection,l.public]:[l.public]];
 }
}
function playSwimSpeech(){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()===tankRoom&&residentVisit()?.selected)return;
 const speech=swimSpeech(swimDesk());
 if(speech)AudioDeck.playConversation(...speech);
}
function swimBody(tab){
 if(tab==='bar'&&residentRoom()===tankRoom&&residentVisit()?.selected)return '';
 const desk=swimDesk();
 if(!desk)return '';
 const port=swimPort(),s=p.swimSchool;
 const night=s?.class==='night',cost=swimRent();
 const who=port==='slate'?'Ora Pell · Freight foreman':port==='indigo'?'Tavi Sess · Swimming instructor':'The old settling tank · Poolside relay';
 const act=(text,id,disabled=false)=>button(text,'swim:'+id,'act','',disabled);
 const replay=tab==='bar'&&swimSpeech(desk)?button('Replay','swim:replay','smallBtn','Replay dialogue'):'';
 const card=(text,actions='')=>'<article class="leftcard section"><span class="eyebrow">'+who+'</span><h2>First water</h2>'+text+
  (actions||replay?'<div class="actions">'+actions+replay+'</div>':'')+'</article>';
 if(tab==='concourse'){
  if(s?.told||desk==='waiting'||desk==='signed'||desk==='finish')return '';
  return card('',button(({notice:'Ask about the water run',water:'Find Tavi',class:'Meet the instructor',floats:'Check the freight',line:'Meet the instructor',home:'Report back to Ora'})[desk],'dock:bar','act'));
 }
 if(tab!=='bar')return '';
 if(desk==='notice')return card('<p>“'+swimLines.notice+'”</p>'+
  '<p>“'+swimLines.offer+'”</p><p class="small">Station bid · '+num(swimBid('Water','indigo'))+' cr per unit</p>'+swimWarning('indigo'),act('Take the school address','address'));
 if(desk==='waiting')return card('<p>“'+swimLines.waiting+'”</p>'+swimInstructions());
 if(desk==='home')return card((s.motor?(s.told?
  '<p>Ora’s left you the old bearing. She’s threaded a bootlace through it and painted six yellow bars around the rim.</p>':
  '<p>Ora spins the shaft of a winch motor with one finger. “Whole shop swore that would take a week. Took them forty minutes.”</p>'):'')+(s.told?
  (night?'<p>There’s a damp towel on Ora’s chair. The duty board has her down for a second lesson.</p>':
   '<p>Ora has put up a sheet for the next class. Her name is at the top, in very small letters.</p>'):
  '<p>“'+swimLines.home+'”</p>'+swimReturnOffers()),s.told?'':act(night?'I saw your boots by the ladder':'Tell her about the first length','tell'));
 if(desk==='water'||desk==='floats'){
  const good=desk==='water'?'Water':'Consumer Goods';
  return card('<p>'+(desk==='water'?'“'+swimLines.water+'”':'“We have a pool and twelve nervous beginners. Did the floats come?”')+'</p>'+
   '<p>Sell at least one unit of '+good+' at the market here. '+(p.cargo[good]||0)+' aboard.</p>',button('Commodity market','dock:market'));
 }
 if(desk==='class')return card('<p>“'+swimLines.class+'”</p>'+
  '<p>“'+swimLines.tank+'”</p>'+
  (s.mail==='crew'?'<p>“'+esc(s.partner)+' called. '+swimLines.crew+'”</p>':
   s.mail==='quiet'?'<p>“'+swimLines.quiet+'”</p>':'')+
  '<p class="small">Either way, bring Consumer Goods from Hearth for the floats. We sell diamonds here if you want a paying load home.</p>'+swimWarning('sable'),
  act('Hold an open lesson','open')+act('Book after hours · '+num(cost)+' cr','night',p.credits<cost));
 if(desk==='signed')return card((s.mail==='crew'&&!night?'<p>“'+swimLines.collection+'”</p>':'')+'<p>“'+(night?swimLines.private:swimLines.public)+'”</p>'+swimInstructions());
 if(desk==='finish')return card('<div class="tank-window" aria-hidden="true"></div>'+swimTrack(6)+'<p><b>One full length.</b> '+(s.instructor?'The instructor locks':'You lock')+' the reel as the swimmer takes the far rail.</p>'+(night?'<p>The swimmer leaves her boots by the ladder and goes back for a second length. The toes are capped in the yellow enamel of Slate Anchor freight.</p>':
  '<p>The grandstand is on its feet. A grey-haired man in a borrowed cap waves to his grandchildren from the far end.</p>')+swimInstructions()+swimReturnOffers());
 const manual=[-1,0,1].map((move,i)=>button(['Reel in','Hold','Pay out'][i],'swim:'+s.stroke+'/'+move,'act swim-key',
  ['Reel in · one pull · take up slack','Hold · two pulls · keep the line steady','Pay out · three pulls · let out rope'][i])).join('');
 return card(swimLine(s,manual));
}

// The relay buffers each pull until the operator answers. No time limit,
// sound cue or colour vision is required. The progress stamp makes a
// second click from the preceding frame harmless.
function swimSignals(s){
 return s.class==='night'?[1,0,-1,0,1,1]:[1,1,0,-1,1,0];
}
function swimTrack(step){
 const total=6;
 return '<div class="swim-track" role="progressbar" aria-label="Swimmer’s progress toward the far rail" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+step+'">'+
  '<span>Reel</span><div style="--across:'+(100*step/total)+'%"><i></i></div><span>Far rail</span></div>';
}
function swimLine(s,manual){
 const pulls=swimSignals(s),step=s.stroke,tugs=pulls[step]+2;
 const lamps=Array.from({length:3},(_,i)=>'<i class="'+(i<tugs?'lit':'')+'" style="--lamp:'+i+'"></i>').join('');
 const night=s.class==='night';
 const story=night?
  ['The shutters close for the night class. A pair of yellow boots slides under the bench.','You let out rope. She pushes off the wall.','You keep the float steady while she finds her breath.','You wind in the slack. She lets go of the ladder.','You hold the line. For a moment she just floats.','You give her more rope. One kick to the far rail.']:
  ['A man with a silver moustache dips one toe in. His grandchildren lean over the rail.','You let out rope. He pushes away from the ladder.','The float follows him out. His grandchildren wave.','You steady the line while he adjusts his borrowed cap.','You take up the slack. He starts kicking again.','You let the line run. He reaches for the far rail.'];
 const hint=['Reel in to take up slack.','Hold to keep the float steady.','Pay out to give the swimmer more rope.'][tugs-1];
 const remark=s.retry?'The instructor steadies the float. Try again. '+hint:story[step];
 return '<p class="swim-goal"><b>Help a beginner swim one length.</b> '+(step?'The instructor reaches for the reel.':story[0])+'</p>'+
  '<div class="tank-window" aria-hidden="true"></div>'+swimTrack(step)+
  button('Let the instructor take the line','swim:instructor','act primary')+
  '<details class="manual-reel"'+(step||s.retry?' open':'')+'><summary>Work the reel yourself</summary>'+
  '<p>Each tug on the float lights one lamp. Match the number of pulls to a button. There’s no timer.</p>'+
  '<div aria-live="polite" aria-atomic="true"><p class="swim-reply">'+(step||s.retry?remark:'')+'</p>'+
  '<div class="swim-relay"><span>Signal '+(step+1)+' of '+pulls.length+'</span><div aria-hidden="true">'+lamps+'</div><b>'+tugs+(tugs===1?' pull':' pulls')+'</b></div></div>'+
  '<div class="actions">'+manual+'</div></details>';
}
function swimAddress(key){
 const [system,name]=swimPorts[key];
 p.knownSystems=[...new Set([...(p.knownSystems||[]),system])];
 recordObservation('station',[system,name],name,'Swimming school',{},system);
}
function swimAction(key){
 if(mode==='flight'){swimReply(key);return}
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()===tankRoom&&residentVisit()?.selected)return;
 if(key==='replay'){playSwimSpeech();return}
 const desk=swimDesk(),s=p.swimSchool;
 if(desk==='notice'&&key==='address'){
  p.swimSchool={};swimAddress('indigo');
  log('First water · Ora wants water for the school at Indigo Rest.');
 }else if(desk==='class'&&['open','night'].includes(key)){
  const fee=key==='night'?swimRent():0;
  if(p.credits<fee)return;
  p.credits-=fee;s.class=key;s.stroke=0;swimAddress('sable');
  log('First water · '+(fee?'Private lesson · '+num(fee)+' cr':'Public lesson')+' at Sable Anchor. Bring Consumer Goods.');
 }else if(desk==='line'&&key==='instructor'){
  s.stroke=swimSignals(s).length;s.crossed=true;s.instructor=true;delete s.retry;
  log('First water · The instructor took the line. Tell Ora at Slate Anchor.');
 }else if(desk==='line'){
  const pulls=swimSignals(s);
  if(![-1,0,1].some(move=>key===s.stroke+'/'+move))return;
  s.retry=key!==s.stroke+'/'+pulls[s.stroke];
  const move=Number(key.split('/')[1]);
  sound('float-reel',{kind:s.retry?'brake':move<0?'wind':move>0?'free':'hold',pan:.08});
  if(!s.retry&&++s.stroke===pulls.length){
   s.crossed=true;log('First water · One full length. Tell Ora at Slate Anchor.');
  }
 }else if(desk==='home'&&key==='tell'&&!s.told){
  s.told=true;
  log(s.class==='night'?'First water · Ora booked a second lesson.':'First water · Ora put her name down.');
 }else return;
 AudioDeck.stopConversation();save();stationPage('bar');playSwimSpeech();
}

// A freight reply can arrive during the long crossing of Meridian. The
// instructor holds two places, never a passenger or a name on the manifest.
function swimMailAvailable(){
 const school=p.swimSchool;
 return !!school?.mail&&!school.class&&breakfastPilot();
}
function updateSwimMail(dt){
 const s=p.swimSchool;
 if(!s||s.mail||s.water||mode!=='flight'||!breakfastPilot()||!(p.cargo.Water>0)||
    !flight.cruise||flight.lastHit>simTime-15||warp||transit||flight.sequence||p.mission||radio?.time>0)return;
 flight.schoolRun=(flight.schoolRun||0)+dt;
 if(flight.schoolRun<12)return;
 s.mail='new';save();
 notify('First water · Freight mail in Controls › Nav',6500);
}
function swimPartner(){
 if(['send','post'].includes(p.anchorBreakfast)&&anchorRelief()){
  return p.anchorBell==='rook'?'Paz Orren':anchorRelief();
 }
 return 'Slate Anchor freight office';
}
function swimMail(){
 if(!swimMailAvailable())return '';
 const s=p.swimSchool;
 const reply=s.mail==='crew'?esc(s.partner)+' · “Two places on the late shift, please. We can put up half the rent if you go after hours.”':
  s.mail==='quiet'?'Tavi Sess · “Understood. I’ll take names at the door. Nothing goes up on the board.”':
  'Tavi Sess · “Thinking about a night class at Sable Anchor. Know any crews who’d split the rent? No names on the wire.”';
 return '<section class="larch-reader cart-reader"><header>First water · Freight mail</header>'+
  '<output aria-live="polite">'+reply+'</output><div class="larch-keys">'+
  (s.mail==='new'?button('Ask '+swimPartner(),'swim:crew')+button('Keep it local','swim:quiet'):button('Close','console:close'))+
  '</div></section>';
}
function swimReply(key){
 const s=p.swimSchool;
 if(mode!=='flight'||flight.consolePage!=='School'||!swimMailAvailable()||s.mail!=='new'||!['crew','quiet'].includes(key))return;
 s.mail=key;
 if(key==='crew')s.partner=swimPartner();
 log(key==='crew'?s.partner+' offered half the after-hours rent.':'Tavi will take names at the door.');
 save();updateFlightConsole();
}
function swimRent(){
 const price=swimBid('Water','indigo');
 return p.swimSchool?.mail==='crew'?Math.ceil(price/2):price;
}
