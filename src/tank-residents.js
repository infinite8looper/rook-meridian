'use strict';

// Two independent shifts. A personal offer can share the room with the
// survey counter, the settlement service, and the school's live relay.
function tankShift(port,people,weights,seatNames,reports,lines){
 return {port,people,weights,seatNames,reports,lines,byId:new Map(people.map(q=>[q.id,q])),
  key:'regionalBar',density:4,publicBroker:true,publicRound:true,liveBar:anchorBarBody,aside:knockBody,speech:knockSpeech,
  bounds:[0,10,0,6],seats:{counter:[2,4,1,0],a:[4,2,0,1],b:[7,2,0,1],c:[8,5,-1,0]}};
}
const tankRoom=(()=>{
 const crew='Liberty Rogues',runners='Lane Hackers',union='Hogosha',garden='Golden Chrysanthemums';
 const jobs=[1.232525,2.309614];
 return tankShift('Padua Base',[
  {id:'edda',name:'Edda Sorn',role:'Tank keeper',faction:crew,rumors:[],
   intro:'Watch where you put that cup. Drop it in here and it takes two shifts to make the water safe again.',
   returning:'I had a hook put in under the counter. You can hang your cup on it.'},
  {id:'fen',name:'Fen Osei',role:'Line inspector',faction:crew,misn:jobs,rumors:[['tankPaint',0]],bribes:[crew],
   intro:'Hold this end, would you? I’m trying to work out where we lost half a metre.',
   returning:'Someone put the line through the hot wash.',bribeLines:{[crew]:'The watch captain works the far side. I can walk you round.'}},
  {id:'pad',name:'Padra Noell',role:'Convoy caller',faction:crew,misn:jobs,rumors:[['tankCall',1]],
   intro:'Could you order for me? Six hours calling out berths and I’ve got about ten words left.',
   returning:'Much better. They’ve given me a whistle.'},
  {id:'san',name:'San Orel',role:'Passage pilot',faction:runners,bribes:[runners],rumors:[['tankVeil',0]],
   knowledge:[['tankCedar',450,0]],intro:'That’s my coat drying over the rail. The dosimeter’s in the pocket. Mind the pin.',
   returning:'Lovely warm coat. I keep finding other people’s badges in the lining.',
   bribeLines:{[runners]:'My relief can clear a name at the lane office. She’ll need your registry.'}},
  {id:'lei',name:'Lei Imro',role:'Pump fitter',faction:union,bribes:[union],rumors:[['tankAir',0]],
   intro:'Give me a minute to get the grease off. It’s got into my watch again.',
   returning:'It’s running fast. Every time I check it I’m closer to going home.',
   bribeLines:{[union]:'I can speak for you at the fitters’ meeting after shift.'}},
  {id:'ani',name:'Ani Berit',role:'Cork buyer',faction:garden,bribes:[garden],rumors:[['tankCork',0]],
   knowledge:[['tankSilver',600,0]],intro:'Feel how light that is. You’d think a hold full of the stuff would float a ship.',
   returning:'We bought it by weight. I made them dry the lot before I paid.',
   bribeLines:{[garden]:'Come with me to the exchange. I’ll get your name read into the minutes.'}}
 ],[[crew,6],[runners,3],[union,2],[garden,2]],{counter:'By the reel',a:'Ladder',b:'Towel bench',c:'Gallery'},
 {tankCedar:['Kepler','Ames Research Station'],tankSilver:['Shikoku','Deshima Station']},{
  tankPaint:'There’s yellow paint on the bottom rung. Every third boot through the freight office at Slate Anchor has a patch missing from the toe.',
  tankCall:'We sound two short blasts when a ship comes in hot. Hear that and you put down your drink and clear a bunk in the cool room.',
  tankVeil:'The approach to the Aster hole runs through the Courier Veil. Look for the red stretch on your local chart. Get your shield up before you leave.',
  tankAir:'Put an ear to that pipe. Hear the clicks? Every one is an air bubble. A steady hiss and I’d be over that rail in my socks.',
  tankCork:'Try Silver Landing for engine parts. A little further than Cedar Anchor, but they’ll fill a hold there for a lot less.'
 });
})();
const spindleRoom=(()=>{
 const shop='Zoners',guild='Bounty Hunters Guild',lanes='Lane Hackers',cargo='Universal Shipping',yard='Kishiro Technologies';
 return tankShift('Ames Research Station',[
  {id:'uli',name:'Uli Sorn',role:'Motor winder',faction:shop,rumors:[],
   intro:'Talk into my good ear. There was a time when all six of those lathes ran at once.',
   returning:'Sit here. Someone finally bolted the stool down.'},
  {id:'orla',name:'Orla Pesk',role:'Scrap grader',faction:shop,bribes:[shop,'Xenos'],rumors:[['spindleScrap',0]],
   intro:'I can weigh a bearing in my hand to the nearest gram. Comes in handy when we split a cake.',
   returning:'You missed the cake. Everybody got exactly the same.'},
  {id:'yves',name:'Yves Tann',role:'Cargo escort',faction:guild,bribes:[guild],rumors:[['spindleBell',0]],
   intro:'Can I borrow your chair? Mine’s holding a place for a man who went to get his coat.',
   returning:'Turns out his coat was on another station.'},
  {id:'jen',name:'Jen Mota',role:'Hole surveyor',faction:lanes,bribes:[lanes],rumors:[['spindleBeacon',0]],
   knowledge:[['spindleSable',450,0]],intro:'The dust in that jar sticks to a magnet. Half my gauges point at the jar.',
   returning:'Moved it to the back shelf. Now they all point aft.'},
  {id:'sol',name:'Sol Kemble',role:'Parts factor',faction:cargo,bribes:[cargo,'Synth Foods'],rumors:[['spindleBid',0]],
   knowledge:[['spindleSlate',650,0]],intro:'You can have the paper. I just needed the staples to fix this cuff.',
   returning:'Got the top button on with a bit of wire. I’m almost fit to meet customers.'},
  {id:'ren',name:'Ren Birke',role:'Jig maker',faction:yard,bribes:[yard,'Samura Industries'],rumors:[['spindleJig',0]],
   intro:'Don’t set your glass there. That’s the only flat surface we’ve got left for checking the jigs.',
   returning:'I brought my own table. Try leaning on it.'}
 ],[[shop,5],[guild,3],[lanes,2],[cargo,3],[yard,3]],{counter:'Parts window',a:'Vice',b:'Tool crib',c:'Tea urn'},
 {spindleSable:['Galileo','Padua Base'],spindleSlate:['Magellan','Freeport 4']},{
  spindleScrap:'Every winter we cut a ring off the old spindle and make twelve wedding bands. We’re down to our last two winters.',
  spindleBell:'One bell for the gate tender. Three for a flight out of the hole. The little boats come right past the parts window.',
  spindleBeacon:'There’s a warm stretch before Sable Anchor in Lens Reach. The people who live there have a cool room waiting when you dock.',
  spindleBid:'Slate Anchor in Wayfarer keeps wearing out winches. Take Engine Components through Red Mesa and Meridian. Ask for the bid before you unload.',
  spindleJig:'Every jig has a notch for a left thumb. The last man who cut them lost his right hand at the age of twelve.'
 });
})();

