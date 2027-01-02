'use strict';

const archTalk={
 sheet:['Onda','I put a clean sheet under the chart. That grease takes days to get out of the table. Sumi said I could borrow the room until her people come back for supper.'],
 original:['Onda','Hasumi showed the signed inspection slip to the governor’s pilot. The man recognized the hand and gave us the landing clearance.'],
 rubbing:['Onda','Hasumi sent a clerk the berth code without a name attached. She knew which request to pull. Our worker’s name stayed off the wire.'],
 news:['Onda','Takase is alive. He took the Folio to his retreat at the Arch. I have people there who’ve seen him walk the upper gallery.'],
 price:['Elias Rook','You could wait for him to come back to the city. You’ve waited a long time already.'],
 seat:['Onda','I used to go to the hearings with my father. We kept the first seat by the aisle so he could get his bad leg out straight. They’ve put a guard in that seat now.'],
 offer:['Onda','I can put you inside his door. The Folio is yours. Will you come with me?'],
 ask:['Elias Rook','Did you tell Kade where we’re going?'],
 alone:['Onda','I haven’t. She asked for the book. She didn’t ask to take part in what I may have to do to get it. I’d like her to have that choice.'],
 reply:['Elias Rook','She might have liked you to ask her.'],
 pocket:['Onda','You’re probably right. Come up on the old yard frequency when you launch. I’ll be waiting outside.'],
 returnChart:['Onda','I moved the chart to the end of the bar. Sumi needed the table back. There’s a ring from somebody’s tea right over the governor’s bedroom.'],
 returnNames:['Elias Rook','Last time I was here you could name every worker on that launch. I want to know who’s still at the retreat before we open fire.'],
 archPassage:['Onda','That passage goes to Silent Arch. I was still an apprentice when a survey crew found it twenty years ago. My copy of their bearing is yours now.'],
 archWhere:['Kade','Elias? The desk stamped two flight plans while I was downstairs. Yours has the destination left blank. Is Onda there?'],
 archPatrolChannel:['Onda','I’m here, Nami. We’re going to Takase’s retreat. The museum porters tracked the Folio all the way to his door this time.'],
 archAnswerBack:['Kade','I’ve seen where he keeps his guns. My instructor used the approach to that rock to teach us when to turn a flight around.'],
 archReason:['Onda','His crew cleared customs for Eisenmark this morning. By the time a court here gets my petition he’ll be drinking somebody else’s coffee.'],
 archIsarNews:['Kade','Then let me call that customs officer. A bad seal could keep the governor at the dock for hours. Just give me his name.'],
 archPower:['Onda','My people are already strapped in at Silver Spire. They’re going in with me. I want the book for you, Nami. I’m going there for Takase. You know what that means.'],
 archFollow:['Kade','Onda. When we were kids, you always called me after you got home. Call me this time too. Both of you.'],
 archQuietApproach:['Onda','Ease over to the east face. We’ll come out close enough to the retreat for a sentry to hear us on an open set. From here on, use the yard channel.'],
 lift:['Onda','Rook, I have your light. The hole for Silent Arch is off the far shoulder of the belt. Stay clear of the patrol lanes.'],
 pass:['Elias Rook','Still carrying that night pass? I saw the corner of it sticking through your pocket.'],
 pocketReply:['Onda','I keep meaning to leave it on the shelf. Then I get out on the apron and wonder how I’m going to get home from work without it.'],
 hole:['Onda','There’s the passage. My first flight is waiting on the far side. Take us through.'],
 silverArrive:['Onda','Serpent One, give me the count on the other side. I have Rook with me and I have an open channel to the rock.'],
 silverCount:['Kaoru Imai','Three lights here, Lieutenant. When I left the receiving mast they were still unloading Sumi’s ship. Who would have thought we’d be back on watch together?'],
 silverBearing:['Onda','Silver Spire is our first stop. I’m sending Rook the position of the ore lift. Two more flights are waiting under it.'],
 silverLead:['Kaoru Imai','I see your tail lamp, Rook. You pick the way through. The wake off my port side is just Haruto dropping into place.'],
 silverWires:['Onda','The last survey crew found a naval receiver buried in an old drill casing. Four patrols work these approaches. Keep to the outpost bearing.'],
 silverQuiet:['Onda','Nothing has followed us through the hole. When we get within range I’ll try the shift desk on the wired set.'],
 silverDesk:['Onda','Silver Spire, this is Onda calling the lift desk. Is Yae there? I can see the marker on the old loading floor.'],
 silverStaff:['Yae Morita','I’m here. We closed the ore lift ten minutes ago. Seven pilots signed out their sets and the tea they left is going cold beside me.'],
 silverRadar:['Yae Morita','I have a private launch warming up at the governor’s berth. His escorts have spread out around the rock. That usually means he’s going somewhere.'],
 silverDeadline:['Onda','If he boards that launch he takes the Folio with him. His staff will swear he never came here. Send us the bearing while we can still reach him.'],
 silverChart:['Yae Morita','Sent. You should see the gallery light on your chart now. Tell Aki the old man at the receiving hatch wants his thermos back.'],
 silverPlan:['Onda','Aki, you used to service the governor’s lift. Where would you take a ship if you had to go in with those guns tracking you?'],
 silverBore:['Aki Noda','Under the rock. There’s a shaft clear through to the foundations. Take Rook up the middle. We’ll make enough noise outside for two more ships to get past.'],
 flight:['Onda','First flight, slide in below us. The others are already at Silver Spire. Keep the approach clear until we know who’s at their backs.'],
 refuge:['Elias Rook','There are ships coming off the rock. Are they with us?'],
 second:['Onda','All of them. My old relief pilot is leading the second flight. She used to complain that I left crumbs in the seat rails. Give her a little room.'],
 crumbs:['Aki Noda','I had the engine covers off that Lintel until midnight. If you hear a rattle, Lieutenant, that’s the last spanner you borrowed from me. Silver Spire flight, four ships ready.'],
 flank:['Aki Noda','Two gunboats on the rim. I’ve got their lower gunners looking at me. Get past them while they’re turning.'],
 missing:['Onda','Silver lead has stopped transmitting. The rest of you, stay with your partners. Aki knows where we’ll look for her.'],
 scheme:['Onda','There’s a service bore through the underside of the retreat. You can fly up the shaft or go outside over the rim. The cruiser covers the upper approach.'],
 screen:['Elias Rook','The contacts ahead aren’t turning for Silver Spire. They’re coming straight at us.'],
 silverRecall:['Onda','Elias, the far ships are baiting you toward the gallery. I’m holding my light on this side of the cloud. Come back into the flight.'],
 silverLastCall:['Onda','I can hear your set but I can’t see you. Turn back to the cloud before they take us apart one ship at a time.'],
 silverAbort:['Onda','Break away. Tell the lift desk to clear a place for us. We have to bring the flight together and try again.'],
 silverFirstLoss:['Aki Noda','One seat empty. I’ve sent the last position to Yae. Keep the rescue frequency clear for a minute.'],
 silverTwoLost:['Aki Noda','That makes two. I’ve got open places on my starboard side if somebody on the reserve shift can hear me.'],
 silverReserve:['Haruto Nishi','Four of us, Aki. I heard you through the landing lead while we were waiting for the engine checks. We’re coming up from the east.'],
 silverConfirm:['Onda','Haruto, is that your own ship? You were still flying the relief crew’s spare at the yard.'],
 silverOwnShip:['Haruto Nishi','Bought her off a woman who ran mail out to Silver Spire. The passenger seat squeaks. You can listen for it when we get home.'],
 silverTakeSlot:['Aki Noda','I’ll put the first two on the outside. Come to the light on my lower wing and I’ll show you the gap.'],
 silverThirdLoss:['Aki Noda','We lost another one. I still have the beacon. There’ll be somebody here to look for them when the guns go quiet.'],
 silverFourthLoss:['Aki Noda','I make four gone from the circuit. My shield is starting to cycle. If I drop out, take your bearing from Onda.'],
 silverFifthLoss:['Onda','Five names. I’ve written them on the back of the survey chart. Bring the ships we have left around to my light.'],
 silverSight:['Onda','See that pale line over the ridge? My father laid heating pipes along that gallery. I kept thinking it would be smaller when I saw it again.'],
 retreatFirstFeed:['Onda','I can see daylight through the field over the left shutter. That was one. The others are still feeding it.'],
 retreatWait:['Onda','Elias, my landing light is green. Get your ship inside the receiving gallery while we still hold the roof.'],
 retreatComeIn:['Onda','Put your nose on my light. Their gunners have lost the firing order. I’ll meet you at the inner door.'],
 silverShield:['Kaoru Imai','Onda, I have four power feeds around the roof and a curtain over the landing lock. I can keep the fighters off that first pass.'],
 silverFight:['Onda','Seven heavy fighters coming in on our flank. Keep them in the cloud with us. The shift desk has a clean frequency; I want to leave it that way.'],
 fight:['Onda','Eight naval fighters. Break formation. Get them out here before they can double back on the base.'],
 resume:['Onda','Bring the flight together again. That glow on the horizon is the governor’s roof.'],
 face:['Elias Rook','I see the landing gallery. There’s a field drawn right across the doors.'],
 feeds:['Onda','Four feeds on the rock itself. Put them out in whatever order you can reach them. My pilots will take the fighters away from the doors.'],
 bore:['Onda','That’s the bottom of the service shaft. When the discharge goes dark there’s room through the middle. Keep your eye on the upper mouth.'],
 outside:['Elias Rook','Going over the outside. That cruiser has a clear view of the opposite ledge.'],
 last:['Onda','One live feed. I’ve got the gallery in sight.'],
 dock:['Onda','The field is down. Go straight to the landing gallery. I’ll meet you inside.'],
 hall:['Elias Rook','The floor is warm. I could feel it through my boots all the way up the stairs. Nobody’s on duty at the desk.'],
 father:['Onda','My father worked on this heating circuit the winter they opened the retreat. He’d have had a word about leaving both doors open.'],
 cedarTag:['Elias Rook','There’s a little white tag under the valve. Three dots punched beside the test date. Is that a workshop mark?'],
 cedarMark:['Onda','His thumb shook. He could never make a straight line with the punch. Sumi used to tease him about those three dots.'],
 cedarPhotograph:['Elias Rook','Hold your light there a second. Sumi can have a picture of it with the valve still in the wall.'],
 cedarLeaveTag:['Elias Rook','I’ll remember which valve it was. If she wants to see it, she can come up here herself.'],
 cedarDesk:['Onda','Right. The museum steward left his stool out. We’d have seen him if he’d gone down these stairs. Check the case.'],
 cedarHatch:['Hasumi','Your ship is in the receiving lock. Three pilots stayed with me at the roof. I gave the rest somewhere to go before the glass came in.'],
 cedarRestraint:['Elias Rook','The Folio fits under the harness beside me. I’m leaving his channel up until we reach the cloud.'],
 cedarPrint:['Sumi Hara','He punched those dots in the wrong order once and threw six perfectly good tags in the bin. Let me have the picture. I know where his daughter keeps the rest.'],
 cedarDirections:['Sumi Hara','The return valve by the steward’s desk. I can find that. His daughter has asked me twice what her grandfather left up there.'],
 glass:['Elias Rook','That’s the case behind the glass. The seal is still on it. I can get the lid if you can keep an eye on the stairs.'],
 hiss:['Onda','Leave it. See the little silver drops down by the sill? Somebody’s put gas in the return air. Elias, put your sleeve over your mouth.'],
 waking:['Elias Rook','I woke up in a chair. There was a cup of water where my hand ought to have been. You even set out a saucer.'],
 aloneNow:['Governor Takase','Leave the prisoners with me. And close that door properly. There’s a draft.'],
 chair:['Governor Takase','Your father took his pay in full, Lieutenant. If you need another hearing, my secretary can find you a date.'],
 demand:['Onda','I signed for his things in a corridor downstairs. He never came home from your last hearing. I’ve come for the record of what you did to him.'],
 wound:['Elias Rook','Get your hand off him. Lieutenant, stay with me. Look at my face, Onda.'],
 trade:['Governor Takase','You’ve brought an independent witness and a courier. Which of you imagined he would leave my house with the book?'],
 order:['Hasumi','Put the case down, Governor. I still hold a commission in this district. There are men outside who remember giving me one.'],
 still:['Elias Rook','Hasumi hit him. I saw him fall against the desk. Now he’s standing. Lieutenant, look under his collar.'],
 host:['Governor Takase','He remembered the day your father died. I found the memory in him. Would you like me to tell you what he said?'],
 take:['Onda','Elias, here. Get the Folio through the door. The pressure handle has to be held from this side.'],
 stay:['Elias Rook','I can hold it. You can still walk out of here and tell them what you saw.'],
 hand:['Onda','You promised her a book. I promised somebody I’d come here to ask a question. I have my answer now. Go.'],
 gauge:['Elias Rook','The needle on the other side is falling. Onda’s pulled the dump valve. There’s frost all over the governor’s chair.'],
 end:['Hasumi','I can see both of them through the glass. The governor is dead, Elias. The handle stayed open. There’s nothing left in that room to breathe.'],
 shut:['Hasumi','Get down. The inner gallery is venting. There’s another way to the landing deck, at the back of the lift.'],
 silence:['Elias Rook','I can hear the alarms through the wall. I can’t hear his set anymore.'],
 cedarSignal:['Hasumi','A distress carrier on the survey band. That’s the frequency they gave us at Brass Spire. Listen past the engines.'],
 cedarBearing:['Hasumi','Two Directorate gunboats. Their escorts are flying across the passage. I can see a small ship turning between them.'],
 cedarIdentify:['Kade','Elias, it’s me. Mei and Itsuki came when I called. We’ve got one boat each side of us and their fighters are trying to divide us.'],
 cedarGunners:['Kade','I can see their turret heads when they turn. They’re firing through the place my ship was half a second ago.'],
 cedarMyLight:['Kade','I’ve left my landing light on. Come to the steady one. Mei’s lamp has been flickering since we left the mast.'],
 cedarOnWay:['Hasumi','I see it, Nami. My people are coming up behind Rook. Keep the boats turning until he gets there.'],
 cedarRoom:['Kade','Itsuki, leave a ship’s width on my port side. Elias used to complain I never left room for him on the pad.'],
 cedarAgain:['Kade','Kade to Onda, old yard frequency. Your mike was always the last thing to go in that ship. Say something if you can hear me.'],
 cedarHeld:['Hasumi','He was at the pressure door when I came out. He closed it with his own hand. I looked back through the glass.'],
 cedarTellMe:['Kade','You were there, Elias. When we get to Brass Spire, I want to hear the part he said to you.'],
 cedarCrossNow:['Hasumi','The western opening is clear. Cross on my light. We’ll come out in the old survey channel above Brass Spire.'],
 cedarTwoMonths:['Kade','I used to take those survey reports home unread. I thought the scientists had stopped writing because the funding ran out. What did your people find?'],
 cedarReadback:['Sumi Hara','I heard you say Lieutenant Onda. The carrier broke up after his name. I need the rest for the people standing here with me.'],
 cedarRequest:['Hasumi','Onda died at the gallery, Sumi. Rook has the book. Please let him land before anyone asks him to tell it.'],
 slipAway:['Hasumi','I have your wing. Make for the dark side of the rock. If anyone asks who carries the Folio, let me answer.'],
 chase:['Hasumi','Directorate engines, and a Jade patrol behind them. They’ve closed the path to the hole. We must hold here.'],
 kade:['Kade','Rook, get your nose up. I’m coming in across the top of you. All friendlies, break now.'],
 where:['Kade','I can see Hasumi. I have you. Where’s Onda?'],
 later:['Elias Rook','I have the book. Give me a minute, Kade. Then I’ll tell you.'],
 road:['Hasumi','The passage is clear. I should tell you what I saw in the governor’s house before you hear another version of it.'],
 hosts:['Hasumi','We call them the Choir. They can live inside a person. The governor had his memories and his manners. The thing that stood up knew where he kept them.'],
 doubt:['Elias Rook','When was the last time you saw him and knew who you were talking to?'],
 ranks:['Hasumi','The appointment books tell the story. Admirals. Ministers. First their staff are sent away, then they reverse a policy they defended for years. Nobody who has seen the change itself has come back to testify. Until you.'],
 before:['Kade','How long have you known? You sat across the table from me at the ferry and let me talk about museum records.'],
 expedition:['Hasumi','The month before Haven, a survey crew on an uncharted world stopped answering. Then the Directorate replaced three ministers in a week. The Vigil was formed to keep the Choir from reaching the other colonies.'],
 isar:['Hasumi','When the admiral brought the Isar to Waystation Nine we believed the Choir would get a seat at the summit. We ordered the attack.'],
 witness:['Elias Rook','I was there. I saw the cruiser turn to clear the station. There were people at those windows who never even knew you existed.'],
 answer:['Hasumi','At my son’s wedding he complained about the rice. I keep going back to that and trying to decide. I don’t know.'],
 clearance:['Hasumi','Brass Spire, this is Hasumi. The governor is dead. We have the Folio. Lieutenant Onda will not be coming in with us.'],
 received:['Sumi Hara','I’ve written it in the book. Bring the ships in on the lit side. I’ll see you downstairs.'],
 back:['Kade','There’s the light at Brass Spire. I’ll go in beside you. You can tell me at the table.'],
 table:['Kade','They set a place for him. Someone put his coat over the chair. Start where you went in the door. I want to hear it from you.'],
 tell:['Elias Rook','He put the book in my hands. He stayed on the other side of the pressure door. I thought he was going to let go of the handle and follow me.'],
 listen:['Kade','When he was at law school he used to come in halfway through dinner and say he’d only been gone a minute. I keep expecting him to do it again.'],
 choose:['Sumi Hara','His locker key was waiting on the chart table. What should I tell the shift when they come in?'],
 handle:['Elias Rook','Tell them he held the door for us. That’s what I’d want to know if I’d been waiting here.'],
 hearing:['Elias Rook','Tell them he asked what happened to his father. Even there, with the governor looking at him, he asked.'],
 names:['Sumi Hara','I’ll tell them in the morning, before I call the roll. They should hear it from someone who worked with him.'],
 fury:['Elias Rook','You talk about a witness as though that makes it worth what happened. Did Onda know what was in that room? Did anybody let him choose?'],
 debt:['Hasumi','He knew what I suspected. I asked him to get the Folio whatever the cost. I did not know he would have to carry it that last distance for me.'],
 read:['Kade','The scientists need time to read this. I can take it from here. Elias, if you want to stay for supper, there’s still a place.'],
 contact:['Hasumi','I lost touch with a man inside the Directorate. His name is von Kessel. He’s alive, and he’s asking to be taken out.'],
 lead:['Hasumi','He designs ships for the Directorate. He has seen what the Choir is building in their yards. Come to the chart table when you’re ready. Tonight you owe me nothing.']
};

