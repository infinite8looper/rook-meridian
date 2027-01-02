'use strict';

const wayfarerTalk={
 identify:['Van Esch','This is Beckford Research. Your lead ship is inside my buoy line. Are you in trouble?'],
 manifest:['Red One','We watched them land, Doctor. Transmit your docking book and put both pilots on this channel.'],
 target:['Red One','Then keep your people away from the windows. Red flight, mark the two ships outside the station.'],
 recognition:['Kade','Rook, look at the paint under their wings. Those are the same ships that fired on the boats at Hearth.'],
 batteries:['Van Esch','I still have the test batteries. I can keep these fighters busy. Get out while I can see where you are.'],
 cruisers:['Van Esch','Three cruisers out beyond the collectors. I can read the number on the first one. That’s the Inquest.'],
 breach:['Van Esch','Pressure door is shut now. Nami, you remember which switch to pull. Go.'],
 surrender:['Red One','Commander Kade, your commission is still on record. Shut down and I can take you aboard under your own name.'],
 pursuitOrder:['Red One','All flights, break from the collectors. Follow the two departing ships to the edge of the field.'],
 figures:['Kade','I’ve got his first buoy. Look between the two dark rocks ahead. There should be a gate light.'],
 firstThrough:['Elias Rook','I see it, Nami. You go through first. I’ll be right behind you.'],
 seize:['Red One','Beckford, lock your collar doors. Two people in your care are named on my warrant. Keep them there.'],
 claim:['Van Esch','Captain, this is a registered civilian laboratory. Those pilots are my guests. I still have the charter here if you want the number.'],
 fire:['Red One','Battery two, open the pressure hull below the dish. Fighters, keep the fugitives away from the collar.'],
 stay:['Kade','Rook, I told him there was room. I’m going back around. Cover my turn.'],
 pickup:['Kade','Doctor, bring your bag down. I can put my cockpit beside the lock and you can step across.'],
 refuse:['Van Esch','Nami, the door behind me is hot to the touch. I want you to read back the first three figures on that gate card.'],
 read:['Elias Rook','Four, eight, two. Doctor, the last figure is in pencil.'],
 final:['Van Esch','Eight. I wrote it on the day the first boat came through. Nami was twelve. She wanted to pull the switch.'],
 silent:['Kade','I’m here, Doctor. I can see the room where you kept the cups. Doctor?'],
 chase:['Red One','The second flight has them. Bring both ships back to Hearth.'],
 gate:['Kade','He let me pull it, Rook. He stood behind me with his hands over mine. Come on. We’ll use his figures.'],
 crossing:['Kade','The survey ring is taking current. See you on the other side.'],
 wake:['Kade','There you are. I kept looking for a third ship in the ring. I knew he was still in the lab.'],
 shadows:['Kade','Four pairs on the scope. Look behind us, Rook. Two of them have already crossed our wake.'],
 answerWrit:['Kade','Read the bottom of that warrant, Rook. There’s a price for the engines and no price for the crew. Break off.'],
 driveOrder:['Writ Seven','Leave their cabins alone. I need both drive numbers legible when I file the claim.'],
 receipt:['Writ Seven','Keep that receipt handy. I’ll be asking for the names of everyone who flew with you today.'],
 owe:['Kade','You could have let them take us. Why put your people through that for strangers?'],
 daughterFour:['Mair Bell','She counts us twice. Four cutters and two visitors tonight. If she asks your names, tell her I already know them.'],
 lanternChart:['Mair Bell','See the cut in the ice below that long shadow? My father sank the first shaft there. The old ore lift still runs. Follow my lights.'],
 mineLight:['Kade','I see her lamp. She’s flashing the number of ships she can see. Mair, does the pilot answer?'],
 mineClear:['Mair Bell','Give her one flash. That’ll do. Lantern has the count. Your berth is the lower collar, right under the hoist.'],
 bound:['Kade','My shoulder belt won’t release. I think I’ve bent the seat. There’s a repair berth at Slate Anchor. Head that way.'],
 bounty:['Writ Seven','Nami Kade, cut your engines. The warrant pays for the ship as well. I’d appreciate finding it in one piece.'],
 beware:['Elias Rook','Two on your tail. That one under your wing is lining up on the drive.'],
 shelter:['Mair Bell','Writ Seven, you’re inside our markers. Last winter you took my tow pilot with a paying passenger aboard. You can go home empty today.'],
 decline:['Writ Seven','You have my receipt for that pilot. There’s money here for both of us if you stand aside.'],
 join:['Mair Bell','I had to tell his little girl where he’d gone. Cutters, break them off those two ships.'],
 clearWrit:['Kade','My scope’s clear.'],
 hiddenShaft:['Mair Bell','The Navy still lists our shaft as flooded. We take ships through the old lift. You can work on your engines there in peace.'],
 invite:['Mair Bell','Set a course for Lantern Anchor. Come in behind me so the lookout can count us. We have a press for that bent seat.'],
 door:['Mair Bell','You can keep your sidearm. Could one of you hold this bolt while I get the socket on it?'],
 bolt:['Kade','Here. That pilot you mentioned outside. Did he ever get home?'],
 child:['Mair Bell','No. His daughter lived with us that winter. She’s at the traffic desk now. She knows which ships I used to run with.'],
 lamp:['Elias Rook','I wondered who was flashing that little lamp when we came in.'],
 daughter:['Mair Bell','She counts us twice. Tonight she has all three cutters and the pair of you. I’ll leave your names out of the book.'],
 lost:['Mair Bell','She still has a lamp lit for the cutters we lost. I’ll go up and sit with her when we’ve got your seat straight.'],
 price:['Kade','Look at the new warrant. A million credits for a piece of stone and the people who touched it. We need to find Quill.'],
 routes:['Mair Bell','You can have the Greyhaven and Scholar’s Reach fixes. Browse the racks, mend what you can, then come up on my channel outside.'],
 twoFixes:['Kade','Rook, check the two fixes I just sent. The one below the ice goes to Greyhaven. The other will put me within reach of Quill.'],
 newPrice:['Kade','I read the rest of that warrant at the traffic desk. They’ve arrested people who only handled the shipping papers.'],
 papers:['Elias Rook','Then we’d better learn what that stone is before they start knocking on doors back home.'],
 scramble:['Mair Bell','I’ve got four of them above the hoist. Clear the collar. Dispatch, get our intercept boats out one at a time.'],
 challenge:['Directorate examiner','Lantern control, shut down your batteries and release the two fugitives. Your collar is under my guns.'],
 batteryNet:['Lane control','Three gun platforms on my board. I’ve handed them the tracks. Keep your boats clear of their fire.'],
 rescueDeck:['Lane control','Hoist crew, get those pressure doors shut. Leave me the wire through to the collar.'],
 refusal:['Kade','Lantern is full of people who cut ice for a living. You want my ship, come after me.'],
 firstDown:['Lane control','Lantern desk to the boats. One heavy down. I still have three returns.'],
 secondDown:['Lane control','Two left on my glass. Watch the dark side of the hoist.'],
 fieldClear:['Lane control','Four down. Hoist boats, come home one at a time. I have the lamp on for you.'],
 mineHit:['Mair Bell','The comms gallery’s burning. I can hear you on the hoist line. Keep transmitting.'],
 home:['Elias Rook','There’s an equipment man on Greyhaven. He kept a bed over the shop for me for nine years. I know which stair creaks.'],
 second:['Mair Bell','Four heavy ships just cleared the ice. Those aren’t warrant boats. They’re coming straight for the lantern.'],
 artifact:['Kade','Directorate fighters. They were over Pale Reach, too. Keep them off her people.'],
 farewell:['Mair Bell','That last ship broke up outside our markers. You have both fixes. The next time you see a lamp in this field you’ll know whose it is.'],
 split:['Kade','I’m going on to Scholar’s Reach for Quill. Keep the stone, and go to your friend on Greyhaven. Two ships taking the same hole will undo everything she did for us.'],
 wait:['Elias Rook','Nami. When you get there, call me. You don’t have to have news.'],
 promise:['Kade','All right. Even if I’ve got nothing. I’ll call.'],
 outlawNews:['Kade','Rook, Ward reached me on the capital relay. They’ve sealed the evidence rooms and put our faces on every patrol screen. Your old registration is in that bulletin.'],
 quietApproach:['Kade','I made it to Scholar’s Reach. Quill’s rooms are empty. I’ll ask around. Go see your friend and keep your radio quiet on the way down.'],
 knock:['Tobin','Whoever you are, give the door a lift before you push. That hinge has been hanging since my apprentice left.'],
 hinge:['Elias Rook','It hung like that when your apprentice arrived. There’s a washer under the cash drawer you kept meaning to put in.'],
 welcome:['Tobin','Well, look what the weather’s dragged in. Turn round, Elias. You’re bleeding through that jacket. Sit down.'],
 case:['Tobin','The harbour watch came twice today. I kept thinking, if my boy’s in that much trouble, why hasn’t he come home?'],
 tell:['Elias Rook','A man put a stone in my hand and died before he could tell me why. A friend let us out through his back door. He died there, too.'],
 quiet:['Elias Rook','I’ve brought trouble to two people who opened a door for me. Give me a minute before I tell you the rest.'],
 answer:['Tobin','Tell me the man’s name, then. You don’t have to tell me what the thing does. We can at least put the kettle on for somebody by name.'],
 kettle:['Tobin','Take all night. I used to sit on that same step after the yard shut down. You’d bring me a cold cup because you weren’t tall enough to reach the stove.'],
 box:['Tobin','Lift the tray in your old tool tin. Twenty-five thousand. That’s your half of the shop’s first engine rebuild. I never could get a forwarding address.'],
 loan:['Elias Rook','You wrote my name in the book for that? All I did was scrape the gasket.'],
 gift:['Tobin','For three days, Elias. Buy another ship if you want to change your silhouette. Or fix the one you love. Your money, your call.'],
 ledger:['Elias Rook','His name was Van Esch. I brought the station log out. Forty names on the first page, then his signature every day for eleven years.'],
 name:['Elias Rook','Doctor Van Esch. I never asked his first name. I thought we’d go back for those coats.'],
 call:['Kade','Rook, still no sign of Quill. I’ve got no news, and I’m calling anyway. I remembered what I promised.']
};

