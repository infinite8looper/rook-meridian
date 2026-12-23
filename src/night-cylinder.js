'use strict';

// After both family stories, the same offcut can carry two different
// conversations. Keep the cast together for the offline dialogue exporter.
const cylinderLines={
 uli:{
  home:'I did go home. She’d made up the top bunk. Neither of us could get up the ladder.',
  awake:'She woke me up again last week. Sent a recording of a spoon on a pipe, collect.',
  school:'One of the apprentices rolled this out of the scraps. Look at that seam. I taught her that.',
  solid:'This came off the end of the wedding stock. Too narrow for a ring, just wide enough for a tune.',
  offer:'The doctor says I’ll lose the high notes first. I’d like to hear us both, once, while I still can.',
  winding:'Three pins for her, three for me. A tall one lets the pipe ring. A low one cuts it short.',
  call:'That first bit. I’d have stayed in bed if she’d said that.',
  reply:'That’s her all right. Give me another go at the answer.',
  ready:'There we are. Two kids in the dark. Would you take it to my sister?',
  kept:'She rings me at closing time now. I put the receiver down on the bench and listen.',
  shared:'She sent me a recording of the whole class. Somebody’s added a third part. Listen to that.'
 },
 edda:{
  offer:'He’s put a spring in it. You had to wind him up when we were little, too.',
  ask:'The night class would love this. Do you think he’d mind if I let them have a turn?',
  kept:'We’ll keep it under here. When I shut up shop I’ll give him a ring and play it down the line.',
  shared:'I gave them one rule. You have to wait for the answer. Now they’re teaching each other.'
 }
};

function cylinderScore(){
 const k=knockState();
 if(!breakfastPilot()||k?.reply!==true||k.done!==true||!winterOrder()?.use)return;
 const call=knockCalls[k.call];
 return call.code+call.reply;
}
function cylinderState(){
 const score=cylinderScore(),c=p.nightCylinder;
 if(!score||typeof c?.pins!=='string'||!/^[sl]{6}$/.test(c.pins))return;
 if(c.stage==='setting'||c.pins===score&&['carry','listen','kept','shared'].includes(c.stage))return c;
}
function cylinderLog(){
 const c=cylinderState();
 if(!c||!['setting','carry','listen'].includes(c.stage))return '';
 const visit=c.stage==='setting'?'Uli’s parts window at Cedar Anchor in Aster':'Edda’s counter at Sable Anchor in Lens Reach';
 return '<article class="card"><h3>The night cylinder</h3><p>Return to '+visit+'. '+
  (c.stage==='setting'?'Ask Uli to set the six pins for Edda.':c.stage==='carry'?'Play the cylinder for Edda.':'Help Edda choose where to keep the cylinder.')+'</p></article>';
}
function cylinderNotes(c){
 const call=knockCalls[knockState().call];
 const end=c.stage==='shared'?'The night class takes turns winding it.':c.stage==='kept'?'They play it down the line after closing.':'I’ve got it wrapped in a shop rag for Edda.';
 return '“'+call.question+'”  “'+call.answer+'”  The first pipe has a dent where the hammer lands. Uli says it sounds more like home that way. '+end;
}
function cylinderPanel(c,work=false){
 const setting=work&&c.stage==='setting',call=knockCalls[knockState().call];
 const action=(key,text)=>button(text,'cylinder:'+key,'smallBtn');
 const pins=[...c.pins].map((pin,i)=>{
  const name=pin==='l'?'Long':'Short',label=(i<3?'Edda':'Uli')+' · '+(i%3+1)+' · '+name;
  const mark='<i></i><span>'+name+'</span>';
  const attr='class="cyl-pin '+(pin==='l'?'tall':'low')+'" data-pin="'+i+'"';
  return setting?'<button type="button" '+attr+' data-action="cylinder:pin'+i+'" aria-label="'+label+'">'+mark+'</button>':
   '<div '+attr+'>'+mark+'</div>';
 });
 const row=(who,part)=>'<div class="cyl-bank"><b>'+who+'</b>'+part.join('')+'</div>';
 return '<section class="night-cylinder" aria-label="Six pin music cylinder">'+row('Edda · call',pins.slice(0,3))+row('Uli · reply',pins.slice(3))+
  '<p class="small cyl-status" role="status">Wind the spring to hear both pipes.</p>'+
  '<div class="actions">'+action('play','Play cylinder')+action('stop','Stop')+
  (c.stage==='shared'?action('class','Hear the night class'):'')+
  (setting?action('memory','Hear original knocks'):'')+'</div>'+
  (setting?'<details><summary>Rook’s notes from the two counters</summary><p>Edda · “'+call.question+'”<br>'+knockWords(call.code)+'</p><p>Uli · “'+call.answer+'”<br>'+knockWords(call.reply)+'</p></details>':'')+'</section>';
}
function cylinderBody(person,spoken=[]){
 if(!cylinderScore())return '';
 const atBench=residentRoom()===spindleRoom&&person.id==='uli';
 const atTank=residentRoom()===tankRoom&&person.id==='edda';
 if(!atBench&&!atTank)return '';
 const c=cylinderState(),lines=cylinderLines[person.id];
 const heading='<h3>The night cylinder</h3>',ask=(key,label)=>button(label,'cylinder:'+key,'act');
 const say=key=>{spoken.push(lines[key]);return '<p>“'+lines[key]+'”</p>'};
 if(!c)return atBench?heading+'<p>Uli has clamped two lengths of pipe beside a little brass drum.</p>'+ask('ask','Ask about the clockwork'):'';
 if(c.stage==='setting'){
  if(!atBench)return '';
  const attempt=c.retry==='call'||c.retry==='reply'?say(c.retry):'';
  return heading+say(knockState().call)+say(winterOrder().use)+say('offer')+say('winding')+
   button('Let Uli finish the cylinder','cylinder:finish','act primary')+
   '<details class="manual-cylinder"'+(c.retry||c.pins!=='ssssss'?' open':'')+'><summary>Set the pins yourself</summary>'+
   '<p>Press a pin to change its height and read each row from left to right.</p>'+
   cylinderPanel(c,true)+attempt+ask('test','Let Uli hear it')+'</details>';
 }
 const inspect=ask('inspect','Inspect the mechanism');
 if(c.stage==='carry')return atBench?heading+say('ready')+'<p>Take it to Edda at Sable Anchor in Lens Reach.</p>'+inspect:
  heading+'<p>Uli’s little brass player fits in the space between the water gauge and Edda’s cup.</p>'+cylinderPanel(c)+ask('give','Play it for Edda');
 if(c.stage==='listen')return atTank?heading+say('offer')+say('ask')+
  '<div class="actions">'+ask('kept','Keep it between the two of you')+ask('shared','Let the class try it')+'</div>':'';
 return heading+say(c.stage)+(c.stage==='shared'?'<p class="small">Open the mechanism to hear the class recording.</p>':'')+inspect;
}