const archRooms={
 map:{place:'Brass Spire Station',title:'The folded chart',art:'arch-supper-chart',button:'Speak to Onda in private'},
 chamber:{place:'Cedar Spire Station',title:'The governor’s gallery',art:'arch-audience',button:'Enter the governor’s gallery'},
 home:{place:'Brass Spire Station',title:'The empty chair',art:'arch-empty-chair',
  alt:'Sumi stands by the kettle. Rook and Kade face each other across Onda’s empty place, his key beside the bowl.',
  layout:'story-illustration cedar-gallery',unshaded:true,button:'Sit down with Kade'}
};
function archRoom(){
 if(p.slot!=='classic')return null;
 if(!p.mission)return p.chapter===8&&!waitingForOnda()&&atOndaMeeting()?'map':null;
 const st=step();return st?.archRoom&&p.system===st.system&&p.port===st.targetName?st.archRoom:null;
}
function folioRoomBrief(room){
 const m=p.mission,i=m.archLine||0,key=archLines(room)[i];
 if(lastPortTab!=='arch')return 'Concourse → '+archRooms[room].button+'.';
 if(room==='home'){
  if(i<m.archRecalled?.length)return 'Review missed calls or close the flight log to talk to Kade.';
  if(key==='choose')return 'Choose what Sumi should tell the families about Onda.';
  if(key==='names'&&silverRescueWire())return m.readSilverWire?'Fold Yae’s reply into the chart.':'Read the lift desk reply or file it with the chart.';
  if(key==='handle'||key==='hearing'||key==='names')return 'Tell Sumi what to say at the morning roll.';
  if(key==='cedarPrint')return 'Show Sumi the photograph of the valve tag for Onda’s daughter.';
  if(key==='cedarDirections')return 'Tell Sumi where to find the marked valve on the receiving deck.';
  if(key==='fury'||key==='debt')return 'Ask Hasumi how much Onda knew before he took the flight.';
  if(key==='read')return 'Give the Folio to Kade for the scientists.';
  if(key==='contact'||key==='lead')return 'Kade has the Folio. Hear Hasumi’s news, then return to the concourse.';
  return 'Tell Kade what happened to Onda at the pressure door.';
 }
 if(key==='cedarMark')return 'Photograph the service tag for Sumi or remember the valve’s location.';
 if(key==='cedarDesk')return 'Open the museum door with Onda.';
 if(key==='glass')return 'Inspect the museum seal.';
 if(key==='take')return 'Take the Meridian Folio from Onda.';
 if(key==='hand')return 'Get through the pressure door with the Folio.';
 if(key==='shut'&&m.cedarVisit)return 'Take the service lift to the landing deck.';
 if(key==='cedarRestraint')return 'Latch the Folio and launch with Hasumi.';
 if(m.cedarVisit?.location==='deck')return 'Listen to Hasumi on the landing deck before launch.';
 if(p.folioCustody==='Rook')return 'Keep the Folio with you. Follow Onda’s directions at the pressure door.';
 return m.cedarVisit?.location==='corridor'?'Follow Onda down the receiving corridor.':'Stay with Onda in the governor’s gallery.';
}
function ondaTableBrief(){
 if(lastPortTab!=='arch')return 'Concourse → Speak to Onda in private at the chart table.';
 const m=p.mission,key=archLines('map')[m?.archLine??p.archBookmark??0];
 if(key==='pocket'){
  if(m?.ondaCopied)return 'Bearing copied. Return to the port and launch with Onda.';
  if(m?.ondaSheet)return 'Copy bearing to helm to keep the eastern channel in your notebook, or return to port.';
  return easternChannel()?'Read the chart to copy Onda’s bearing, or return to the port.':'Return to the port and launch with Onda.';
 }
 if(m)return 'Hear why Onda wants to leave Kade behind before you launch.';
 if(key==='offer')return 'Fly with Onda to recover the Folio, or finish business here and return to this table.';
 if(key==='returnChart'||key==='returnNames')return 'Meet Onda at the end of the bar. Ask who is still at the retreat.';
 if(['news','price','seat'].includes(key))return 'Ask how Onda plans to reach Takase at the Arch.';
 return 'Find out what Hasumi learned from '+(p.yardSlip==='copy'?'the anonymous berth code.':'the signed inspection slip.');
}
function ondaIntervalOrders(){
 if(!returningToOnda())return;
 const work=currentStoryWork();
 if(!work?.earned){
  const legacy=Number.isFinite(p.yardWorth)?Math.min(rankThresholds[15],p.yardWorth+18000):rankThresholds[15];
  const left=(work?.target??legacy)-pilotWorth();
  if(left>0&&(work?.target!=null||p.rank<16))return ['Earn '+num(left)+' cr more in net worth for rank 16.',
   'Onda’s scouts are tracing the Folio. Take a contract at Dispatch, trade or sell salvage.'];
 }
 const title=p.archDeferred?'Onda is holding your chart.':'Meet Onda at Brass Spire.';
 if(atOndaMeeting())return [title,ondaTableBrief()];
 return spireMeetingOrders(title,p.ondaCourse);
}
function spireMeetingOrders(title,course){
 if(p.port)return [title,course&&(!routeEnd||routeEnd==='Chugoku')?'Launch and follow the course to Brass Spire.':'Dispatch → Plot a course to Brass Spire.'];
 if(transit)return [title,transit.lane?'Ride the lane to the exit.':'Wait for the crossing to finish.'];
 if(flight?.sequence?.kind==='dock'&&flight.sequence.port?.name==='Kyoto Base')return [title,'Landing at Brass Spire.'];
 if(mode!=='flight'||warp||flight.sequence||flight.dockingWait||flight.gateQueued||flight.berthQueued||
    flight.autoMode==='formation'||routeEnd&&routeEnd!=='Chugoku')return [title,'Finish the current maneuver.'];
 const e=course&&(routeTarget()||invitedPort());
 const order=(hint,label,key,id)=>[title,hint,{label,action:'spirehelm:'+p.chapter+'/'+p.system+'/'+key+'/'+id}];
 if(!e||e.dead||e!==obj()){
  if(flight.auto||flight.localCourse)return [title,'Finish the current course.'];
  return order('Plot a course from here or use Dispatch at any port.','Plot Brass Spire','plot',0);
 }
 const port=e===invitedPort(),name=port?'Brass Spire':DisplayNames.text(e.name);
 if(flight.localCourse?.destination===e.id&&flight.localCourse.requestDock||flight.auto===e.id&&flight.autoMode==='dock')
  return [title,'Approaching '+name+' · '+displayDistance(dist(flight.pos,e.pos))];
 if(flight.localCourse||flight.auto&&flight.auto!==e.id)return [title,'Finish the current course.'];
 if(target()!==e)return order('Objective (N) · '+name,port?'Select Brass Spire':'Select crossing','KeyN',e.id);
 const best=canRouteToBerth(e)&&dist(flight.pos,e.pos)>3200;
 return order((best?'Best path':'Dock (F3)')+' · '+name,port?'Dock at Brass Spire':'Take crossing',best?'berth':'F3',e.id);
}
function spireHelm(key){
 const orders=ondaIntervalOrders()||kesselIntervalOrders();
 if(orders?.[2]?.action!=='spirehelm:'+key)return;
 const command=key.split('/')[2];
 if(command==='plot'){
  if(p.chapter===8)plotOndaReturn();else plotKesselMeeting();
 }else if(command==='berth')plotLocalCourse(obj(),true);
 else keyFlight(command,{});
}
function archLines(room){
 if(room==='map'&&p.archDeferred)return ['returnChart','returnNames','offer','ask','alone','reply','pocket'];
 if(room==='map')return ['sheet',p.yardSlip==='copy'?'rubbing':'original','news','price','seat','offer','ask','alone','reply','pocket'];
 if(room==='chamber'&&p.mission?.cedarVisit)return ['hall','father','cedarTag','cedarMark',p.cedarTagPhoto?'cedarPhotograph':'cedarLeaveTag','cedarDesk','glass','hiss','waking','aloneNow','chair','demand','trade','wound','order','still','host','take','stay','hand','gauge','end','shut','silence','cedarHatch','cedarRestraint'];
 if(room==='chamber')return ['hall','father','glass','hiss','waking','aloneNow','chair','demand','trade','wound','order','still','host','take','stay','hand','gauge','end','shut','silence'];
 return [...(p.mission?.archRecalled||[]),'table','tell','listen','choose',p.ondaAccount||'handle','names',...(p.cedarTagChoice?[p.cedarTagPhoto?'cedarPrint':'cedarDirections']:[]),'fury','debt','read','contact','lead'];
}
// The shorter, older visit omits the valve decision and the lift. Resolve
// from the saved cue so neither branch shifts the reveal of Hasumi.
const cedarGallery=[
 {art:'cedar-receiving-corridor',title:'The test mark',place:'Cedar Spire · receiving deck',
  cues:['hall','father','cedarDesk'],alt:'Onda stops by the heating valve. Rook looks past the empty desk toward the museum.'},
 {art:'cedar-valve-mark',title:'The test mark',place:'Cedar Spire · receiving deck',
  cues:['cedarTag','cedarMark','cedarPhotograph','cedarLeaveTag'],alt:'Three uneven holes pierce the white tag hanging from the brass valve.'},
 {art:'cedar-sealed-folio',title:'The museum seal',
  cues:['glass','hiss'],alt:'Silver drops glint below the sealed Folio case. Onda lifts his scarf over his mouth.'},
 {art:'arch-audience',
  cues:['waking','aloneNow','chair','demand','trade'],alt:'Rook wakes beside a glass of water. Onda faces Governor Takase across the closed Folio.'},
 {art:'cedar-wound',
  cues:['wound'],alt:'Takase grips Onda by the shoulder. Rook catches him as he buckles.'},
 {art:'cedar-intervention',
  cues:['order'],alt:'Hasumi aims at Takase from the gallery. Takase holds the Folio while Rook supports the wounded Onda.'},
 {art:'cedar-host',
  cues:['still','host'],alt:'Two points of blue light shine beneath the skin above Takase’s collar.'},
 {art:'arch-pressure-door',title:'The pressure door',
  cues:['take','stay','hand'],alt:'Onda stays at the pressure door as Rook takes the Folio.'},
 {art:'cedar-frost',title:'The pressure door',
  cues:['gauge','end','shut','silence'],alt:'The needle rests near zero. Through the frosted porthole, two figures lie still by the desk and the valve.'}
];
function cedarGalleryFrame(cue){return cedarGallery.find(frame=>frame.cues.includes(cue))}
const ondaBookKey=JSON.stringify(['station',['Chugoku','Kyoto Base']]);
function easternChannel(){
 const home=yardPort(),hole=archPortal();
 if(!chartedBrassSpire()||!home||!hole)return null;
 return [home.pos.slice(),hole.pos.slice()];
}
function channelReading(fixes){
 const [a,b]=fixes,v=V.sub(b,a),heading=(360+Math.round(Math.atan2(v[0],v[2])*180/Math.PI))%360;
 return String(heading).padStart(3,'0')+'° · '+(dist(a,b)/1000).toFixed(1)+' km';
}
// Native chart coordinates. The departure star and the open ring are
// printed on the survey. The grease pencil and reading belong to this save.
function easternChart(fixes,atTable=false){
 if(!Array.isArray(fixes)||fixes.length!==2||!fixes.every(waypointPositionValid))return '';
 const reading=channelReading(fixes),sheet=Art.url('art/arch-channel-sheet.webp');
 const route='M643 432 C755 410 877 432 923 437 S1052 456 1161 435';
 const face=(x,width)=>'<svg viewBox="'+x+' 0 '+width+' 887" preserveAspectRatio="none" aria-hidden="true">'+
  '<image href="'+sheet+'" width="1774" height="887"/>'+
  '<g fill="none" stroke="#772911" stroke-width="5" stroke-linecap="round">'+
  '<path d="M637 412c-26-17-55 9-40 32s62 9 45-24l-8-8"/>'+
  '<path stroke-dasharray="9 15" d="'+route+'"/>'+
  '<path d="M1145 428l16 7-12 12m10-24q24-25 41 4c15 30-42 46-47 12"/>'+
  '<path stroke-width="3" d="M733 438l1 18m84-16-2 18m89-10-2 19m83-11-1 17m84-19 1 15"/>'+
  '</g><g text-anchor="middle"><text x="565" y="555" transform="rotate(-4 565 555)">Brass Spire</text>'+
  '<text x="1241" y="385" transform="rotate(-5 1241 385)">Silent Arch</text>'+
  '<text x="903" y="358" transform="rotate(3 903 358)">'+reading+'</text></g></svg>';
 // Four equal leaves share their hinge lines. Keep one flat, unanimated
 // drawing for the notebook, including during flight and after a reload.
 const paper=atTable?'<div class="onda-folds">'+[0,1,2,3].map(i=>
  '<div class="onda-leaf" style="--leaf:'+i+'">'+face(i*443.5,443.5)+'</div>').join('')+'</div>':face(0,1774);
 return '<figure class="onda-sheet" data-view="course"><div class="onda-paper" role="img" aria-label="Brass Spire to Silent Arch, '+reading+'">'+paper+'</div>'+
  '<figcaption>Eastern channel <b>'+reading+'</b></figcaption></figure>';
}
function ondaChartRoom(){return p.archDeferred?'arch-bar-chart':'arch-supper-chart'}
function showOndaSheet(fixes){
 const copied=p.mission.ondaCopied;
 mode='station';page='station';lastPortTab='arch';ui.className='hearth-meeting onda-table'+(copied?' onda-filed':'');
 setStoryBackdrop(ondaChartRoom());
 const focus=(label,id)=>'<button type="button" class="smallBtn" data-action="arch:'+id+'" aria-pressed="'+(id==='course')+'">'+label+'</button>';
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Brass Spire Station</span><h1>The folded chart</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  easternChart(fixes,true)+'<section class="hearth-dialogue"><nav aria-label="Inspect the chart">'+focus('Tower','tower')+focus('Route','course')+focus('Passage','passage')+'</nav>'+
  '<span class="eyebrow">Elias Rook · '+(copied?'Bearing copied':'Flight notes')+'</span><p>'+
  (copied?'I filed the chart under Brass Spire. The compass will show Onda’s bearing. I’ll follow the contact marker to the passage.':'The circled star is our tower. The ring is the eastern passage. I can copy the bearing now or wait for Onda’s signal outside.')+
  '</p><div class="actions">'+(copied?'':button('Copy bearing to helm','arch:copy','act primary'))+button('Return to the port','arch:next',copied?'act primary':'act')+'</div></section>';
 ensurePadFocus();save();
}
function showArchRoom(){
 const room=archRoom();if(!room)return;
 const keys=archLines(room),i=p.mission?.archLine??p.archBookmark??0,key=keys[i],d=archRooms[room];
 if(room==='home'&&i<p.mission.archRecalled?.length){
  const count=p.mission.archRecalled.length;
  showApproachRecording('arch',{...d,art:'arch-recorder',title:'Receiving mast',
   alt:'The flight recorder rests beside Onda’s key and the chipped bowl.'},archTalk[key],i,count,0,
   i+1<count?button('Close the flight log','arch:closeLog','act'):'');
  showArchRecorder(key,i,count);return;
 }
 const act=(label,action,primary=false)=>button(label,'arch:'+action,primary?'act primary':'act');
 let buttons=act(i===keys.length-1?(room==='chamber'?'Escape to the landing deck':'Return to the port'):'Continue','next',true);
 if(key==='glass')buttons=act('Inspect the museum seal','next',true);
 if(key==='take')buttons=act('Take the Meridian Folio','next',true);
 if(key==='hand')buttons=act('Get through the pressure door','next',true);
 if(key==='read')buttons=act('Give the Folio to Kade','next',true);
 if(key==='offer')buttons=act('Fly with Onda','sign',true)+act('Finish business here','later');
 if(key==='pocket'&&p.mission&&easternChannel()){
  if(p.mission.ondaSheet){showOndaSheet(easternChannel());return}
  buttons=act('Read the chart','trace',true)+act('Return to the port','next');
 }
 if(key==='choose')buttons=act('Tell them about the door','handle',true)+act('Tell them what he asked','hearing');
 if(room==='home'&&key==='names'){
  const wire=silverRescueWire();
  if(wire&&p.mission.readSilverWire){
   showPortDialogue('arch',d,['Yae Morita',wire],act('Fold the reply into the chart','next',true),null,'Lift desk · Written reply from Yae Morita');
   ui.classList.add('story-illustration');return;
  }
  if(wire)buttons=act('Read the lift desk reply','wire',true)+act('File it with the chart','next');
 }
 if(room==='chamber'&&p.mission.cedarVisit){
  if(key==='cedarMark')buttons=act('Photograph the service tag','photograph',true)+act('Remember the valve’s location','remember');
  if(key==='cedarDesk')buttons=act('Open the museum door','galleryDoor',true);
  if(key==='shut')buttons=act('Take the service lift to the deck','backLift',true);
  if(key==='cedarRestraint')buttons=act('Latch the Folio and launch','release',true);
  if(p.mission.cedarVisit.location==='deck'){showCedarEscapeDeck(key,buttons);return}
 }
 if(room==='chamber'){
  const frame=cedarGalleryFrame(key);
  showPortDialogue('arch',{...d,...frame,unshaded:true,layout:'story-illustration cedar-gallery'+(frame.art==='arch-audience'?' arch-audience':'')},archTalk[key],buttons);
  if(frame.art==='cedar-valve-mark')showCedarTag(key);
  else if(frame.art==='cedar-frost')showCedarPressure(key);
  else if(key==='father')Art.cache('art/cedar-valve-bare.webp');
  else if(key==='hand')Art.cache('art/cedar-vent.webp');
  // Warm the next distinct painting, even on a mid-conversation reload.
  for(let j=i+1;j<keys.length;j++){
   const next=cedarGalleryFrame(keys[j]);
   if(next&&next!==frame){Art.cache('art/'+next.art+'.webp');break}
  }
  return;
 }
 if(room==='map'&&key==='offer')Art.cache('art/arch-channel-sheet.webp');
 let roomArt=room==='map'?{...d,art:ondaChartRoom()}:d;
 if(room==='home'){
  // Sumi gets to see exactly what the pilot kept. Directions alone
  // must never turn into a photograph after a reload or a return visit.
  if(key==='cedarPrint'&&p.cedarTagChoice==='photograph'&&p.cedarTagPhoto){
   const print=cedarGalleryFrame('cedarMark');
   roomArt={...d,art:print.art,alt:print.alt,title:'For Onda’s daughter'};
  }
  if(['fury','debt','read','contact','lead'].includes(key)){
   roomArt={...d,art:'arch-hasumi-table',alt:'Hasumi joins the table. The chair under the lamp stays empty.'};
  }else if(['names','cedarPrint','cedarDirections'].includes(key))Art.cache('art/arch-hasumi-table.webp');
 }
 showPortDialogue('arch',roomArt,archTalk[key],buttons);
 ui.classList.add('story-illustration');
}
function archRoomAction(action){
 const room=archRoom();if(!room||mode!=='station'||lastPortTab!=='arch')return;
 const m=p.mission,keys=archLines(room),i=m?.archLine??p.archBookmark??0,key=keys[i];
 if(room==='home'&&i<m.archRecalled?.length){
  if(action==='closeLog'||action==='previous'){
   m.archLine=action==='closeLog'?m.archRecalled.length:Math.max(0,i-1);
   AudioDeck.stopVoice();showArchRoom();return;
  }
  if(action==='play'||action==='hold'){operateArchRecorder(key,action);return}
 }
 if(room==='home'&&key==='names'){
  if(action==='wire'&&!m.readSilverWire&&silverRescueWire()){
   AudioDeck.stopVoice();m.readSilverWire=true;showArchRoom();return;
  }
  if(action==='next')delete m.readSilverWire;
 }
 if(room==='map'&&key==='pocket'&&m?.ondaSheet&&['tower','course','passage'].includes(action)){
  const sheet=ui.querySelector('.onda-sheet');
  if(sheet){
   sheet.dataset.view=action;
   for(const b of ui.querySelectorAll('nav [aria-pressed]'))b.setAttribute('aria-pressed',String(b.dataset.action==='arch:'+action));
  }
  return;
 }
 if(room==='map'&&key==='pocket'&&m&&['trace','copy'].includes(action)){
  const fixes=easternChannel();if(!fixes)return;
  if(action==='trace'){AudioDeck.stopVoice();m.ondaSheet=true}
  else{
   if(!m.ondaSheet||m.ondaCopied)return;
   recordObservation('station',[p.system,p.port],p.port,'Onda’s chart',{brassSpire:true});
   p.notebook[ondaBookKey].ondaChart=fixes;
   m.ondaCopied=true;log('Brass Spire · Copied Onda’s bearing to the helm. Eastern channel · '+channelReading(fixes));
  }
  showOndaSheet(fixes);return;
 }
 if(key==='offer'){
  if(action==='later'){if(p.brassSpireSurvey){if(!p.archDeferred)log('Brass Spire · Asked Onda to hold the chart while I finish my work.');p.archDeferred=true;p.archBookmark=0}else p.archBookmark=i;AudioDeck.stopVoice();stationPage('concourse');save()}
  if(action==='sign'&&!m)startMission('story',8,{signed:true});return;
 }
 if(room==='chamber'&&m.cedarVisit&&['cedarMark','cedarDesk','shut','cedarRestraint'].includes(key)){
  if(key==='cedarMark'){
   if(!['photograph','remember'].includes(action))return;
   p.cedarTagChoice=action;p.cedarTagPhoto=action==='photograph';
   log(p.cedarTagPhoto?'Cedar Spire · photographed the three punch marks on the heating valve.':'Cedar Spire · marked the receiving-deck valve on Sumi’s chart.');
  }else if(key==='cedarDesk'&&action==='galleryDoor'){m.cedarVisit.location='museum'}
  else if(key==='shut'&&action==='backLift'){m.cedarVisit.location='deck'}
  else if(key!=='cedarRestraint'||action!=='release')return;
 }else if(key==='choose'){if(!['handle','hearing'].includes(action))return;p.ondaAccount=action}
 else if(action!=='next')return;
 if(key==='take'){p.archFolio=true;p.folioCustody='Rook';log('The Meridian Folio · received from Lieutenant Onda.')}
 if(key==='read'){p.folioCustody='Kade';log('The Meridian Folio · Kade accepted custody for the scientists.')}
 if(i+1<keys.length){if(m)m.archLine=i+1;else p.archBookmark=i+1;showArchRoom();return}
 delete m.archLine;if(room==='map'){delete p.archDeferred;delete m.ondaSheet}AudioDeck.stopVoice();
 if(room==='chamber'){
  // A short landing can leave Onda's docking call in the old battle
  // queue. It must never be transmitted from behind the sealed door.
  m.expeditionCalls=[];delete m.archOnAir;
  p.archFolio=true;p.folioCustody='Rook';p.ondaFell=true;p.reliefLeadLost=!!m.archLost?.includes('relief0');log('Cedar Spire · Onda held the pressure door. The Meridian Folio is aboard.')}
 if(room==='home'){p.rank=Math.max(17,p.rank||1);openKesselInvitation();log('Brass Spire · '+archTalk[p.ondaAccount][1])}
 progressStage();if(room==='chamber')launch();else stationPage('concourse');save();
}