const surveyPositions={'New York|Magellan':[-52600,920,-56400],'Magellan|New York':[-25600,400,-29200],'Magellan|Leeds':[13100,-490,21700],'Magellan|Manchester':[-8900,520,10800]};
const beckfordPosition=[-44500,470,-43500];
function beckfordSite(){return p.cressetSurvey?slateSurveyPoint(-10216,0,77380):beckfordPosition.slice()}
function surveyGate(destination){return world.find(e=>e.destination===destination&&e.kind===(destination==='Magellan'?'gate':'hole'))}
function repairWayfarerHull(e,fraction){
 if(e)e.health=Math.min(e.maxHealth,e.health+fraction*e.maxHealth);
}
function outlawStage(){return step()?.wayfarer}
function outlawState(){
 const m=p.mission;
 if(m.outlaw?.leg!==outlawStage()){
  m.outlaw={leg:outlawStage(),age:0,cue:0,lost:[],ships:{}};
  if(m.lanternDeparture&&m.outlaw.leg==='raid')resetLanternRaid(m.outlaw);
  if(m.collectorSurvey&&m.outlaw.leg==='siege')m.outlaw.collector={hits:0,calls:[],heard:[],fittedPatrol:true};
 }
 const s=m.outlaw;
 if(p.wayfarerSurvey&&s.leg==='hunters'&&!s.ice&&!s.age&&!s.cue&&!s.engaged)s.ice={calls:[],heard:[]};
 return s;
}
function outlawShip(role){return world.find(e=>e.outlawRole===role&&!e.dead&&!e.docked)}
function outlawGroup(){return world.filter(e=>e.outlawRole&&!e.dead&&!e.docked)}
function snapshotOutlaws(){
 const s=p?.mission?.outlaw;if(!s||p.system!==p.mission.system)return;
 if(step()?.refugeRoom==='lantern'){
  const guides=world.filter(e=>e.lanternGuide);
  if(s.ice&&guides.length)saveIceHelm(s.ice);
  for(const e of guides)s.ships[e.lanternGuide]={...(e.cutterFit?{...storyCombatCondition(e),...iceStores(e)}:e.commandFit?storyCombatCondition(e):{}),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,docked:!!e.docked,...(e.npcPort?{portVisit:{...e.npcPort,port:undefined}}:{})};
  return;
 }
 if(s.leg!==outlawStage())return;
 if(s.raid){saveLanternRaid(s);return}
 for(const e of outlawGroup())s.ships[e.outlawRole]={...storyCombatCondition(e),...(e.writFit||e.cutterFit?iceStores(e):{}),...(s.collector||s.ice?npcDriveSnapshot(e):{}),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,fire:e.fire,...(e.collectorCruiser?{batteries:e.batteries,batteryReload:e.batteryReload,batteryTube:e.batteryTube}:{}),pass:e.pass};
 if(s.collector&&mode==='flight')rememberCollectorHelm(s.collector);
 if(s.ice&&outlawShip('kade'))saveIceHelm(s.ice);
}
function outlawActor(role,name,model,pos,hull,faction,foe=false,options={}){
 const s=outlawState();if(s.lost.includes(role)||outlawShip(role))return;
 const command=p.mission.commandVariant&&(role==='kade'||role==='inbound')?issueKadeCommand():null;
 const carried=command&&(role==='inbound'?p.mission.lanternDeparture?.incoming:s.leg!=='raid'?p.mission.commandCrossing:null);
 return add(foe?'enemy':'traffic',name,pos,{mission:true,outlawRole:role,outlawFoe:foe,model,r:8,scale:3.1,health:hull,maxHealth:hull,shield:foe?45:110,
  faction,gunIndex:foe?4:6,fire:2,t0:role.length,...options,...command,...carried,...s.ships[role]});
}
function outlawFix(){
 const leg=outlawStage();
 if(leg==='siege')return beckfordSite();
 if(leg==='hunters'){
  const inbound=world.find(e=>e.kind==='gate'&&e.destination==='New York');
  return V.mix(inbound.pos,laneRoutePort('Freeport 4').pos,.48);
 }
 return laneRoutePort('Mactan Base').pos;
}
function buildOutlawGroup(){
 if(p.system==='Magellan')motorCast.preload(['lookout']);
 const s=outlawState(),leg=s.leg,fix=outlawFix(),at=(x,y,z)=>V.add(fix,[x,y,z]);
 if(s.raid){
  buildLanternRaid(s);restoreLanternHeavyRounds(s);
  if(s.raid.shutter){const d=s.raid.shutter;raidPort().shutterCycle={start:worldClock+d.start,until:worldClock+d.until,from:d.from}}
  return outlawObjective();
 }
 if(leg==='siege')world=world.filter(e=>e.formerEscapeRole!=='kade');
 const kadeStart=leg==='hunters'&&!s.engaged?world.find(e=>e.kind==='gate'&&e.destination==='New York').pos:fix;
 if(!s.collector&&!s.ice&&!s.departed)outlawActor('kade','Nami Kade',6,V.add(kadeStart,[130,80,160]),630,'Liberty Security Force');
 if(s.ice)buildIceInterception(s);
 else if(s.collector)buildCollectorFleet(s);
 else if(leg==='siege'){
  for(let i=0;i<2;i++)outlawActor('cruiser'+i,['CNS Inquest','CNS Docket'][i],35,at(i?520:-410,90+i*84,300),1400,'Liberty Navy',true,{capital:true,escapeBattery:true,blockadeFoe:true,r:40,scale:17,gunIndex:reliefGunIndex()});
  for(let i=0;i<(s.pursuit?6:3);i++){
   const pos=i<3?at(-220+i*205,180,480+i*35):V.add(surveyGate('Magellan').pos,[(i-4)*155,110,430]);
   outlawActor('patrol'+i,'Beckford patrol '+(i+1),6,pos,118,'Liberty Navy',true);
  }
 }else{
  const hunters=leg==='hunters';
  if(s.engaged||!hunters&&s.cue>=2)for(let i=0;i<4;i++)outlawActor('wing'+i,hunters?['Writ Seven','Writ Three','Writ Eight','Writ Nine'][i]:'Directorate heavy '+(i+1),
   hunters?18:22,at((i-1.5)*145,100+i*23,-365-i*50),hunters?105:160,hunters?'Bounty Hunters Guild':'Rheinland Military',true);
  if(s.aided||!hunters)for(let i=0;i<(!hunters&&p.lanternFour?4:3);i++){
   if(!hunters&&p.lanternMissing?.includes('cutter'+i))continue;
   outlawActor('cutter'+i,lanternPilots[i],i?24:25,at(-340+i*125,70,310+i*52),i?230:490,'Lane Hackers');
  }
 }
 return outlawObjective();
}
function outlawObjective(){
 const s=outlawState();
 if(s.raid){
  if(s.open)return surveyGate('Leeds');
  if(s.raid.far>0&&(!s.raid.incoming||raidFoes().length))return outlawShip('kade')||raidPort();
  return raidFoes()[0]||outlawShip('kade')||raidPort();
 }
 if(s.collector)return s.open?surveyGate('Magellan'):outlawShip('kade');
 if(s.leg==='siege')return s.open?surveyGate('Magellan'):outlawShip('patrol0')||outlawGroup().find(e=>e.outlawFoe&&!e.capital)||outlawShip('kade');
 if(s.leg==='hunters'&&!s.engaged&&!s.ice?.hail)return laneRoutePort('Freeport 4');
 if(s.leg==='raid'&&s.open)return surveyGate('Leeds');
 return outlawGroup().find(e=>e.outlawFoe)||outlawShip('cutter0')||outlawShip('kade');
}
function selectOutlawObjective(){
 const s=outlawState(),e=outlawObjective(),locked=target();
 if(!locked||(s.ice||s.raid?focusId===objectiveId:!isHostile(locked)||s.open))focusId=e?.id;
 objectiveId=e?.id;
}
function outlawVictim(e){
 const s=outlawState(),role=e.outlawRole;
 if(s.raid)return raidOpponent(e,s);
 if(s.ice)return iceOpponent(e,s);
 if(s.collector)return collectorOpponent(e,s);
 if(e.capital)return !p.beckfordDestroyed&&s.cue>=3?laneRoutePort('Beckford Research Station'):null;
 if(e.outlawFoe){
  if(s.leg==='siege'&&s.cue<3||s.leg==='hunters'&&s.cue<2)return null;
  if(/[13]$/.test(role))return outlawShip('cutter1')||outlawShip('kade');
  return null;
 }
 return outlawGroup().filter(q=>q.outlawFoe&&!q.capital&&dist(q.pos,e.pos)<710).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
}
function moveOutlaw(e,dt){
 const s=outlawState();
 if(s.raid)return flyLanternRaid(e,s,dt);
 if(s.ice)return flyIceInterception(e,s,dt);
 if(s.collector)return moveCollectorShip(e,s,dt);
 if(e.capital){const victim=outlawVictim(e);if(victim)updateDefenseBattery(e,victim,dt);return true}
 if(s.leg==='siege'&&s.cue<3||s.leg==='hunters'&&s.engaged&&s.cue<2){if(e.outlawFoe)e.vel=[0,0,0];else followWingSlot(e,dt);return true}
 if(e.outlawRole==='kade'&&s.open){const gate=surveyGate(s.leg==='siege'?'Magellan':'Leeds');
  const goal=s.leg==='raid'?world.find(q=>q.kind==='hole'&&q.destination==='Manchester')||gate:gate;
  if(!e.docked)holdHoleTerminal(goal,e.pos);
  if(dist(e.pos,goal.pos)>65)steerPatrol(e,goal.pos,420,dt);
  else if(!e.docked){effect3D('jump',e.pos,30);e.docked=true;s.departed=true;save()}return true;
 }
 if(e.outlawFoe||outlawVictim(e))return false;
 if(s.leg==='siege'&&e.outlawRole==='kade'&&s.cue>=4&&!p.beckfordDestroyed){steerPatrol(e,V.add(beckfordSite(),[105,-35,35]),80,dt);return true}
 followWingSlot(e,dt,e.outlawRole==='kade'?[52,18,75]:[e.outlawRole==='cutter1'?100:-90,34,-115]);return true;
}
function outlawLoss(e,credit){
 if(e.lanternGuide){
  const role=e.lanternGuide,s=p.mission.outlaw;
  if(role==='kade'||role==='cutter0'){
   snapshotOutlaws();delete s.ships[role];world=world.filter(q=>!q.lanternGuide);bolts=[];buildLanternApproach();
   notify(e.name+' lost · approach checkpoint restored.');
  }else{
   if(!s.lost.includes(role))s.lost.push(role);p.lanternMissing=s.lost.filter(id=>id.startsWith('cutter'));
  }
  save();return true;
 }
 if(!e.outlawRole)return false;
 const s=outlawState(),role=e.outlawRole;
 if(role==='kade'||role==='cutter0'&&!s.raid){
  if(s.raid){loseIceWing(s.raid.far>=10?'Lost contact with Kade during the Lantern raid':'Kade was lost at Lantern Anchor');return true}
  if(s.ice){loseIceWing(e.name+' lost in the ice field');return true}
  world=world.filter(q=>!q.outlawRole);bolts=[];
  const at=outlawFix();flight.pos=V.add(at,[110,110,210]);flight.vel=[0,0,0];flight.auto=null;
  s.ships={};s.lost=s.lost.filter(id=>!id.startsWith('wing')&&!id.startsWith('patrol'));
  buildOutlawGroup();selectOutlawObjective();notify(e.name+' lost · escort checkpoint restored.');save();return true;
 }
 s.lost.push(role);delete s.ships[role];
 if(s.ice?.departure&&role.startsWith('cutter'))p.lanternMissing=s.lost.filter(id=>id.startsWith('cutter'));
 const receipts=p.mission.wayfarerKills??=[];const key=s.leg+'/'+role;
 if(e.outlawFoe){
  dropStorySalvage(e,'outlaw',key);
  if(credit&&!receipts.includes(key)){receipts.push(key);p.kills++}
  if(s.ice?.muster&&!outlawGroup().some(ship=>ship.outlawFoe))beginIceDeparture(s);
 }
 if(e.id===objectiveId||e.id===focusId)selectOutlawObjective();save();return true;
}
function lanternOrders(){
 const ice=p.mission.outlaw?.ice,port=laneRoutePort('Mactan Base');
 if(ice?.waiting)return ['Hold for Lantern Anchor.','Berth queued · docking resumes when Kade arrives.'];
 const docking=port&&flight.autoMode==='dock'&&flight.auto===port.id;
 const next=docking?'Docking autopilot engaged.':'Objective (N) → Dock (F3)';
 if(docking&&lanternLampInRange(port)&&ice.replyAt==null&&ice.guideFlashAt==null)
  return ['Answer the hoist lamp.', 'Tap Flash back or press ]. Kade can answer for you.'];
 if(ice?.kadeDockedAt!=null&&ice.berthOpen){
  const left=Math.max(0,Math.ceil(66-(ice.homeAge-ice.kadeDockedAt)));
  return ['Land at Lantern Anchor for repairs.',next+' · '+left+' s before Kade departs'];
 }
 return ['Follow Mair to Lantern Anchor.',next];
}
function lanternConcourse(){
 if(p.port!=='Mactan Base'||p.system!=='Magellan'||!p.wayfarerSurvey)return '';
 if(step()?.refugeRoom!=='lantern')return 'The ore cage runs above the lower collar. Follow the amber lights to the machine shop.';
 const u=p.mission.outlaw?.ice;
 const signal=p.lanternAcknowledged?'The lookout held her lamp steady when you flashed back.':
  u?.guideFlashAt!=null?'Kade answered the lookout for both of you.':'The lookout saw you through the ice.';
 const missing=p.lanternMissing?.length;
 return signal+' '+(missing?'The traffic desk is missing '+(missing===1?'one cutter.':missing+' cutters.'):
  'Mair Bell has the lower workshop open for Kade’s seat repair.');
}
function lanternBrief(){
 if(!p.port)return 'Mair Bell offered shelter from the warrant flight. '+lanternOrders().join(' ');
 if(!outlawRoom())return 'Launch to reach Lantern Anchor with Mair.';
 const press=p.mission.seatPress;
 if(press?.inside)return (press.travel>=3?'Both marks are aligned. ':'Optional repair · Work the press until both gauge marks align. ')+'Choose Return to Mair to resume.';
 if(press?.atDesk){
  if(lanternInquiryReady())return 'Optional · Ask about '+lanternInquirySubject()+'. Send an unsigned enquiry now or carry the sealed slip to Greyhaven. Return to Mair to continue.';
  if(p.lanternInquiry)return lanternInquiryNote()+' Choose Return to Mair.';
  return 'Optional · Check the missing flights. Choose Return to Mair to resume.';
 }
 if(lastPortTab!=='refuge'&&mode==='station')return 'Kade’s seat jammed in the escape. On the Concourse choose Go to the repair press to meet Mair Bell.';
 if(lanternInquiryReady())return 'Optional · Visit the traffic desk to ask about '+lanternInquirySubject()+' before you finish with Mair. '+(p.mission.refugeLine===roomDialogue('lantern').length-1?'Choose Stay and refit to reach the Concourse.':'Choose Continue to hear Mair’s plan.');
 if(p.mission.refugeLine===roomDialogue('lantern').length-1)return 'Mair has two ways out of the ice. Choose Stay and refit to reach the Concourse.';
 return 'Continue with Mair at the repair press. Inspecting the press and visiting the traffic desk are optional.';
}
// Bind each command to the current leg and contact. The gate and
// Lantern collar both hold queued pilots until Kade clears the way.
function wayfarerHelmControl(){
 const m=p?.mission,s=m?.outlaw,st=m&&step();
 const ring=m&&greyhavenApproach();
 if(!ring&&(!s||!(st?.wayfarer||st?.refugeRoom==='lantern')))return;
 if(!m||p.system!==m.system||
    mode!=='flight'||p.port||warp||transit||flight.sequence||flight.localCourse||
    flight.berthQueued||flight.gateQueued||flight.dockingWait||heldDockOrder())return;
 const order=(key,label,e)=>{
  if(!e||e.dead||e.docked||key==='dock'&&concordGateRestriction(e))return;
  const state=pilotControlState(key,e,currentManeuver());
  if(!state.available||e.id===flight.auto&&state.selected)return;
  return {key,label,id:e.id,action:['wayfarerhelm:'+key,m.step,ring?'ring':s.leg,e.id].join('/')};
 };
 if(ring)return order('dock','Dock at Greyhaven',laneRoutePort('Leeds'));
 if(st.refugeRoom==='lantern'){
  if(!s.ice?.waiting)return order('dock','Dock at Lantern Anchor',laneRoutePort('Mactan Base'));
  return;
 }
 const kade=outlawShip('kade');
 if(s.collector){
  if(s.collector.waiting)return;
  if(s.open)return order('dock','Take the survey gate',surveyGate('Magellan'));
  if(!s.collector.attack)return order('wing','Form up with Kade',kade);
  if(collectorReturnRange(s,kade))return order('goto','Return to Kade',kade);
  if(s.collector.struck==null&&collectorFormationRisk(kade))
   return {key:'manual',label:'Break formation',id:kade.id,action:'wayfarerhelm:manual/'+m.step+'/'+kade.id};
  return;
 }
 if(s.ice&&!s.ice.hail&&!s.ice.departure&&!s.engaged)return order('wing','Follow Kade through the ice',kade);
 if(s.ice?.battle&&!s.ice.departure){
  if(s.ice.far>0)return order('goto','Return to Kade',kade);
  const selected=target();
  const mark=selected?.icePilot&&selected.outlawFoe&&canTrackContact(selected)?selected:
   nearest(outlawGroup().filter(e=>e.icePilot&&e.outlawFoe&&canTrackContact(e)));
  if(mark)return order('goto','Track '+mark.name,mark);
 }
 if(s.raid){
  if(s.open)return order('dock','Jump to Greyhaven',surveyGate('Leeds'));
  if(s.raid.far>0&&(!s.raid.incoming||raidFoes().length))return order('goto','Return to Kade',kade);
  if(!s.raid.incoming)return;
  const lead=outlawShip('wing0');
  // Close the distance while the ships are still unidentified. A Go To
  // request must never turn into Track if the radio changes mid-click.
  if(!s.engaged){
   const approach=order('goto','Approach first pair',lead);
   if(approach)approach.action+='/identify';
   return approach;
  }
  const chosen=target();
  const mark=!p.lanternGalleryBurned&&lead?lead:
   chosen?.raidPilot&&chosen.outlawFoe?chosen:nearest(raidFoes());
  if(mark&&canTrackContact(mark))return order('goto','Track '+mark.name,mark);
 }
}
function outlawOrders(){
 const s=outlawState();
 if(s.raid){
  if(s.open){
   const hole=surveyGate('Leeds'),following=hole&&flight.auto===hole.id&&flight.autoMode==='dock';
   const relay=p.lanternInquiry?.relay;
   const news=relay==='held'?'Wire cut. Try Tobin’s shop.':relay==='hoist'?'Beckford reply in Pilot log.':'Kade takes the other route.';
   return [s.raid.exitApproach?'Jump to Greyhaven.':'Fly to the Greyhaven jump hole.',
    following?'Approaching the jump hole.':'Objective (N) → Dock (F3) · '+news];
  }
  const foes=raidFoes();
  if(s.raid.far>0&&(!s.raid.incoming||foes.length))return ['Return within 6 km of Kade · '+Math.ceil(10-s.raid.far)+' s',
   flight.autoMode==='goto'&&getE(flight.auto)?.outlawRole==='kade'?'Closing on Kade.':'Objective (N) → Go To (F2)'];
  if(!s.engaged)return [s.raid.incoming?'Identify the two incoming pairs.':'Rendezvous with Kade outside the collar.',
   s.raid.launchKade?'Stay within 6 km of Kade. Listen to her call.':'Wait for Kade to launch. Hold clear of the collar.'];
  if(!foes.length)return ['Receive the exit fixes.','Stay on the channel for Kade’s departure orders.'];
  const leader=outlawShip('wing0');
  if(!p.lanternGalleryBurned&&leader){
   const left=5-(s.raid.hits||0);
   return ['Protect the traffic gallery · '+left+' hit'+(left===1?'':'s')+' left',
    drawingLanternLeader(leader)?'Lead diverted onto you. Stay within 6 km of Kade.':'Hit heavy 1 inside 1.3 km to draw it off. Stay near Kade.'];
  }
  return ['Defend Lantern Anchor · '+foes.length+' left',
   (p.lanternGalleryBurned?'Gallery hit. ':'Cover Mair’s cutters. ')+'Stay within 6 km of Kade.'];
 }
 if(s.collector?.waiting)return ['Hold at the survey gate.','Kade goes first. Your ship will follow automatically.'];
 if(s.collector&&!s.collector.attack&&!s.open){
  const kade=outlawShip('kade'),joined=kade&&flight.auto===kade.id&&flight.autoMode==='formation';
  return ['Stay with Kade at the lower collar.',joined?'In formation · listen for the patrol’s decision.':'Select Kade → Formation (F4) while Van Esch answers.'];
 }
 if(s.collector?.attack&&!s.open){
  const kade=outlawShip('kade'),range=collectorReturnRange(s,kade);
  if(range)return ['Return to Kade · '+(range/1000).toFixed(1)+' / 6 km',
   flight.auto===kade.id?'Closing on Kade. Keep moving when you reach her.':'Select Return to Kade before you lose the escort.'];
  if(s.collector.struck==null)return ['Cover Kade’s turn at the collar.',
   collectorFormationRisk(kade)?'Break formation and keep moving within 2.5 km of Kade.':'Strafe to dodge fire. Stay within 2.5 km of Kade.'];
 }
 if(s.collector&&!s.open&&s.collector.struck!=null)return ['Stand clear of Beckford.','The lab has been hit. Stay near Kade for an escape route.'];
 if(s.collector&&s.open){
  const gate=surveyGate('Magellan'),following=gate&&flight.auto===gate.id&&flight.autoMode==='dock';
  return [s.collector.leadEscape&&!s.collector.atGate?'Lead Kade to the old survey gate.':'Cross into Wayfarer.',
   following?'Approaching the survey gate.':s.collector.cleared?'Cleared · Objective (N) → Dock (F3)':'Objective (N) → Dock (F3) · Kade crosses first.'];
 }
 if(s.leg==='siege')return s.open?['Take the old survey gate to Wayfarer.','Couple to Van Esch’s gate under pursuit.']:['Cover Kade at the lower collar.','Draw the patrol off while she tries to reach Van Esch.'];
 if(s.ice&&!s.ice.hail&&!s.engaged&&!s.ice.departure){
  const kade=outlawShip('kade'),joined=kade&&flight.auto===kade.id&&flight.autoMode==='formation';
  return ['Head for repairs at Slate Anchor.',joined?'Following Kade through the ice.':'Select Kade → Formation (F4) to cross the ice.'];
 }
 if(s.ice?.hail&&!s.engaged)return ['Identify the warrant flight.','Listen to the challenge. Keep Kade in sight.'];
 if(s.ice?.departure)return ['Follow the Lantern cutters.','Listen for Mair’s berth invitation.'];
 if(s.ice?.battle){
  const left=outlawGroup().filter(e=>e.outlawFoe).length;
  if(s.ice.far>0)return ['Return within 6 km of Kade · '+Math.ceil(10-s.ice.far)+' s','Break off and close on Kade.'];
  return ['Break the warrant wing · '+left+' left',flight.autoMode==='track'?'Tracking · strafe and fire. Stay near Kade.':'Track a warrant ship, strafe and fire. Protect Kade and Mair.'];
 }
 if(s.leg==='hunters')return s.engaged?['Break the warrant wing.','Keep Kade and Mair alive.']:['Head for repairs at Slate Anchor.','Stay with Kade through the ice field.'];
 return s.open?['Leave for Greyhaven through the marked jump hole.','Kade is taking a separate route to find Quill.']:['Defend Lantern Anchor.','Intercept the Directorate heavy fighters with Mair.'];
}
function outlawCue(sequence){
 const s=outlawState(),next=sequence[s.cue];
 if(!next||s.age<next[0]||radio?.priority>=1&&radio.time>0)return false;
 const [speaker,line]=wayfarerTalk[next[1]];say(line,speaker,1);s.cue++;save();return true;
}
function updateOutlaw(dt){
 const s=outlawState();s.age+=dt;
 if(s.raid){updateLanternRaid(s,dt);return}
 if(s.ice){updateIceInterception(s,dt);return}
 if(s.collector){updateCollectorAssault(s,dt);return}
 if(s.leg==='siege'){
  outlawCue([[0,'seize'],[9,'claim'],[19,'fire'],[27,'stay'],[55,'pickup'],[66,'refuse'],[77,'read'],[89,'final'],[103,'silent'],[115,'chase'],[128,'gate'],[140,'crossing']]);
  if(s.cue>=3&&!p.beckfordDestroyed){const lab=laneRoutePort('Beckford Research Station');lab.reachDamage=Math.min(.95,(s.age-18)/90);
   if(s.cue>=9)breakBeckford(lab);
  }
  if(!s.pursuit&&s.cue>=10){s.pursuit=true;buildOutlawGroup()}
  if(s.cue>=11&&!s.open){s.open=true;selectOutlawObjective();save()}
 }else if(s.leg==='hunters'){
  if(!s.engaged){
   outlawCue([[0,'bound']]);
   const freeport=laneRoutePort('Freeport 4'),inbound=world.find(e=>e.destination==='New York'&&e.kind==='gate');
   if(s.cue&&dist(flight.pos,freeport.pos)<dist(inbound.pos,freeport.pos)*.57){s.engaged=true;s.age=0;s.cue=0;buildOutlawGroup();selectOutlawObjective();save()}
   return;
  }
  const seq=[[0,'bounty'],[11,'beware'],[22,'shelter'],[33,'decline'],[44,'join'],[55,'invite']];
  if(s.cue===3&&s.lost.includes('wing0')){s.cue++;save()}
  if(s.cue<5||!outlawGroup().some(e=>e.outlawFoe))outlawCue(seq);
  if(s.cue>=3&&!s.aided){s.aided=true;buildOutlawGroup();save()}
  if(s.cue===6){p.lanternMissing=s.lost.filter(id=>id.startsWith('cutter'));snapshotOutlaws();progressStage()}
 }else{
  const seq=[[0,'home'],[12,'second'],[22,'artifact'],[39,'farewell'],[50,'split'],[62,'wait'],[69,'promise']];
  if(s.cue<3||!outlawGroup().some(e=>e.outlawFoe))outlawCue(seq);
  if(s.cue>=2&&!s.engaged){s.engaged=true;buildOutlawGroup();selectOutlawObjective()}
  if(s.cue===7&&!s.open){s.open=true;selectOutlawObjective();save()}
 }
}
function outlawCrossing(e){
 const leg=outlawStage();if(!leg||!e)return false;
 const s=outlawState();
 if(s.raid)return e===surveyGate('Leeds')&&(s.open||s.raid.heard.includes('farewell'));
 return s.open&&(leg!=='siege'||(s.collector?s.collector.cleared:s.cue>=12))&&e===surveyGate(leg==='siege'?'Magellan':'Leeds');
}
function holdOutlawRoute(e){
 if(greyhavenApproach()&&e&&(['station','planet','hole','gate'].includes(e.kind)||guildMoor(e))&&e!==laneRoutePort('Leeds')){
  notify('Only Greyhaven’s planetary ring has landing clearance');return true;
 }
 const leg=outlawStage();if(!leg||!e||p.system!==p.mission.system)return false;
 const port=['station','planet'].includes(e.kind),portal=['hole','gate'].includes(e.kind);
 if(!port&&!portal||portal&&outlawCrossing(e))return false;
 if(leg==='siege'&&outlawState().collector&&e===surveyGate('Magellan')&&outlawState().open){
  if(dist(flight.pos,e.pos)>fieldRange(e))return false;
  outlawState().collector.waiting=true;
  flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
  notify('Crossing queued · Kade goes first. Your ship will follow automatically.');
  save();return true;
 }
 flight.auto=null;flight.cruise=false;flight.throttle=0;notify(port?'Berth unavailable while your wing is under pursuit':'Stay with your wing · follow Kade’s flight plan');return true;
}
function placeBeckfordWreck(){
 if(!p.beckfordDestroyed||p.system!=='New York')return;
 // Older pilots only recorded the loss, or stopped counting at 18 seconds.
 if(!Number.isFinite(p.beckfordWreckAge)||p.beckfordWreckAge<0)p.beckfordWreckAge=18;
 const site=beckfordSite(),scale=83*.82,lab=world.find(e=>e.beckford&&e.dead);
 // Break the three booms at the pressure shell. Their meshes still use
 // the intact lab's coordinates, but the mass now sits out by each dish.
 const pieces=[{pivot:[0,0,0],kick:[0,0,0],spin:[.004,-.008,.007]}];
 for(let k=0;k<3;k++){
  const angle=k*2*Math.PI/3+.4,c=Math.cos(angle),s=Math.sin(angle);
  const radial=(out,up,side)=>[c*out-s*side,up,s*out+c*side];
  const kick=radial([8.1,7.4,7.9][k],[-1.5,2.6,3.1][k],[.85,-.48,.25][k]);
  const spin=radial([-.025,.022,.016][k],[.039,-.025,.034][k],[.031,-.032,-.046][k]);
  pieces.push({pivot:radial(.86,.14,0),kick,spin});
  // A pressure vessel and its tanks weigh about eight boom assemblies.
  pieces[0].kick=V.sub(pieces[0].kick,V.mul(kick,1/8));
 }
 for(let part=-1;part<3;part++){
  const core=part===-1;
  const e=add(core?'wreck':'beckfordDebris',core?'Beckford pressure hull':'Beckford collector '+(part+1),site.slice(),{
   part,site,scale,...pieces[part+1],collectorFragment:true,r:core?61:52,
   entry:core?'New York/Beckford pressure hull':undefined,salvaged:core&&!!p.beckfordLedger
  });
  moveCollector(e);
  if(core&&lab&&focusId===lab.id)focusId=e.id;
 }
}
function moveCollector(e,age=p.beckfordWreckAge){
 // Free drift through the shot and escape. Ease only the long-term spread
 // so the salvage site stays on the chart. Spin carries on after departure.
 const coast=Math.max(0,age-24),rate=Math.exp(-coast/24);
 e.pos=V.add(V.add(e.site,V.mul(e.pivot,e.scale)),V.mul(e.kick,Math.min(age,24)+24*(1-rate)));
 e.vel=V.mul(e.kick,rate);
 // Rotate about one fixed angular-momentum axis, not three Euler rates.
 // Deriving the pose from saved age also avoids per-frame integration drift.
 const speed=V.len(e.spin),[x,y,z]=V.mul(e.spin,1/speed);
 const c=Math.cos(age*speed),s=Math.sin(age*speed),d=1-c;
 e.yaw=Math.atan2(x*z*d+y*s,c+z*z*d);
 e.pitch=Math.asin(clamp(y*z*d-x*s,-1,1));
 e.roll=Math.atan2(y*x*d+z*s,c+y*y*d);
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 e.fragmentOrigin=mountToWorld(e.pivot,e.pos,basis,-e.scale);
 return e;
}
function collectorSurface(e,against){
 return against(Landmarks.collectionStation(e.part),e.fragmentOrigin,V.basis(e.yaw,e.pitch,e.roll),e.scale);
}
function movingCollectorContact(e,from,to,dt){
 // sweepFlightSolids runs before the wreck clock advances. Express the
 // pilot's starting point in the fragment's end-of-tick frame, including
 // the rim's travel around the pivot even when the pilot is stationary.
 const end=moveCollector({...e},p.beckfordWreckAge+dt);
 const relative=V.sub(from,e.pos),local=V.basis(e.yaw,e.pitch,e.roll).map(axis=>V.dot(axis,relative));
 const start=mountToWorld(local,end.pos,V.basis(end.yaw,end.pitch,end.roll),1);
 const travel=dist(start,to);if(travel<1e-7)return null;
 const hit=collectorSurface(end,fittedPilotSweep(start,to).mesh);
 return hit&&{hit,fraction:hit.distance/travel,start,velocity:V.mul(V.sub(start,from),1/dt)};
}

