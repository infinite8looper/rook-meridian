'use strict';

// Two independent shifts. A personal offer can share the room with the
// survey counter, the settlement service, and the school's live relay.
const anchorRefusals={
 fen:['You can let go of the line. I’ll find somebody else.','Still got both hands full. Keep walking.'],
 pad:['I know that registry. You’ve got some explaining to do before I call your name.','You can stop waving. I saw you the first time.'],
 san:['I’ll take my coat back. We lost a pilot to friends of yours.','Give me a little room, will you?'],
 lei:['They let you down here? Wait on the other side of the rail, please.','Still the wrong side of the rail.'],
 ani:['I promised the exchange I wouldn’t take your money.','That offer of yours could cost me my stall.'],
 orla:['I saw the marks your friends left on the last load. Leave it on the scale and go.','I’m still sorting out the last lot.'],
 yves:['I’ve seen your name at the Guild. I really shouldn’t be sitting here.','I think you’d better take that other chair.'],
 jen:['I have people out in the field. I can’t risk telling you where.','The survey book stays shut.'],
 sol:['Your account’s on hold. You’ll have to take it up with the office.','I checked again. Same red stamp.'],
 ren:['My inspectors have asked me to keep you off the floor.','You can see the line on the floor from there.']
};
function tankShift(port,people,weights,seatNames,reports,lines){
 for(const person of people.slice(1))person.refusal=anchorRefusals[person.id];
 return {port,people,weights,seatNames,reports,lines,byId:new Map(people.map(q=>[q.id,q])),
  key:'regionalBar',density:4,publicBroker:true,publicRound:true,liveBar:anchorBarBody,aside:anchorAside,speech:anchorSpeech,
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
   missionReplies:{
    active:'Your tag’s still on the line. Take your time. I’ve got the other end.',
    success:'You can have your tag back. Sorry about the teeth marks. Both hands were full.',
    failed:'I saw the red light. Had to sit down on the reel a minute. You all right?',
    abandoned:'I put my own tag on the line when yours came off. I leave at six.'
   },
   intro:'Hold this end, would you? I’m trying to work out where we lost half a metre.',
   returning:'Someone put the line through the hot wash.',bribeLines:{[crew]:'The watch captain works the far side. I can walk you round.'},
   receipts:{[crew]:'He put your name on the watch list. The good one, I mean.'}},
  {id:'pad',name:'Padra Noell',role:'Convoy caller',faction:crew,misn:jobs,rumors:[['tankCall',1]],
   missionReplies:{
    active:'I’m keeping a berth clear for you. If they ask, you’re five minutes out.',
    success:'I got to call your name on the good list today. Once for the hall and once for the crew down in the pipes.',
    failed:'Your call came through in pieces. I kept the channel open till I heard you breathe.',
    abandoned:'I had to call for a volunteer. You know how quiet a room this size can get?'
   },
   intro:'Could you order for me? Six hours calling out berths and I’ve got about ten words left.',
   returning:'Much better. They’ve given me a whistle.'},
  {id:'san',name:'San Orel',role:'Passage pilot',faction:runners,bribes:[runners],rumors:[['tankVeil',0]],
   knowledge:[['tankCedar',450,0]],intro:'That’s my coat drying over the rail. The dosimeter’s in the pocket. Mind the pin.',
   returning:'Lovely warm coat. I keep finding other people’s badges in the lining.',
   bribeLines:{[runners]:'My relief can clear a name at the lane office. She’ll need your registry.'},
   receipts:{[runners]:'She’s put you down as family. I hope you like big dinners.'},
   reportLines:{tankCedar:'Want the directory for Cedar Anchor? I keep a spare in my coat.'},
   reportReceipts:{tankCedar:'There’s a stain on the cover. You can still read the figures.'}},
  {id:'lei',name:'Lei Imro',role:'Pump fitter',faction:union,bribes:[union],rumors:[['tankAir',0]],
   intro:'Give me a minute to get the grease off. It’s got into my watch again.',
   returning:'It’s running fast. Every time I check it I’m closer to going home.',
   bribeLines:{[union]:'I can speak for you at the fitters’ meeting after shift.'},
   receipts:{[union]:'They passed your name round the table. I got grease on it. Sorry.'}},
  {id:'ani',name:'Ani Berit',role:'Cork buyer',faction:garden,bribes:[garden],rumors:[['tankCork',0]],
   knowledge:[['tankSilver',600,0]],intro:'Feel how light that is. You’d think a hold full of the stuff would float a ship.',
   returning:'We bought it by weight. I made them dry the lot before I paid.',
   bribeLines:{[garden]:'Come with me to the exchange. I’ll get your name read into the minutes.'},
   receipts:{[garden]:'They wrote you in just above the price of cork. Good company.'},
   reportLines:{tankSilver:'I kept the figures from Silver Landing. You can have my copy, if you like.'},
   reportReceipts:{tankSilver:'There you go. I circled the price of a drive shaft. Look at it when you’re sitting down.'}}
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
   // She tells the spindle story during the commission even on a shift
   // when her regular offer is an introduction. This includes old saves.
   rumorActive:id=>id!=='spindleScrap'||!winterOrder(),
   intro:'I can weigh a bearing in my hand to the nearest gram. Comes in handy when we split a cake.',
   returning:'You missed the cake. Everybody got exactly the same.',
   bribeLines:{[shop]:'The settlers send me their apprentices. I can put your name down as a reference.',
    Xenos:'My eldest went off with the Exiles. We still write. Shall I put in a word?'},
   receipts:{[shop]:'You’re in the book. You may get a call about a very nervous lad on his first day.',
    Xenos:'He answered. Three words about you and a whole page about his dog.'}},
  {id:'yves',name:'Yves Tann',role:'Cargo escort',faction:guild,bribes:[guild],rumors:[['spindleBell',0]],
   intro:'Can I borrow your chair? Mine’s holding a place for a man who went to get his coat.',
   returning:'Turns out his coat was on another station.',
   bribeLines:{[guild]:'My partner does the morning roll at the Guild. I can ask her to read out your name.'},
   receipts:{[guild]:'She got you on the roll. Saved you a chair, too.'}},
  {id:'jen',name:'Jen Mota',role:'Hole surveyor',faction:lanes,bribes:[lanes],rumors:[['spindleBeacon',0]],
   knowledge:[['spindleSable',450,0]],intro:'The dust in that jar sticks to a magnet. Half my gauges point at the jar.',
   returning:'Moved it to the back shelf. Now they all point aft.',
   bribeLines:{[lanes]:'I can get your registry cleared at the lane office. The clerk there was my first instructor.'},
   receipts:{[lanes]:'She signed it. She still corrects my spelling.'},
   reportLines:{spindleSable:'I have a spare copy of the survey for Sable Anchor. It includes the local prices.'},
   reportReceipts:{spindleSable:'It’s on your chart. Check the red stretch before you cross.'}},
  {id:'sol',name:'Sol Kemble',role:'Parts factor',faction:cargo,bribes:[cargo,'Synth Foods'],rumors:[['spindleBid',0]],
   knowledge:[['spindleSlate',650,0]],intro:'You can have the paper. I just needed the staples to fix this cuff.',
   returning:'Got the top button on with a bit of wire. I’m almost fit to meet customers.',
   bribeLines:{[cargo]:'My old dispatcher still owes me for a suit. Want me to call in the favor?',
    'Synth Foods':'The cold store buys its door seals from me. I can get you through to the manager.'},
   receipts:{[cargo]:'He remembers the suit. He says to give you his number.',
    'Synth Foods':'She’s got your details. Wear a warm coat if you go in person.'},
   reportLines:{spindleSlate:'I have the parts list from Slate Anchor. Still got the prices on it.'},
   reportReceipts:{spindleSlate:'There. You can keep the staples this time.'}},
  {id:'ren',name:'Ren Birke',role:'Jig maker',faction:yard,bribes:[yard,'Samura Industries'],rumors:[['spindleJig',0]],
   intro:'Don’t set your glass there. That’s the only flat surface we’ve got left for checking the jigs.',
   returning:'I brought my own table. Try leaning on it.',
   bribeLines:{[yard]:'I trained two of the inspectors at Prism. I can have them look at your file.',
    'Samura Industries':'My sister runs a tool room for the Combine. Would you like to meet her?'},
   receipts:{[yard]:'Both signed. Same pen, by the look of it.',
    'Samura Industries':'She knows who you are now. Take your boots off at the yellow line.'}}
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
  '<p>Uli moves his boot so you can rest a foot on the pipe.</p>';
 if(edda&&!k.reply)return '<p>She drums the rhythm against the rail. “'+call.question+'”</p><p>'+knockWords(call.code)+' · Uli Sorn, Cedar Anchor in Aster. I wrote it down in the pilot log.</p>';
 if(!edda&&k.reply)return '<p>'+(k.call==='awake'?'“'+knockLines.wait+'”':'“'+knockLines.climb+'”')+'</p>'+
  '<p>Uli bends over the pipe. “'+call.answer+'”</p><p>'+knockWords(call.reply)+' · Bring his answer to Edda at Sable Anchor.</p>';
 const mark=k.taps||'',stamp=(edda?'back':'out')+mark.length;
 const message=edda?call.answer:call.question;
 return '<h3>Through the floor</h3><p>'+(edda?'Edda sets the spoon beside your cup. “'+knockLines.heard+'”':'There’s a pipe under Uli’s stool. The varnish is worn away in a little circle.')+'</p>'+
  '<p>“'+message+'”</p>'+button(edda?'Play Uli’s answer':'Play Edda’s message','sorn:'+(edda?'deliverReply':'deliverCall'),'act primary')+
  '<details class="manual-knocks"'+(mark||k.miss?' open':'')+'><summary>Tap the pipe yourself</summary><p>'+knockWords(edda?call.reply:call.code)+'</p>'+
  '<p role="status">'+(k.miss?'The last knock dies away. No answer. Try again.':mark?knockWords(mark):'Tap three times.')+'</p>'+
  '<div class="actions">'+tap(stamp+'s','Short tap')+tap(stamp+'l','Long tap')+(mark?tap(stamp+'x','Start over'):'')+'</div></details>';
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
  const deliver=key===(edda?'deliverReply':'deliverCall');
  if(!call||!deliver&&!['s','l','x'].some(ch=>key===stamp+ch))return;
  k.miss=false;
  if(deliver){
   // An old partial take is replaced by the complete saved message.
   k.taps=edda?call.reply:call.code;
   AudioDeck.cue('pipe-knock',edda?-.16:.16,{pattern:k.taps});
  }else{
   k.taps=key.endsWith('x')?'':mark+key.at(-1);
   if(k.taps)AudioDeck.cue('pipe-knock',edda?-.16:.16,{kind:key.endsWith('s')?'short':'long'});
  }
  if(k.taps.length===3){
   k.miss=k.taps!==(edda?call.reply:call.code);k.taps='';
   if(!k.miss){
    if(edda){k.done=true;log('Through the floor · Edda heard her brother’s answer.')}
    else{k.reply=true;log('Through the floor · Take Uli’s answer to Sable Anchor. “'+call.answer+'”')}
   }
  }
 }
 AudioDeck.stopConversation();save();stationPage('bar');
 if(!edda&&k?.reply)AudioDeck.playConversation(room.people[0].name,knockSpeech(room.people[0]),key==='deliverCall'?1530:0);
}