function folioLog(){
 if(!p.archFolio)return '';
 const entry=p.notebook?.[ondaBookKey];
 const held=p.folioCustody==='Kade'?'Kade holds the Folio for the scientists.':'The Folio is in Rook’s custody.';
 return '<section class="section"><h2>The Meridian Folio</h2><p>Recovered from the governor’s gallery at Cedar Spire. '+held+'</p>'+
  (p.ondaAccount?'<p>Rook’s account for the night shift · '+esc(archTalk[p.ondaAccount]?.[1]||'')+'</p>':'')+folioStudyLog()+
  (silverRollRows(entry).length?button(entry.silverWire?'Read Yae’s lift desk reply':'Check the Silver Spire roll','silverroll','smallBtn'):'')+'</section>';
}
const archBoreZ=95,archBoreRadius=78,archStoneScale=190,archStoneMid=-380;
const archShape={x:1.21,z:.87,leanX:.23,leanZ:-.12};
function archStonePoint(a,y,r){
 return [archShape.x*r*Math.cos(a)+archShape.leanX*(y+158),y,archShape.z*r*Math.sin(a)+archShape.leanZ*(y+158)];
}
const archFeeds=[[-235,-95,88],[238,-92,-52],[-178,-98,-160],[166,-94,184]];
const archFeedNames=['West terrace','East parapet','North garden','South lift'];
function archPort(){return laneRoutePort("Takase's Arch")}
function archPortal(){return expeditionPortal('hole',p.system==='Chugoku'?'Tohoku':'Chugoku')}
function archSector(){
 if(!['Tohoku','Chugoku'].includes(p.system))return;
 const hole=archPortal();if(hole&&!chartedBrassSpire()&&!surveyedSilentArch())hole.pos=(p.system==='Chugoku'?[18900,-220,-16700]:[-28500,260,-23800]).slice();
 if(p.system!=='Tohoku')return;
 if(surveyedSilentArch())placeSilentArch();
 const port=archPort(),relief=laneRoutePort('Ryuku Base');
 if(relief)relief.pos=archSites().refuge.slice();
 if(port){
  port.pos=archSites().gallery.slice();port.r=46;port.scale=115;port.yaw=port.pitch=port.roll=0;
  if(surveyedSilentArch()&&p.retreatSurvey){
   Object.assign(port,{cedarRetreat:true,r:85,yaw:-71*Math.PI/180,roll:2*Math.PI/180});populateCedarGallery(port);return;
  }
  const seed=seeded('Cedar Spire escarpment');
  for(let i=0;i<35;i++){
   const angle=i*2.39996,r=i<19?285+85*seed():150+140*seed(),size=13+seed()**2*50;
   const local=archStonePoint(angle,-165-size*.34,r);local[2]+=archBoreZ;
   if(archFeeds.some(v=>dist(v,local)<size+85)||Math.hypot(local[0],local[2]-archBoreZ)<archBoreRadius+size+12)continue;
   const pos=V.add(port.pos,local);if(world.some(o=>['station','planet','rock'].includes(o.kind)&&dist(o.pos,pos)<o.r+size+3))continue;
   add('rock','Gallery basalt '+(i+1),pos,{model:i%12,r:size,scale:size,yaw:angle,spin:0,ore:1});
  }
 }
}
function archActors(prefix){return expeditionShips().filter(e=>e.expeditionRole.startsWith(prefix))}
function archActor(role,name,model,pos,hull,options={}){
 if(p.mission.archLost?.includes(role))return;
 const enemy=!!options.foe;
 return expeditionActor(role,name,model,pos,hull,enemy,{faction:enemy?'Kusari Naval Forces':'Blood Dragons',health:p.mission.expeditionHull?.[role]??hull,...options});
}
function archWing(prefix,count,center,enemy){
 for(let i=0;i<count;i++){
  const directorate=prefix==='hunters'&&i%2===1;
  const name=({advance:'Jade advance patrol',guard:'Gallery fighter',hunters:directorate?'Directorate interceptor':'Jade pursuit',relief:'Silver Spire wing',first:'Serpent flight',rescue:'Kade’s wing'})[prefix];
  const pos=V.add(center,[(i%3-1)*125,50+i%2*88,(enemy?-1:1)*(100+i*74)]);
  archActor(prefix+i,prefix==='relief'&&i===0?'Aki Noda · Silver lead':name+' '+(i+1),directorate?15:prefix==='relief'?44:enemy?12:11,pos,enemy?195:310,{foe:enemy,...(prefix==='relief'?{hullIndex:U.ships.findIndex(h=>h.model===44)}:{}),gunIndex:enemy?7:6,passSlot:i,faction:directorate?'Rheinland Military':enemy?'Kusari Naval Forces':'Blood Dragons'});
 }
}
function archStart(){
 const s=expeditionState();if(s.origin)return s.origin;
 const anchor=s.leg==='archDeparture'?yardPort():s.leg==='archEscape'?archPort():archPortal();
 return s.origin=V.add(anchor.pos,[65,80,-190]);
}
function buildArchFlight(){
 const s=expeditionState(),phase=s.phase,leg=s.leg,origin=archStart(),center=s.checkpoint||origin;
 if(s.cedarEscort){buildCedarEscort(s);return cedarEscortObjective(s)}
 if(leg==='archDeparture'||leg==='archAttack'){
  archActor('onda','Lieutenant Onda',12,s.archDeparture?[-1549,719,726]:s.silverFlight?[-58729,0,17086]:V.add(center,[75,25,95]),740,leg==='archAttack'&&p.mission.archCrossingShield!=null?{shield:p.mission.archCrossingShield}:{});
 }else archActor('hasumi','Lord Hasumi',12,V.add(center,[-75,40,85]),820);
 if(leg==='archAttack'){
  if(s.silverFlight)buildSilverFlights(s);else archWing('first',3,origin,false);
  if(!s.silverFlight&&!['start','refuge'].includes(phase))archWing('relief',4,archSites().refuge,false);
  if(phase==='patrol'){
   const ambush=s.silverFlight?.ambushAt;
   archWing('advance',ambush?7:8,ambush||archSites().patrol,true);
  }
  if(s.silverFlight?.battle&&archPort().cedarRetreat)buildRetreatDefenders(s);
  else if(['siege','berth'].includes(phase)){
   const pos=archPort().pos;
   for(let i=0;i<4;i++)archActor('feed'+i,archFeedNames[i]+' shield generator',35,V.add(pos,archFeeds[i]),380,
    {foe:true,archFeed:i,structure:true,r:16,scale:10,shield:35});
   if(!p.mission.archLegacyBerth){
    archActor('cruiser','JFS Morning Bell',36,V.add(pos,[385,140,-172]),6400,{foe:true,capital:true,blockadeFoe:true,archCruiser:true,r:75,scale:68,yaw:.87,gunIndex:reliefGunIndex(true)});
    for(let i=0;i<2;i++)archActor('gunboat'+i,'Jade gunboat '+(i?'Crown Finch':'Midwatch'),35,V.add(pos,[i?-385:340,70,i?-170:320]),530,
     {foe:true,capital:true,gunboat:true,archGunboat:true,blockadeFoe:true,scale:10,r:25,gunIndex:reliefGunIndex(true)});
    archWing('guard',9,V.add(pos,[0,125,-300]),true);
   }
  }
 }else if(leg==='archEscape'){
  if(['contact','rescue'].includes(phase))archWing('hunters',8,archSites().breakout,true);
  if(['rescue','open'].includes(phase)){archActor('kade','Nami Kade',6,V.add(center,[160,55,-120]),720);archWing('rescue',3,center,false)}
 }else if(leg==='archReturn'){archActor('kade','Nami Kade',6,V.add(origin,[110,60,130]),720);archWing('rescue',3,origin,false)}
 return archObjective();
}
function galleryFeedHidden(port,feed){
 if(!port?.cedarRetreat||!feed?.cedarGenerator)return false;
 const delta=V.sub(cedarFeedSight(feed),flight.pos),distance=V.len(delta);
 if(distance<1e-6)return false;
 const ray=V.mul(delta,1/distance);
 // Once the shield drops the first solid face is well inside its radius.
 const limit=weaponRayContact(flight.pos,ray,feed,distance)?.distance??distance;
 return limit>0&&!!berthSurface(port,flight.pos,ray,limit);
}
function galleryFeedTarget(port){
 const feeds=archActors('feed').sort((a,b)=>dist(flight.pos,a.pos)-dist(flight.pos,b.pos));
 return feeds.find(feed=>!galleryFeedHidden(port,feed))||feeds[0];
}
function archObjective(){
 const s=expeditionState(),phase=s.phase,leg=s.leg;
 if(s.cedarEscort)return cedarEscortObjective(s);
 if(s.archDeparture)return archDepartureObjective(s);
 if(s.silverFlight&&phase==='refuge')return laneRoutePort('Ryuku Base');
 if(s.silverFlight&&phase==='approach')return archPort();
 if(phase==='open')return archPortal();
 if(leg==='archDeparture')return expeditionShip('onda');
 if(leg==='archAttack'){
  if(phase==='start')return expeditionShip('onda');
  if(phase==='refuge')return expeditionMark('Silver Spire relief flight',V.add(archSites().refuge,[160,95,250]));
  if(phase==='approach')return expeditionMark('Outer patrol line',archSites().patrol);
  if(phase==='patrol')return s.silverFlight?.battle?.warning?expeditionShip('onda'):archActors('advance')[0]||expeditionShip('onda');
  if(phase==='ridge'&&s.silverFlight?.battle)return expeditionShip('onda')||archPort();
  if(phase==='ridge')return expeditionMark('Cedar Spire approach',V.add(archSites().gallery,[-900,220,-1040]));
  if(phase==='siege'&&s.boreLeg!=null)return archRouteFix(s.boreLeg);
  if(phase==='siege')return galleryFeedTarget(archPort())||archPort();
  return archPort();
 }
 if(leg==='archEscape')return phase==='start'?expeditionMark('Far side rendezvous',archSites().breakout):archActors('hunters')[0]||expeditionShip('hasumi');
 return phase==='start'?expeditionMark('Brass Spire receiving mast',V.add(yardPort().pos,[400,100,-650])):yardPort();
}
function archBerth(){
 const s=expeditionState();return s.phase==='berth'&&(s.leg==='archAttack'?archPort():s.leg==='archReturn'?yardPort():null);
}
function archPhase(phase,...calls){
 const s=expeditionState();s.checkpoint=flight.pos.slice();expeditionPhase(phase);queueExpedition(...calls);save();
}
const boreFixes=[
 ['Lower approach light',[-700,-735,-335]],['Service bore entrance',[0,-685,archBoreZ]],['Upper shaft light',[0,-105,archBoreZ]]
];
function archRouteFix(i){const [name,offset]=boreFixes[i],port=archPort();const fix=expeditionMark(name,port.cedarRetreat?cedarLocalPoint(port,offset):V.add(port.pos,offset));fix.archRoute=true;return fix}
function clearArchRouteFix(){
 if(getE(flight.auto)?.archRoute)flight.auto=null;
 world=world.filter(e=>!e.archRoute);
}
function steerArchApproach(){
 if(mode!=='flight'||expeditionLeg()!=='archAttack'||expeditionState().phase!=='siege')return;
 const s=expeditionState();if(s.boreLeg==null){s.boreLeg=0;const e=archRouteFix(0);maneuver('goto',e);focusId=objectiveId=e.id}
 else{delete s.boreLeg;manualFlight();clearArchRouteFix();selectExpedition()}
 save();updateHUD();
}
function restoreArchRoute(){
 const s=p.mission?.expeditionState;if(s?.leg==='archAttack'&&s.phase==='siege'&&s.boreLeg!=null&&p.system==='Tohoku'&&s.boreDriving){
  const fix=archRouteFix(s.boreLeg);maneuver('goto',fix);focusId=objectiveId=fix.id;
 }
}
function archOrders(){
 const s=expeditionState(),phase=s.phase;
 if(s.cedarEscort)return cedarEscortOrders(s);
 if(s.archDeparture)return archDepartureOrders(s);
 if(s.silverFlight){
  const b=s.silverFlight.battle,onda=expeditionShip('onda');
  if(phase==='start')return ['Listen to Onda at the passage exit.','Wait for the bearing to the Silver Spire ore lift.'];
  if(phase==='refuge'){
   if(s.silverFlight.inside)return ['Listen to the Silver Spire lift desk.','Wait for the relief pilots to mark the retreat.'];
   return ['Approach Silver Spire outpost. Objective (N) → Go To (F2).',(dist(flight.pos,laneRoutePort('Ryuku Base').pos)/1000).toFixed(1)+' km · within 1.5 km of the ore lift'];
  }
  if(phase==='approach')return ['Fly to the governor’s retreat. Objective (N) → Go To (F2).',(dist(flight.pos,archSites().gallery)/1000).toFixed(1)+' km · Cedar Spire'];
  if(b&&phase==='patrol'&&onda){
   const gap=displayDistance(dist(flight.pos,onda.pos))+' to Onda',left=archActors('advance').length;
   if(b.warning)return ['Return to Onda’s flight. Objective (N) → Formation (F4).',gap+' · close to 2.5 km'];
   return ['Protect the wing. Stay within 3 km of Onda.',left+(left===1?' fighter':' fighters')+' remaining · '+gap];
  }
  if(b&&phase==='ridge')return ['Follow Onda to Cedar Spire.','Stay in formation to the shield line · N → F4'];
  if(phase==='berth')return ['Dock at the landing gallery while the wing covers you.','Objective (N) → Dock (F3)'];
 }
 const orders={
  archDeparture:{start:'Rendezvous with Onda outside Brass Spire.',open:'Fly to the Silent Arch jump hole with Onda.'},
  archAttack:{start:'Join the Serpent fighters at the hole.',refuge:'Meet the relief flight outside Silver Spire.',approach:'Fly ahead to the outer patrol line.',patrol:'Break the advance patrol.',ridge:'Fly to the governor’s retreat.',siege:'Destroy the four shield feeds protecting the landing gallery.',berth:'Dock with the gallery while the wing covers you.'},
  archEscape:{start:'Rendezvous with Hasumi beyond the planet shadow.',contact:'Hold the escape route against the mixed patrol.',rescue:'Clear the pursuit with Kade’s relief wing.',open:'Take the passage home with the Folio.'},
  archReturn:{start:'Return to Brass Spire and hear Hasumi out.',berth:'Dock at Brass Spire with Kade.'}};
 if(s.boreLeg!=null)return ['Fly the lower service bore.',archRouteFix(s.boreLeg).name+' · return to the generators above the shaft'];
 let hint='Stay on the wing frequency.';
 if(phase==='patrol'||['contact','rescue'].includes(phase))hint=expeditionHostiles().length+' interceptors remaining';
 if(phase==='siege'){
  const n=archActors('feed').length;
  const title=n===4?orders[s.leg][phase]:n===1?'Destroy the last shield generator.':'Destroy the remaining shield generators.';
  if(galleryFeedHidden(archPort(),obj())){
   const feed=galleryFeedTarget(archPort());
   if(feed!==obj())return [title,'Rock blocks the marker. Press N to select an exposed generator.'];
   const climbing=flight.auto===feed.id&&flight.autoMode==='goto';
   return [title,climbing?'Climbing above the rim. Wait for a clear shot.':'Rock blocks the marker. Select the generator with N, then use F2 to climb above the rim.'];
  }
  return [title,n+(n===1?' live generator':' live generators')+' · keep moving above the rim or plot the lower service bore'];
 }
 if(phase==='berth')hint='Select the berth and request docking clearance.';
 return [orders[s.leg][phase],hint];
}
function updateArchFlight(dt){
 const s=expeditionState();s.age+=dt;const phase=s.phase,leg=s.leg;
 // Escort saves use their own ordered radio log, including on reload.
 if(s.cedarEscort){updateCedarEscort(s);return}
 speakExpedition();
 if(s.archDeparture){updateArchDeparture(s);return}
 if(s.silverFlight){updateSilverApproach(s,dt);if(['start','refuge'].includes(phase))return}
 const near=(pos,r)=>dist(flight.pos,pos)<r;
 if(leg==='archDeparture'){
  if(phase==='start'){queueExpedition('lift','pass','pocketReply');if(yardNear(expeditionShip('onda'),720))archPhase('open','hole')}
 }else if(leg==='archAttack'){
  if(phase==='start'){queueExpedition('flight');if(s.age>5&&yardNear(expeditionShip('onda'),900))archPhase('refuge')}
  if(phase==='refuge'&&near(archSites().refuge,750))archPhase('approach','refuge','second','crumbs','scheme');
  if(phase==='approach'&&(s.silverFlight?near(archSites().gallery,14750):near(archSites().patrol,790))){
   if(s.silverFlight){
    const forward=flight.direction[2],lateral=flight.direction[0],angle=75*Math.PI/180;
    s.silverFlight.ambushAt=V.add(flight.pos,V.mul(V.add(V.mul(forward,Math.cos(angle)),V.mul(lateral,Math.sin(angle))),2500));
    if(s.silverFlight.battle){
     const b=s.silverFlight.battle,site=archSites().gallery;
     b.hold=V.add(site,V.mul(V.unit(V.sub(flight.pos,site)),Math.max(14200,dist(flight.pos,site))));
     manualFlight();flight.cruise=false;flight.throttle=0;queueFlightOrders(s.silverFlight,'screen','silverFight');archPhase('patrol');
    }else archPhase('patrol','screen','silverFight');
   }else archPhase('patrol','screen','fight');
  }
  if(s.silverFlight?.battle&&updateSilverBattle(s,dt))return;
  if(!s.silverFlight?.battle&&phase==='patrol'&&!archActors('advance').length)archPhase('ridge','resume');
  if(!s.silverFlight?.battle&&phase==='ridge'&&yardNear(archObjective(),950))archPhase('siege','face','feeds',...(p.mission.archLost?.includes('relief0')?[]:['flank']));
  if(phase==='siege'){
   if(s.boreLeg!=null&&yardNear(archRouteFix(s.boreLeg),28)){
    clearArchRouteFix();
    if(s.boreLeg===2){delete s.boreLeg;flight.throttle=0}
    else{s.boreLeg++;maneuver('goto',archRouteFix(s.boreLeg))}
    selectExpedition();save();
   }
   const remaining=archActors('feed').length,local=archPort().cedarRetreat?cedarPilotLocal(archPort()):V.sub(flight.pos,archSites().gallery),arc=archDischarge(simTime);
   if(arc&&segmentGap(arc[0],arc[1],flight.pos)<12&&simTime-(s.lastArc??-8)>1.5){s.lastArc=simTime;takeHit(32,'pulse');notify('Service shaft · electrical discharge')}
   if(local[1]<-180&&Math.hypot(local[0],local[2]-95)<80){p.mission.archBore=true;queueExpedition('bore')}
   else if(local[1]>-65&&Math.hypot(local[0],local[2])<450&&!p.mission.archBore)queueExpedition('outside');
   if(s.silverFlight?.battle&&archPort().cedarRetreat&&remaining<4)queueFlightOrders(s.silverFlight,'retreatFirstFeed');
   if(remaining===1)queueExpedition('last');
   if(!remaining){clearArchRouteFix();delete s.boreLeg;p.mission.galleryOpen=true;archPhase('berth','dock')}
  }
 }else if(leg==='archEscape'){
  if(phase==='start'){queueExpedition('slipAway');if(near(archSites().breakout,700))archPhase('contact','chase')}
  if(phase==='contact'&&(s.age>19||archActors('hunters').length<=4))archPhase('rescue','kade');
  if(phase==='rescue'&&!archActors('hunters').length)archPhase('open','where','later','road','hosts','ranks');
 }else if(leg==='archReturn'){
  if(phase==='start'){queueExpedition('before','expedition','isar','witness','doubt','answer');if(yardNear(yardPort(),2600))archPhase('berth','clearance','received','back')}
 }
}
function moveArchShip(e,dt){
 const role=e.expeditionRole;
 const s=expeditionState();if(s.cedarEscort)return moveCedarEscort(e,s,dt);if(s.silverFlight&&moveSilverShip(e,s,dt))return true;
 if(e.archFeed!==undefined)return true;
 if(e.archCruiser||e.archGunboat){
  if(e.archGunboat){
   const a=expeditionState().age*.041+(role==='gunboat1'?Math.PI:0);
   steerPatrol(e,V.add(archSites().gallery,[385*Math.cos(a),85,340*Math.sin(a)]),48,dt);
  }
  const victim=archActors('relief').sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
  updateDefenseBattery(e,!victim||dist(flight.pos,e.pos)<dist(victim.pos,e.pos)?flight:victim,dt);return true;
 }
 if(e.expeditionFoe||expeditionVictim(e))return false;
 const index=e.passSlot??0;
 const offset=role==='onda'?[75,30,95]:role==='hasumi'?[-76,35,-90]:role==='kade'?[80,32,-65]:
  [(index%2?1:-1)*(105+35*index),40+index*12,(role.startsWith('relief')?1:-1)*(130+index*48)];
 followWingSlot(e,dt,offset);return true;
}
function archVictim(e){
 const advance=e.expeditionRole.startsWith('advance')&&p.mission?.expeditionState?.silverFlight?.battle;
 if(advance){
  const order=archActors('advance').sort((a,b)=>a.passSlot%3-b.passSlot%3||a.passSlot-b.passSlot);
  if(order.indexOf(e)<3)return null;
 }else if(e.cedarDefense)return cedarFleetVictim(e);
 else if(e.expeditionFoe&&(e.archFeed!==undefined||e.archCruiser||e.silverPatrol!=null&&!silverContactHostile(e)||(e.passSlot||0)%3===0))return null;
 // Formation and steering both ask this question during each physics
 // step. Keep world order on ties without allocating and sorting a fresh
 // fleet for each pilot. Distant actors need no disposition lookup.
 const ally=advance||e.expeditionFoe;
 let closest,best=advance?Infinity:ally?950*950:800*800;
 for(const q of world){
  if(!q.expeditionRole||q.dead||!!q.expeditionFoe===!!ally)continue;
  const x=q.pos[0]-e.pos[0],y=q.pos[1]-e.pos[1],z=q.pos[2]-e.pos[2],d=x*x+y*y+z*z;
  if(d>=best)continue;
  if(!ally&&(q.archFeed!==undefined||q.archCruiser||q.cedarDefense&&!isHostile(q)||q.silverPatrol!=null&&!silverContactHostile(q)))continue;
  closest=q;best=d;
 }
 return closest;
}
function archCasualty(e){
 const m=p.mission,s=expeditionState(),role=e.expeditionRole;
 if(s.archLaunchCheckpoint&&role==='onda'){retryExpeditionFlight('archLaunchCheckpoint');notify('Onda’s flight lost · Brass Spire launch restored');return true}
 if(!['onda','kade','hasumi'].includes(role)){
  if(s.silverFlight?.battle&&!e.expeditionFoe)s.silverFlight.battle.losses++;
  if(role==='relief0'){m.expeditionCalls=(m.expeditionCalls||[]).filter(k=>archTalk[k]?.[0]!=='Aki Noda');queueExpedition('missing')}
  (m.archLost??=[]).push(role);s.lost.push(role);delete s.ships[role];
  if(s.silverFlight?.battle&&!e.expeditionFoe)copySilverRoll(s);
  selectExpedition();save();return true;
 }
 const anchor=s.checkpoint||archStart();world=world.filter(q=>!q.expeditionRole);bolts=[];s.ships={};s.age=0;delete s.transit;transit=null;
 flight.pos=V.add(anchor,[-55,65,-80]);flight.vel=[0,0,0];flight.cruise=false;flight.auto=null;flight.charge=0;
 if(m.expeditionHull)delete m.expeditionHull[role];
 buildArchFlight();for(const [i,ally] of expeditionShips().filter(q=>!q.expeditionFoe).entries())ally.pos=V.add(flight.pos,[i*48-80,40,-80]);
 selectExpedition();notify(e.name+' lost · flight regrouped at the last fix');save();return true;
}