function outlawRoom(){
 const st=step();
 return !p.mission?.greyhavenArrival?.counter&&st?.refugeRoom&&p.port===st.targetName&&p.system===st.system?st.refugeRoom:null;
}
function roomDialogue(room){
 if(room==='lantern')return ['door','bolt','child','lamp',p.lanternMissing?.length?'lost':p.mission?.outlaw?.ice?'daughterFour':'daughter','price','routes'];
 const answer=p.tobinReply==='tell'?['tell','answer',p.beckfordLedger?'ledger':'name']:['quiet','kettle'];
 return ['knock','hinge','welcome','case',...answer,'box','loan','gift'];
}
function showOutlawRoom(){
 const room=outlawRoom();if(!room)return;
 if(room==='tobin'&&greyhavenApproach()){greyhavenApproach().entered=true;payTobinWages()}
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const line=p.mission.refugeLine||0,keys=roomDialogue(room),[speaker,spoken]=wayfarerTalk[keys[line]];
 const lantern=room==='lantern';
 mode='station';page='station';lastPortTab='refuge';
 if(room==='tobin'&&keys[line]==='box'&&p.lanternInquiry?.route==='carry'&&!p.lanternInquiry.delivered){
  p.lanternInquiry.delivered=true;
  answerWardLaunch();
  log('Greyhaven · '+lanternInquiryNote());
 }
 if(lantern)beginLanternWorkshop(line,speaker,spoken);
 else beginTobinWorkshop(line,speaker,spoken);
 showOutlawRoomControls();ensurePadFocus();
 if(!lantern||!p.mission.seatPress?.atDesk)AudioDeck.speak(spoken,speaker);
 save();
}
// The wire may already have reached Rook at the mine. Re-reading it
// beside the tin must not resend it or credit Tobin with the rescue.
function tobinCounterNote(){
 const q=p.lanternInquiry;
 if(!q)return '';
 let label,paper;
 if(q.delivered){
  label='Sealed enquiry';
  paper='Tobin slips my note into his apron. He knows who took Beckford’s noon weather. “Els Venn. My first landlady.”'+
   (p.wardLaunch?.answered?' Els has already left a message for me. '+wardLaunchReply():'');
 }else if(q.relay==='counter'||q.relay==='hoist'){
  label=q.relay==='counter'?'Recovered wire':'Earlier at Lantern';
  paper=lanternInquiryNote();
 }else return '';
 return '<aside class="lantern-slip"><span class="eyebrow">'+label+'</span>'+esc(paper)+'</aside>';
}
function showOutlawRoomControls(){
 const room=outlawRoom(),line=p.mission.refugeLine||0,keys=roomDialogue(room),[speaker,spoken]=wayfarerTalk[keys[line]];
 const lantern=room==='lantern',choosing=!lantern&&line===3;
 const slip=keys[line]==='box'&&!p.mission.tobinBench?.inside?tobinCounterNote():'';
 const buttons=choosing?button('Tell him about Van Esch','refuge:tell','act primary')+button('Ask him for a minute','refuge:quiet','act'):
  button(line===keys.length-1?(lantern?'Stay and refit':'Open the equipment counter'):'Continue','refuge:next','act primary');
 ui.className='hearth-meeting';ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+(lantern?'Lantern Anchor':'Greyhaven')+'</span><h1>'+(lantern?'The repair press':'Tobin’s equipment shop')+'</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header><section class="hearth-dialogue">'+'<strong class="hearth-inspection-readout">'+(lantern?'Seat runner':'Apprentice tool tin')+'</strong>'+'<span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(spoken)+'</p>'+slip+'<div class="actions">'+buttons+'</div></section>';
 if(lantern)lanternPressControls();
 else {tobinTinControls();ui.classList.add('tobin-counter')}
}
function outlawRoomAction(key){
 const room=outlawRoom();if(!room||lastPortTab!=='refuge'||mode!=='station')return;
 const m=p.mission,line=m.refugeLine||0;
 if(room==='lantern'&&['inspect','stroke','desk','wire','carry'].includes(key)){lanternPressAction(key);return}
 if(room==='lantern'&&(m.seatPress?.inside||m.seatPress?.atDesk))return;
 if(room==='tobin'&&['tin','lift'].includes(key)){tobinTinAction(key);return}
 if(room==='tobin'&&m.tobinBench?.inside)return;
 if(room==='tobin'&&line===3){if(!['tell','quiet'].includes(key))return;p.tobinReply=key}
 else if(key!=='next')return;
 if(line<roomDialogue(room).length-1){m.refugeLine=line+1;showOutlawRoom();return}
 AudioDeck.stopVoice();delete m.refugeLine;
 if(room==='tobin'){
  payTobinWages();
  if(greyhavenApproach()){greyhavenApproach().counter=true;stationPage('outfit');save();return}
  settleTobinStanding();
 }
 if(room==='lantern')recordLanternDeparture();
 if(room==='lantern')log('Lantern Anchor · The lookout counted us in. Mair gave us two ways out of the field.');
 progressStage();stationPage(room==='lantern'?'concourse':'outfit');save();
}