// A second signature on the museum cases. Padra's copy stays with her
// after the board rotates, even if the pilot signs another contract.
function blackoutStage(){
 const record=p.residentHistory?.['Padua Base']?.pad;
 if(record?.blackout)return record.blackout;
 if(record?.missionResult==='success'&&record.missionTitle==='Recover '+criticalFreight[57][0])return 'report';
}
function blackoutLog(){
 const stage=blackoutStage();
 const note=stage==='report'?'Padra Noell kept a carbon of the custody reports. Find her at Sable Anchor.':
  stage==='line'?'Ask Fen Osei at Sable Anchor who held the guide line during the blackout.':
  stage==='seal'?'Take the rubbing back to Padra at Sable Anchor.':
  stage==='name'?'Take Fen’s statement back to Padra at Sable Anchor.':'';
 return note?'<article class="card"><h3>The third case</h3><p>'+note+'</p></article>':'';
}
function spireMemory(){
 if(p.yardSlip==='copy')return '<p><i>At Brass Spire, Kade sent Hasumi a rubbing. The worker kept the slip. Hasumi never needed a name.</i></p>';
 if(p.yardSlip==='lend')return '<p><i>I sent the original to Hasumi at Brass Spire. He could prove who signed it. So could anyone who opened his file.</i></p>';
 return '';
}
function museumCarbon(stage){
 const signed=stage==='name'||stage==='signed',proof=stage==='seal'||stage==='matched';
 const caption=signed?'Signed by Fen Osei':proof?'Inspection seal and carbon with matching gaps in the upper right':'Third case with a broken ring in the signature box';
 const rim='<path d="M15 -22 A27 27 0 1 0 24 -12" fill="none" stroke-width="5"/>'+
  '<circle r="19" fill="none" stroke-width="1.4" stroke-dasharray="18 1 2 1"/><path d="M-12 0H12M0 -12V12" stroke-width="1.5"/>';
 const ink='<g transform="translate(293 47) rotate(4)" stroke="#233555" opacity=".81">'+rim+'</g>';
 return '<svg role="img" aria-label="'+caption+'" viewBox="0 0 360 94" style="display:block;width:100%;max-width:400px;margin:12px 0">'+
  '<defs><pattern id="carbonGrain" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 0H7M2 1V4M4 2H6" opacity=".09" stroke="#543212"/></pattern></defs>'+
  '<path fill="#d9caa8" d="M3 2H353L351 13L355 17V89H3Z"/><path fill="url(#carbonGrain)" d="M3 2H353V89H3Z"/>'+
  '<path stroke="#645641" opacity=".6" fill="none" d="M22 2V89M235 2V89M22 28H235M22 54H235M91 28V89M23 79H235"/>'+
  '<path stroke="#0c1b20" stroke-width="7" stroke-dasharray="7 9" d="M12 10V86"/>'+
  '<g fill="#403b36" font-family="monospace" font-size="12"><text x="32" y="20" font-weight="bold" letter-spacing="1">MUSEUM  /  INTAKE</text>'+
  '<text x="32" y="46">CASE</text><text x="102" y="46">03  /  03</text><text x="32" y="71">WATCH</text><text x="102" y="71">POWER LOSS</text></g>'+ink+
  (signed?'<path d="M183 68 Q217 30 227 38 L194 44 L172 82 M171 66L203 56 Q184 79 211 59 L211 69 L223 54 Q211 82 237 59 C279 7 239 43 231 71 Q246 83 264 48 L260 63 L276 56 M166 88L289 60" fill="none" stroke="#442940" stroke-width="2.5"/>':
   proof?'<g transform="translate('+(stage==='matched'?293:211)+' 47) rotate(4)" stroke="#a74426" opacity=".8">'+rim+'</g>':'')+'</svg>';
}
const blackoutLines={
 fen:{
  line:'Vika had the guide line looped round her wrist. I cut her loose myself. She couldn’t have signed anything. Put my name down if it helps.',
  seal:'Don’t smudge it.',
  name:'Leave me a copy. My daughter likes to see my name on things.',
  signed:'They’re paying me a full shift to go along and read my own name.',
  matched:'They kept the old one for the museum.',
 },
 pad:{
  report:'Three cases went into the museum when the lights were out. See that mark on the third? They say that’s my relief’s signature. Vika’s been off the roster ever since.',
  line:'Fen was on the lines that night. Ask at the bar next shift if you miss each other.',
  matched:'A line inspection stamp. The two nicks fit exactly. They took Vika’s name off the report.',
  signed:'They want Fen in at nine to give evidence. Vika’s on light duty till then.',
 },
};
function anchorAside(person){
 const knocks=knockBody(person),winter=winterBody(person);
 // Put Uli's three survey traces and the casting decision together, above
 // the unrelated tap controls. Both conversations remain available.
 const surveyFirst=person.id==='uli'&&winterOrder()?.scans===7;
 const player=cylinderBody(person);
 return liftAside(person)+coatBody(person)+blackoutBody(person)+(player&&cylinderState()?player+winter:(surveyFirst?winter+knocks:knocks+winter)+player);
}
function anchorSpeech(person){
 if(!quietCanTalk(person))return [];
 const lines=liftSpeech(person),knocks=knockSpeech(person);
 const player=cylinderBody(person,lines);
 if(player&&cylinderState())return lines;
 winterBody(person,lines);
 if(person.id==='uli'&&winterOrder()?.scans===7)lines.push(...knocks);
 else lines.unshift(...knocks);
 if(person.id==='san'||person.id==='jen')coatBody(person,lines);
 const evidence=residentRoom()===tankRoom&&blackoutLines[person.id]?.[blackoutStage()];
 if(evidence)lines.push(evidence);
 return lines;
}
function blackoutBody(person){
 if(residentRoom()!==tankRoom||!quietCanTalk(person))return '';
 const stage=blackoutStage();
 const ask=(key,label)=>button(label,'blackout:'+key,'act');
 if(person.id==='fen'){
  if(stage==='line')return '<h3>The third case</h3><p>“'+blackoutLines.fen.line+'”</p>'+
   '<p>Fen turns over the inspection seal. A narrow crescent is missing from the rim, just like the mark on the carbon.</p>'+spireMemory()+'<div class="actions">'+
   ask('seal','Take a rubbing of the seal')+ask('name','Ask Fen to sign')+'</div>';
  if(stage==='seal')return '<p>Fen folds the rubbing in half. “'+blackoutLines.fen.seal+'”</p>';
  if(stage==='name')return '<p>Fen has signed in block letters, pressing hard enough to dent the counter. “'+blackoutLines.fen.name+'”</p>';
  if(stage==='signed')return '<p>There’s a summons under Fen’s mug. “'+blackoutLines.fen.signed+'”</p>';
  if(stage==='matched')return '<p>Fen shows you a new seal. “'+blackoutLines.fen.matched+'”</p>';
 }
 if(person.id!=='pad')return '';
 if(!stage){
  const seat=museumDesk();
  if(!seat)return '';
  return seat.originalOrder?ask('ordinary','See the other assignment'):
   '<p>Padra has tucked a museum envelope under the dispatch forms.</p>'+ask('museum','Ask about the museum freight');
 }
 if(stage==='report')return '<h3>The third case</h3><p>Padra holds a carbon up to the lamp. “'+blackoutLines.pad.report+'”</p>'+
  '<div class="actions">'+ask('line','Look at the mark')+'</div>';
 if(stage==='line')return museumCarbon(stage)+'<p>A ring with a nick in it. “'+blackoutLines.pad.line+'”</p>';
 if(stage==='seal'||stage==='name')return museumCarbon(stage)+'<div class="actions">'+(stage==='seal'?ask('match','Lay the rubbing over the carbon'):ask('file','Give Padra the signed statement'))+'</div>';
 if(stage==='matched')return museumCarbon(stage)+'<p>“'+blackoutLines.pad.matched+'” Padra hangs a second whistle on the hook by the door.</p>';
 if(stage==='signed')return museumCarbon(stage)+'<p>“'+blackoutLines.pad.signed+'” A woman with a bandaged wrist calls the next two berths.</p>';
 return '';
}
function museumDesk(){
 const seat=residentVisit()?.regulars?.find(row=>row.id==='pad'),job=seat?.offer?.job;
 if(!job?.terminalFighter||job.barPatron?.id!=='pad'||residentMissionRestriction(job)||p.recruitment)return;
 if(!seat.originalOrder&&job.terminalType==='recover'&&job.steps[0].criticalId===57)return;
 return seat;
}
function blackoutAction(key){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==tankRoom)return;
 const memory=p.residentHistory?.['Padua Base']?.pad;
 const person=tankRoom.byId.get(residentVisit()?.selected);
 if(!memory||!person||!quietCanTalk(person))return;
 if(person.id==='pad'&&!blackoutStage()&&(key==='ordinary'||key==='museum')){
  // Both orders use Padra's reserved sector and price. Changing the
  // question never rerolls the assignment or takes another pilot's sector.
  const seat=museumDesk();
  if(!seat||!!seat.originalOrder!==(key==='ordinary'))return;
  if(seat.originalOrder){seat.offer.job=seat.originalOrder;delete seat.originalOrder}
  else{
   const {bountySeed,...job}=seat.originalOrder=seat.offer.job;
   job.key+='/museum';job.backup=false;
   seat.offer.job=terminalRecoveryOffer(job,seeded(job.key),57);
  }
  save();stationPage('bar');return;
 }
 const step=[
  ['pad','report','line','line','Ask Fen Osei at Sable Anchor about the inspection line.'],
  ['fen','line','seal','seal','Bring the rubbing to Padra.'],
  ['fen','line','name','name','Bring Fen’s statement to Padra.'],
  ['pad','seal','match','matched','The mark on the third case came from an inspection seal.'],
  ['pad','name','file','signed','Fen will testify. Vika is back on light duty.']
 ].find(([id,from,action])=>person.id===id&&blackoutStage()===from&&action===key);
 if(!step)return;
 memory.blackout=step[3];log('The third case · '+step[4]);
 AudioDeck.stopConversation();save();stationPage('bar');
 AudioDeck.playConversation(person.name,[blackoutLines[person.id][step[3]]]);
}