// Profiles share the governor's gallery as origin. The five rings shape both the rock mesh and its flight surface.
const archRockRings=[[-610,226],[-535,338],[-379,456],[-232,421],[-158,344]];
function archSurfaceHit(origin,axis,port){
 const q=V.sub(origin,port.pos),z=q[2]-archBoreZ,rad2=q[0]*q[0]+z*z;
 const sphere=raySphere(origin,axis,port.pos,port.r);
 if(raySphere(origin,axis,V.add(port.pos,[-36,-365,archBoreZ]),680)===null)return sphere;
 const X=(q[0]-archShape.leanX*(q[1]+158))/archShape.x,Z=(z-archShape.leanZ*(q[1]+158))/archShape.z;
 const dx=(axis[0]-archShape.leanX*axis[1])/archShape.x,dz=(axis[2]-archShape.leanZ*axis[1])/archShape.z;
 let best=sphere??Infinity;
 function side(radius,slope,y0,y1,x,z,vx,vz){
  const horizontal=vx*vx+vz*vz,along=x*vx+z*vz;
  const r=radius+slope*(q[1]-y0),dy=slope*axis[1],a=horizontal-dy*dy,b=along-r*dy,c=x*x+z*z-r*r;
  const disc=b*b-a*c;if(disc<0)return;
  const t0=Math.abs(a)>1e-10?(-b-Math.sqrt(disc))/a:Math.abs(b)>1e-10?-c/(2*b):-1;
  const t1=Math.abs(a)>1e-10?(-b+Math.sqrt(disc))/a:-1;
  for(const t of [t0,t1]){const y=q[1]+t*axis[1];if(t>=0&&t<best&&y>=y0&&y<=y1)best=t}
 }
 for(let i=1;i<archRockRings.length;i++){
  const [a,r]=archRockRings[i-1],[b,end]=archRockRings[i],slope=(end-r)/(b-a);
  if(q[1]>=a&&q[1]<=b&&rad2>=archBoreRadius**2&&X*X+Z*Z<=(r+(q[1]-a)*slope)**2)return 0;
  side(r,slope,a,b,X,Z,dx,dz);
 }
 side(archBoreRadius,0,archRockRings[0][0],archRockRings.at(-1)[0],q[0],z,axis[0],axis[2]);
 if(Math.abs(axis[1])>1e-9)for(const [y,r] of [archRockRings[0],archRockRings.at(-1)]){
  const t=(y-q[1])/axis[1],radius=Math.hypot(q[0]+t*axis[0],z+t*axis[2]);if(t>=0&&t<best&&radius>=archBoreRadius&&Math.hypot(X+t*dx,Z+t*dz)<=r)best=t;
 }
 return Number.isFinite(best)?best:null;
}
function collideArchRock(port){
 const pos=V.sub(flight.pos,port.pos),y=pos[1],z=pos[2]-archBoreZ,r=Math.hypot(pos[0],z),pad=4;
 if(y<archRockRings[0][0]-pad||y>archRockRings.at(-1)[0]+pad||r<archBoreRadius-pad)return;
 const i=archRockRings.findIndex(([level],index)=>index>0&&level>=y),lo=archRockRings[i<0?3:i-1],hi=archRockRings[i<0?4:i];
 const slope=(hi[1]-lo[1])/(hi[0]-lo[0]),outer=lo[1]+clamp(y-lo[0],0,hi[0]-lo[0])*slope;
 const X=(pos[0]-archShape.leanX*(y+158))/archShape.x,Z=(z-archShape.leanZ*(y+158))/archShape.z,outerDistance=Math.hypot(X,Z);
 if(outerDistance>outer+pad)return;
 const horizontal=[pos[0]/(r||1),0,z/(r||1)];
 const faces=[[r-archBoreRadius+pad,V.mul(horizontal,-1)],[(outer-outerDistance)/Math.hypot(1,slope)+pad,V.unit([X/(outerDistance||1)/archShape.x,-slope,Z/(outerDistance||1)/archShape.z])],
  [y-archRockRings[0][0]+pad,[0,-1,0]],[archRockRings.at(-1)[0]-y+pad,[0,1,0]]];
 const [penetration,normal]=faces.sort((a,b)=>a[0]-b[0])[0];flight.pos=V.add(flight.pos,V.mul(normal,penetration+.1));
 const impact=V.dot(flight.vel,normal);if(impact>=0)return;flight.vel=V.sub(flight.vel,V.mul(normal,impact*1.3));
 if(impact<-35&&simTime-flight.lastHit>1.4)takeHit(Math.min(20,-impact*.07));
}
function archDischarge(time){
 const beat=time%5.6;if(beat>1.35)return null;
 const a=Math.floor(time/5.6)*2.39996,offset=[Math.cos(a)*76,0,Math.sin(a)*76],local=[0,-365,archBoreZ],port=archPort();
 if(port?.cedarRetreat)return [cedarLocalPoint(port,V.add(local,offset)),cedarLocalPoint(port,V.sub(local,offset))];
 const center=V.add(archSites().gallery,local);
 return [V.add(center,offset),V.sub(center,offset)];
}
function drawArchFortress(port,r,b,t){
 r.mesh('arch',Landmarks.arch,V.add(port.pos,[0,-157,0]),port.scale,b);
 r.mesh('arch-foundation',()=>Landmarks.archFoundation(archRockRings,archBoreRadius),V.add(port.pos,[0,archStoneMid,archBoreZ]),archStoneScale,b,3);
 for(const offset of archFeeds){
  const pos=V.add(port.pos,offset);
  r.mesh('arch-feed-plinth',Landmarks.archFeedPlinth,V.add(pos,[0,-4,0]),18,b);
 }
 const active=step()?.arch&&expeditionLeg()==='archAttack'&&!p.mission.galleryOpen;
 if(!active)return;
 const arc=archDischarge(simTime);
 if(arc){const mid=V.add(V.mix(arc[0],arc[1],.5),[0,4*Math.sin(t*30),4*Math.cos(t*25)]);r.beam(arc[0],mid,'#8c98ff',1.3);r.beam(mid,arc[1],'#b4dfff',1.6)}
 for(let i=0;i<4;i++){
  if(expeditionState().lost.includes('feed'+i))continue;
  const src=V.add(V.add(port.pos,archFeeds[i]),[0,18,0]),rim=V.add(port.pos,[i%2?34:-34,0,i<2?29:-29]);
  r.beam(src,rim,'#669c9e',1.45);r.glow(rim,'#a4ffe8',4);
 }
 const fieldPoint=(angle,height)=>V.add(port.pos,[64*Math.cos(height)*Math.cos(angle),8+45*Math.sin(height),64*Math.cos(height)*Math.sin(angle)]);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
  for(let band=0;band<5;band++){
   const h=band*.30,w=band===0?1.45:.73;
   r.beam(fieldPoint(a,h),fieldPoint(b,h),band%2?'#55a7b0':'#76dfcf',w);
   if(i%3===0)r.beam(fieldPoint(a,h),fieldPoint(a,h+.30),'#628eaf',.58);
  }
  const sweep=(simTime*.48)%1.5;r.beam(fieldPoint(a,sweep),fieldPoint(b,sweep),'#a1f5e1',1.15);
 }
}

function archCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.leg==='archAttack'&&s.phase==='siege'&&s.age<8&&!s.manualCamera&&p.system==='Tohoku');
}
function archCamera(chase){
 const age=expeditionState().age,port=archPort(),at=local=>port.cedarRetreat?cedarLocalPoint(port,local):V.add(port.pos,local);
 const eye=at([-560+age*11,230,740-age*19]),aim=at([65,-135,0]);
 const mix=smoothStep(clamp(age/1.5,0,1))*smoothStep(clamp((8-age)/1.5,0,1));
 return blendCamera(chase,lookAt(eye,aim,.95),mix);
}