// Each run belongs to one mounted panel. Changing rooms, choosing a pin,
// pressing Stop or starting a new pass invalidates any pending strokes.
let cylinderRun=0;
function cylinderAxes(angle){
 const s=Math.sin(angle),c=Math.cos(angle);
 return [[1,0,0],[0,c,s],[0,-s,c]];
}
function cylinderHammer(motion,now,i){
 if(i!==motion.beat||motion.run!==cylinderRun)return 0;
 const t=now-motion.started;
 // The attack is immediate. The spring pulls the face off the pipe
 // before the next pin arrives, with a small rebound on its stop.
 return .188*Math.exp(-Math.max(0,t-32)/78)*Math.cos(Math.max(0,t-32)/38);
}
function cylinderAngle(motion,now){
 if(motion.started==null||motion.run!==cylinderRun)return motion.angle;
 const u=clamp((now-motion.started)/motion.duration,0,1);
 return motion.angle=(motion.beat+smoothStep(u))*Math.PI/3;
}
function windCylinder(panel,pins,source,finished){
 const run=++cylinderRun,lamps=panel.querySelectorAll('[data-pin]'),status=panel.querySelector('.cyl-status');
 const original=source==='memory',choir=source==='class';
 const clean=()=>{for(const lamp of lamps)lamp.classList.remove('struck')};
 function beat(i){
  if(run!==cylinderRun||!panel.isConnected)return;
  clean();
  if(i===pins.length||document.hidden){
   status.textContent=document.hidden?'Stopped.':'Spring unwound.';
   if(!document.hidden)finished?.();
   return;
  }
  const long=pins[i]==='l',reply=i>=3;
  const duration=i===2?1100:650;
  if(!choir&&page==='notebook'&&counter.view?.cylinder){
   Object.assign(counter.view.cylinder,{started:performance.now(),beat:i,duration,run});
  }
  lamps[i].classList.add('struck');
  status.textContent=(original?'Original · ':choir?'Night class · ':'Cylinder · ')+(reply?'Uli':'Edda')+' · '+(i%3+1)+' · '+(long?'long':'short');
  AudioDeck.cue(original?'pipe-knock':'cylinder-pin',reply?.35:-.35,{kind:long?'long':'short',reply});
  if(choir)setTimeout(()=>{
   if(run!==cylinderRun||!panel.isConnected||document.hidden)return;
   AudioDeck.cue('pipe-knock',i%2?.58:-.58,{kind:i===2?'long':'short'});
   status.textContent='Night class · '+(i===2?'rail':'spoons');
  },310);
  setTimeout(()=>beat(i+1),duration);
 }
 beat(0);
}
function cylinderAction(key){
 if(!cylinderScore())return;
 const c=cylinderState(),book=mode==='menu'&&page==='notebook'&&notebookChoice===JSON.stringify(['artifact','night-cylinder']);
 const v=residentVisit(),bench=residentRoom()===spindleRoom&&v?.selected==='uli',tank=residentRoom()===tankRoom&&v?.selected==='edda';
 if(!book&&(mode!=='station'||lastPortTab!=='bar'||!bench&&!tank))return;
 const panel=ui.querySelector('.night-cylinder');
 if(c&&key==='stop'&&panel){
  cylinderRun++;
  for(const lamp of panel.querySelectorAll('[data-pin]'))lamp.classList.remove('struck');
  panel.querySelector('.cyl-status').textContent='Stopped.';return;
 }
 if(c&&panel&&(key==='play'||key==='memory'&&bench&&!book&&c.stage==='setting'||key==='class'&&book&&c.stage==='shared')){
  AudioDeck.stopConversation();windCylinder(panel,key==='memory'?cylinderScore():c.pins,key);return;
 }
 if(book)return;
 if(key==='inspect'&&c&&c.stage!=='setting'){
  notebookGroup='artifact';notebookChoice=JSON.stringify(['artifact','night-cylinder']);openPage('notebook');
  $('.notebook-layout .product')?.scrollIntoView?.({block:'start'});return;
 }
 function update(focus,...takes){
  cylinderRun++;AudioDeck.stopConversation();save();stationPage('bar');
  const el=ui.querySelector('[data-action="cylinder:'+focus+'"]');
  const panel=el?.closest?.('.manual-cylinder');
  if(panel)panel.open=true;
  el?.scrollIntoView?.({block:'nearest'});setFocusAction('cylinder:'+focus);
  if(takes.length)AudioDeck.playConversation(bench?'Uli Sorn':'Edda Sorn',takes);
 }
 if(!c&&bench&&key==='ask'){
  p.nightCylinder={stage:'setting',pins:'ssssss'};
  log('The night cylinder · Ask Uli to finish the cylinder at Cedar Anchor.');
  const speech=[];cylinderBody(spindleRoom.byId.get('uli'),speech);update('finish',...speech);return;
 }
 if(!c)return;
 if(bench&&c.stage==='setting'){
  if(/^pin[0-5]$/.test(key)){
   const i=Number(key.at(-1)),pins=[...c.pins];
   pins[i]=pins[i]==='s'?'l':'s';c.pins=pins.join('');delete c.retry;
   update(key);AudioDeck.cue('cylinder-pin',i<3?-.35:.35,{kind:pins[i]==='l'?'long':'short',reply:i>=3});return;
  }
  if(!['test','finish'].includes(key)||!panel)return;
  AudioDeck.stopConversation();
  const check=()=>{
   if(c!==cylinderState()||c.stage!=='setting')return;
   if(c.pins!==cylinderScore()){
    c.retry=c.pins.slice(0,3)===cylinderScore().slice(0,3)?'reply':'call';
    update('test',cylinderLines.uli[c.retry]);return;
   }
   c.stage='carry';delete c.retry;
   recordObservation('artifact','night-cylinder','The night cylinder','Uli Sorn · Cedar Anchor',{},'Kepler');
   log('The night cylinder · Play the finished cylinder for Edda at Sable Anchor in Lens Reach.');
   update('inspect',cylinderLines.uli.ready);
  };
  if(key==='finish'){c.pins=cylinderScore();check()}
  else windCylinder(panel,c.pins,'test',check);
 }else if(tank&&c.stage==='carry'&&key==='give'&&panel){
  AudioDeck.stopConversation();
  windCylinder(panel,c.pins,'give',()=>{
   if(c!==cylinderState()||c.stage!=='carry')return;
   c.stage='listen';update('kept',cylinderLines.edda.offer,cylinderLines.edda.ask);
  });
 }else if(tank&&c.stage==='listen'&&['kept','shared'].includes(key)){
  c.stage=key;log('The night cylinder · '+cylinderNotes(c));update('inspect',cylinderLines.edda[key]);
 }
}
