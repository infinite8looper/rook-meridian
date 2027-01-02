'use strict';

const wagerTalk={
 summons:['Kade','Elias, Mara found a name in the old flight books. Denny Hollis used to fly Quill into the mines. He lives on the Wager in Greenwater. Take your own ship. I owe Mara a hand with the prints.'],
 bar:['Elias Rook','Evening. Which of these gentlemen is Denny Hollis? I was told he flew Professor Quill out to the mines.'],
 tender:['Bartender','Nobody out here uses a passenger’s name that loud. See the man with the broken watch? Take your drink up to the glass. He likes to see who’s listening.'],
 watch:['Denny Hollis','That look usually means somebody wants the time. The hands stopped on the back turn fourteen years ago. Still the best lap I ever flew.'],
 passenger:['Elias Rook','I’m looking for one of your old passengers. Rowan Quill. Doctor Senet is waiting for him on Greyhaven.'],
 door:['Denny Hollis','Had a pair through that door yesterday who wanted Rowan too. Very civil. Even bought a round. Their ship outside had six gun ports. What did you bring me?'],
 money:['Elias Rook','I can pay for an introduction. What did he pay you for the run?'],
 fare:['Denny Hollis','Four boxes of pears. Couldn’t get anything green out here that year. Bought one of my mechanics another week with his teeth. Put your money away.'],
 clock:['Elias Rook','That watch has a second hand painted on the glass. Who were you racing the day it broke?'],
 partner:['Denny Hollis','My sister Mae. She came through the last gate upside down and took the flag off my nose. When we lost her I had that hand painted where she crossed.'],
 offer:['Denny Hollis','One circuit. Beat me past the last lamp and I’ll tell you where he is. Say it here, in front of these people. I won’t be giving his berth out on an open channel.'],
 sign:['Elias Rook','You have a race. When I bring the ship back, you meet me on the landing deck and tell me where to go.'],
 announce:['Bartender','Another glass on the board for Elias Rook. He’s flying against Hollis. Anyone at the forward windows, leave room for the mechanics.'],
 wait:['Denny Hollis','All right. I keep the watch here until you want to take the start.'],
 decline:['Elias Rook','Leave my name off the board. If I put my ship in that field, I want to know I can bring her out again.'],
 returnTender:['Bartender','Denny kept your glass. There, under the clock. I nearly put it through the wash twice.'],
 returnRook:['Elias Rook','You kept that other place on the grid for me?'],
 returnHollis:['Denny Hollis','I told the starters to leave it open. Same bargain, Rook. You cross the line ahead of me and we talk about Rowan.'],
 outbound:['Lane control','Wager flight deck to the gallery. Hollis and Rook are clear of the ship. The starting line is out past the spoil bank.'],
 window:['Bartender','Mind the glass, please. I still have to serve through that hatch.'],
 wrench:['Equipment clerk','That’s my regulator in the little ship. I know it by the whistle.'],
 bet:['Freeport survivor','Two drinks says the little ship takes the first bend.'],
 price:['Equipment clerk','You still owe me for the last race.'],
 wire:['Meridian Wire','We’re live from the forward gallery. Two ships have left the Wager. Half the shift has come up to watch.'],
 book:['Equipment clerk','Here. Write your name on the back of that slip this time.'],
 tab:['Freeport survivor','Give it here. And leave room for a second round.'],
 marks:['Meridian Wire','The line belongs to the starters now. Look for the lamps on the inside of the frame.'],
 early:['Lane control','Hold it, Rook. You broke the line before the signal. Come back alongside Hollis.'],
 recalled:['Lane control','Second early crossing. Your transponder is off the board. Return to the flight deck.'],
 distant:['Denny Hollis','Still racing, Rook? You have twenty seconds to bring that ship up beside me.'],
 absent:['Lane control','The starting berth is empty. We’re closing the course. Return to the Wager for another entry.'],
 expired:['Lane control','Gate time expired. We’ve closed the timing line.'],
 grid:['Denny Hollis','I’m holding short of the first gate. Bring your nose up beside mine on the grid. I want you to see the lamps from here.'],
 atGrid:['Elias Rook','I can see the first three gates. That fourth one looks like it’s down in the slag. You built this out of a freight line?'],
 rules:['Lane control','Both transponders received. One lap. Pass each gate in order. No weapons, no contact. We score the nose of the ship at the final gate.'],
 answer:['Denny Hollis','It was the only freight line in Greenwater with a bend worth flying. Mind the ridge on the way back. The lamps there look closer than they are.'],
 three:['Lane control','Three.'],two:['Lane control','Two.'],one:['Lane control','One.'],go:['Lane control','Start! The course is yours.'],
 qLead:['Bartender','First quarter, Rook is in front. You lot at the back can see it on the repeater.'],
 qTrail:['Bartender','First quarter to Hollis. Rook is still on the course.'],
 hLead:['Lane control','Half distance. Rook leads the Wager.'],hTrail:['Lane control','Half distance. Hollis has the lead.'],
 guns:['Denny Hollis','Wake up the old range lights, lads. Let’s give those people at the windows a finish.'],
 object:['Elias Rook','Those are firing platforms, Hollis. Is that how you got that time on your watch?'],
 win:['Lane control','Elias Rook takes the flag. The Wager has a new name on the board.'],
 finishGlass:['Bartender','That slip on the bar is good. Whoever wrote Rook, come and collect.'],
 finishWhistle:['Equipment clerk','Hear that? Same whistle he left with. Didn’t lose a blade.'],
 finishRound:['Freeport survivor','I’ll take the two drinks. Give the second one to the mechanic.'],
 finishDebt:['Equipment clerk','Call us square. Hand me that glass.'],
 secondWire:['Meridian Wire','Hollis had the first heat. Elias Rook has the second, and that’s the one they shook on.'],
 secondBet:['Freeport survivor','Who kept the slip from the first race? Turn it over. My name’s on the back.'],
 secondClerk:['Equipment clerk','I saw you put it there. I’ll cover that one myself.'],
 concession:['Denny Hollis','Saw your nose come across on my port side. Mae used to take that same line.'],
 rangeOff:['Denny Hollis','Range flight, safeties on. Both of you back to the ship. I said he could have the berth if he won it.'],
 returnCourse:['Denny Hollis','Follow me back to the Wager, Rook. There’s a man keeping count of every word we put over this channel.'],
 deckOpen:['Denny Hollis','I’m at the shutters. Landing crew knows your ship now. Bring her into the Wager and I’ll meet you below.'],
 berthReminder:['Lane control','Rook, your berth is still reserved. Hollis is waiting by the landing lights.'],
 promise:['Denny Hollis','You flew it clean. Landing control has your number. I’ll meet you down on the landing deck. Leave the radio off.'],
 lose:['Denny Hollis','My nose over the line first. The old watch stays on the wall. If you want the other berth on the grid again, it’s yours.'],
 firstFlag:['Lane control','Hollis takes the first flag. Timing lamps are out. Both ships clear the frame.'],
 keptSlip:['Meridian Wire','That makes fourteen years with the same name at the top of that board.'],
 pencil:['Equipment clerk','Pencil, mind. There’s a reason we keep it in pencil.'],
 turnCall:['Lane control','Second heat is open. Take the outside turn and come back to your starting lamps.'],
 coat:['Freeport survivor','Mae hung her coat on that peg before her last race. Nobody’s moved it.'],
 pocket:['Freeport survivor','Bet you the other watch is still in the pocket.'],
 stitching:['Equipment clerk','I sewed that pocket shut. She kept losing things down the back of her seat.'],
 drinks:['Bartender','Somebody take these two glasses down to the starters.'],
 emptySeat:['Meridian Wire','The gallery’s full. There’s one seat at the front that they leave empty.'],
 secondLamp:['Bartender','That’s Mae’s. Here come the lamps. Give them the channel.'],
 rematchEarly:['Lane control','You crossed before the rematch signal, Rook. The entry is closed. Return to the Wager.'],
 lastBook:['Meridian Wire','Both flags for Denny Hollis. They’re taking the names down from the board.'],
 lastSlip:['Freeport survivor','Keep the slip. I’d have put my name there again.'],
 lastPencil:['Equipment clerk','Give me that pencil. Mae always left it on the sill.'],
 lastWord:['Denny Hollis','That was our last heat, Rook. I gave Rowan my word I’d keep him out of sight. I’m taking the watch back inside.'],
 foul:['Lane control','Red flag. Weapons fire or ship contact invalidates the lap. Return to the starting grid.'],
 again:['Denny Hollis','Take the grid when you’re ready, Rook. All the lamps are back on.'],
 private:['Denny Hollis','Now look at them. Five minutes ago every face was pressed against the glass. Give them a time to argue about and they’ll leave us alone.'],
 paidClock:['Elias Rook','Mae would have taken us both on that last turn. Where did you take Rowan?'],
 paidFare:['Elias Rook','If the professor’s brought another crate of pears, I’ll see that it gets back to your mechanics. Where do I find him?'],
 address:['Denny Hollis','Bellwether, an old mine taken over by pirates. A tug took his cases across from here. The second fix is in the shadow of an ore stack. Go to the first one before you turn.'],
 why:['Elias Rook','Why make me do all that before you’d help him? You knew who’d been looking.'],
 reason:['Denny Hollis','You came back through my door alone. The other two were too fond of having each other at their backs. I’m trusting you now. Tell Rowan he still has my good coat.'],
 lapPraise:['Denny Hollis','Look at that. I’ve worn a hole in the toe of my boot. Haven’t had my foot that hard on a pedal since Mae flew.'],
 aboard:['Elias Rook','Is Rowan still aboard? I’ve got room for him in my ship. We could be off this deck before the crowd gets downstairs.'],
 passage:['Denny Hollis','He was here one night. Asked me where a man could go without having to write his name in a book.'],
 miners:['Denny Hollis','Bellwether. Company walked away when the copper ran out. The people who took the mine kept the air running. That counted for more than papers with Rowan.'],
 offBook:['Elias Rook','He wanted to disappear. You were the man who could give him a lift.'],
 fix:['Denny Hollis','Here. A corner of the old shift map. Put your thumb on the ore tip. That’s the bend you want.'],
 gap:['Denny Hollis','Five rings out from the Wager. The coils won’t carry a ship now. Rocks can drift right through the openings. Take the channel light off the tip, then turn for the mine.'],
 uniform:['Denny Hollis','Two nights ago a Directorate gunboat went out that way with its running lights down. Had company tucked in tight behind it.'],
 sport:['Elias Rook','Did you put the race to them before you let them go?'],
 answerSport:['Denny Hollis','I held up the watch. Fellow on their bridge shut the blind in my face.'],
 openBerth:['Denny Hollis','If you ever find yourself between jobs, come back. You’ve got a berth on my grid whenever you like.'],
 parting:['Elias Rook','Leave the pencil on the sill, Denny. I may want to put my own name up next time.']
};
// Keep the caption-only channel on the same timing as the recorded takes.
const wagerSeconds={
 outbound:6.24,window:4.88,wrench:4,bet:3.12,price:2.56,wire:6.08,book:4.16,tab:3.84,marks:4.48,
 win:3.36,concession:4.48,rangeOff:5.36,returnCourse:5.52,finishGlass:5.04,finishWhistle:3.76,
 finishRound:4.16,finishDebt:2.40,secondWire:5.52,secondBet:5.12,secondClerk:2.96,deckOpen:6.16,berthReminder:5.04,
 firstFlag:5.04,keptSlip:3.60,pencil:4.24,lose:7.92,expired:3.68,foul:5.76,turnCall:4.24,
 coat:5.20,pocket:2.48,stitching:4.40,drinks:2.96,emptySeat:4.32,secondLamp:4.32,
 rematchEarly:4.80,lastBook:3.92,lastSlip:4,lastPencil:3.28,lastWord:7.20
};
function wagerSay(key){const [speaker,line]=wagerTalk[key];say(line,speaker,1)}
function atWager(){return p.slot==='classic'&&p.chapter===5&&p.system==='Dublin'&&p.port==='Battleship Wager'}
function wagerRoom(){return atWager()&&step()?.wagerRoom}
function canMeetHollis(){return atWager()&&!p.mission&&!waitingForHollis()}
function wagerIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==5||p.mission||!p.senetSheltered)return null;
 const shift=nightShiftApproach();
 if(shift)return [shift.title,shift.hint];
 const work=currentStoryWork();
 if(!work?.earned){
  const left=(work?.target??rankThresholds[10])-pilotWorth();
  if(left>0&&(work?.target!=null||p.rank<11))return ['Earn '+num(left)+' cr more in net worth for rank 11.',
   'Kade is tracing Quill’s pilot. Take work at Dispatch, trade or sell salvage.'];
 }
 const title=p.hollisBookmark!=null?'Return to Hollis at the Wager.':'Find Quill’s pilot on the Battleship Wager.';
 if(atWager())return [title,'Concourse → Visit the lounge bar'];
 if(p.port)return [title,p.wagerCourse?'Launch to follow Kade’s course.':'Dispatch → Plot a course to the Wager'];
 if(p.wagerDispatch?.fromPort)return ['Incoming dispatch from Kade.','Wait for the call to finish before docking.'];
 if(!p.wagerCourse)return ['Listen for Kade’s dispatch.','Her route will appear on your chart.'];
 if(transit?.lane)return [title,'Stay coupled until the exit relay.'];
 if(routeEnd&&routeEnd!=='Dublin')return [title,'Dock and open Dispatch to plot the course again.'];
 const goal=obj();
 if(!goal)return [title,'Dock and open Dispatch to restore the route.'];
 if(flight.autoMode==='dock'&&flight.auto===goal.id)return [title,'Docking autopilot engaged.'];
 return [title,'Objective (N) → Dock (F3) at '+(goal.kind==='lane'?'the marked relay':goal.name==='Battleship Wager'?'the Wager':'the marked crossing')];
}
function wagerCourseControl(){
 if(mode!=='flight'||!p.wagerCourse||p.mission||p.wagerDispatch||p.port||transit||warp||
    flight.sequence||flight.localCourse||flight.dockingWait||flight.auto||routeEnd&&routeEnd!=='Dublin')return;
 const goal=obj();
 if(!goal||goal.dead||!['gate','hole','lane','station'].includes(goal.kind))return;
 const title=wagerIntervalOrders()?.[0];
 if(!title)return;
 const name=goal.kind==='lane'?'the relay':goal.destination?DisplayNames.text(goal.destination):DisplayNames.text(goal.name);
 const selected=target()===goal,key=selected?'F3':'KeyN';
 const label=selected?(goal.kind==='lane'?'Enter the relay':goal.destination?'Cross to '+name:'Dock at the Wager'):'Select '+name;
 return {title,key,label,action:'wagercoursehelm:'+p.system+'/'+goal.id+'/'+key};
}
function plotWagerCourse(){
 const path=dispatchItinerary(p.system,'Dublin');
 if(!path.length){notify('No charted route to Greenwater');return}
 p.wagerCourse=true;p.wagerPath=path;p.wagerLanes={};
 const leeds=path.indexOf('Leeds');
 if(p.greyhavenSurvey&&leeds>0&&path[leeds-1]==='Edinburgh'&&path[leeds+1]==='New London'){
  p.wagerLanes.Leeds={route:0,leg:0,fromEdinburgh:true};
 }
 learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];
 routeEnd=p.system==='Dublin'?null:'Dublin';
 // The pilot can qualify at any berth or halfway along a patrol.
 // Plan this system from the ship. Subsequent borders keep their
 // published lane approaches and pilots keep any charted shortcut.
 const lanes=wagerRouteLanes();
 const gate=lanes.length&&world.find(e=>!e.dead&&e.kind==='gate'&&e.destination===path[1]);
 if(gate&&flight?.pos){
  const {entries,exits}=npcLanePlan({pos:flight.pos},gate,true);
  p.wagerLanes[p.system]={route:lanes.length,leg:0,connections:entries.map(id=>escortLaneKey(getE(id))),exits:exits.map(id=>escortLaneKey(getE(id)))};
 }
 const target=routeTarget()||laneRoutePort('Battleship Wager');if(target)focusId=objectiveId=target.id;
 notify(p.hollisBookmark!=null?'Return to Hollis when you are ready to race.':'Meet Hollis in the observation lounge of the Battleship Wager.');save();
}
function wagerRouteLanes(){
 if(!p.wagerCourse||p.mission||routeEnd&&routeEnd!=='Dublin'||!p.wagerPath?.includes(p.system))return [];
 const viaCapital=p.wagerPath.includes('New London');
 if(p.system==='Leeds'&&viaCapital){
  const outbound='Leeds → gate:New London';
  return p.wagerLanes?.Leeds?.fromEdinburgh?['gate:Edinburgh → Leeds',outbound]:[outbound];
 }
 if(p.system==='New London'&&p.wagerPath.includes('Leeds'))return ['gate:Leeds → Waterloo Station','Waterloo Station → gate:Dublin'];
 if(p.system==='Dublin'&&viaCapital)return ['gate:New London → Battleship Blackwater'];
 return [];
}
function wagerApproachLane(){
 const lanes=wagerRouteLanes();if(!lanes.length)return null;
 const {route,leg,connections}=(p.wagerLanes??={})[p.system]??={route:0,leg:0};
 return escortRing(connections?.[0])||escapeLane(lanes[route],leg);
}
// An intermediate relay has two possible exits. Both the approach
// bore and the ride must use the direction chosen by the lane planner.
function wagerConnectionExit(entry){
 if(!entry.throughRelay||!p?.wagerCourse||p.mission||!p.wagerLanes?.[p.system]?.connections?.length)return null;
 if(entry!==wagerApproachLane())return null;
 return escortRing(p.wagerLanes[p.system].exits?.[0])||getE(entry.mate);
}
function exitWagerApproach(e){
 if(!p.wagerCourse||!e||e!==wagerApproachLane())return false;
 const motion=p.wagerLanes[p.system];
 if(escortRing(motion.connections?.[0])===e){motion.connections.shift();motion.exits?.shift()}
 else{
  motion.leg++;
  if(!wagerApproachLane()){motion.route++;motion.leg=0}
 }
 const goal=routeTarget()||invitedPort();
 if(goal)focusId=objectiveId=goal.id;
 // A pilot-plotted path may share the release ring with Kade's route.
 // Keep its helm engaged even if its next destination is different.
 if(flight.localCourse)advanceLocalCourse();
 save();return true;
}
function beginWagerCall(fromPort){
 p.wagerDispatch={fromPort,delay:fromPort?12:0,calls:['summons'],heard:[]};
}
function prepareWagerCall(atLaunch){
 if(p.slot!=='classic'||p.chapter!==5||p.mission||p.wagerDispatch||waitingForHollis())return;
 if(p.hollisBookmark!=null){if(atLaunch||!p.wagerCourse)plotWagerCourse();return}
 // Reading Dispatch can pre-plot the course. The radio call has its
 // own receipt and must still run on the first departure.
 if(p.wagerCourse){
  if(atLaunch&&!p.hollisCalled)beginWagerCall(true);
  return;
 }
 if(p.hollisCalled){plotWagerCourse();return}
 beginWagerCall(atLaunch);
}
function updateWagerCall(dt){
 if(p.mission)return;
 const call=p.wagerDispatch;if(!call)return;
 call.delay=Math.max(0,call.delay-dt);if(call.delay>1e-6)return;
 playFlightOrders(call,wagerTalk);
 if(!p.hollisCalled&&(radio?.orderBook===call||call.heard.includes('summons'))){
  p.hollisCalled=true;log('Kade traced Rowan Quill’s pilot to the Battleship Wager in Greenwater.');
  if(!call.fromPort)plotWagerCourse();
  save();
 }
 if(call.heard.includes('summons')){delete p.wagerDispatch;if(!p.wagerCourse)plotWagerCourse();save()}
}
function holdWagerCall(e){
 if(!p.wagerDispatch?.fromPort||p.mission||!['station','planet','gate','hole','lane'].includes(e?.kind))return false;
 notify('Incoming dispatch · docking clearance will follow');return true;
}
function wagerBrief(st){
 const m=p.mission;
 if(st.kind==='wagerRace'){
  if(p.port)return 'Hollis will name Quill’s hiding place if you win. '+(atWager()?
   (foundersRace()?'Founders’ circuit':'Long circuit')+' selected. Change circuits on the Concourse or Launch to race.':'Return to the Wager to race Hollis.');
  return wagerOrders().join(' ');
 }
 if(st.bellFlight==='station'&&atWager()){
  const route=p.oreApproach==='outer'?'the outer five-ring lane':'the surveyed approach';
  return m.wagerRevision>=4?'Quill is at Bellwether Mine. Launch and follow '+route+'. Hollis’s map is in the notebook under Bellwether Mine.':st.text;
 }
 if(!st.wagerRoom)return;
 const winner=st.wagerRoom==='winner';
 if(!atWager())return p.port?'Launch and return to the Wager.':(winner?'Hollis owes you Quill’s location. ':'')+'Objective (N) → Dock (F3) at the Wager.';
 if(lastPortTab!=='wager'){
  if(lastPortTab?.startsWith('wagerWindow-'))return 'Choose Return to Hollis to continue the conversation.';
  return winner?'Concourse → Meet Hollis beside his ship.':'Concourse → Visit the lounge bar to find Quill’s pilot.';
 }
 const key=wagerLines(st.wagerRoom)[m.wagerLine||0];
 if(winner){
  if(key==='fix')return 'Hollis marked Bellwether Mine. Read the four fixes to change approaches. Copy '+(m.oreChoice==='outer'?'the outer five-ring lane':'the surveyed approach')+' into Rook’s notebook.';
  if(key==='parting')return 'Return to the landing deck and Launch for Bellwether Mine.';
  if(p.notebook?.[hollisChartKey]?.oreChart)return 'The route is in the notebook. Hear Hollis out before leaving the deck.';
  return 'Hollis promised to name Quill’s hiding place in person. Continue on the landing deck.';
 }
 if(m.wagerDeclining)return 'Hollis will hold your place. Finish the conversation to leave the table.';
 if(key==='door')return 'Offer the fare or ask about Hollis’s watch. Neither choice commits you to the race.';
 if(key==='offer')return 'Win one lap for Quill’s location. Take the wager or leave the table and come back later.';
 if(key==='sign'||key==='announce')return 'You entered the race. Finish the announcement and return to the landing deck.';
 if(key==='tender'||key==='returnTender')return 'Walk to the observation windows. Look for Hollis and his stopped watch.';
 if(m.wagerReoffer)return 'Hollis kept your place on the grid. Hear his terms again.';
 if(key==='bar')return 'Senet needs Quill to read the panels. Ask the bartender for the pilot who flew him to the mines.';
 return 'Find out why Hollis is keeping Quill’s whereabouts private.';
}
function wagerLines(room){
 if(room==='winner'&&p.mission.wagerRevision>=4)return ['private','lapPraise',p.hollisQuestion==='watch'?'paidClock':'paidFare','aboard','passage','miners','offBook','why','reason','fix','gap','uniform','sport','answerSport','openBerth','parting'];
 if(room==='winner')return ['private',p.hollisQuestion==='watch'?'paidClock':'paidFare','address','why','reason'];
 if(p.mission.wagerDeclining)return ['decline','wait'];
 if(p.mission.wagerReoffer)return ['returnTender','returnRook','returnHollis','offer','sign','announce'];
 return ['bar','tender','watch','passenger','door',...(p.hollisQuestion==='watch'?['clock','partner']:['money','fare']),'offer','sign','announce'];
}
const wagerWindows={grid:'Starting grid',turn:'First gate',finish:'Finish line'};
function showWagerWindows(view){
 const port=laneRoutePort('Battleship Wager');
 if(!port?.wagerShip||port.name!==p.port||!Object.hasOwn(wagerWindows,view))return;
 showPortWindow('wagerWindow-',view,wagerWindows,'Battleship Wager · Greenwater','Observation deck',wagerRoom()?'Return to Hollis':'Landing deck',wagerRoom()?'wager':'concourse');
 renderWagerWindow(0);
}
function renderWagerWindow(dt){
 const port=laneRoutePort('Battleship Wager'),view=lastPortTab.slice(12);
 if(!port||!Object.hasOwn(wagerWindows,view))return;
 if(!flight.portRequest&&dt>0){
  worldClock+=dt;
  for(const e of world)if(!e.dead&&e.kind==='traffic'&&!e.mission&&!updateNpcLane(e,dt))updateNpcRoute(e,dt);
  ageNpcCruiseDisruptions(dt);
 }
 const b=berthFrame(port),x=view==='finish'?8:view==='turn'?-8:0;
 const eye=mountToWorld([x,14.5,-6.1],b.mouth,b.basis,1);
 const subject=view==='grid'?wagerGrid():wagerPoint(view==='turn'?0:wagerGateCount-1);
 renderWorld(lookAt(eye,subject,.94,b.basis[1]),true);
}
function showWagerRoom(){
 const room=wagerRoom();if(!room)return;
 if(room==='winner'&&p.mission.wagerRevision===3&&p.mission.wagerLine==null)p.mission.wagerRevision=4;
 const i=p.mission.wagerLine||0,lines=wagerLines(room),key=lines[i],[speaker,line]=wagerTalk[key];
 if(room==='winner'&&p.mission.wagerRevision>=4){showHollisPayout(speaker,key);return}
 const atBar=['bar','tender','returnTender'].includes(key);
 mode='station';page='station';lastPortTab='wager';const art=room==='winner'?'wager-payout':key==='announce'?'hovis':atBar?'wager-bar':'wager-deck';
 setStoryBackdrop(art);
 const act=(label,k,primary=false)=>button(label,'wager:'+k,primary?'act primary':'act');
 let buttons=act(i===lines.length-1?'Return to the landing deck':['tender','returnTender'].includes(key)?'Walk to the observation windows':'Continue','next',true);
 if(key==='door')buttons=act('Offer the fare','fare',true)+act('Ask about the watch','watch');
 if(key==='offer')buttons=act('Take the wager','sign',true)+act('Leave the table','later');
 if(room!=='winner'&&!atBar&&key!=='offer')buttons+=button('Look out at the course','dock:wagerWindow-grid','act');
 const terms=key==='offer'?'<h2>Hollis’s wager</h2><dl><dt>Stakes</dt><dd>Beat Hollis and he’ll tell you where Quill is, in person.</dd><dt>Rules</dt><dd>One lap, 22 gates in order. No firing or ship contact.</dd><dt>After a win</dt><dd>Meet Hollis on the Wager’s landing deck. Senet still needs you to find Quill and bring him back to Greyhaven.</dd></dl>':'';
 ui.className='hearth-meeting story-illustration'+(terms?' apron-offer wager-terms':'');ui.innerHTML='<header class="hearth-top hearth-brief"><div><span class="eyebrow">Battleship Wager · Greenwater</span><h1>'+ (room==='winner'?'Wager landing deck':atBar?'The lounge bar':'Observation deck')+'</h1>'+(terms?'':'<p>'+esc(controlText(wagerBrief(step())))+'</p>')+'</div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue"><span class="eyebrow">'+esc(speaker)+'</span>'+terms+'<p>'+esc(line)+'</p><div class="actions">'+buttons+'</div></section>';
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function wagerRoomAction(action){
 if(action==='start'){acceptWagerStart();return}
 if(action==='long'||action==='founders'){
  if(atWager()&&lastPortTab==='concourse'&&wagerIsRunning()&&wagerState().phase==='grid'){
   p.wagerHomeTrack=p.mission.wagerTrack=action;stationPage('concourse');save();
  }
  return;
 }
 const room=wagerRoom();if(!room||lastPortTab!=='wager')return;
 const m=p.mission,i=m.wagerLine||0,lines=wagerLines(room),key=lines[i];
 if(key==='fix'&&action==='chartRoute'){
  m.oreChoice=m.oreChoice==='outer'?'survey':'outer';
  const panel=ui.querySelector('.hearth-dialogue details');
  if(panel){panel.outerHTML=hollisPassageChoice();const next=ui.querySelector('.hearth-dialogue details');next.open=true;next.querySelector('button')?.focus?.()}
  save();return;
 }
 if(key==='door'){if(!['watch','fare'].includes(action))return;p.hollisQuestion=action}
 else if(key==='offer'){
  if(action==='later'){m.wagerDeclining=true;m.wagerLine=0;showWagerRoom();return}
  if(action!=='sign')return;delete p.hollisBookmark;p.wagerHomeTrack=m.wagerTrack||'long';learnMissionRoutes();
  const entry='Accepted · '+currentDef().title;if(!p.log.includes(entry))log(entry);
 }else if(action!=='next')return;
 if(room==='winner'&&key==='fix')copyHollisChart();
 if(i+1<lines.length){m.wagerLine=i+1;showWagerRoom();return}
 delete m.wagerLine;AudioDeck.stopVoice();
 if(m.wagerDeclining){
  p.hollisBookmark=true;p.mission=null;
  log('Hollis kept a place on the grid. I can return to the Wager’s lounge when I’m ready.');
  stationPage('concourse');save();return;
 }
 if(room==='winner')log('Hollis’s passenger · Quill is at Bellwether Mine, beyond the tailings.');
 progressStage();stationPage('concourse');save();
}

// The grid and all scoring planes are fixed in Greenwater, including after a missed gate or a reload.
const wagerGateCount=22,wagerAperture=86;
// Greenwater survey, in scoring order. Positions and Euler angles come from the
// Dublin system survey; the mission scores the first ring again at the finish.
const wagerSurvey=[
 [-11036,0,-11380,0,120,0],[-12336,0,-10715,0,120,0],[-13557,50,-9898,0,120,0],
 [-14862,100,-9677,0,80,0],[-15719,125,-10339,0,50,0],[-16276,150,-10991,10,10,2],
 [-16117,100,-11919,0,-5,0],[-16489,75,-12736,0,30,0],[-16257,0,-13908,0,-40,0],
 [-15552,-25,-14327,0,-50,0],[-15082,0,-15008,0,-25,0],[-14857,-50,-15825,0,-65,0],
 [-13942,-200,-16158,0,-70,0],[-13135,-25,-16072,0,-110,0],[-12758,-75,-15511,0,-150,0],
 [-12320,-25,-14998,0,-100,0],[-11580,0,-15134,0,-90,0],[-11010,50,-14760,0,-115,0],
 [-10437,100,-14519,0,-155,0],[-10386,200,-13735,0,-175,0],[-10240,-50,-12599,-173,50,-176]
];
const wagerBatteries=[
 [-10937,0,-11228],[-11104,0,-11542],[-10875,100,-14202],
 [-10072,-50,-12474],[-10682,-25,-12152],[-10469,200,-13473],
 [-10269,-25,-11975]
];
// Tangents from the two neighboring control points in each of Hollis's surveyed
// four-point flight splines. The initial two gates are straight approaches.
const foundersTangents=[
 [-1022,25,688.5,-1574,25,732],[-1103,12.5,264,-1658.5,212.5,-284],
 [-844.5,275,-568.5,-1010,25,-872],[-700.5,22.5,-713,-232,22.5,-955.5],
 [23.5,-35,-1099,-117.5,-35,-991.5],[-272.5,-12.5,-1058,-248,-12.5,-799.5],
 [-83.5,-37.5,-984.5,1091,-37.5,-1075.5],[773,-27.5,-482.5,651,117.5,-442.5],
 [664.5,12.5,-668,323,27.5,-802.5],[269.5,-25,-866.5,438.5,-25,-573.5],
 [705.5,-75,-637,1109,-75,-122.5],[749,87.5,-38,870.5,87.5,685.5],
 [487.5,-25,447,358,-25,744],[268,37.5,553.5,853,37.5,87.5],
 [740.5,0,94,903.5,0,101],[778.5,37.5,81,992,37.5,278],
 [664.5,12.5,-44,302.5,12.5,961.5],[-10.5,300,762,158.5,50,899.5],
 [116.5,-125,1053,-177.5,-125,1036.5],[-967.5,25,2378,-702.5,25,1063.5]
];
function wagerSurveyPosition(point){
 const port=laneRoutePort('Battleship Wager');
 return [port.pos[0]+point[0]+5000,port.pos[1]+point[1],port.pos[2]+point[2]+12461];
}
function foundersRace(){
 if(isWagerTrial(p.mission?.trial))return p.mission.trial.variant===hollisHeatIndex;
 if(p.mission?.wagerRevision||step()?.kind==='wagerRace')return p.mission.wagerTrack==='founders';
 return p.wagerHomeTrack==='founders'||!p.wagerHomeTrack&&p.wagerCourse===true;
}
function wagerCourseDesk(){
 if(!atWager()||!wagerIsRunning()||wagerState().phase!=='grid')return '';
 const founders=foundersRace();
 return '<article class="leftcard section wager-entry"><h2>Race entry</h2><p>'+ (founders?'Founders’ circuit · 20.53 km. Race control sets a 300 m/s limit. Cross the first ring again at the finish.':'Long circuit · 36.83 km. Finish at the far end of the timing line.')+'</p>'+button(founders?'Launch · Founders’ circuit':'Launch · Long circuit','launch','act primary')+button(founders?'Switch to long circuit':'Switch to Founders’ circuit','wager:'+(founders?'long':'founders'),'act')+'</article>';
}
function wagerSector(){
 const anchors={Leeds:{'gate:New London':[19700,470,24100]},'New London':{'gate:Leeds':[-23100,310,17600],'Waterloo Station':[-8500,450,10800],'gate:Dublin':[20400,780,18200]},Dublin:{'gate:New London':[-15500,260,11400],'Battleship Blackwater':[-8800,380,5700]}};
 for(const [name,pos] of Object.entries(anchors[p.system]||{})){const e=laneRoutePort(name);if(e)e.pos=pos.slice()}
 if(p.system!=='Dublin')return;
 const port=laneRoutePort('Battleship Wager');if(!port)return;
 port.pos=[16100,650,-13400];port.carrier=true;port.wagerShip=true;port.model=36;port.scale=32;port.r=104;port.yaw=-.4;
 layWagerCourse();layFoundersCourse();
}
function wagerState(){
 const m=p.mission;
 return m.wagerRace??={phase:'grid',time:0,passed:0,rivalPassed:0,attempt:1,heard:[]};
}
function foundersGrid(){return wagerSurveyPosition([-10895,0,-11409])}
function wagerGrid(){return foundersRace()?foundersGrid():wagerLongGrid()}
function wagerLongGrid(){return V.add(laneRoutePort('Battleship Wager').pos,[920,90,670])}
function wagerPoint(i){return foundersRace()?wagerSurveyPosition(wagerSurvey[i%wagerSurvey.length]):wagerLongPoint(i)}
function wagerLongPoint(i){
 const a=(i+.46)*2*Math.PI/wagerGateCount;
 const width=6200+750*Math.sin(3*a),depth=5450+560*Math.sin(2*a+.5);
 return V.add(wagerLongGrid(),[(1-Math.cos(a))*width,480*Math.sin(2*a)+240*Math.sin(4*a),Math.sin(a)*depth]);
}
function wagerGate(i){
 if(i<0||i>=wagerGateCount)return null;
 return foundersRace()?foundersGate(i):wagerLongGate(i);
}
function wagerLongGate(i){return world.find(e=>e.wagerGate===i)}
function foundersGate(i){return world.find(e=>e.wagerSurveyGate===i%wagerSurvey.length)}
function wagerFrameSignal(e){
 const race=p.mission?.wagerRace,trial=p.mission?.trial;
 if(e.trialGate!==undefined)return e.id===objectiveId?'active':'idle';
 // Show the colours named in the briefing before the clock starts.
 if((race?.phase==='countdown'||race?.phase==='clearance')&&surveyedWagerStart()){
  return e===wagerGate(0)?'active':e===wagerGate(1)?'next':'idle';
 }
 const lap=flyingOpenHeat()?trial:race?.phase==='lap'&&wagerIsRunning()?race:null;
 if(!lap)return 'idle';
 if(e.id===objectiveId)return 'active';
 const next=lap.passed+1;
 if(next>=wagerGateCount||lap.missed===lap.passed&&missedFrameGuide())return 'idle';
 const index=foundersRace()?e.wagerSurveyGate:e.wagerGate;
 return index===(e.wagerSurveyGate!==undefined?next%wagerSurvey.length:next)?'next':'idle';
}
function wagerRival(){return world.find(e=>e.wagerRival)}
function wagerIsRunning(){return step()?.kind==='wagerRace'&&p.mission.system===p.system}
function surveyedWagerStart(){return wagerIsRunning()&&foundersRace()&&p.mission.wagerRevision>=3}
function hollisGrid(){return wagerSurveyPosition([-10908,0,-11488])}
function wagerDeparture(){
 if(!surveyedWagerStart()||wagerState().phase!=='grid')return;
 const s=wagerState(),h=wagerRival();
 if(!h||s.gallery)return;
 s.entry={stores:shortcutCheckpoint().stores,wrecks:(p.wagerRangeWrecks||[]).slice()};
 s.gallery={calls:['outbound','window','wrench','bet','price','wire','book','tab','marks'],heard:[]};
 s.previous=flight.pos.slice();s.gridAway=0;
 h.pos=wagerSurveyPosition([-5052,0,-12584]);h.vel=flight.vel.slice();h.yaw=flight.yaw;h.pitch=flight.pitch;
 maneuver('goto',wagerObjective());
}
function flyWagerFormation(h,s,dt){
 const grid=hollisGrid();
 if(dist(flight.pos,grid)<500)s.detached=true;
 if(s.detached)steerPatrol(h,grid,Math.min(300,Math.max(10,dist(h.pos,grid))),dt);
 else followWingSlot(h,dt,[30,15,-30]);
}
function wagerDepartureCameraActive(){return flight?.launchFeed==='Wager'&&wagerFeedAvailable()}
function wagerFeedAvailable(){
 const s=p?.mission?.wagerRace;
 return surveyedWagerStart()&&s?.phase==='grid'&&!!s.gallery&&!s.manualCamera&&!s.falseStarts;
}
function wagerDepartureCamera(){
 // The carrier is between the two launch points. Stay with Rook until
 // Hollis is alongside, then pull back to frame the pair as they separate.
 const h=wagerRival(),gap=dist(flight.pos,h.pos),grid=wagerGrid();
 const together=1-smoothStep(clamp((gap-100)/85,0,1));
 const target=V.mix(flight.pos,h.pos,.5*together);
 const near=1-smoothStep(clamp((dist(flight.pos,grid)-140)/1250,0,1));
 const radius=36+gap*together*1.15;
 const offset=V.unit(V.mix([.52,.32,.92],[1,.32,-.24],near));
 return lookAt(V.add(target,V.mul(offset,radius)),target,.74);
}
function wagerObjective(){
 const s=wagerState();
 if(s.phase==='lap')return wagerGate(s.passed);
 if(s.phase==='won'||s.phase==='retry'&&s.attempt>2)return laneRoutePort('Battleship Wager');
 if(s.phase==='retry'&&s.regrid?.leg==='turn')return world.find(e=>e.wagerTurn);
 return world.find(e=>e.wagerGrid);
}
function addWagerTurn(){return add('waypoint','Outside turn · Wager rematch',wagerSurveyPosition([-10645,0,-11925]),{wagerTurn:true,mission:true,r:20})}
function selectWager(){const e=wagerObjective();if(e)focusId=objectiveId=e.id}
function layWagerCourse(){
 const rand=seeded('Wager copper tailings');
 for(let i=0;i<wagerGateCount;i++){
  const pos=wagerLongPoint(i),axis=V.unit(V.sub(wagerLongPoint((i+1)%wagerGateCount),wagerLongPoint((i+wagerGateCount-1)%wagerGateCount)));
  add('ring','Wager gate '+(i+1)+' / '+wagerGateCount,pos,{wagerGate:i,gateAxis:axis,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),scale:wagerAperture,r:wagerAperture});
  const b=lookAt([0,0,0],axis).basis,side=i%2?1:-1;
  for(let j=0;j<5;j++){
   const lateral=(j%2?1:-1)*(280+rand()*760),height=(rand()-.5)*570,length=(rand()-.5)*720,r=25+rand()**2*78;
   const rock=V.add(pos,V.add(V.mul(b[0],lateral),V.add(V.mul(b[1],height),V.mul(axis,length))));
   add('rock','Wager mine tailings',rock,{fieldRock:true,wagerTailings:true,model:(i+j)%12,r,scale:r,yaw:rand()*6,spin:.01+rand()*.04,ore:1+i%3,good:'Copper'});
  }
  if(i>=15&&i%2&&!(p.wagerRangeWrecks||[]).includes(i))add('enemy','Wager range platform '+(i+1),V.add(pos,V.mul(b[0],side*210)),{wagerPlatform:i,structure:true,health:250,maxHealth:250,shield:40,r:20,scale:12,fire:0,gunIndex:0});
 }
}
function layFoundersCourse(){
 const radians=Math.PI/180,rand=seeded('Founders spoil field');
 for(const [i,point] of wagerSurvey.entries()){
  // The original track faces local -Z; the flight renderer faces +Z.
  const [rx,ry,rz]=point.slice(3).map(angle=>angle*radians);
  const sx=Math.sin(rx),cx=Math.cos(rx),sy=Math.sin(ry),cy=Math.cos(ry),sz=Math.sin(rz),cz=Math.cos(rz);
  const axis=[-cz*sy*cx-sz*sx,-sz*sy*cx+cz*sx,-cy*cx],right=[-cz*cy,-sz*cy,sy];
  const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(axis[1]),level=V.basis(yaw,pitch);
  const roll=Math.atan2(V.dot(right,level[1]),V.dot(right,level[0]));
  add('ring',i===0?'Founders’ start and finish':'Founders’ gate '+(i+1),wagerSurveyPosition(point),{
   wagerSurveyGate:i,gateAxis:axis,yaw,pitch,roll,r:wagerAperture,scale:wagerAperture
  });
  // Spoil sits above and below the racing line, including where the track doubles back.
  for(const side of [-1,1]){
   const pos=V.add(wagerSurveyPosition(point),[(rand()-.5)*1000,side*(420+rand()*480),(rand()-.5)*1000]);
   const size=35+rand()**2*76;
   add('rock','Founders’ spoil field',pos,{fieldRock:true,wagerTailings:true,model:i%12,r:size,scale:size,yaw:rand()*6,spin:.015,ore:1+i%3,good:'Copper'});
  }
 }
 for(const [i,point] of wagerBatteries.entries()){
  const key='founders-'+(i+1);
  if(!p.wagerRangeWrecks?.includes(key))add('enemy','Founders’ range platform '+(i+1),wagerSurveyPosition(point),{
   wagerPlatform:key,foundersBattery:true,structure:true,health:250,maxHealth:250,shield:40,r:20,scale:12,fire:0,gunIndex:0
  });
 }
 layFoundersScree();
}
function layFoundersScree(){
 // Leave both the full gate-to-gate corridor and Hollis's curved racing
 // line open. Check every leg, including the return under the first bend.
 const route=[],rand=seeded('Greenwater copper scree');
 for(let i=0;i<wagerGateCount;i++){
  route.push([i?foundersGate(i-1).pos:wagerSurveyPosition([-10880,0,-11443]),foundersGate(i).pos,130]);
  const {start,end}=foundersRivalLeg(i);
  let last=start;
  for(let j=1;j<=10;j++){
   const at=foundersSpline(i,start,end,j/10);
   route.push([last,at,80]);last=at;
  }
 }
 const obstacles=world.filter(e=>e.wagerTailings||e.wagerPlatform!=null);
 for(let i=0;i<wagerSurvey.length;i++){
  const gate=foundersGate(i),axes=V.basis(gate.yaw,gate.pitch,gate.roll);
  for(const side of [-1,1]){
   const center=mountToWorld([side*(172+rand()*170),(rand()-.5)*420,(rand()-.5)*370],gate.pos,axes,1);
   for(let j=0;j<4;j++){
    const pos=j?V.add(center,[(rand()-.5)*174,(rand()-.5)*172,(rand()-.5)*232]):center;
    const r=j?4+rand()**2*13:19+rand()*23,margin=r*1.5;
    const shape={model:Math.floor(rand()*12),spin:.008+rand()*.044,yaw:rand()*6.28};
    if(route.some(([a,b,width])=>segmentGap(a,b,pos)<width+margin))continue;
    if(obstacles.some(e=>dist(pos,e.pos)<margin+1.5*e.r))continue;
    obstacles.push(add('rock','Greenwater copper scree',pos,{...shape,r,scale:r,fieldRock:true,wagerTailings:true,foundersScree:true,ore:1,good:'Copper'}));
   }
  }
 }
}
function buildWagerRace(){
 if(p.port)return null;
 const s=wagerState(),grid=wagerGrid(),mark=add('waypoint','Wager starting grid',grid,{wagerGrid:true,mission:true,r:30});
 if(s.phase==='retry'&&s.regrid?.leg==='turn')addWagerTurn();
 if(p.mission.legacyRaceGates){
  s.phase='lap';s.passed=s.rivalPassed=Math.floor(p.mission.legacyRaceGates*wagerGateCount/5);s.time=s.passed*3.3;
  const gate=wagerGate(s.passed),b=V.basis(gate.yaw,gate.pitch);
  flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,-460));flight.yaw=gate.yaw;flight.pitch=gate.pitch;flight.direction=b;
  s.previous=flight.pos.slice();s.rivalPos=V.add(flight.pos,V.mul(b[0],42));s.rivalYaw=gate.yaw;s.rivalPitch=gate.pitch;
  delete p.mission.legacyRaceGates;
 }
 const loc=s.rivalPos||(foundersRace()?hollisGrid():V.add(grid,[34,0,4]));
 const h=add('racer','Denny Hollis',loc.slice(),{mission:true,wagerRival:true,model:40,hullIndex:U.ships.findIndex(ship=>ship.model===40),scale:2.6,r:8,yaw:s.rivalYaw||0,pitch:s.rivalPitch||0,roll:s.rivalRoll||0,vel:s.rivalVel?.slice()||[0,0,0],health:240,shield:100});
 if(s.payout?.berth){h.npcPort={...s.payout.berth,port:laneRoutePort('Battleship Wager').id,ticket:++portQueueTicket};h.docked=h.npcPort.phase==='docked'}
 if(s.phase==='grid'&&!surveyedWagerStart()&&!s.heard.includes('grid')){s.heard.push('grid');wagerSay('grid')}
 return wagerObjective()||mark;
}
function snapshotWagerWing(){
 const wing=p.mission?.wagerRace?.rangeWing;
 if(wing)for(const e of world)if(e.wagerWing&&wing[e.wagerWing]){
  const slot=wing[e.wagerWing];
  if(e.dead||e.docked)slot.gone=true;
  else{
   slot.ship=combatShipSnapshot(e);
   if(e.npcPort)slot.berth=JSON.parse(JSON.stringify(e.npcPort));
  }
 }
}
function saveWagerMotion(){
 if(mode!=='flight')return;
 snapshotWagerWing();
 if(p.wagerCourse&&!p.mission&&transit?.lane&&!transit.formation&&transit.e===wagerApproachLane()){
  const {e,gate,...motion}=transit;p.wagerRide={system:p.system,entryKey:escortLaneKey(e),motion};
 }else delete p.wagerRide;
 const s=wagerIsRunning()&&wagerRival()?wagerState():step()?.kind==='boardTrial'&&p.mission.system===p.system?p.mission.trial:null;
 if(!s)return;
 if(s.phase==='grid'&&p.mission.trial===s)s.gridPilot=!!getE(flight.auto)?.trialGrid;
 if(s.gallery){
  const h=wagerRival();s.rivalPos=h.pos.slice();s.rivalVel=h.vel.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;s.rivalRoll=h.roll;
  if(s.phase==='grid')s.gridPilot=!!getE(flight.auto)?.wagerGrid;
  if(s.regrid)s.regrid.helm=flight.auto===wagerObjective()?.id;
  if(s.payout){
   if(h.npcPort)s.payout.berth=JSON.parse(JSON.stringify(h.npcPort));
   s.payout.helm=getE(flight.auto)?.wagerShip?flight.autoMode:null;s.payout.queued=!!flight.berthQueued;
  }
 }
 s.motion={vel:flight.vel.slice(),speed:flight.speed,throttle:flight.throttle,cruise:flight.cruise,charge:flight.charge,roll:flight.roll};
}
function restoreWagerMotion(){
 if(!p.mission&&p.wagerCourse&&p.wagerRide?.system===p.system){
  const e=escortRing(p.wagerRide.entryKey)||resolveEscortLane(p.wagerRide.entry);
  if(e&&e===wagerApproachLane())transit={...p.wagerRide.motion,e,gate:e.id};
 }
 if(surveyedWagerStart()&&wagerState().phase==='grid'&&wagerState().gridPilot)maneuver('goto',wagerObjective());
 const trial=step()?.kind==='boardTrial'&&p.mission.system===p.system&&p.mission.trial;
 if(trial?.phase==='grid'&&trial.gridPilot)maneuver('goto',trialMark(trial));
 if(surveyedWagerStart()&&wagerState().regrid?.helm)maneuver('goto',wagerObjective());
 const payout=wagerIsRunning()&&wagerState().payout;
 if(payout?.helm){maneuver(payout.helm,wagerObjective());flight.berthQueued=payout.queued}
 const motion=wagerIsRunning()?p.mission.wagerRace.motion:step()?.kind==='boardTrial'&&p.mission.system===p.system?p.mission.trial?.motion:null;if(motion){Object.assign(flight,motion,{vel:motion.vel.slice()});flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll)}
 if(surveyedWagerStart()&&wagerState().phase==='clearance')showWagerStart();
 if(payout?.failed){mode='dead';deathPage()}
 if(wagerIsRunning()&&wagerState().closed?.failed){mode='dead';deathPage()}
}
// A missed timing plane must be crossed again in the forward direction.
// Keep the physical gate selected. Steer around the nearest lip to a
// separate sight on the entry side, then hand the sight back to the gate.
function missedFrame(s,gate,from){
 const fraction=gateCrossingFraction(from,flight.pos,gate);
 if(fraction==null)return false;
 s.missed=s.passed;
 s.missSide=V.unit(V.sub(V.mix(from,flight.pos,fraction),gate.pos));
 return true;
}
function clearFrameMiss(s){
 delete s.missed;delete s.missSide;delete s.reentry;
}
function frameReturn(s,gate){
 if(s?.phase!=='lap'||s.missed!==s.passed||!gate?.gateAxis)return;
 const axis=gate.gateAxis,offset=V.sub(flight.pos,gate.pos),along=V.dot(offset,axis);
 const radial=V.sub(offset,V.mul(axis,along)),radius=gate.scale;
 // Once clear of the lip, a new run at the opening can start. A pilot
 // who has already threaded it backwards can turn in the aperture too.
 if(along<=-radius*1.35||along<0&&V.len(radial)<radius*.75)return;
 const side=s.missSide||(V.len(radial)>.01?V.unit(radial):V.basis(gate.yaw,gate.pitch)[0]);
 const point=V.add(V.sub(gate.pos,V.mul(axis,radius*2.8)),V.mul(side,radius*1.65));
 return {number:s.passed+1,point,recovery:true,action:'Round the rim',entity:{id:'return-'+gate.id,name:'Gate '+(s.passed+1)+' entry'}};
}
function missedFrameGuide(){
 const s=p.mission?.trial||p.mission?.wagerRace;
 if(!s||s.phase!=='lap'||s.missed!==s.passed||p.mission.system!==p.system)return;
 return frameReturn(s,s===p.mission.trial?trialMark(s):wagerGate(s.passed));
}
function missedFrameHint(s,gate){
 if(!frameReturn(s,gate))return 'Turn back through the gold frame.';
 return (flight.cruise||flight.charge?(navigator.maxTouchPoints>0?'Cancel cruise · ':'Cancel cruise (C) · '):'')+'Fly around the rim toward the purple diamond.';
}
function wagerCrossing(from,to,gate){
 const fraction=gateCrossingFraction(from,to,gate);if(fraction===null)return null;
 const at=V.sub(V.mix(from,to,fraction),gate.pos),basis=V.basis(gate.yaw,gate.pitch,gate.roll||0);
 const x=V.dot(at,basis[0]),y=V.dot(at,basis[1]),edge=gate.scale*(1.082*Math.cos(Math.PI/8)-.018);
 for(let i=0;i<8;i++){const angle=(i+.5)*Math.PI/4;if(x*Math.sin(angle)+y*Math.cos(angle)>edge)return null}
 return fraction;
}
function wagerClaim(key){const s=wagerState();if(!s.heard.includes(key)){s.heard.push(key);wagerSay(key)}}
function stageWagerGrid(){
 const s=wagerState(),grid=wagerGrid(),dir=V.unit(V.sub(wagerPoint(0),grid)),h=wagerRival();
 const show=surveyedWagerStart(),returning=s.phase==='retry';
 s.gridCameraEntry=wagerDepartureCameraActive()?wagerDepartureCamera():null;
 clearFrameMiss(s);
 s.phase='countdown';s.time=0;s.passed=0;s.rivalPassed=0;s.previous=flight.pos.slice();s.heard=[];delete s.rangeLive;delete s.rangeChecks;s.startPos=flight.pos.slice();s.gridYaw=flight.yaw;s.gridPitch=flight.pitch;s.gridRoll=flight.roll;if(!show)delete s.manualCamera;delete s.rivalArc;
 if(returning){if(s.regrid)s.rematchFilm=!s.regrid.manual;delete s.falseStarts;delete s.failure;delete s.regrid}
 s.gridAway=0;
 flight.auto=null;flight.throttle=0;flight.cruise=false;flight.charge=0;flight.vel=[0,0,0];flight.speed=0;
 h.pos=foundersRace()?hollisGrid():V.add(grid,[36,0,0]);h.vel=[0,0,0];h.roll=0;h.yaw=Math.atan2(dir[0],dir[2]);h.pitch=Math.asin(dir[1]);s.rivalPos=h.pos.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;
 delete h.racePath;s.rivalRoll=0;s.rivalVel=h.vel.slice();
 wagerClaim(s.attempt===1?'atGrid':'again');save();
}
function wagerBriefingCamera(aspect){
 // Sight down the start line from just behind Rook's starboard wing.
 // Pull back in portrait to keep Hollis in frame above the race card.
 const narrow=clamp((1.55-aspect)/1.08,0,1);
 const back=17+69*narrow+Math.max(0,pilotModelRadius()-6)*2;
 const eye=mountToWorld([10,4+28*narrow,-back],flight.pos,flight.direction,1);
 const aim=mountToWorld([-.55+.27*narrow,-.41-.16*narrow,1],eye,flight.direction,1);
 return lookAt(eye,aim,1.04+.45*narrow);
}
function renderWagerStart(){
 renderWorld(wagerBriefingCamera(innerWidth/innerHeight),true);resizeOverlay();
}
function showWagerStart(){
 releaseInputs();renderWagerStart();
 mode='menu';page='wagerStart';ui.className='hearth-meeting wager-start';
 const drive=navigator.maxTouchPoints>0?'Tap Engage cruise in Orders for full throttle. Hold Boost in Controls → Helm while charging or if cruise cuts out.':
  esc(flightHint('Hold W for full throttle and engage Cruise (C). Hold Boost (Tab) while charging or if cruise cuts out.'));
 ui.innerHTML='<section class="hearth-dialogue"><span class="eyebrow">Wager race control · Pilot briefing</span><h2>Beat Hollis to the finish</h2><p>'+drive+' Hollis starts on the left. Pass high through gold, then turn toward blue. Cross the opening ring a second time to finish. Each gate gives you thirty seconds to reach the next one.</p><p>Hold fire and leave room for the other ship. The clock starts when you acknowledge the signal.</p><div class="actions">'+button('Acknowledge and race','wager:start','act primary')+'</div></section>';
 ensurePadFocus();
}
function acceptWagerStart(){
 if(page!=='wagerStart'||!surveyedWagerStart()||wagerState().phase!=='clearance')return;
 enterFlight(true,true);startWagerLap(wagerState());
}
function startWagerLap(s){
 s.difficulty??=prefs.difficulty;
 s.rivalArc=0;s.portStart=true;s.lapClock={rook:[],hollis:[]};
 s.phase='lap';s.time=0;s.gateStart=0;s.previous=flight.pos.slice();delete s.rivalFinish;selectWager();wagerClaim('go');save();
}
function wagerStartViolation(s,key){
 s.failure=key;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 if(s.gallery)s.gallery.calls=[];
 if(radio?.orderBook===s.gallery){AudioDeck.stopVoice();radio=null}
 if(key==='early'){
  s.falseStarts=1;s.phase='grid';s.time=0;s.gridAway=0;s.manualCamera=true;
 }else {s.phase='retry';s.time=0;s.attempt=3}
 if(key==='rematchEarly'&&s.entry)s.closed={calls:[key,'lastWord'],heard:[]};
 else wagerSay(key);
 selectWager();notify(wagerOrders().join(' · '),5500);save();
}
function checkWagerStart(s,dt){
 const from=s.previous||flight.pos;s.previous=flight.pos.slice();
 if(!(s.phase==='grid'&&s.falseStarts)&&wagerCrossing(from,flight.pos,wagerGate(0))!=null){
  wagerStartViolation(s,s.attempt>1?'rematchEarly':s.falseStarts?'recalled':'early');return true;
 }
 if(s.phase==='grid'){
  const before=s.gridAway||0;s.gridAway=dist(flight.pos,wagerGrid())>50?before+dt:0;
  if(s.gridAway>=65){wagerStartViolation(s,'absent');return true}
  if(before<45&&s.gridAway>=45){if(radio?.orderBook===s.gallery){AudioDeck.stopVoice();radio=null}wagerSay('distant');notify('Twenty seconds to report to the starting grid',5000)}
 }
 return false;
}
function holdWagerBerth(port){
 if(!surveyedWagerStart())return false;
 const s=wagerState();
 if(s.closed){notify('Race control is closing the entry.');return true}
 if(s.payout){
  if(port?.wagerShip){
   if(s.payout.clear)return false;
   maneuver('goto',port);flight.berthQueued=true;notify('Berth requested · follow Hollis to the Wager.');save();return true;
  }
  notify('Hollis is returning to the Wager with Quill’s location.');return true;
 }
 if(!s.regrid&&!['grid','countdown','clearance','lap'].includes(s.phase))return false;
 flight.auto=null;flight.autoMode=null;notify('Race control has closed docking until the heat ends.');return true;
}
function wagerWeaponDischarge(){interruptBoardTrial('Weapons discharge');if(wagerIsRunning()&&wagerState().phase==='lap')wagerLose(true)}
function wagerLose(foul=false,expired=false){
 const s=wagerState();if(s.phase!=='lap')return;
 s.phase='retry';s.time=0;s.attempt++;delete s.touchLaunch;flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 s.failure=expired?'expired':foul?'foul':'outrun';
 if(s.attempt===2&&surveyedWagerStart()&&s.gallery){
  const calls=expired?['expired']:foul?['foul']:['firstFlag','lose','keptSlip','pencil'];
  s.regrid={leg:'turn',calls:[...calls,'turnCall','coat','pocket','stitching','drinks','emptySeat','secondLamp'],heard:[]};
  addWagerTurn();
 }else if(s.attempt>2&&s.entry){
  s.closed={calls:expired?['expired','lastWord']:foul?['foul','lastWord']:['lastBook','lastSlip','lastPencil','lastWord'],heard:[]};
 }else wagerSay(expired?'expired':foul?'foul':'lose');
 notify((expired?'Gate time expired · ':'')+(s.closed?'Final heat · Hollis keeps Quill’s berth private.':s.attempt>2?'Second loss · return to the Wager to restart the event.':'Hollis offers a rematch · return to the grid.'),5000);
 selectWager();save();
}
function retryWagerEntry(){
 const entry=wagerState().entry;
 restoreShortcutStores(entry.stores);p.wagerRangeWrecks=entry.wrecks.slice();
 delete p.mission.wagerRace;p.loc=null;p.port='Battleship Wager';
 AudioDeck.stopVoice();radio=null;releaseInputs();spawnLocal();stationPage('concourse');save();
}
function flyWagerRematch(s,h,dt){
 const reset=s.regrid,grid=wagerGrid(),rivalGrid=hollisGrid();
 const outside=wagerSurveyPosition([-10514,0,-11690]);
 if(!reset.rivalTurned&&dist(h.pos,outside)<22)reset.rivalTurned=true;
 const heading=reset.rivalTurned?rivalGrid:outside,remaining=dist(h.pos,heading);
 const speed=reset.rivalTurned?Math.min(185,Math.max(12,remaining*.30)):Math.min(300,Math.max(48,remaining*.65));
 steerPatrol(h,heading,speed,dt);
 const onGrid=reset.rivalTurned&&reset.leg==='grid'&&s.time>=15&&remaining<8&&dist(flight.pos,grid)<85;
 if(onGrid){
  const last=reset.calls.indexOf('turnCall');
  if(last>=0)reset.calls.length=last+1;
  else if(reset.heard.includes('turnCall'))reset.calls.length=radio?.orderBook===reset&&radio.flightOrder===reset.calls[0]?1:0;
 }
 playFlightOrders(reset,wagerTalk,wagerSeconds);
 if(s.time<2)return;
 if(!reset.started){
  reset.started=true;if(!reset.manual&&!flight.auto)maneuver('goto',wagerObjective());
 }
 if(reset.leg==='turn'){
  const mark=wagerObjective();
  if(dist(flight.pos,mark.pos)>200)return;
  const guided=flight.auto===mark.id;
  mark.dead=true;reset.leg='grid';selectWager();
  if(guided)maneuver('goto',wagerObjective());
  save();
 }
 if(onGrid&&reset.heard.includes('turnCall')&&!reset.calls.length)stageWagerGrid();
}
function wagerRematchCameraActive(){
 const s=p?.mission?.wagerRace;
 return wagerIsRunning()&&s?.phase==='retry'&&s.regrid&&!s.regrid.manual&&s.time<20;
}
function wagerRematchCamera(){
 const t=wagerState().time;
 // Race control cuts between cameras several kilometres apart. Keep each
 // tracking offset level with the course while the hull banks beneath it.
 if(t<6){
  const arm=V.mix([24,9,21],[-13,19,56],smoothStep(t/6));
  return lookAt(V.add(flight.pos,arm),flight.pos,.70);
 }
 if(t<11){
  const h=wagerRival(),arm=V.mix([-12,7,-34],[-26,6,-2],smoothStep((t-6)/5));
  return lookAt(V.add(h.pos,arm),h.pos,.68);
 }
 // Pull back with the returning pilot. A ship that fouled farther down
 // the circuit may still be en route when the gallery feed cuts out.
 const arm=V.mix([18,8,-23],[66,43,-46],smoothStep((t-11)/9));
 return lookAt(V.add(flight.pos,arm),flight.pos,.78);
}
function foundersSpline(leg,start,end,t){
 const tangent=foundersTangents[leg-2];if(!tangent)return V.mix(start,end,t);
 return raceSpline(start,end,tangent,t);
}
function raceSpline(start,end,tangent,t){
 const u=1-t;
 return start.map((v,k)=>v*(1+2*t)*u*u+end[k]*(3-2*t)*t*t+tangent[k]*t*u*u-tangent[k+3]*u*t*t);
}
function timedRaceLeg(leg,at,entry,exit){
 const lengths=[0];
 let previous=at(0);
 for(let sample=1;sample<=20;sample++){
  const pos=at(sample/20);lengths.push(lengths[sample-1]+dist(pos,previous));previous=pos;
 }
 return {leg,at,start:at(0),end:previous,lengths,entry,exit,accel:(exit**2-entry**2)/(2*lengths[20])};
}
function slagRivalLeg(leg,difficulty){
 // Match the tangent at both sides of each timing plane. The frame normals
 // keep the approach clear even when the next stretch is much shorter.
 const apex=i=>{
  if(i<0)return V.add(wagerLongGrid(),[36,0,0]);
  const g=wagerLongGate(i);
  return V.add(g.pos,V.mul(V.basis(g.yaw,g.pitch,g.roll||0)[0],31));
 };
 const start=apex(leg-1),end=apex(leg),length=dist(start,end);
 const tangent=leg?V.mul(wagerLongGate(leg-1).gateAxis,length):V.sub(end,start);
 const slopes=[...tangent,...V.mul(wagerLongGate(leg).gateAxis,length)];
 const speed=i=>{
  if(i<0)return 120;
  if(i===0)return Math.sqrt(120**2+2*88*dist(apex(-1),apex(0)));
  const pace=difficulty==='Cadet'?465:difficulty==='Ace'?550:515;
  return i>=16&&i<=18?pace*.72:pace;
 };
 const bank=i=>{
  if(i<0||i===wagerGateCount-1)return 0;
  const a=V.unit(V.sub(apex(i),apex(i-1))),b=V.unit(V.sub(apex(i+1),apex(i)));
  return clamp(-1.2*V.cross(a,b)[1],-.78,.78);
 };
 const path=timedRaceLeg(leg,t=>raceSpline(start,end,slopes,t),speed(leg-1),speed(leg));
 path.bankIn=bank(leg-1);path.bankOut=bank(leg);
 return path;
}
function foundersRivalLeg(leg,difficulty='Pilot',portStart=true){
 // Hollis starts to port. Crossing Rook’s line to take a starboard
 // apex at the first lamp can foul a straight launch before gate one.
 const apex=i=>{
  const gate=foundersGate(i),right=V.basis(gate.yaw,gate.pitch,gate.roll)[0];
  return V.add(gate.pos,V.mul(right,portStart&&i===0?-31:31));
 };
 const point=i=>i<0?hollisGrid():apex(i);
 // Carry speed across the timing line. Hollis brakes for tight bends and
 // takes the battery straight at half speed, independent of Rook's position.
 function speed(i){
  if(i<0)return 110;
  if(i===0)return Math.sqrt(110**2+2*65*dist(point(-1),point(0)));
  if(i===16||i===17)return 150;
  if(i===wagerGateCount-1)return 300;
  const at=point(i),into=V.unit(V.sub(at,point(i-1))),out=V.unit(V.sub(point(i+1),at));
  // The limit on the straights is the same in all three classes.
  const braking=difficulty==='Cadet'?225:difficulty==='Ace'?40:120;
  return clamp(300-braking*(1-V.dot(into,out)),150,300);
 }
 const start=point(leg-1),end=point(leg);
 return timedRaceLeg(leg,t=>foundersSpline(leg,start,end,t),speed(leg-1),speed(leg));
}
function flyFoundersRival(h,s,dt){
 // Keep the original arc under a ship already moving in a pre-change save.
 const portStart=s.portStart??=!s.rivalPos;
 flyTimedRival(h,s,dt,(leg,difficulty)=>foundersRivalLeg(leg,difficulty,portStart));
}
function flyTimedRival(h,s,dt,makeLeg){
 let time=Math.max(0,(s.elapsed??s.time)-dt);
 const end=time+dt;
 while(time<end&&s.rivalPassed<wagerGateCount){
  const leg=s.rivalPassed;
  const path=h.racePath?.leg===leg?h.racePath:(h.racePath=makeLeg(leg,s.difficulty));
  // Recover velocity from the saved arc length. Integrate only up to
  // this gate, carrying the unused part of the frame into the next leg.
  const length=path.lengths[20],arc=s.rivalArc||0;
  const speed=Math.sqrt(path.entry**2+2*path.accel*arc);
  const remaining=2*(length-arc)/(speed+path.exit),crossed=remaining<=end-time;
  const step=crossed?remaining:end-time;
  const distance=crossed?length:arc+step*(speed+.5*path.accel*step);
  time=crossed?time+remaining:end;
  let section=1;while(section<20&&path.lengths[section]<distance)section++;
  const begin=path.lengths[section-1],fraction=(distance-begin)/(path.lengths[section]-begin);
  const t=(section-1+fraction)/20,at=path.at;
  const axis=V.unit(V.sub(at(Math.min(1,t+.0001)),at(Math.max(0,t-.0001))));
  h.pos=at(t);h.vel=V.mul(axis,speed+path.accel*step);h.yaw=Math.atan2(axis[0],axis[2]);h.pitch=Math.asin(clamp(axis[1],-1,1));
  if(path.bankIn!=null)h.roll=s.rivalRoll=path.bankIn+(path.bankOut-path.bankIn)*smoothStep(t);
  s.rivalPos=h.pos.slice();s.rivalVel=h.vel.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;
  s.rivalArc=crossed?0:distance;
  if(crossed){
   if(s.lapClock&&s.phase==='lap')s.lapClock.hollis[leg]=time;
   if(++s.rivalPassed===wagerGateCount)s.rivalFinish=time;
  }
 }
}
function flyWagerRival(h,s,dt){
 if(foundersRace()){flyFoundersRival(h,s,dt);return}
 if(s.rivalArc!=null){flyTimedRival(h,s,dt,slagRivalLeg);return}
 // A saved long lap from before curved flight has a position but no arc.
 // Carry it to its next gate before joining the new line.
 const gate=wagerGate(s.rivalPassed);if(!gate)return;
 const b=V.basis(gate.yaw,gate.pitch),apex=V.add(gate.pos,V.mul(b[0],31)),delta=V.sub(apex,h.pos),distance=V.len(delta);
 const pace=s.rivalPassed>=16&&s.rivalPassed<=18?360:515;
 const speed=Math.min(pace,120+s.time*88),travel=Math.min(speed*dt,distance),axis=V.unit(delta);
 if(distance>.01){
  h.vel=V.mul(axis,speed);h.pos=V.add(h.pos,V.mul(axis,travel));h.yaw=Math.atan2(axis[0],axis[2]);h.pitch=Math.asin(clamp(axis[1],-1,1));
 }
 s.rivalPos=h.pos.slice();s.rivalYaw=h.yaw;s.rivalPitch=h.pitch;
 if(distance<=travel+.01){if(s.lapClock)s.lapClock.hollis[s.rivalPassed]=s.time-dt+distance/speed;s.rivalPassed++;s.rivalArc=0;if(s.rivalPassed===wagerGateCount)s.rivalFinish=s.time-dt+distance/speed}
}
function wagerAhead(s){
 if(s.passed!==s.rivalPassed)return s.passed>s.rivalPassed;
 const gate=wagerGate(s.passed);return !gate||dist(flight.pos,gate.pos)<=dist(wagerRival().pos,gate.pos);
}
function beginWagerPayout(s,checkpoint){
 const first=s.attempt===1,voices=first?['finishGlass','finishWhistle','finishRound','finishDebt']:['secondWire','secondBet','secondClerk','finishGlass'];
 if(!checkpoint){
  saveWagerMotion();
  checkpoint={pilot:shortcutCheckpoint(),race:JSON.parse(JSON.stringify(s))};
 }
 const interfered=Object.values(s.rangeWing||{}).some(member=>member.heat===s.attempt);
 s.payout={calls:['win','concession',...(interfered?['rangeOff']:[]),'returnCourse',...voices],heard:[],checkpoint,interfered};
 if(!interfered)s.payout.cameraRelease=3;
}
function retryWagerPayout(){
 const point=wagerState().payout.checkpoint;
 const s=p.mission.wagerRace=JSON.parse(JSON.stringify(point.race));
 beginWagerPayout(s,point);p.loc=point.pilot;radio=null;AudioDeck.stopVoice();spawnLocal(true);enterFlight();restoreShortcutPilot(point.pilot);
 selectWager();save();notify('Finish-line checkpoint restored · return to the Wager.');
}
function wagerFinishCameraActive(){
 const s=p?.mission?.wagerRace;
 return wagerIsRunning()&&s?.payout&&!s.payout.manualCamera&&s.time<(s.payout.cameraRelease??Infinity);
}
function wagerFinishMark(){
 const gate=wagerGate(0),basis=V.basis(gate.yaw,gate.pitch,gate.roll);
 return V.add(gate.pos,V.mul(basis[0],31));
}
function wagerFinishCamera(){
 const s=wagerState(),t=s.time,h=wagerRival();
 if(t<3.36){
  // The quiet finish ends on this shot at three seconds. Frame Rook
  // first, then admit the starboard timing mark for a close second.
  // Use the measured split at the flag so braking can't whip the lens.
  const gate=wagerGate(0),basis=V.basis(gate.yaw,gate.pitch,gate.roll);
  const mark=wagerFinishMark();
  const atFlag=s.payout.checkpoint?.race?.rivalPos;
  const pair=atFlag?1-smoothStep(clamp((dist(atFlag,mark)-440)/260,0,1)):0;
  const pull=smoothStep(clamp((t-.25)/2.5,0,1));
  const target=V.mix(flight.pos,mark,(.34+.16*pull)*pair);
  const offset=V.mix(V.mix([23,9,49],[48,24,91],pair),V.mix([54,17,34],[164,42,81],pair),pull);
  return lookAt(mountToWorld(offset,target,basis,1),target,.73);
 }
 // When the range flight intervened, follow Hollis's concession and the
 // run back to the carrier. These cameras can be kilometres from Rook.
 if(!h.docked&&t<8.5){
  const arm=V.mix([2,7,27],[22,4,13],smoothStep((t-3.36)/5.14));
  return lookAt(V.add(h.pos,arm),h.pos,.68);
 }
 if(!h.docked&&t<15){
  const arm=V.mix([-25,7,19],[-44,6,-10],smoothStep((t-8.5)/6.5));
  return lookAt(V.add(h.pos,arm),h.pos,.76);
 }
 // Keep the last shot with the winner as the return order plays. Cut
 // straight back to the actual helm when the race channel releases it.
 const arm=V.mix([36,11,-22],[-19,6,-29],smoothStep(clamp((t-15)/9,0,1)));
 return lookAt(V.add(flight.pos,arm),flight.pos,.72);
}
function flyWagerRunout(s,h,dt,mouth){
 const u=s.payout;
 // A fixed five-second cut across the last bend sent the Mainspring
 // through battery seven. Complete the surveyed line from either of
 // the last two legs. Older saves already on final stay on final.
 u.runout??=s.time-dt<5&&s.rivalPassed>=wagerGateCount-2;
 if(!u.runout){
  if(s.time>=5)return false;
  flyFoundersRival(h,s,dt);return true;
 }
 if(s.rivalPassed<wagerGateCount){
  flyFoundersRival(h,s,dt);
  if(s.rivalPassed<wagerGateCount)return true;
 }
 // Carry the measured exit velocity through the gate and bank up over
 // the first battery. The far tangent joins the carrier approach at speed.
 u.turnAt??=s.rivalFinish<=s.time?s.rivalFinish:0;
 const elapsed=s.time-u.turnAt,duration=3;
 if(elapsed-dt>=duration)return false;
 const start=wagerFinishMark(),end=V.add(start,[650,140,170]);
 const entry=V.unit(foundersTangents.at(-1).slice(3)),exit=V.unit(V.sub(mouth,end));
 const slopes=[...V.mul(entry,duration*300),...V.mul(exit,duration*490)];
 const q=clamp(elapsed/duration,0,1),a=Math.max(0,q-.0001),b=Math.min(1,q+.0001);
 const at=t=>raceSpline(start,end,slopes,t);
 h.pos=at(q);h.vel=V.mul(V.sub(at(b),at(a)),1/((b-a)*duration));
 const axis=V.unit(h.vel);
 h.yaw=Math.atan2(axis[0],axis[2]);h.pitch=Math.asin(axis[1]);h.roll=-.52*Math.sin(Math.PI*q)**2;
 if(elapsed>duration)steerPatrol(h,mouth,490,elapsed-duration);
 return true;
}
function returnFromWager(s,h,dt){
 const u=s.payout,port=laneRoutePort('Battleship Wager');
 if(s.time>=1&&!u.idled){
  u.idled=true;if(!flight.auto){flight.cruise=false;flight.charge=0;flight.throttle=0}
 }
 const mouth=berthFrame(port).mouth;
 if(!h.docked&&!flyWagerRunout(s,h,dt,mouth)&&!updateNpcPort(h,dt)){
  const gap=dist(h.pos,mouth);
  if(gap>630)steerPatrol(h,mouth,Math.min(490,170+gap*.12),dt);
  else queueNpcBerth(h,port,true);
 }
 if(dist(h.pos,port.pos)<1200)queueFlightOrders(u,'deckOpen');
 playFlightOrders(u,wagerTalk,wagerSeconds);
 if(u.cameraRelease==null&&u.heard.includes('returnCourse'))u.cameraRelease=s.time+3;
 if(!u.clear&&u.heard.includes('deckOpen')){
  u.clear=true;if(flight.berthQueued)maneuver('dock',port);
  save();notify('The Wager has cleared your ship to dock.');
 }
 if(!u.clear||mode!=='flight')return;
 u.wait=(u.wait||0)+dt;
 if(u.wait>=25)queueFlightOrders(u,'berthReminder');
 if(u.wait<25)return;
 u.away=dist(flight.pos,port.pos)>2200?(u.away||0)+Math.min(dt,u.wait-25):0;
 if(u.away>=25){u.failed=true;save();mode='dead';AudioDeck.stopVoice();deathPage()}
}
function updateWagerRace(dt){
 const s=wagerState(),grid=wagerGrid(),h=wagerRival();if(!h)return;
 s.time+=dt;
 if(s.phase==='grid'||s.phase==='retry'){
  if(s.closed){
   const home=berthFrame(laneRoutePort('Battleship Wager')).mouth;
   if(dist(h.pos,home)>200)steerPatrol(h,home,250,dt);
   playFlightOrders(s.closed,wagerTalk,wagerSeconds);
   if(!s.closed.calls.length){s.closed.failed=true;save();mode='dead';deathPage()}
   return;
  }
  if(s.phase==='retry'&&s.attempt>2){focusId=objectiveId=laneRoutePort('Battleship Wager').id;return}
  if(s.phase==='retry'&&s.regrid){flyWagerRematch(s,h,dt);return}
  if(surveyedWagerStart()&&s.phase==='grid'){
   if(checkWagerStart(s,dt))return;
   if(s.gallery){
    flyWagerFormation(h,s,dt);playFlightOrders(s.gallery,wagerTalk,wagerSeconds);
    if(s.gallery.calls.length||dist(h.pos,hollisGrid())>8)return;
   }
  }
  if(dist(flight.pos,grid)<85&&s.time>1)stageWagerGrid();return;
 }
 if(s.phase==='countdown'){
  const show=surveyedWagerStart(),previousTime=s.time-dt;
  if(!show||previousTime<3){
  const dir=V.unit(V.sub(wagerPoint(0),grid)),q=smoothStep(clamp(s.time/3,0,1));flight.pos=V.mix(s.startPos,foundersRace()?wagerSurveyPosition([-10880,0,-11443]):V.add(grid,[-25,0,0]),q);flight.vel=[0,0,0];flight.speed=0;flight.cruise=false;flight.charge=0;
  flight.yaw=s.gridYaw+normAngle(Math.atan2(dir[0],dir[2])-s.gridYaw)*q;flight.pitch=s.gridPitch+(Math.asin(dir[1])-s.gridPitch)*q;flight.roll=s.gridRoll*(1-q);flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  }
  if(show&&checkWagerStart(s,dt))return;
  const first=s.attempt===1&&!s.falseStarts,{go,beat}=wagerGridCount(s);
  if(first&&s.time>=7&&s.time<16)wagerClaim('rules');if(first&&s.time>=16&&s.time<go-3*beat)wagerClaim('answer');
  for(const [k,n] of [['three',3],['two',2],['one',1]])if(s.time>=go-beat*n&&s.time<go-beat*(n-1))wagerClaim(k);
  if(s.time>=go){
   if(show&&s.attempt===1){s.phase='clearance';save();showWagerStart()}
   else startWagerLap(s);
  }return;
 }
 if(s.phase==='won'){
  if(s.payout){returnFromWager(s,h,dt);return}
  if(s.time>=5)wagerClaim('promise');if(s.time>=13){progressStage();save()}return;
 }
 if(s.phase!=='lap')return;
 const relativeBefore=V.sub(s.previous||flight.pos,h.pos);flyWagerRival(h,s,dt);
 const gate=wagerGate(s.passed),from=s.previous||flight.pos,fraction=gate&&wagerCrossing(from,flight.pos,gate);s.previous=flight.pos.slice();
 if(surveyedWagerStart()&&s.time-dt+(fraction??1)*dt-(s.gateStart||0)>30){wagerLose(false,true);return}
 if(s.missed===s.passed&&gate&&!frameReturn(s,gate)){
  clearFrameMiss(s);s.reentry=s.passed;
 }
 if(gate&&fraction==null&&missedFrame(s,gate,from)){
  sound('wager-frame',{kind:'miss',speed:Math.abs(V.dot(flight.vel,gate.gateAxis)),pan:-V.dot(s.missSide,flight.direction[0])});
  save();notify('Missed gate '+(s.passed+1)+' · '+missedFrameHint(s,gate));
 }
 if(fraction!=null){
  readQuayLamps(s,gate,from,fraction);
  if(s.lapClock)s.lapClock.rook[s.passed]=s.time-dt+fraction*dt;
  s.passed++;s.gateStart=s.time-dt+fraction*dt;clearFrameMiss(s);
  const won=s.passed===wagerGateCount&&(s.rivalFinish==null||s.gateStart<=s.rivalFinish);
  const offset=V.sub(V.mix(from,flight.pos,fraction),gate.pos);
  sound('wager-frame',{kind:won?'finish':'pass',speed:Math.abs(V.dot(flight.vel,gate.gateAxis)),pan:V.dot(offset,flight.direction[0])/gate.scale});
  if(won){
   s.phase='won';s.finish=s.time-dt+fraction*dt;s.time=0;flight.auto=null;p.hollisTime=s.finish;
   if(surveyedWagerStart())beginWagerPayout(s);else wagerClaim('win');
   selectWager();save();return;
  }
  if(s.passed===6)wagerClaim(wagerAhead(s)?'qLead':'qTrail');
  if(s.passed===11)wagerClaim(wagerAhead(s)?'hLead':'hTrail');
  if(!foundersRace()&&s.passed===16)wagerClaim('guns');
  if(s.passed===18&&(!foundersRace()||s.rangeLive))wagerClaim('object');
  selectWager();save();
 }
 if(foundersRace())updateFoundersBatteries(s,h);
 if(s.rivalFinish!=null||segmentGap(relativeBefore,V.sub(flight.pos,h.pos),[0,0,0])<8)wagerLose(s.rivalFinish==null);
}
function updateFoundersBatteries(s,h){
 if(surveyedWagerStart()&&s.attempt>1&&!s.rematchWingDecided){
  if(s.passed>=13){s.rematchWingDecided=true;callWagerWing(s,13)}
  else if(s.rivalPassed>=13||dist(h.pos,wagerGate(12).pos)<300)s.rematchWingDecided=true;
 }
 if(s.rangeLive)return;
 if(s.attempt>1){
  if(s.passed<11&&s.rivalPassed<11)return;
 }else{
  // On the first lap Hollis can call the guns only if Rook beats him to
  // one of the three firing marks. The rival's trigger uses a 300 m sphere.
  const checks=s.rangeChecks??={};
  for(const passage of [16,18,20]){
   if(checks[passage])continue;
   if(s.passed>=passage){s.rangeLive=true;if(surveyedWagerStart())callWagerWing(s,passage);break}
   if(s.rivalPassed>=passage||dist(h.pos,wagerGate(passage-1).pos)<300)checks[passage]=true;
  }
  if(!s.rangeLive)return;
 }
 s.rangeLive=true;wagerClaim('guns');save();
}
function callWagerWing(s,mark){
 const far=mark===20,anchor=wagerSurveyPosition(far?[-8632,300,-12570]:[-12425,300,-13300]);
 const wing=s.rangeWing??={};
 for(let i=0;i<2;i++){
  const key=s.attempt+'-'+i;
  wing[key]??={heat:s.attempt,slot:i,pos:V.add(anchor,[i*65,0,i*45]),yaw:far?-Math.PI/2:Math.PI/2};
 }
 restoreWagerWing();save();
}
function restoreWagerWing(){
 const wing=p.mission?.wagerRace?.rangeWing;
 if(!wing||p.system!=='Dublin')return;
 for(const [key,slot] of Object.entries(wing)){
  if(slot.gone||world.some(e=>e.wagerWing===key))continue;
  const e=makeEnemy(slot.pos.slice(),true,slot.slot,{enemyName:'Wager range flight '+(slot.slot+1),model:28});
  Object.assign(e,{wagerWing:key,passSlot:slot.slot,yaw:slot.yaw},slot.ship);
  if(slot.berth)e.npcPort={...slot.berth,port:laneRoutePort('Battleship Wager').id,ticket:++portQueueTicket};
 }
}
function wagerWingHostile(e){
 const s=p.mission?.wagerRace;
 return !e.dead&&!e.docked&&wagerIsRunning()&&s.phase==='lap'&&s.rangeWing?.[e.wagerWing]?.heat===s.attempt;
}
function flyWagerWing(e,dt){
 if(e.docked)return;
 if(!wagerWingHostile(e)){
  if(updateNpcPort(e,dt))return;
  const port=laneRoutePort('Battleship Wager'),mouth=berthFrame(port).mouth;
  if(dist(e.pos,mouth)>640)steerPatrol(e,mouth,300,dt);
  else queueNpcBerth(e,port,true);
  return;
 }
 const offset=V.mul(flight.direction[0],e.passSlot?48:-48);
 const intercept=V.add(V.add(flight.pos,V.mul(flight.vel,1.2)),offset);
 if(dist(e.pos,flight.pos)>750){steerPatrol(e,intercept,340,dt);return}
 prepareNpc(e);e.fire-=dt;e.slow=Math.max(0,e.slow-dt);
 flyCombatPass(e,flight.pos,dt,e.passSlot);
 updateNpcEquipment(e,V.unit(V.sub(flight.pos,e.pos)),dt,flight);fireCombatSalvo(e,flight.pos,null,dt);
}
function wagerRangeHot(platform){
 const race=p?.mission?.wagerRace;
 return wagerIsRunning()&&race?.phase==='lap'&&(foundersRace()?!!race.rangeLive:race.passed>=16)&&(!platform||!!platform.foundersBattery===foundersRace());
}
function fireWagerPlatform(e,dt){
 if(!wagerRangeHot(e))return;
 e.fire-=dt;const delta=V.sub(flight.pos,e.pos);
 if(e.fire>0||V.len(delta)>1000)return;
 const lead=V.add(flight.pos,V.mul(flight.vel,.24)),axis=V.unit(V.sub(lead,e.pos));e.fire=1.45;
 launchBolt(e.pos,V.mul(axis,430),{who:'enemy',source:e.id,ttl:2.6,damage:4,col:'#f4af5e',weaponKind:'laser',radius:1.4});
}
function wagerGridCameraActive(){
 const s=p?.mission?.wagerRace;return wagerIsRunning()&&s?.phase==='countdown'&&!s.manualCamera&&(s.attempt===1?s.time<23:s.rematchFilm&&s.time<11);
}
function wagerStartSweep(eye){
 // The nearer hull changes during the pass. Split the two sight lines
 // instead of looking at the midpoint in space, which favours the far ship.
 const rival=wagerRival(),rays=[V.sub(flight.pos,eye),V.sub(rival.pos,eye)],radii=[pilotModelRadius(),rival.r];
 const forward=V.unit(V.add(V.unit(rays[0]),V.unit(rays[1])));
 const right=V.unit(V.cross([0,1,0],forward)),up=V.cross(forward,right);
 const spread=(r,a,b)=>Math.asin(Math.min(.99,r/Math.hypot(a,b)));
 let top=-Infinity,bottom=Infinity;
 for(const [i,ray] of rays.entries()){
  const y=V.dot(ray,up),z=V.dot(ray,forward),angle=Math.atan2(y,z),half=spread(radii[i],y,z);
  top=Math.max(top,angle+half);bottom=Math.min(bottom,angle-half);
 }
 // Put the hulls between the gallery controls and radio subtitles. Ease
 // out of the normal lens rather than switching zoom at a hard threshold.
 const fit=Math.tan((top-bottom)/2)/.58,normal=Math.tan(.45);
 const lens=Math.max(normal,fit)+Math.max(0,.18-Math.abs(normal-fit))**2/.72;
 const pitch=(top+bottom)/2-Math.atan(.09*lens);
 const aim=V.add(forward,V.mul(up,Math.tan(pitch))),view=V.unit(aim);
 let width=0;
 for(const [i,ray] of rays.entries()){
  const x=Math.abs(V.dot(ray,right)),z=V.dot(ray,view);
  width=Math.max(width,Math.tan(Math.atan2(x,z)+spread(radii[i],x,z)));
 }
 return lookAt(eye,V.add(eye,aim),2*Math.atan(Math.max(lens,width*innerHeight/(.84*innerWidth))));
}
function wagerRematchGridCamera(t,grid,target){
 // Cut to the gallery's lens for this eleven-second broadcast. The pilot's
 // seat is inside the ship, so interpolating to or from it crosses the hull.
 const h=wagerRival(),portrait=mountToWorld([11,4,13],h.pos,V.basis(h.yaw,h.pitch,h.roll),1);
 const wide=V.add(grid,[88,32,-120]);
 const portraitLens=.54;
 if(t<=3)return lookAt(portrait,h.pos,portraitLens);
 if(t>=9)return lookAt(wide,target,.72);
 // Orbit the Mainspring through the near-reversal in bearing. Open the
 // distance geometrically for even magnification and rise over Rook's lane.
 const a=V.sub(portrait,h.pos),b=V.sub(wide,h.pos),u=smoothStep((t-3)/6);
 const start=Math.atan2(a[0],a[2]),yaw=start+normAngle(Math.atan2(b[0],b[2])-start)*u;
 const ra=V.len(a),rb=V.len(b),range=ra*(rb/ra)**u;
 const elevation=(1-u)*Math.asin(a[1]/ra)+u*Math.asin(b[1]/rb)+.24*Math.sin(Math.PI*u);
 const eye=V.add(h.pos,V.mul(V.basis(yaw,elevation)[2],range));
 // Widen the composition only once the camera has cleared Rook.
 const aim=V.mix(h.pos,target,smoothStep(clamp((u-.54)/.46,0,1)));
 return lookAt(eye,aim,portraitLens+(.72-portraitLens)*u);
}
function wagerGridCamera(chase){
 const s=wagerState(),grid=wagerGrid(),sweep=clamp(s.time/23,0,1),target=V.mix(flight.pos,wagerRival().pos,.55);
 if(s.attempt===2)return wagerRematchGridCamera(s.time,grid,target);
 const eye=V.add(grid,[90-185*sweep,18+12*Math.sin(sweep*Math.PI),-69-30*Math.sin(sweep*Math.PI)]);
 let view;
 if(foundersRace()){
  // Bow the dolly track out around Hollis as the two ships line up.
  eye[2]-=22*Math.max(0,1-((s.time-13)/6)**2)**2;
  view=wagerStartSweep(eye);
 }else view=lookAt(eye,target,.90);
 const shot=blendCamera(s.gridCameraEntry||chase,view,smoothStep(clamp(s.time/2,0,1)));
 return blendCamera(chase,shot,smoothStep(clamp((23-s.time)/2,0,1)));
}
function turningToWagerFrame(s,gate){
 return s.reentry===s.passed&&gate&&V.dot(flight.direction[2],V.unit(V.sub(gate.pos,flight.pos)))<.92;
}
function wagerControl(){
 if(mode!=='flight'||!wagerIsRunning()||transit||warp||flight.sequence||flight.dockingWait)return;
 const s=wagerState(),e=wagerObjective();
 if(!e||e.dead||s.closed)return;
 const offer=(key,label)=>({label,action:'wagerhelm:'+key+'/'+s.attempt+'/'+s.phase+'/'+e.id+(s.phase==='lap'?'/'+s.passed+(key==='KeyC'&&(flight.cruise||flight.charge)?'/cancel':''):'')});
 if(s.phase==='lap'){
  if(s.missed===s.passed&&frameReturn(s,e)||turningToWagerFrame(s,e)){
   if(flight.cruise||flight.charge)return offer('KeyC','Cancel cruise');
   if(target()!==e)return offer('KeyN','Select gate '+(s.passed+1));
   return;
  }
  if(!flight.cruise&&!flight.charge&&!(p.cruiseDisabled>0))return offer('KeyC','Engage cruise');
  return;
 }
 const home=s.phase==='won'||s.phase==='retry'&&s.attempt>2;
 if(home){
  if(flight.auto===e.id&&(flight.autoMode==='dock'||flight.berthQueued))return;
 }else{
  if(!['grid','retry'].includes(s.phase)||flight.auto===e.id||dist(e.pos,flight.pos)<(s.regrid?.leg==='grid'?85:50)||s.regrid&&!s.regrid.started)return;
 }
 if(target()!==e)return offer('KeyN','Select '+DisplayNames.text(e.name));
 if(home)return offer('F3',s.payout&&!s.payout.clear?'Request a berth':'Dock at the Wager');
 return offer('F2',s.regrid?.leg==='turn'?'Go to the outside turn':'Go to the grid');
}
function wagerHelm(key){
 if(wagerControl()?.action!=='wagerhelm:'+key)return;
 const command=key.split('/')[0],s=wagerState();
 // The touch start doubles as the throttle lever. A disruption should
 // drop the drive to normal thrust. Leave all later lever choices alone.
 if(command==='KeyC'&&navigator.maxTouchPoints>0&&!s.passed&&s.missed==null&&s.reentry==null&&
    !flight.throttle&&!flight.cruise&&!flight.charge&&!s.touchLaunch){
  setCockpitThrottle(100);s.touchLaunch=true;
 }
 keyFlight(command,{});
}
// Compare only laps in progress, using the interpolated time each ship
// crossed the same plane. Neither a predicted finish nor raw separation
// around a bend measures a racing split.
function wagerSplit(s){
 const clock=s.lapClock;
 if(!clock)return 'Waiting for timing data';
 for(let i=Math.min(s.passed,s.rivalPassed)-1;i>=0;i--){
  const a=clock.rook[i],b=clock.hollis[i];
  if(!Number.isFinite(a)||!Number.isFinite(b))continue;
  const gap=Math.abs(a-b);
  return 'At gate '+(i+1)+' · '+(gap<.005?'Level':(a<b?'Rook':'Hollis')+' by '+gap.toFixed(2)+' s');
 }
 return 'Waiting for both ships at a gate';
}
function wagerTiming(s){
 const lap=s.phase==='lap',finish=s.phase==='won';
 const mark=lap?'Gate '+(s.passed+1)+' / '+wagerGateCount:finish?'Rook wins':'Heat '+s.attempt;
 const clock=lap?s.time:finish?s.finish:null;
 const orders=!lap&&wagerOrders();
 return {clock:clock==null?mark:clock.toFixed(2)+' s',
  gate:lap?mark+(surveyedWagerStart()?' · '+wagerTimeLeft(s).toFixed(1)+' s left':''):orders[0],
  split:lap||finish?wagerSplit(s):orders[1]};
}
function wagerTimeLeft(s){return Math.max(0,30-s.time+(s.gateStart||0))}
function wagerGridCount(s){
 const normal=s.attempt===1&&!s.falseStarts,briefed=surveyedWagerStart();
 return {go:normal?33:briefed?15:10,beat:briefed?3:2.4};
}
function wagerClockButton(button,s){
 const lap=s.phase==='lap',count=s.phase==='countdown';
 let text='Race card',urgent=false;
 if(count){
  const {go,beat}=wagerGridCount(s);
  const remaining=Math.ceil((go-s.time)/beat);
  urgent=remaining<=3;
  text=urgent?'Count '+Math.max(1,remaining):'Hold on grid';
 }else if(lap){
  const limited=surveyedWagerStart();
  urgent=limited&&wagerTimeLeft(s)<10;
  text='G'+(s.passed+1)+' · '+(limited?wagerTimeLeft(s):s.time).toFixed(1)+' s';
 }else if(s.phase==='won')text='Win '+s.finish.toFixed(1)+' s';
 else if(s.phase==='retry')text=s.attempt>2?'Return':'Rematch';
 if(button.textContent!==text)button.textContent=text;
 button.dataset.urgent=String(urgent);
}
function wagerOrders(){
 const s=wagerState();
 if(s.closed)return ['Final heat closed','Hollis is returning to the Wager.'];
 if(s.phase==='lap')return ['Gate '+(s.passed+1)+' of '+wagerGateCount+' · '+(wagerAhead(s)?'Rook leads':'Hollis leads'),(s.missed===s.passed||turningToWagerFrame(s,wagerGate(s.passed))?missedFrameHint(s,wagerGate(s.passed)):s.time.toFixed(1)+' s · '+(flight.cruise?'Fly through the lit frame':p.cruiseDisabled>0?(navigator.maxTouchPoints>0?'Cruise out · Helm → Boost':'Cruise out · Boost (Tab)'):navigator.maxTouchPoints>0?(flight.charge?'Charging · Helm → Boost':'Tap Engage cruise'):flight.charge?'Boost (Tab) while charging':'Cruise (C) through the lit frame'))+(surveyedWagerStart()?' · '+Math.ceil(wagerTimeLeft(s))+' s to gate':'')];
 if(s.phase==='countdown'){const {go,beat}=wagerGridCount(s);return ['Hold on the grid',s.time>=go-3*beat?String(Math.max(1,Math.ceil((go-s.time)/beat))):'Race control has the channel']}
 if(s.phase==='grid'&&s.falseStarts)return ['False start · return to the grid','A second early crossing disqualifies your ship.'];
 if(s.phase==='grid'&&s.gallery){
  if(dist(flight.pos,wagerGrid())<=50)return ['Hold at the starting grid.','Wait for Hollis and the starting call.'];
  const left=Math.max(0,Math.ceil(65-(s.gridAway||0)));
  return ['Reach the grid · '+left+' s',flight.auto===wagerObjective()?.id?'Autopilot is taking you to the grid.':'Objective (N) → Go To (F2)'];
 }
 if(s.phase==='retry'&&s.attempt<=2&&s.regrid?.leg==='grid'&&dist(flight.pos,wagerGrid())<85){
  const rival=wagerRival(),gap=rival&&dist(rival.pos,hollisGrid());
  return ['Rematch · Hold at the starting grid',gap>8?'Waiting for Hollis · '+displayDistance(gap)+' to his start':'Wait for race control to start the count.'];
 }
 if(s.phase==='retry')return s.attempt>2?['Return to the Wager','Dock to restart the event from the landing deck.']:[(s.failure==='expired'?'Gate timed out':s.failure==='foul'?'Foul':'Hollis won')+' · Rematch',s.regrid?.leg==='turn'?'Follow the outside turn back to the grid.':'Return to the starting grid.'];
 if(s.phase==='clearance')return ['Acknowledge and race to start the clock.',navigator.maxTouchPoints>0?'Orders → Engage cruise':'Cruise (C) · Boost (Tab) while charging.'];
 if(s.phase==='won'){
  const win='Rook wins · '+s.finish.toFixed(1)+' s',u=s.payout;
  if(u&&!u.clear&&flight.berthQueued&&getE(flight.auto)?.wagerShip)return [win,'Berth requested. Wait for deck clearance.'];
  if(flight.autoMode==='dock'&&getE(flight.auto)?.wagerShip)return [win,'Docking to meet Hollis on the deck.'];
  if(u?.away>0)return ['Return within 2.2 km · '+Math.max(0,Math.ceil(25-u.away))+' s','Objective (N) → Dock (F3) at the Wager'];
  return [win,u&&!u.clear?'Request a berth · Objective (N) → Dock (F3)':'Meet Hollis · Objective (N) → Dock (F3)'];
 }
 return ['Meet Hollis at the grid','Fly alongside his ship.'];
}
