'use strict';

// The one place a pilot can look up what is going on. Each entry covers the
// orders from one step up to the next entry. It says what led here, what
// the job is for and, where it matters, what nobody knows yet.
// The story-causality test checks that every order is covered.
const hollowReasons=[
 [
  [1,'My ship and my savings burned with Haven Seven. Silas Lonner still owes me for the last load, and he is in the hospital here. Ward pays for an escort, and the ward can reach me through Kade while I fly it.'],
  [2,'A Directorate admiral is arriving on the Isar to talk peace. Ward’s job is to keep the approach clear until he’s aboard the station, and Ward is the man paying me.',()=>['approach','arrival'].includes(p.mission.isar?.phase||'approach')],
  [3,'The Isar blew up beside Waystation Nine with a Directorate admiral aboard. Nobody knows who fired. Ward’s three freighters are still carrying food and medicine to Foundry, and I get paid when they land.'],
  [7,'Ward knew the convoy would be hit. Somebody has been selling the schedules, and he let this one out to see who came. Now he wants to find where the raiders are based before they try again. He pays me when they’re finished, and I need it. Everything I had burned with Haven.'],
  [8,'The raiders have hit a prison ship while we were out looking for them. Thirty people are breathing off one mask line. They come first, then the search. The boat out of Haven wasn’t much better, and somebody came for me.'],
  [10,'The raiders wanted those prisoners badly, and fighters can’t carry them. Ward thinks they have a base close by. Three patrol pilots who went looking for it have stopped answering.'],
  [12,'Kestrel Four got out of the cloud. The other three ships of her patrol didn’t. Her last fix is the only lead we have to the raiders’ base.'],
  [13,'Kestrel Four’s flight recorder shows where her patrol was shot down. That should be the raiders’ base. We break its guns so the torpedo ships can finish it.'],
  [14,'The depot is gone and the job is done. Kestrel’s recorder goes to Kade. It may show who told the raiders which ships to rob.']
 ],
 [
  [1,'The depot we broke was storing artifacts for a smuggler named Soren Ashby. Someone in uniform lets his freighters through, so Kade wants a pilot from outside the patrol. If I bring him in alive, she opens every Concord gate to me.'],
  [2,'Two men came to the ward with the Haven passenger list. Silas got down the service stairs to warn me, then ran again when one of them came up in the lift. There is a mark by my name. Kade is looking into the list. I’m looking for Ashby, because he can name whoever clears his cargo.'],
  [3,'Ashby’s ships have to pass this gate or Verdant Reach. We check what each freighter says it has against what is in the hold.'],
  [4,'Ashby broke through at Verdant Reach. A deckhand there put a beacon on one of his freighters. If we follow it without shooting, it takes us to him. He is no use to Kade dead.'],
  [5,'Ashby’s ship is finished and his air pump is broken. He is the only one who can say who in Concord works for him. I need him breathing.'],
  [6,'I have Ashby alive in the hold. Someone has been buying my route home, so they want him back or they want him quiet. Kade is waiting to hear him talk.'],
  [8,'Kade’s own people are receiving Ashby on the battleship, because the prison transport never showed up. Once she signs for him I get paid and the Concord gates open.']
 ],
 [
  [1,'Kade has news about Ashby, and the men with the Haven list haven’t given up. I want to know what those stones are and why people who were on my boat are in danger.'],
  [2,'Silas says the people buying the stones are the ones hunting Haven’s survivors, and that one of them had a patrol badge. Kade will only tell me the rest in person, on Copper Reach.'],
  [3,'The Navy opened fire on Milo Rell after he sent his clearance. He got off Haven on the same boat as I did. Kade needs to hear it from someone who was there.'],
  [4,'Ashby gave up a warehouse of carved stones. Kade is flying them to the laboratory at Pale Reach to find out why anyone would kill for them. Alder leads. Iona, who used to stand second watch aboard Alder, has the other ship now. Kade wants a witness who doesn’t work for Concord. I want the answer too.'],
  [6,'The stones are in the laboratory. The raiders knew which buoy we would pass, so somebody sold our route. Kade is calling her commander to ask who signed it out. She wants my flight record with her when she does, so we’re going back to Copper Reach together.'],
  [7,'Three Directorate fighters came at us deep inside Concord space. Kade’s commander has been arrested, and her name is on his papers. She can’t take this back to her office, so she’s taking it to a cruiser captain she trusts.'],
  [8,'Captain Strider believes us. The laboratory already has our report on the convoy. It doesn’t have my record of the Directorate fighters, so we’re taking that back to Pale Reach in his company.'],
  [9,'Pale Reach is under attack, and Strider’s cruisers had just been ordered away from it. The lab staff and every stone we delivered are in there.']
 ],
 [
  [1,'Kade has a casualty report she says I have to read for myself. It’s about Strider.'],
  [2,'Records say Strider’s ship was lost five years ago. Kez Marr carried a stone out of Haven, and a patrolman shot him for it. The officer meant to shoot me next, and Kade stopped him. Now we’re both wanted. She knows a scientist who can tell us what the stone is.'],
  [3,'Doctor Van Esch used to examine seizures for Kade. The warrant blames me for Haven. If I can find out what this stone is and who wanted it, I have an answer to that.'],
  [4,'Van Esch has never seen anything like the stone. He sent us to an archaeologist, Rowan Quill. The patrol has followed us here, and his old survey gate is the only way out.'],
  [5,'Van Esch stayed behind so we could use his gate. Kade’s ship is damaged. We need a repair berth before we can look for Quill, and bounty crews are after the warrant.'],
  [7,'Mair Bell gave us two ways out. Kade goes to find Quill. I keep the stone and go to ground with Tobin, who raised me, so nobody can follow us both.'],
  [8,'I need somewhere to lie low while Kade looks for Quill. Tobin kept a bed for me over his shop on Greyhaven for nine years.']
 ],
 [
  [1,'Quill’s laboratory has burned down and he’s missing. Kade has found a pilot who flew for him. Quill is still our best chance of learning what Kez died for, and of proving I didn’t destroy Haven.'],
  [2,'Voss says Doctor Mara Senet worked beside Quill and might know who came to see him. Two people from a “museum” asked for her first. We have to reach her dig before they do.'],
  [4,'Four Directorate fighters were waiting over the dig. Senet is down there and hasn’t answered. I have the stone with me so she can see it.'],
  [5,'Senet dug up this stone herself, years before somebody stole it. She can read part of it. The Directorate has come for her and her crew, so we get all eight people out first.'],
  [6,'We’ve lost the pursuit for now. Senet’s photograph of the stone can show whether it has changed since she found it.'],
  [7,'Part of the stone reads like a set of bearings. Senet needs Quill to read the rest. The Directorate has found us again, and her freighter is slow.'],
  [9,'Senet needs somewhere quiet to work, and eight people need somewhere safe to sleep. Tobin has a back room and doesn’t ask for names.']
 ],
 [
  [1,'Senet can read only half of the stone without Quill. Denny Hollis used to fly him to the mines, so he may know where Quill is hiding.'],
  [2,'Hollis knows where Quill is. Two others have already asked, and he sent them away. He’ll tell me if I beat him over one lap, because he likes to see how a man behaves with something to lose.'],
  [4,'Quill is hiding at Bellwether Mine. A Directorate gunboat went out that way two nights ago. I want to reach him first.'],
  [6,'Quill will come, but only with his instruments and the people who hid him. Without those instruments Senet can’t finish reading the stone.'],
  [8,'Senet and Quill haven’t seen each other since the stone was stolen. Between them they should be able to tell us what it says.']
 ],
 [
  [1,'The Directorate has found Tobin’s shop, and the scientists can’t stay there. A man named Krell came to Quill before his laboratory burned, told him to run and offered him shelter. Quill is alive because he listened, so he trusts Krell. None of us knows who Krell works for.'],
  [2,'We’re taking Quill and Senet to Krell, outside Crown space. The Directorate wants the stone and the two people who can read it. Tobin is staying, so they won’t use him to find us.'],
  [4,'Nobody knows where Krell is. He left Quill a way to call him through the relay station at Juniper Hollow.'],
  [6,'Krell answered and sent a meeting place. Mara and Rowan have to get there with the stone, and a Directorate fleet is in the way.'],
  [7,'Krell’s pilots got us through. Now we find out who he is and why he knew the scientists’ names before anyone else did.'],
  [9,'Krell’s people are called the Vigil. They’ve been counting the people who vanish after touching these stones. Quill says the missing instructions are in a book, the Meridian Folio.'],
  [10,'The scientists are safe with Krell. The stone gives bearings, and the Folio should say what they’re for. Lord Hasumi sits on the museum board that kept it, so we’re going to ask him. The warrant is Concord’s and only counts there. A harbor in Jade space has no reason to care. The Directorate’s patrols use it anyway, because they want the stone.']
 ],
 [
  [1,'Governor Takase took the Folio from the museum, and Hasumi can’t ask for it without endangering his own people. Kade has found someone with another way in. Until we know what the stone is for, I’m still the man who blew up Haven.'],
  [2,'Onda’s people can take the governor’s ship from the inside. Sumi Hara signs for cargo at the yard. She saw the museum case go aboard Glass Heron, and some of the crew will help her. They want Takase to answer for their families. We want the Folio, so the scientists can tell us what all this has been about.'],
  [4,'The yard crew has the ship, and the museum case should be in one of her holds. We have to get her home before the day clerk notices.'],
  [6,'Glass Heron is home. The governor wasn’t aboard. Now we open the case and see if the Folio is in it.']
 ],
 [
  [1,'The museum case was empty, but someone left us the berth it went on to. Onda’s scouts followed that, and he wants to tell me about it alone.'],
  [2,'Takase has the Folio at his retreat. Onda wants to make him answer for his father’s death. I want the book. He’s offered to get me through the door.'],
  [4,'We’re inside. The Folio should be in the gallery, and Takase with it. Nobody is on duty at the desk, and I don’t like that.'],
  [5,'Something was living inside Takase. I saw it stand up when he fell. The handle that kept the door open had to be held from his side, so Onda held it while I got out with the Folio. Then he let the air out of the room, with Takase and himself in it. Hasumi and I are all who’s left to tell it.'],
  [7,'Kade and Sumi are waiting to hear how Onda died. I was there. Hasumi also owes us the truth about the thing he calls the Choir.']
 ],
 [
  [1,'The Choir can live inside a person, and it has reached the people who run the Directorate. Hasumi’s only friend on the inside has asked to be taken out. He can tell us what it’s planning.'],
  [2,'Otto von Kessel has seen the ships Hasumi is afraid of. The Choir is building them in the Directorate’s yards. The Directorate is taking over the lanes, so I’m going in alone on a false passport to bring him out.'],
  [5,'Von Kessel has had to leave his flat. His friends in the market know where he went, if they decide to trust me.'],
  [6,'Von Kessel is hiding at a water pump on Juniper Rest. Marta carries freight there and can get me past the inspectors.'],
  [8,'The way back has closed behind me. Hasumi is sending a ship to Tidehaven for us. First I have to find von Kessel and show him the number six Hasumi wrote out for me. He’ll know the hand.'],
  [9,'Von Kessel drew the yard where those ships are being built. The people at Amber Rest mean to destroy them before they fly, and they need his drawings.'],
  [11,'Six ships are nearly finished. If they launch, every colony is in reach. We destroy them, then get the plans to Hasumi so somebody can prove what they were.'],
  [12,'The six ships are gone. Anja Reiss stayed behind to make sure of the last one. Otto and I have the plans. Hasumi’s carrier should be waiting in Tidehaven.']
 ],
 [
  [1,'Orrel commands Night Ferry, and Hasumi answers to him. He has made Kade a colonel, though Concord’s files still say commander. Concord’s war orders go out under President Ivers’s name. Orrel has a laundry ticket that says she is locked in a prison infirmary. If she’s alive and still herself, she can end the war.'],
  [2,'We’re going into Frostline to bring Ivers out. Captain Strider got the ticket to us, and he has the ships to break in. I thought he was dead.'],
  [5,'Strider is fetching his two cruisers. Kade, Ward and I go ahead to blind the station that would see them coming.'],
  [7,'The gate is open and the prison hasn’t challenged us. Ivers is in the infirmary. We need to find out if she is still the person who signed that ticket.'],
  [9,'The Choir was still trying to get into Ivers when we shut it out, so it hasn’t got her. She is herself. She’s the one person Concord will believe, so she has to get through that gate alive.'],
  [10,'Strider and Rusk gave their ships to open the gate. Ivers is in Kade’s fighter. Night Ferry is the only safe place to land her.'],
  [11,'Ivers can tell us which orders were hers and which ones the Choir wrote.']
 ],
 [
  [1,'The Folio has a socket in it. Senet thinks it can show us how to stop the Choir, but it needs power nothing of ours can give it.'],
  [2,'The Choir’s own power cells will wake the Folio. We take one from their station and bring it to Senet. The way out is closing, so there’s no second try.'],
  [3,'I have the cell in tow. Senet and Quill have the Folio on a bench at Juniper Beacon, and the Choir would like its cell back.'],
  [4,'Senet needs the cell beside the Folio. Otto von Kessel has flown out to meet us, because the Choir is still behind us.']
 ],
 [
  [1,'The stone and the Folio make a key to an old network of gates. The Choir lives off the power sleeping in it. Wake the network and they lose that power. Quill has found the lock. Somebody has to fly the key to it.'],
  [2,'The Choir followed the cell to Juniper Beacon. There are families under that runway. We hold the sky until they’ve gone.'],
  [3,'The Folio only answers to my ship, because my engine brought the cell out. Senet is fitting it now. I carry the key from here.'],
  [4,'The key is aboard my ship. Quill and Senet are the only people who understand it, so they have to reach the carrier too.'],
  [5,'The gate Quill found leads to the place the Choir lives. It’s about twenty-four kilometers from where Night Ferry is hiding, just outside the cloud. Orrel has a plan to get the key through it. We go once, with everybody.'],
  [7,'The Choir’s world is inside a shell around its own sun. Four generators keep the shell closed. The lock for our key is inside.'],
  [8,'The gate is under the city. Two of its power crystals have to go before I can reach it. Then the key goes in and the Choir loses the power it lives on.'],
  [9,'The old gates woke and the Choir lost its hold. Ivers has pardoned us. Kade and Ward are at the bar where I met her, and I said I’d come.']
 ]
];
// What happened in each finished chapter. The last sentence says what we are
// waiting for, so the earning interval before the next call has a reason.
const hollowRecaps=[
 'Haven Seven was destroyed with my ship in dock. Silas Lonner and I got out, and he’s still in the ward. Kade lent me a fighter, and Ward and I broke a raiders’ depot full of stolen freight. A Directorate admiral died over Hearth. Kade has the recorder from the depot fight and wants to know who told the raiders which ships to rob. She’ll call when it gives her a name.',
 'Ashby is alive and in custody. He moves carved stones, and somebody in Concord waves them through. Kade was taken off Ashby’s questioning. Men with the Haven passenger list came for Silas, and there is a mark by my name. I don’t know what the stones are. Kade will call when Ashby gives her something.',
 'We took Ashby’s stones to Pale Reach. The Navy opened fire on Milo Rell, who was on the Haven boat with me. Directorate fighters were waiting inside Concord space, and Strider’s cruisers were ordered away just before the lab was attacked. They came anyway. Kade has gone to Hearth to ask who gave that order, and she’ll call from there.',
 'Strider’s ship was written off as lost five years ago. Kez Marr was killed for a stone he carried out of Haven, and they’ve blamed Haven on me. Van Esch died so that we could take the stone to a man named Rowan Quill. I’m lying low. Kade will call when she’s found him.',
 'We got Mara Senet and her crew out of the dig before the Directorate took them. Senet can read part of the stone, which looks like a set of bearings. She needs Quill for the rest, and Quill is missing. Kade is going through fuel receipts for his old pilot. She’ll call when she has a name.',
 'Quill is alive. He and Senet have the stone between them at last. He hid because people who handled it kept disappearing. Now the Directorate is watching Tobin’s shop. A man named Krell has offered the scientists a place to hide. Next: get them out of Greyhaven.',
 'The scientists are safe with Krell’s people, the Vigil. The stone gives bearings, and what they’re for is written in the Meridian Folio. Governor Takase has taken the book from the museum. I don’t know why a governor would want it. Hasumi is finding out where it went. Kade will call when he has a name.',
 'We took the governor’s ship from under him. The museum case was aboard and the Folio wasn’t. Someone in the yard left us the number of the berth the book went to. Onda’s scouts are following the trail. He’ll call when they know where Takase took the book. Quill needs the Folio to tell us what the stone is for.',
 'We have the Folio. Takase was dead before we got there, with something else living in his place. Hasumi calls them the Choir. Onda held the door so I could leave. Hasumi has a friend inside the Directorate who knows what they’re building. Next: talk to Hasumi at Brass Spire.',
 'Otto von Kessel is out, with the plans for six ships the Choir was building. The ships are destroyed, and Anja Reiss gave her life to make sure of it. Orrel says the Choir gets the colonies to fight each other while it builds. Next: hear what he’s found aboard Night Ferry.',
 'President Ivers is alive and herself. Captain Strider and Mira Rusk died getting her out. The prison’s records show how far the Choir has reached. Quill and Senet have found a socket in the Folio that needs power. Next: join Ward and Kade in the mess.',
 'The Folio woke. It’s a map of an old network of gates, and a key that can switch it on. The Choir lives off the power in that network. Nobody can say for certain what happens when it wakes. Next: see what Quill has found on the map.',
 'The old gates are awake and the Choir has lost its hold on the people it took. There is a ceasefire. Kade and I have been pardoned. Orrel asked me to keep an ear open on Hearth. I said people get to decide who hears their story.'
];
// An entry with a test gives way to the next one when the test fails.
function hollowEntry(chapter,at){
 const entries=hollowReasons[chapter]||[],i=entries.filter(([from])=>from<=at+1).length-1,entry=entries[i];
 return entry?.[2]&&p?.mission&&!entry[2]()&&entries[i+1]||entry||[0,''];
}
function hollowReason(chapter,at){return hollowEntry(chapter,at)[1]}
// The reason for whatever the pilot is being asked to do now. Contracts and
// the free-flight pilot have their own briefs.
function storyReason(){
 if(!p||p.slot==='free')return null;
 const m=p.mission;
 if(m&&m.source!=='story')return null;
 if(p.slot==='register'){
  const text=m?currentDef().brief:p.chapter?valeNotes[p.chapter-1]:null;
  return text?{key:'register/'+(m?m.index+'/brief':p.chapter),lines:[DisplayNames.text(text)]}:null;
 }
 if(p.recruitment)return {key:'hollow/arrival',lines:['Haven Seven was destroyed with my ship in dock. I got Silas Lonner onto the rescue boat. He owes me for the last load, and he’s the only other person who knows about it. I need a ship, and somewhere the hospital can reach me.']};
 if(m)return {key:'hollow/'+m.index+'/'+hollowEntry(m.index,m.step)[0],lines:[hollowReason(m.index,m.step)].filter(Boolean)};
 if(!p.chapter)return null;
 // Once the call has come, the summary no longer says that we wait for it.
 const waiting=awaitingAshby()||awaitingKade()||waitingForDeparture()||waitingForQuill()||waitingForHollis()||waitingForHasumi()||waitingForOnda(),called=!waiting,lines=reasonSentences(hollowRecaps[p.chapter-1]).filter(line=>!called||!/(’ll| will) call\b/.test(line));
 return {key:'hollow/after/'+p.chapter,lines:[lines.join(' ')]};
}
// A short screen shows the first sentence, then the buttons, then the rest.
function reasonBelow(){return globalThis.innerHeight<=520}
function reasonSentences(text){return text.split(/(?<=[.?!][”’]?) +/)}
function reasonNote(part){
 if(p?.slot==='register')return '';
 const reason=storyReason();
 if(!reason?.lines.length)return '';
 // Between chapters the end of the summary says what comes next.
 const lines=reasonSentences(reason.lines.join(' ')),rest=part==='rest',now=p.mission||p.recruitment;
 const text=(!part?lines:now?rest?lines.slice(1):lines.slice(0,1):rest?lines.slice(0,-2):lines.slice(-2)).join(' ');
 return text?'<p class="story-reason">'+(rest?'':'<b>'+(p.mission||p.recruitment?'Why:':'So far:')+'</b> ')+esc(text)+'</p>':'';
}
// In flight the reason runs once as a caption where a radio call would be, a
// sentence at a time. It has no recording and waits for a quiet moment. A call,
// a notice, a hazard or a hostile contact takes the glass back at once, and the
// sentence it interrupted starts again afterward, unless it was nearly read
// or has been cut off twice. Calls
// in one conversation come up to six seconds apart, so the reason waits longer than
// that, and longer still after a fight. A sentence that repeats a call from the last
// minute and a half is left out. Between chapters only the end of
// the summary runs, which says what the next call is about.
const reasonQuiet=6,reasonLull=12,reasonRange=5000,reasonHeard=90;
function reasonThreat(){return world.some(e=>radioThreat(e)&&dist(e.pos,flight.pos)<reasonRange)}
function reasonWords(line){return new Set((line.toLowerCase().match(/[a-z’']{4,}/g)||[]).map(word=>word.slice(0,5)))}
function reasonRepeats(lines,at){
 // Keep a sentence that the next one refers back to.
 if(/^(?:He|She|They|It|That|Her|His|Their|Between them)\b/.test(lines[at+1]||''))return false;
 const words=[...reasonWords(lines[at])];
 return words.length>2&&(flight.heardCalls||[]).some(call=>{const heard=reasonWords(call.line);return words.filter(word=>heard.has(word)).length>=words.length*.55});
}
function reasonBlocked(){
 return mode!=='flight'||!!flightBroadcastName()||radio?.time>0||AudioDeck.isSpeaking()||!!demandReceiver()||
  Date.now()<(flight.deckNotice?.until||0)||!!flight.consolePage||hazardTask()?.state==='danger'||currentTask()?.state==='danger'||
  reasonThreat();
}
function reasonSeconds(line){return Math.max(3,1.4+line.length*.058)}
function updateReasonCaption(dt){
 if(p?.slot!=='classic'||!flight){if(flight)delete flight.reason;return}
 const calls=flight.heardCalls??=[];for(const call of calls)call.age+=dt;
 if(radio?.time>0&&calls.at(-1)?.line!==radio.line)calls.push({line:radio.line,age:0});
 while(calls[0]?.age>reasonHeard)calls.shift();
 const due=storyReason();
 if(!due?.lines.length||p.reasonShown===due.key){delete flight.reason;return}
 if(flight.reason?.key!==due.key)flight.reason={key:due.key,lines:reasonSentences(due.lines.join(' ')).slice(p.mission||p.recruitment?0:-3),at:0,age:-reasonQuiet};
 const s=flight.reason;
 if(reasonBlocked()){
  const wait=reasonThreat()?reasonLull:Math.max(reasonQuiet,s.age<0&&s.lull||0);s.lull=wait;
  if(s.age<0){s.age=-wait;return}
  s.cuts=(s.cuts||0)+1;
  const read=s.cuts>1||s.age>=reasonSeconds(s.lines[s.at])*.7;s.age=-wait;
  if(!read)return;
  s.at++;s.cuts=0;if(s.at>=s.lines.length){p.reasonShown=due.key;delete flight.reason}return
 }
 s.lull=0;s.age+=dt;
 if(s.age<dt&&s.age>=0)while(s.at<s.lines.length&&reasonRepeats(s.lines,s.at))s.at++;
 if(s.at<s.lines.length&&s.age<reasonSeconds(s.lines[s.at]))return;
 s.at++;s.age=s.cuts=0;
 while(s.at<s.lines.length&&reasonRepeats(s.lines,s.at))s.at++;
 if(s.at>=s.lines.length){p.reasonShown=due.key;delete flight.reason}
}
function reasonCaption(){
 const s=flight?.reason;
 return s&&s.age>=0&&!reasonBlocked()?{reason:true,line:DisplayNames.text(s.lines[s.at])}:null;
}
// A chapter that opens on a title card says under the title what led here.
function cardReason(c){
 if(p?.slot!=='classic'||c.index||c.frames!==ClassicStory[c.number-1]?.scenes)return '';
 return '<p class="story-reason">'+esc(DisplayNames.text(reasonSentences(hollowReason(c.number-1,0))[0]))+'</p>';
}
// The log opens with this card. Earlier chapters fold away behind it. The
// Second Register keeps its own notes, which follow this card in the log.
function storySoFar(){
 const register=p?.slot==='register',contract=p?.mission&&p.mission.source!=='story';
 if(!p||p.slot==='free'||register&&(!p.mission||contract))return '';
 const book=allStory(),done=register?[]:hollowRecaps.slice(0,p.chapter).map((note,i)=>({title:book[i].title,note}));
 // Between chapters the newest summary is the reason for the next step.
 const now=!contract&&(p.mission||p.recruitment)?{title:p.recruitment?'After Haven Seven':currentDef().title,note:storyReason().lines.join(' ')}:done.pop();
 if(!now?.note)return '';
 return '<article class="card section story-so-far"><span class="eyebrow">The story so far</span><h2>'+esc(DisplayNames.text(now.title))+'</h2><p>'+esc(now.note)+'</p>'+
  (done.length?'<details><summary>Earlier chapters</summary>'+done.map(d=>'<h3>'+esc(DisplayNames.text(d.title))+'</h3><p>'+esc(d.note)+'</p>').reverse().join('')+'</details>':'')+'</article>';
}