function buildLanternApproach(){
 const s=p.mission.outlaw,port=laneRoutePort('Mactan Base');
 const guides=[['cutter0','Mair Bell',25],['kade','Nami Kade',6],['cutter1','Lantern Two',24],['cutter2','Lantern Three',24]];
 if(s?.ice){clearIcePatrols(port.pos);guides.push(['cutter3','Lantern Four',24])}
 for(const [role,name,model] of guides){
  if(s?.lost.includes(role))continue;
  const pose=s?.ships[role]||{},slot=role==='kade'?1:role==='cutter2'?2:role==='cutter1'?3:role==='cutter3'?4:0;
  const fitting=s?.ice?.cutterFit&&role.startsWith('cutter')?issuedIceFitting(true):null;
  const guide=add('traffic',name,pose.pos||forwardPoint(90+slot*50,42*slot,30),{...(s?.ice?{maxHealth:icePilotHull(role),health:icePilotHull(role),shield:110}:{}),model,scale:3,r:8,...fitting,...(role==='kade'&&p.mission.commandVariant?issueKadeCommand():{}),...pose,mission:true,lanternGuide:role,guideSlot:slot,
   faction:role==='kade'?'Liberty Security Force':'Lane Hackers',routeDestination:port.id});
  if(pose.portVisit){
   guide.npcPort={...pose.portVisit,port:port.id};
   portQueueTicket=Math.max(portQueueTicket,guide.npcPort.ticket||0);
  }
 }
}
function guideToLantern(e,dt){
 const port=laneRoutePort('Mactan Base');
 if(e.docked||!port)return;
 if(e.cutterFit)updateIceField(e,dt);
 if(updateNpcPort(e,dt)){
  const u=p.mission?.outlaw?.ice;if(u&&e.lanternGuide==='kade'&&e.docked)u.kadeDockedAt??=u.homeAge;
  return;
 }
 if(p.mission?.outlaw?.ice){guideSurveyedLantern(e,port,dt);return}
 if(dist(e.pos,port.pos)<port.r+160){startNpcPortVisit(e,port);return}
 steerPatrol(e,V.add(port.pos,[e.guideSlot*12,30,0]),dist(e.pos,flight.pos)>520?150:370,dt);
}


