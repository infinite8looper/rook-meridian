'use strict';

// A personal inquiry, separate from paid dispatches. Each step is a physical
// document at a port. The addresses double as the next lead in Rook's log.
const copyStops={
 hearth:['New York','Manhattan'],relay:['New York','Newark Station'],
 desk:['California','Willard Research Station'],yard:['New York','Pittsburgh']
};
function copyAddress(stop){
 const [system,port]=copyStops[stop];
 return DisplayNames.text(port)+' · '+DisplayNames.text(system);
}
function secondCopyEligible(){
 return p.slot==='classic'&&p.chapter===13&&p.pardonGranted&&p.mission?.source!=='story'&&
  ['both','leader'].includes(p.passageArrival)&&typeof p.orderContact==='boolean';
}
// The pilot can compare the copies locally after collecting the permit.
// Neither the console nor a saved setting sends the family's name anywhere.
function larchReaderAvailable(){
 return !p.mission&&['plates','oldplate','drawer','short','bond'].includes(p.secondCopy?.step)&&
  ['service','civil'].includes(p.secondCopy.channel)&&secondCopyEligible();
}
function larchOffset(r){
 return Number.isInteger(r.offset)&&Math.abs(r.offset)<=2?r.offset:r.channel==='service'?2:-2;
}
function larchReader(){
 if(!larchReaderAvailable())return '';
 const r=p.secondCopy,x=larchOffset(r),done=r.matched;
 const punches='<i></i>'.repeat(9);
 const text=done?'27 cases · Copy saved for Pale Reach':'Check whether both cargo slips share a permit.';
 const keys=done?button('Return to flight','console:close'):
  button('Scan both slips','larch:scan','act primary');
 return '<section class="larch-reader"><header>Larch · '+(r.channel==='service'?'Duty book':'Carbon index')+'</header>'+
  '<div class="larch-paper" role="img" aria-label="18 loose cases. 9 seals. '+(x?Math.abs(x)+' columns '+(x<0?'left':'right')+' of the notch':'Aligned notches')+'">'+
  '<span>18 loose</span><div>'+punches+punches+'</div><span>9 sealed</span><div style="--shift:'+x+'">'+punches+'</div></div>'+
  '<output aria-live="polite">'+text+'</output><div class="larch-keys">'+keys+'</div></section>';
}
function larchAction(key){
 if(mode!=='flight'||flight.consolePage!=='Larch'||!larchReaderAvailable()||p.secondCopy.matched)return;
 if(key!=='scan')return;
 // Older in-flight saves can have either slip offset or a failed check.
 const r=p.secondCopy;
 r.offset=0;r.matched=true;delete r.missed;
 log('Larch · The scan matched both halves of the stamp. All 27 cases went through on one permit.');
 AudioDeck.cue('lamp-switch',0);
 updateFlightConsole();save();
}
function secondCopyPage(){
 if(!secondCopyEligible())return null;
 const record=p.secondCopy||{},both=p.passageArrival==='both';
 const page=(stop,by,title,text,actions)=>({stop,by,title,text,actions});
 const choose=[['seal','Send the sealed copy to the family'],['file','File a correction and give Tes the original']];
 switch(record.step||'letter'){
  case 'letter':return page('hearth','Tes · note wrapped around a green bulb','A letter for Elias Rook',[
   both?'Iona came home from the passage with a hole in her receipt and a new habit of answering to Captain. This morning the freight office sent me her effects.':'When Alder came to see me about my sister Iona, he put his hat on my knee. I held it the whole time. Yesterday I got a bill for the return of her ship.',
   'They still have the Larch out on hire. Every morning a clerk copies her name onto the missing board. I want the green sheet from the receiving desk. That’s the crew’s copy.',
   'If you have a friend in the service, give them the ship’s name. Please leave ours out of it.'
  ],[[p.orderContact?'call':'envelope',p.orderContact?'Send Orrel the hull name only':'Ask the barman for the envelope'],['civil','Use the civilian freight register']]);
  case 'envelope':return page('hearth','Barman · inside the matchbook','A number in pencil',[
   'He said you might want this tomorrow. I told him I’d have to know which tomorrow. He put a month’s rent on the counter for the use of my bottom drawer.',
   'I gave him his change. I’ve got more drawers than customers.'
  ],[['call','Send Orrel the hull name only'],['civil','Leave the number here and use the freight register']]);
  case 'signal':return page('hearth','Orrel · private return','One line in the duty book',[
   'LARCH. Two entries under one tow permit. The second carries a charge for nine sealed cases. Ordinary freight travelled in lots of eighteen.',
   'I’ve put a hold on the hire bill. Show the permit at Pale Reach Station in Sunward. The desk there can open the drawer. I won’t ask who sent you.'
  ],[['permit','Take the permit to Pale Reach']]);
  case 'register':return page('relay','Waystation Nine · carbon index','The return half',[
   'The clerk lays two strips against the light. The departure half reads LARCH, eighteen optical cases. Nine more punched squares show through from the sheet below.',
   'Alder has written in the margin. “Count the seals, Rook. They made us sign twice.” The two halves carry the same tow permit. Both went to Pale Reach Station in Sunward.'
  ],[['permit','Trace both sets of seals to Pale Reach']]);
  case 'plates':case 'oldplate':{
   const fixes=foundryLarchLoss()?.fixes;
   return page('desk','Pale Reach · register of hulls','Two ships called Larch',[
    'The clerk turns the book around. “We use the number off the keel. A name can move to a new boat.”',
    fixes?.bow&&fixes.stern?'F17. Two receipts in my hand, one for each half. I can still draw the line the rescue boat took.':
     fixes?.bow||fixes?.stern?'F17 is the number I sent from the '+(fixes.bow?'bow':'stern')+' beacon on the Foundry run.':
     'The first entry ends at Foundry. In the margin of the other someone has written, “First command. Transfer switch from Alder.”',
    record.step==='oldplate'?'F17 · Struck from service before the crossing. The slip is for a rescue boat. Look for Iona’s signature instead.':'Which book holds the passage permit?'
   ],[['oldplate','F17 · Yard trailer'],['newplate','S42 · Research carrier']]);
  }
  case 'drawer':case 'short':case 'bond':return page('desk','Pale Reach · receiving archive','Find the crew’s receipt',[
   'The drawer has three green tabs under the same permit. Only the crew’s copy covers everything carried on the Larch.',
   ...(record.matched?['I lay the print from my cockpit on the desk. The clerk folds it down the join. “That tear runs right through the permit stamp. You’ve got both halves.”']:[]),
   record.step==='short'?'The eighteen loose cases are here. No seal impressions. Look for the nine extra cases too.':
    record.step==='bond'?'Nine seals and a customs signature. The loose cases are on another sheet.':
    'One tally lists the loose cases, one the sealed cases. Which tally did both crews sign?'
  ],[['short','18 · Freight counter'],['bond','9 · Customs bond'],['crew','27 · Bridge tally']]);
  case 'crew':return page('desk','Pale Reach · green sheet','The second copy',[
   both?'The paper tears a little where Iona’s thumb went through it. In the box marked Master she wrote her own name, crossed it out, then wrote it again in ink.':
    'The receiving line is blank. Alder signed as witness to the loss of the Larch. Someone stamped the invoice paid and put it back in the outgoing tray.',
   p.passageStatement==='read'?'My signature is on the scan I sent Kade. The case numbers agree, down to the last digit.':
    p.passageStatement==='listen'?(both?'On the reverse of my flight record, in my own hand, is the first time Alder called her captain.':'I kept Alder’s words on the back of my flight record. She could hear a missing washer in a crate.'):'The pressure marks match the permit. I can read the yard address through the paper.',
   ...(p.passageDamage?.copy==='office'?['Under the tally is a faint blue carbon of my damage report. It’s almost gone, except for the two lines under “escort.”']:
    p.passageDamage?.copy==='crew'?[p.passageDamage.crew==='lead'?
     'A scrap folded into quarters falls out of the file. In Alder’s hand, “Elias, I still have your letter. I had to sew that button back on.”':
     'Iona has slipped an empty envelope inside the tally. On the flap she’s written “Received.” She kept the letter.']:[]),
   ...(both&&p.passageStandby==='pay'?['There’s a pay stub pinned to the corner. Both hands got their money. The clerk practised that long surname three times in the margin.']:
    both&&p.passageStandby==='leave'?['Someone used two ferry tickets to patch the tear. On the back I find the relief watch in Iona’s hand. Two captains at a deckhand’s rate.']:[]),
   'Tes has left a forwarding address at Foundry in Meridian.'
  ],[['carry','Carry the green sheet to Foundry']]);
  case 'yard':return page('yard',both?'Iona · yard office':'Tes · yard office','Instructions on the envelope',[
   both?'Elias, I borrowed my sister’s pen. She’s going to ask you to put the green sheet in the family box. I’d like it there too. But somebody should fix that board before the next crew comes through.':
    'Alder keeps coming in to see if they’ve taken her name down. Today I put him to work sorting washers. He asked for a quiet room.',
   'You can send the office the two totals and the tow number. Keep our names off the wire. Or seal the whole thing up for us. We’ll settle it at the counter ourselves.'
  ],choose);
  case 'file':case 'seal':return page('yard','Tes · beneath the switch','Two lamps at the gate',[
   record.step==='file'?'They’ve cleared the hire account. Your correction turned up in the yard circular this morning. Someone from the next watch brought us six more green sheets.':'We went to the counter together. The clerk put the green sheet under the lamp and tore up the bill. He let me keep both halves.',
   both?'My sister is out there teaching the new deckhand. She’s made him walk the length of that tow four times already.':'My brother came back to wire the far end. I held the line for him this time.',
   p.wardReply==='iona'?'You know about the Wren. Will you take the far switch?':'A green light only tells you one end is fast. I’ll take the near switch. Will you walk the line?'
  ],[['test','Walk to the far switch']]);
  case 'test':case 'near':case 'control':{
   const {yard=true,far=false,verified=false}=record;
   const ready=verified&&yard&&far;
   return page('yard','Foundry · tow interlock',ready?'Both ends fast':'Test the two lamps',[
    ready?(both?'Iona leans out of the cab. She’s waiting for your signal.':'Alder turns his hat around so he can see you through the glass.'):
     verified?'Tes makes a chalk mark on the side of the box. “You can put the cover back on now.”':
     'Tes has the yard switch. Your hand is on the far latch. You’ve seen the yard lamp burn by itself. Now make the return lamp burn alone, then lock both ends.',
    ready?'Tes has one hand on the brake. She watches for you to raise yours.':
     verified?'Both lamps passed their separate tests. Lock both latches before you signal.':
     record.step==='near'?'The horn sounds. Tes holds the brake. “Show me the return lamp on its own first.”':
     '“See the two lamps over the freight entrance? Iona wired those together so you could find your way home. Down here we need to know if one end comes loose.”'
   ],[['yard',yard?'Ask Tes to open':'Ask Tes to lock'],['far',far?'Open far latch':'Lock far latch'],
    ready?['finish','Signal the tow clear']:['near','Test the tow release']]);
  }
  default:return null;
 }
}
function secondCopyHere(page){
 if(!page)return false;
 const [system,port]=copyStops[page.stop];
 return p.system===system&&p.port===port;
}
function secondCopyBody(tab){
 const page=secondCopyPage();
 if(!secondCopyHere(page)){
  if(tab!=='bar'||!secondCopyEligible()||p.secondCopy?.lastPort!==p.port)return '';
  const chart=page&&!p.mission?button('Plot next port','copycourse','act'):'';
  return '<article class="leftcard section green-copy"><div class="eyebrow">The second copy · '+(page?'Forwarding address':'Signed receipt')+'</div>'+
   (page?'<h2>'+esc(copyAddress(page.stop))+'</h2><p>'+esc(page.title)+' · Ask at the bar.</p>':'<p>'+esc(secondCopyOutcome())+'</p>')+
   (larchReaderAvailable()&&!p.secondCopy.matched?'<p>Optional permit record in Controls › Nav › Larch tally.</p>':'')+
   chart+button('Pilot log','log','smallBtn')+'</article>';
 }
 if(tab==='concourse')return '<article class="leftcard section"><span class="eyebrow">Personal mail · The second copy</span><h2>'+esc(page.title)+'</h2>'+button('Read at the bar','dock:bar','act')+'</article>';
 const r=p.secondCopy;
 const controls=page.actions[0][0]==='yard';
 const lamp=(name,on)=>'<span class="tow-lamp'+(on?' latched':'')+'">'+name+(on?' · locked':' · open')+'</span>';
 const display=controls?'<div class="tow-lamps">'+page.actions.slice(0,2).map(([key,label],i)=>
  '<div>'+lamp(i?'Return':'Yard',i?r.far:r.yard!==false)+button(label,'copydesk:'+key,'act')+'</div>').join('')+'</div>':'';
 return '<article class="leftcard section green-copy"><div class="eyebrow">'+esc(page.by)+'</div><h2>'+esc(page.title)+'</h2>'+
  page.text.map(line=>'<p>'+esc(line)+'</p>').join('')+display+'<div class="actions">'+page.actions.slice(controls?2:0).map(([key,label])=>button(label,'copydesk:'+key,'act')).join('')+'</div></article>';
}
function secondCopyOutcome(){
 const r=p.secondCopy;
 const returnTrip=p.passageArrival==='both'?'Iona took the first tow through herself.':'Alder tipped his hat as he took the tow through.';
 return 'I raised my hand. The line lifted clear of the water. '+returnTrip+' '+(r.filed?'The yard printed the correction without the crew names.':'The only copy is in the family box.')+' '+(r.channel==='service'?'Orrel lifted the hold when the bill was cleared.':'We settled it without calling the service.');
}
function secondCopyAction(key){
 if(mode!=='station'||lastPortTab!=='bar')return;
 const page=secondCopyPage();
 if(!secondCopyHere(page)||!page.actions.some(([action])=>action===key))return;
 const r=p.secondCopy??={};
 cancelSecondCopyCourse();
 r.lastPort=p.port;
 r.letters??=[];
 if(!['yard','far','near'].includes(key)&&!r.letters.some(entry=>entry.key===key))r.letters.push({
  key,from:page.by,title:page.title,lines:page.text,reply:page.actions.find(([id])=>id===key)[1]
 });
 if(key==='call'||key==='civil')r.channel=key==='call'?'service':'civil';
 if(key==='file'||key==='seal')r.filed=key==='file';
 if(key==='yard'||key==='far'){
  r[key]=!(r[key]??(key==='yard'));
  if(r.yard===false&&r.far)r.verified=true;
  AudioDeck.cue('lamp-switch',key==='yard'?-.5:.5);
 }else if(key==='near')AudioDeck.cue('tow-horn',0);
 else if(key==='finish')AudioDeck.cue('ratchet',0);
 r.step=({call:'signal',civil:'register',permit:foundryLarchLoss()?'plates':'drawer',newplate:'drawer',carry:'yard',yard:'control',far:'control',finish:'done'})[key]||key;
 const next=secondCopyPage();
 if(!next)log('The second copy · '+secondCopyOutcome());
 else if(next.stop!==page.stop)log('The second copy · '+copyAddress(next.stop)+' · '+next.title);
 stationPage('bar');save();
}
// Only a pilot who explicitly plots the forwarding address gets a target.
// Regular jobs and a changed nav-map course always take precedence.
function plotSecondCopy(){
 if(mode!=='station'||lastPortTab!=='bar'||p.mission||!p.secondCopy||p.secondCopy.lastPort!==p.port)return;
 const page=secondCopyPage();
 if(!page||secondCopyHere(page))return;
 const [system,port]=copyStops[page.stop],local=p.system===system;
 if(!local&&!chartedPath(p.system,system).length){notify('No charted route to '+DisplayNames.text(system));return}
 const prior=routeEnd;
 routeEnd=local?null:system;
 const target=local?laneRoutePort(port):routeTarget();
 if(!target||!chartContactVisible(target)){routeEnd=prior;notify('No charted departure for this address');return}
 // Validate before clearing the old destination. Replotting the same
 // crossing can itself clear routeEnd when retiring its previous address.
 cancelMailCourses();
 routeEnd=local?null:system;
 p.launchTarget=target.name;
 p.secondCopy.course=page.stop;
 p.secondCopy.departureTarget=target.name;
 focusId=target.id;save();
 notify('Course plotted · '+copyAddress(page.stop));
}
function cancelSecondCopyCourse(){
 const r=p.secondCopy;
 if(r)delete r.berth;
 if(!r?.course)return;
 if(p.launchTarget===r.departureTarget)delete p.launchTarget;
 if(routeEnd===copyStops[r.course]?.[0])routeEnd=null;
 delete r.course;
 delete r.departureTarget;
}
function secondCopyArrival(dest){
 if(!p.secondCopy?.course||p.mission||routeEnd!==dest)return null;
 const stop=p.secondCopy.course;
 cancelSecondCopyCourse();
 if(secondCopyPage()?.stop!==stop||copyStops[stop][0]!==dest)return null;
 p.secondCopy.berth=stop;
 return copyStops[stop][1];
}
// Follow only a forwarding address the pilot chose to plot. The chart
// retires the intersystem route on entry, leaving one local leg to fly.
function secondCopyGuide(){
 const stop=p.secondCopy?.course||p.secondCopy?.berth;
 if(!stop||p.mission||p.port||mode!=='flight'||transit||warp||flight.sequence||
    flight.dockingWait||flight.gateQueued||flight.berthQueued||heldDockOrder()||releasedDestination()||
    flight.autoMode==='formation'||secondCopyPage()?.stop!==stop)return;
 const [system,port]=copyStops[stop],local=p.system===system;
 if(local?routeEnd:routeEnd!==system)return;
 const goal=local?laneRoutePort(port):routeTarget();
 if(!goal||goal.dead||obj()&&obj()!==goal)return;
 const name=DisplayNames.text(local?port:goal.destination);
 const title='The second copy · '+DisplayNames.text(port);
 const course=flight.localCourse;
 if(course){
  if(!course.requestDock||course.destination!==goal.id)return;
  const legs=course.itinerary.length;
  return {title,hint:(local?'Dock at ':'Gate to ')+name+' · '+legs+(legs===1?' lane leg':' lane legs')+' · Esc cancels'};
 }
 if(flight.auto&&flight.auto!==goal.id)return;
 const docking=flight.auto===goal.id&&['use','dock'].includes(flight.autoMode);
 const hint=docking?(local?'Read the letter at the bar.':'Crossing to '+name+'.'):
  local?'N → F3 to dock. Ask at the bar.':'N → F3 to cross to '+name+'.';
 const result={goal,title,hint};
 // Keep the optional tally in Nav. The flight order stays on the
 // destination throughout a crossing, including the final approach.
 if(flight.auto)return result;
 const selected=target()===goal;
 const best=selected&&!beringReleaseGuide()&&canRouteToBerth(goal);
 if(best)result.hint=local?'F3 direct · Dock and ask at the bar.':'F3 direct · Gate to '+name+'.';
 const key=best?'route':selected?'F3':'KeyN';
 const label=(best?'Best path to ':selected?(local?'Dock at ':'Cross to '):'Select ')+name;
 if(!selected||pilotControlState('dock',goal,currentManeuver()).available)
  result.control={key,label,action:'copyhelm:'+stop+'/'+p.system+'/'+goal.id+'/'+key};
 return result;
}
function secondCopyLog(){
 if(!p.secondCopy||!secondCopyEligible())return '';
 const page=secondCopyPage(),complete=p.secondCopy.step==='done';
 if(!page&&!complete)return '';
 const note=complete?secondCopyOutcome():page.title+' · Read the next message at the bar on '+copyAddress(page.stop)+'.';
 const history=(p.secondCopy.letters||[]).map(entry=>'<details class="card"><summary>'+esc(entry.title)+' · '+esc(entry.from)+'</summary>'+
  entry.lines.map(line=>'<p>'+esc(line)+'</p>').join('')+'<p class="dim">'+esc(entry.reply)+'</p></details>').join('');
 const tally=p.secondCopy.matched?'<p>I held the two strips up to the screen. The permit stamp went right across the tear. Eighteen loose, nine sealed. Twenty-seven in the same hold.</p>':'';
 return '<section class="section"><h2>The second copy</h2><p>'+esc(note)+'</p>'+tally+history+'</section>';
}