// The siblings' rhythm travels with Rook. It gives neither a dock permit
// nor passage coordinates. Read the pattern again even after a cold load.
const knockCalls={
 awake:{code:'ssl',question:'Are you awake?',answer:'I am now.',reply:'lss'},
 home:{code:'lsl',question:'Will you come home?',answer:'Save me the top bunk.',reply:'sls'}
};
const knockLines={
 child:'My brother Uli slept in the bunk above me. On night shift we had to keep quiet. We made up a whole language with a spoon and a bit of pipe.',
 ask:'He works in Aster now, at Cedar Anchor. Try one on him. I wonder if he remembers.',
 heard:'Did he say anything?',
 pipe:'My sister used to sleep on the other side of that pipe. This whole counter came out of Sable Anchor. She’s still there, minding the tank.',
 wait:'I used to wait an hour before I answered. See how long she’d stay up.',
 climb:'She always got the bottom bunk. I had to climb over her even when I’d just come off shift.'
};
function knockState(){
 const k=p.sornCall;
 if(typeof k?.call!=='string'||!Object.hasOwn(knockCalls,k.call))return;
 if(k.taps!==undefined&&(typeof k.taps!=='string'||!/^[sl]{0,2}$/.test(k.taps)))return;
 return k;
}
function knockSpeech(person){
 if(person!==residentRoom().people[0]||!breakfastPilot())return [];
 const k=knockState(),l=knockLines,edda=person.id==='edda';
 if(!k)return edda?[l.child,l.ask]:[l.pipe];
 if(!k.reply||k.done)return [];
 return edda?[l.heard]:[k.call==='awake'?l.wait:l.climb,knockCalls[k.call].answer];
}
function knockWords(pattern){
 return [...pattern].map(t=>t==='s'?'short':'long').join(' · ');
}
function knockLog(){
 const k=knockState(),call=knockCalls[k?.call];
 if(!call||k.done)return '';
 const copy=k.reply?'Bring Uli’s answer back to Edda at Sable Anchor in Lens Reach.':'Find Uli Sorn at the Cedar Anchor parts window in Aster. Ask at the bar. The survey desk sells charts.';
 const line=k.reply?call.answer:call.question;
 return '<article class="card"><h3>Through the floor</h3><p>'+copy+'</p><p>“'+line+'” · '+knockWords(k.reply?call.reply:call.code)+'</p></article>';
}
function knockBody(person){
 if(!breakfastPilot()||person!==residentRoom().people[0])return '';
 const edda=person.id==='edda',k=knockState(),call=knockCalls[k?.call];
 const tap=(key,label)=>button(label,'sorn:'+key,'act');
 if(!call){
  if(!edda)return '<p>Uli taps the sole of his boot against a pipe under the stool. “'+knockLines.pipe+'”</p>';
  return '<h3>Through the floor</h3><p>“'+knockLines.child+'”</p>'+
   '<p>She offers you the spoon. “'+knockLines.ask+'”</p><div class="actions">'+
   tap('awake','Ask if he’s awake')+tap('home','Ask him home')+'</div>';
 }
 if(k.done)return edda?
  (k.call==='awake'?'<p>There are two spoons on the counter. Edda slides one across to you.</p>':'<p>A folded quilt sits on the shelf behind her. One corner still bears the laundry mark of the old bunkhouse.</p>'):
  '<p>Uli slides his stool aside so you can rest a foot on the pipe.</p>';
 if(edda&&!k.reply)return '<p>She drums the rhythm against the rail. “'+call.question+'”</p><p>'+knockWords(call.code)+' · Uli Sorn, Cedar Anchor in Aster. I wrote it down in the pilot log.</p>';
 if(!edda&&k.reply)return '<p>'+(k.call==='awake'?'“'+knockLines.wait+'”':'“'+knockLines.climb+'”')+'</p>'+
  '<p>Uli bends over the pipe. “'+call.answer+'”</p><p>'+knockWords(call.reply)+' · Bring his answer to Edda at Sable Anchor.</p>';
 const mark=k.taps||'',stamp=(edda?'back':'out')+mark.length;
 return '<h3>Through the floor</h3><p>'+(edda?'Edda sets the spoon beside your cup. “'+knockLines.heard+'”':'There’s a pipe under Uli’s stool. The varnish is worn away in a little circle.')+'</p>'+
  '<details><summary>Rook’s note</summary><p>“'+(edda?call.answer:call.question)+'” · '+knockWords(edda?call.reply:call.code)+'</p></details>'+
  '<p role="status">'+(k.miss?'The last knock dies away. No answer. Try again.':mark?knockWords(mark):'Tap three times.')+'</p>'+
  '<div class="actions">'+tap(stamp+'s','Short tap')+tap(stamp+'l','Long tap')+(mark?tap(stamp+'x','Start over'):'')+'</div>';
}
function knockAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||!breakfastPilot())return;
 const room=residentRoom(),edda=room===tankRoom;
 if((!edda&&room!==spindleRoom)||residentVisit()?.selected!==room.people[0].id)return;
 const k=knockState();
 if(!k){
  if(!edda||!Object.hasOwn(knockCalls,key))return;
  p.sornCall={call:key};
  log('Through the floor · Take Edda’s call to Uli at Cedar Anchor in Aster.');
 }else{
  if(k.done||edda!==!!k.reply)return;
  const call=knockCalls[k.call],mark=k.taps||'',stamp=(edda?'back':'out')+mark.length;
  if(!call||!['s','l','x'].some(ch=>key===stamp+ch))return;
  k.miss=false;k.taps=key.endsWith('x')?'':mark+key.at(-1);
  if(k.taps)AudioDeck.cue('pipe-knock',edda?-.16:.16,{kind:key.endsWith('s')?'short':'long'});
  if(k.taps.length===3){
   k.miss=k.taps!==(edda?call.reply:call.code);k.taps='';
   if(!k.miss){
    if(edda){k.done=true;log('Through the floor · Edda heard her brother’s answer.')}
    else{k.reply=true;log('Through the floor · Take Uli’s answer to Sable Anchor. “'+call.answer+'”')}
   }
  }
 }
 AudioDeck.stopConversation();save();stationPage('bar');
 if(!edda&&k?.reply)AudioDeck.playConversation(room.people[0].name,knockSpeech(room.people[0]));
}