function payTobinWages(){
 relayLanternReply(true);
 if(p.tobinGift)return;
 p.credits+=25000;p.tobinGift=true;
 log('Greyhaven · Tobin had kept my pay from our first engine rebuild. Received 25,000 credits.');
}
function settleTobinStanding(){
 p.rank=Math.max(8,p.rank||1);
 for(const faction of ['Bounty Hunters Guild','Liberty Navy','Liberty Security Force','Liberty Police, Inc.','Mollys','Gaians','Outcasts'])p.rep[faction]=-90;
 for(const faction of ['Liberty Rogues','Bretonia Police','Bretonia Armed Forces'])p.rep[faction]=0;
 p.rep['Lane Hackers']=p.arrivalStandings?20:30;
 log('Warrant circulated · Concord patrols and the Warrant Guild are hostile. Lantern Anchor offers shelter.');
}
function waitingForQuill(){return p.slot==='classic'&&p.chapter===4&&p.tobinGift&&belowDispatchRank(9)}
function contactFromWayfarer(){
 if(p.slot!=='classic'||p.chapter!==4||!p.tobinGift||radio?.time>0)return;
 if(p.quillPlotPending&&!p.mission&&mode==='flight'&&!AudioDeck.isSpeaking()){plotQuillInvitation();return}
 let key;
 if(!p.kadeCheckedIn){key='call';p.kadeCheckedIn=true}
 else if(!p.quillDispatch&&!p.mission&&!waitingForQuill()){key='invitation';p.quillDispatch=true;p.quillPlotPending=true;log('Private dispatch · Kade has a lead from Quill’s district.')}
 if(key){const [speaker,line]=key==='invitation'?quillTalk.invitation:wayfarerTalk[key];say(line,speaker,1);save()}
}

function recoverBeckfordLog(e){
 if(p.beckfordLedger){notify('Station log already recovered');return}
 p.beckfordLedger=true;e.salvaged=true;p.discovered[e.entry]=true;tractorEffect(e);sound('tractor');flight.auto=null;
 log('Beckford station log · forty names on the first page, then Van Esch’s signature for eleven years.');
 notify('Recovered Van Esch’s station log',4500);save();
}
