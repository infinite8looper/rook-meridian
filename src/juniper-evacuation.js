'use strict';
const evacuationTalk={
 map:['Rowan Quill','This mark is still moving. I thought it was a star until I put yesterday’s plate over it. It’s the other end of a door.'],
 benchPhoto:['Mara Senet','That square above the lamp is the corner you found in my field print. Would you line it up with the light for Juniper? I want a second pair of eyes on the far end.'],
 benchTape:['Mara Senet','There it is again. Two short notes from the ward, two lights above the table. Follow the second light for me, Elias. I can hear it better with my eyes shut.'],
 pin:['Elias Rook','I have our end. When I put my hand through it I can see the ridge under my thumbnail. The other light stays put.'],
 bearing:['Rowan Quill','I took that bearing three times. It passes through the home gate each time. I have left all three pencil marks on the glass.'],
 walk:['President Ivers','Orrel is at the stores counter. He asked me for the names of two pilots. I gave him yours and Kade’s. He can ask you himself.'],
 counter:['Orrel','I used to hand these out in my office. Today the people who can put a motor under you are all here. Take my place at the counter.'],
 secondLook:['Orrel','Did you get a look under the cowling? The mechanic left it open for you. The flight is yours if you still want it.'],
 wing:['Nami Kade','I can hold the approach for you. It has to be your ship at the lock. That cell has been listening to your engine since the lair.'],
 docket:['President Ivers','This is my seal. If a ship from home challenges your flight, give them the number under it. I signed the same one for the pilots on the ridge.'],
 padWind:['Nami Kade','There’s a glider tied beside the fuel bowser. The children here take it up to measure the wind. Somebody brought it back and tied a proper knot, even today.'],
 pump:['Elias Rook','There was a little blue one just like that at Haven. Leave the knot. If they come back they’ll know where to look.'],
 glass:['Mara Senet','The cell can ask for that door to open. I’m building a carrier for it. Elias, I need the engine signature from the ship that took it out of the lair.'],
 hull:['Orrel','You can take a Jackal Crown from our stores or keep your own ship. The yard has my requisition. Either way, the decision to take that key through is yours.'],
 sign:['Elias Rook','Put my name down. I want to see what happens when somebody knocks from this side.'],
 alarm:['Ellis Ward','Control, that flash above the ice wasn’t lightning. I have returns coming in behind it. Multiple groups.'],
 leave:['Orrel','They followed the cell. Clear the labs. Kade, buy us enough time to get the people out. Leave the instruments where they are.'],
 key:['Rowan Quill','I spent a year wishing I’d got one more crate out of that first dig. This time I know which seat on the transport matters. Mara, come on.'],
 launch:['Nami Kade','Ward, take the high pair. Elias, come up under my wing. The ice field will hide us until we clear the ridge.'],
 ridgePair:['Nami Kade','Stay low past the ice. Do you see the two flights banking above the ridge? Ward has Amber. Kiln is on the other side of him.'],
 ridgeChannel:['Nami Kade','Amber, this is Kade. Rook and I are clear of the launch ring. Give us your bearings.'],
 kilnSight:['Kiln Lead','Three more on the flat, moving towards us. I can see their shadows on the ice long before I can see their ships.'],
 ridgeJoin:['Nami Kade','Received. Take the loose ships. Keep that stretch of sky open for the launches.'],
 kilnHeavy:['Kiln Lead','Something has eclipsed the ridge light. Look beyond the fighters. That is a hull.'],
 amberTurn:['Ellis Ward','Amber has the port side. Kiln, if you take the opposite beam, one of us can always see where the other is going.'],
 kilnTurn:['Kiln Lead','I remember your turns at Foundry, Ellis. I shall leave you rather more room this time.'],
 amberClose:['Ellis Ward','Seven hundred metres. There are lights moving under its skin. Rook, the big one amidships is following me.'],
 kilnClose:['Kiln Lead','I have the same light from here. Swing across me. It will have to choose which one to follow.'],
 ridgeCross:['Nami Kade','There. Through the opening they made. You have a clear run at it now.'],
 quarter:['Nami Kade','First row of lights is out. Hold that angle, Rook. I can still see its guns.'],
 dim:['Nami Kade','Only the stern is answering. Watch for pieces coming off the bow.'],
 lastLight:['Nami Kade','One light left, right on the spine. Go on, Elias.'],
 ridgeLostAmber:['Nami Kade','Amber Two is off my board. Ward, I have the last position. Keep flying.'],
 ridgeLostKiln:['Nami Kade','Kiln Two went down over the ice. I have marked the escape signal for the rescue crews.'],
 ridgeReceipt:['Nami Kade','Recall received. Ward, keep them looking up here. Elias and I are going down.'],
 ridgePad:['Orrel','The two scientists and their freight are on the runway. Get Rook to the service hatch while the ring is still open.'],
 ridgeFirst:['Nami Kade','I see you at the ring. Go in first. The loader on your left has the core.'],
 orbit:['Orrel','The northern power house is down. Two flights are already above the atmosphere. Find their lights and keep the Choir away from the runway.'],
 amber:['Ellis Ward','Amber section has a hole in its line. I can see the transports taking off between the flashes.'],
 shadow:['Nami Kade','Look through the fighters, Rook. There was a star behind them a moment ago. Something big just came out of cloak.'],
 split:['Orrel','Amber flight, take its engines. Ward, draw the guns off its bow. Rook, put everything you have into that ship.'],
 wound:['Ellis Ward','Its starboard guns are dark. Come around that side. You can see the light going out underneath the plating.'],
 sunk:['Nami Kade','The carrier is breaking up. Clear your flight paths and drive the small ships away from the planet.'],
 second:['Ellis Ward','There’s another one. Same silhouette, coming in over the opposite pole. Amber is turning to meet it.'],
 breakoff:['Orrel','Kade, Rook, leave it to Amber. The scientists are ready. I need both your ships on the ground, now.'],
 run:['Nami Kade','Understood. Ward, that line is yours. Elias, go through the ring first. I’ll cover you down.'],
 socket:['Mara Senet','There’s the socket, under the service hatch. The ring of copper carries a signal from your engine governor. The core stays cold until you reach the lock.'],
 print:['Elias Rook','The shape on your field print. There was a gap at the bottom. Is that where it goes?'],
 tape:['Elias Rook','I can hear it through the hull. The last two notes from the hospital tape, over and over.'],
 confirm:['Rowan Quill','That’s it. The Folio knows what to ask for. It still needs someone living to take it there.'],
 fasten:['Elias Rook','Latch is shut. I’ll carry it. Who’s taking the two of you?'],
 manifest:['Orrel','The last freight lighter. Quill has the helm. You and Kade are his escort. Night Ferry is holding inside the far side of the cloud.'],
 count:['Mara Senet','Everybody on this ramp is on my manifest. Wait. There’s one more at the stairs. Now we can close.'],
 apronRamp:['Nami Kade','Rowan, you can leave the brass stand. We have room for you and Mara and one hand case. What is it?'],
 apronCase:['Rowan Quill','A page from the school register. The children drew their own marks because they were too little to write their names. Their teacher asked me to take it.'],
 apronSeat:['Mara Senet','Here. It fits beside my coat. Elias, if the panel starts singing on the way up, leave it alone. We are going to need that note.'],
 liftCommand:['Orrel','All crews over Juniper, cover the last launches. Kade, stay with the scientists. I will call you again when I reach the carrier.'],
 liftWing:['Nami Kade','Rook, the lighter is just outside the ring. Come up on its port side. We need to get Rowan and Mara through the bank together.'],
 liftBreak:['Nami Kade','Ward has the fighters turning back over the mountains. The stars ahead of us have gone green. Keep an eye on the glass.'],
 pikaJoin:['Slate Lead','Kade, there you are. Two ships from the relief watch, coming alongside. I can take your outer wing all the way to Night Ferry.'],
 pikaQuery:['Nami Kade','I hear two of you, Slate. How many made the crossing ahead of the lighter?'],
 pikaCount:['Slate Lead','Four transports. Twenty-four fighters by the deck count. They left the lights on in the empty berths. Nobody had the heart to turn them off.'],
 pikaAnswer:['Nami Kade','I was going to ask about a particular ship. It can wait until we are aboard.'],
 liftRecall:['Orrel','Night Ferry to the ridge. We are at the rally point, and I have your last transport on my scope. Withdraw in pairs. Everyone who can still hear me, come home.'],
 liftFinal:['Slate Lead','There are the two white lamps on the stern. I am leaving you the whole approach. It has been a long way since Foundry, Elias.'],
 liftGate:['Nami Kade','Night Ferry has our names. Let the lighter go inside, then take the same opening. I will meet you below.'],
 deckSeat:['Nami Kade','All the chairs in the mess are stacked against the wall. Ward must have brought the crews straight to the briefing. Come on.'],
 schoolDesk:['Ellis Ward','Remember that coffee you sent down to the phones? The night clerk sent the pot back with a cord in it. We can reach the first lift from here.'],
 schoolPocket:['Ellis Ward','Good thing you kept that ticket. I wrote the number of the first lift on the back. Here, take my seat.'],
 schoolStairs:['Nami Kade','The woman on the stairs was the schoolteacher. She was still looking for Mina when Mara pulled her aboard. Let’s give her the phone.'],
 schoolTrace:['Nami Kade','Look at your tracing, Elias. See the stitches in the wing? One knock for each stitch. That’s how the children call each other through the pipes.'],
 schoolPage:['Nami Kade','I’ve got the page Otto gave me. See the stitches in the wing? One knock for each stitch. That’s how the children call each other through the pipes.'],
 schoolLine:['Ellis Ward','Someone’s tapping back. I can put her through to that bunk, or give her the speaker in the school car. Your call.'],
 schoolBunk:['Nami Kade','She asked if Mina had her coat. Then she sat down on the floor and listened to her read a whole page of her book.'],
 schoolClass:['Nami Kade','She started taking attendance. By the third name they’d caught on. They took turns calling out the names of the teachers.'],
 deckRoll:['Orrel','Bring that last board where the people by the hatch can see it. We found a gate beyond the glass. The survey flight traced a signal through it to the machine that Senet described.'],
 deckWait:['Ellis Ward','The bomber crews have the longest wait. They can see the whole fight from their holding orbit, and they have to sit on their hands until you call.'],
 deckPromise:['Elias Rook','At Foundry I heard a bomber crew waiting for a bearing like that. I remember how quiet it got. I will make the call.'],
 climb:['Rowan Quill','This is the survey lighter. Gear up. I can fly a steady heading, but I could use a set of eyes behind me.'],
 screen:['Ellis Ward','One more heavy coming in. I’m taking Amber back across its nose. Whatever you hear on our channel, keep going.'],
 flank:['Nami Kade','Rook, stay close to the lighter. If anything comes off that battleship after us, get between it and the freight bay.'],
 quiet:['Mara Senet','There’s snow on the cuffs of my coat. We left so quickly I forgot there might never be another winter there.'],
 reply:['Elias Rook','Keep the coat. Last time I packed in a hurry I left everything that reminded me of home behind. I wish I hadn’t.'],
 carrier:['Rowan Quill','Night Ferry, I have the two guide lamps. All hands are aboard. Request a straight run into your bay.'],
 received:['Nami Kade','The lighter’s down and they’re bringing the ramp across. Your clearance is next, Elias. See you on the deck.'],
 board:['Orrel','Quill and Senet are aboard. The flight line is short six places. Leave their names on the board until Ward calls them in.'],
 alpha:['Orrel','Rook leads Alpha through the home gate. I’ll take the second flight. Kade takes the third. The bombers hold outside the firing line until we open a way in.'],
 purpose:['Orrel','Once we’re inside, we break the crystals that feed their city, then fit the Folio to the gate. When the old network wakes, the Choir lose the power they’ve been drawing from it.'],
 ask:['Elias Rook','Otto, you have people waiting in Amber Rest. You got them home once. Nobody would mind if you stayed with them.'],
 answer:['von Kessel','There is a boy at the scales who thinks every uniform means somebody is coming to take his mother. I would like him to grow out of that. Count me in.'],
 ready:['Nami Kade','Come find me on the flight line when you’re ready. Take the time to get that ship right. I want to see it come back.'],
 form:['Orrel','All four flights, take your stations. The gate is just outside the cloud. The Ferry won’t fit, so this is as far as she can take us.'],
 ferryGone:['Nami Kade','Night Ferry is dropping astern. I can still see her two lamps. After the next turn, we will have to find our own way home.'],
 gateBearing:['Orrel','Look along the edge of the bank. The gate sits in a clearing about twenty-four kilometres from our berth. Hold the line on me until we can see it.'],
 gateFeint:['Orrel','The carrier is taking our old transponders to the far edge of the system. The Choir may spend a few minutes chasing the empty seats.'],
 gateWager:['von Kessel','My first commander would have called this a bad wager. Of course he is the man who taught me to light up a dead transponder.'],
 gateStake:['Orrel','If we get through, we go straight for their world. I would sooner put every ship on that one chance than ask them to come out and meet us by twos.'],
 gateStone:['Nami Kade','I have the gate. Three points, a black space between them. They look as if they grew there. I cannot find a single joint.'],
 gateSilence:['Ellis Ward','Nothing moving on the scopes. That is a lot of empty sky for something worth this much to them.'],
 gateLook:['Orrel','Leave the guns on. Someone was listening when we left Juniper.'],
 gateHeavy:['Nami Kade','Contact on the near side. The long flash alongside the gate is a battleship coming out of cover.'],
 gateVolley:['Ellis Ward','Two sets of fighters. I will keep them off the bomber crews. Rook, put your guns on the big ship.'],
 gateCross:['Orrel','The battleship is gone. Rook, take us through the middle. All flights, follow Rook. Do not wait for the last fighter.'],
 contact:['Ellis Ward','The home gate has company. Hostile ships are forming up across the opening. Clear them before we send the bombers across.'],
 through:['Nami Kade','The mouth is clear. Go ahead, Alpha. I’m right behind you.'],
 lost:['Orrel','We lost a ship on the evacuation run. Fall back. We’ll pick it up from the last protected position.']
};
const evacuationRooms={
 home:{title:'After the watch',place:'Hearth · arrivals bar',art:'hearth-afterwatch',button:'Meet Kade and Ward'},
 offer:{title:'The requisition',place:'Juniper Beacon · command laboratory',art:'folio-network',button:'Speak to Orrel'},
 pad:{title:'The last lighter',place:'Juniper Beacon · evacuation apron',art:'juniper-hatch',alt:'Quill and Senet watch Rook inspect the socket beneath the service hatch.',button:'Inspect the fitted core'},
 briefing:{title:'Four flights',place:'Night Ferry · flight deck',art:'night-ferry-roster',
  alt:'Orrel points to the flight board in the hangar as Rook and Ward listen.',unshaded:true,button:'Join the flight briefing'}
};
function evacuationRoom(){
 if(p.slot!=='classic')return null;
 if(!p.mission)return p.chapter===12&&p.port==='Toledo'&&p.system==='Omicron Minor'?'offer':null;
 const st=step();return st?.evacRoom&&p.system===st.system&&p.port===st.targetName?st.evacRoom:null;
}
// The presidential order reaches the houses and independent operators as
// Rook enters the arrivals bar. The Order and uncharted societies keep their history.
const hearthPardonStandings=[
 [91,['Liberty Navy','Liberty Security Force']],
 [65,['Liberty Police, Inc.','Interspace Commerce','Deep Space Engineering','Synth Foods','Universal Shipping','Ageira Technologies','Blood Dragons']],
 [0,['Bretonia Armed Forces','Bretonia Police','Kusari Naval Forces','Kusari State Police','Rheinland Military','Rheinland Police','ALG Waste Disposal',
     'Border World Exports','Bretonia Mining and Manufacturing','Gateway Shipping','Cryer Pharmaceuticals','Kruger Minerals','Orbital Spa and Cruise',
     'Planetform, Inc.','Gas Miners Guild','Independent Miners Guild','Zoners']],
 [-30,['Daumann Heavy Construction','Kishiro Technologies','Republican Shipping','Samura Industries','Bundschuh','Farmers Alliance','Gaians',
       'Golden Chrysanthemums','Hogosha','Junkers','LWB','Bounty Hunters Guild']],
 [-65,['Corsairs','Lane Hackers','Liberty Rogues','Mollys','Outcasts','Red Hessians','Unioners','Xenos']]
];
function enterHearthReunion(){
 if(p.mission.arrivalsPardon)return;
 p.pardonGranted=true;p.solitaryStar=true;delete p.havenWarrant;
 setCampaignStandings(hearthPardonStandings.flatMap(([value,factions])=>factions.map(faction=>[faction,value])),'Presidential pardon on Hearth');
 p.mission.arrivalsPardon=true;
 log('Solitary Star awarded · presidential pardon issued on Hearth.');
}
// Commit on crossing. A retry before the crossing must not leave a name
// in the permanent record. Don't infer casualties from an old save.
function fileFerryWatch(s){
 const leg=s?.gateSortie?'gate':s?.outerFlight?'wall':s?.innerFlight?'city':null;
 if(!leg)return;
 const losses=s.lost.filter(role=>/^sortie[0-3]-[01]$/.test(role));
 (p.ferryWatch??={})[leg]=[...new Set(losses)];
 if(s.gateSortie){
  if(s.gateSortie.echoCaught)p.ferryWatch.echo='caught';
  else if(s.gateSortie.echoCleared)p.ferryWatch.echo='clear';
 }
}
function ferryWatchNotes(){
 if(!p.ferryWatch)return [];
 const notes=[];
 for(const [key,place] of [['gate','Home gate'],['wall','Outside the wall'],['city','Inside the city']]){
  const lost=p.ferryWatch[key];
  if(!Array.isArray(lost))continue;
  const names=[];
  for(const [i,[name]] of sortiePairs.entries())for(const j of [0,1]){
   if(lost.includes('sortie'+i+'-'+j))names.push(name+(j?' Two':' Lead'));
  }
  if(names.length)notes.push(place+' · '+names.join(', ')+'.');
 }
 if(notes.length)notes.unshift('I copied the call signs we lost from my scope onto the back of the launch order. A ship going dark tells me nothing about who got out.');
 if(p.wardRollRead)notes.unshift('Ward filled four of the six blanks on Slate’s inbound sheet. I left the last two lamps burning.');
 if(p.ferryWatch.echo==='caught')notes.push('At Hearth, Kade tapped twice on the rim of my glass. Same interval as the echo that caught me at the gate. I moved the glass. She laughed for the first time since the Ferry.');
 if(p.ferryWatch.echo==='clear')notes.push('Kade slid my glass along the bar and tapped the wet ring it left behind. “That was you at the gate,” she said. “The Choir kept finding the ring.”');
 return notes;
}
// M13 files history 31325 on entering the bar. The pardon and completed
// chapter are durable even after ordinary flight-history lines age out.
function hearthReunionLog(){
 if(p.slot!=='classic'||(!p.pardonGranted&&p.chapter<13))return '';
 const lines=[
  'I put my Solitary Star on the table. Kade kept hers pinned to her coat. Ivers signed both pardons. Ward asked the barman for an envelope. He slid it across to me when he saw me trying to fold mine.',
  'Hasumi went home to help open the ports again. Tobin is out of the service. I can send his next letter straight to the shop. Otto von Kessel left the gate watch as soon as Orrel would let him. He has a book of names to take home.',
  'Quill and Senet want to go back to Golden Anchor, with permits this time. They’ve asked me for a price to fly the crew. I told them to bring gloves.',
  'The last Choir ships went through the gate. Orrel left people on watch there.'
 ];
 lines.push(...ferryWatchNotes());
 if(p.juniperRegister)lines.push(p.juniperLeaf==='traced'?
  'Mina made me draw her glider again on the back of my pardon. Four stitches this time. She’d caught the other wing on the door at Boiler Court.':
  'Kade took me to Boiler Court. She knocked low, just as Otto had written. A little hatch swung open at knee height and Mina asked if we had brought her glider.');
 if(p.schoolCall?.line==='bunk')lines.push('Mina’s teacher lent me the book she read over the phone. On page nine there’s a pencil mark where I could hear her father helping with a word.');
 if(p.schoolCall?.line==='class')lines.push('The school register hangs in the hall at Boiler Court. The children put the teachers on the last page. Next to each name, in a different hand, someone has written “Here.”');
 if(schoolParcel())lines.push(schoolBench()?schoolBenchNote():'There’s a parcel for me at Hearth arrivals. The address is in Mina’s handwriting.');
 if(p.orderContact===true)lines.push('I took Orrel’s number. If a pilot comes to me about a missing ship, we can call him together.');
 if(p.orderContact===false)lines.push('I left Orrel’s number at the bar. The barman knows where to find it if I ask.');
 return '<details class="section"><summary>Hearth · After the watch</summary><p class="dim">Elias Rook · Personal flight log</p>'+lines.map(line=>'<p>'+esc(line)+'</p>').join('')+'</details>';
}
// The passenger roll and the missing flight crews are separate records.
// A pilot can receive the coffee from any of the three Downriver outcomes.
function schoolCallLines(){
 const cup=p.wardOrder?.cup;
 if(!p.juniperRegister||!cup?.delivered||!['desk','pocket'].includes(cup.route))return [];
 return [cup.route==='desk'?'schoolDesk':'schoolPocket','schoolStairs',
  p.juniperLeaf==='traced'?'schoolTrace':'schoolPage','schoolLine',
  p.schoolCall?.line==='class'?'schoolClass':'schoolBunk'];
}
function schoolCallNote(){
 const call=p.schoolCall;
 return (call.assisted?'Nami finished the signal.':'I tapped three times on the pipe.')+
  (call.line==='class'?' Class Two took the roll on the first lift. I could hear the teachers calling back from the mess.':
   ' Mina read to her teacher over the bunk phone. Ellis held the cord up so nobody would trip on it.');
}
function playSchoolRecord(which){
 if(page!=='log'||!p.schoolCall?.line||!ui.querySelector('#school-record[open]'))return;
 if(which==='stop')return AudioDeck.stopConversation();
 const keys=schoolCallLines();
 const key=which==='ward'?keys[0]:which==='kade'?keys.at(-1):null;
 if(!key)return;
 const [speaker,line]=evacuationTalk[key];
 AudioDeck.playConversation(speaker,[line]);
 readRopeStrip([speaker,line],'#school-record');
}
function schoolPhone(key){
 const traced=p.juniperLeaf==='traced',desk=p.wardOrder.cup.route==='desk';
 const calling=key==='schoolTrace'||key==='schoolPage',choosing=key==='schoolLine';
 const {taps=0,line}=p.schoolCall||{};
 const lights=[1,2,3].map(i=>'<i class="'+(i<=taps?'sent':'')+'"></i>').join('');
 const lamp=(route,label)=>choosing?button(label,'evac:jack-'+route,'school-jack','Connect '+label):
  '<span class="'+(line===route?'live':'')+'">'+label+'</span>';
 const canTap=calling&&taps<3;
 const relay=canTap?'button type="button" data-action="evac:key" aria-label="Knock once on the signal key"':'div';
 const plate='<aside class="school-phone" aria-label="Night Ferry intercom">'+
  '<header>NF &nbsp; / &nbsp; Mess <span>Lift 01</span></header>'+
  '<div class="school-note"><small>'+(desk?'Night desk · Patch cord':'E. Ward · Coffee № 0486')+'</small>'+
  '<strong>First lift &nbsp; / &nbsp; 217</strong></div>'+
  '<div class="school-card"><svg viewBox="4 4 153 72" role="img" aria-label="Glider with three stitches at the left wing"><g fill="none" stroke="'+(traced?'#544637':'#174c89')+'" stroke-width="2.3" stroke-linejoin="round">'+juniperGlider+'</g></svg>'+
  '<span>'+(traced?'Rook’s copy':'Otto’s page')+'<b>Mina · Class 2</b></span></div>'+
  '<'+relay+' class="school-relay">'+lights+'<span role="status">'+(line?'Connected':taps===3?'Answer · 3 taps':taps?taps+' sent':calling?'Tap here':'Line clear')+'</span></'+(canTap?'button':'div')+'>'+
  '<div class="school-lines">'+lamp('bunk','Bunk 06')+lamp('class','Class 2')+'</div></aside>';
 const action=(label,id,primary=false)=>button(label,'evac:'+id,primary?'act primary':'act');
 const buttons=canTap?action('Let Kade signal the school','next',true)+action('Knock once','knock'):
  choosing?action('Mina’s handset','next',true)+action('Class speaker','class'):
  action(calling?'Take the call':key==='schoolBunk'||key==='schoolClass'?'Join the briefing':'Continue','next',true);
 return {plate,buttons};
}
function evacuationLines(room){
 if(room==='home')return ['bulletin','pardon','toast','change','window','neither','wardBar','medal','glance','coat','recovery','terms',p.orderContact?'keep':'later',p.orderContact?'replyKeep':'replyLater','envoy','introduction','free'];
 if(room==='offer')return [...(p.evacDeferred?['secondLook']:['map',p.lairReading==='tape'?'benchTape':'benchPhoto','pin','bearing','walk','counter']),
  'glass','wing','hull','sign','docket','padWind','pump','alarm','leave','key','launch'];
 if(room==='pad')return [...(p.mission.evacRecalled||[]),'socket',p.lairReading==='tape'?'tape':'print','confirm','fasten','manifest','apronRamp','apronCase','apronSeat','count'];
 return [...(p.mission.evacRecalled||[]),'deckSeat',...schoolCallLines(),'board','deckRoll','alpha','purpose','deckWait','deckPromise','ask','answer','ready'];
}
function evacuationLine(room){return p.mission?.evacLine||p.evacBookmark||evacuationLines(room)[0]}
// Keep the same shot while Senet points. On a narrow screen separate
// the invisible tap areas along the two tight edges of the triangle.
// The actual rings and light pulses stay centred on the painted stars.
function folioScale(w,h){return Math.min(w/800,h/450)}
function folioTargets(scale){
 const [near,lamp,echo]=folioMarks;
 const dx=Math.max(0,46-(echo[1]-lamp[1])*scale)/2;
 const dy=Math.max(0,46-(near[2]-lamp[2])*scale)/2;
 return [[0,dy],[-dx,-dy],[dx,0]];
}
function fitFolioTargets(scope,scale){
 const offsets=folioTargets(scale);
 scope.querySelectorAll('.folio-pin').forEach((pin,i)=>{
  const [x,y]=offsets[i];
  const maxWidth=scale*64;
  pin.style.maxWidth=maxWidth+'px';
  if(maxWidth>=44){
   pin.firstElementChild?.remove();
   return;
  }
  // Enlarge the hit region with a transparent child of the same button.
  // Click and keyboard activation still share one action and focus stop.
  const tap=pin.firstElementChild||pin.appendChild(document.createElement('span'));
  tap.setAttribute('aria-hidden','true');
  Object.assign(tap.style,{width:'44px',height:'44px',left:'calc(50% + '+x+'px)',top:'calc(50% + '+y+'px)'});
 });
}
const folioMarks=[
 ['near',351,234,'Round seal','First note'],
 ['lamp',394,158,'Square corner','Reference lamp'],
 ['echo',462,199,'Turned corner','Second note']
];
const folioInterval=.85;
function playFolioIntervals(pairOnly=false){
 const plate=backdrop.querySelector?.('.folio-light');
 // The outgoing bench covers the stars until the dissolve finishes.
 const fade=backdrop.querySelector?.('.story-dissolve')?.getAnimations?.()[0];
 const delay=fade?Math.max(0,fade.effect.getComputedTiming().endTime-fade.currentTime)/1000:0;
 if(plate?.strike&&!plate.strike(pairOnly,delay))return;
 if(pairOnly){
  const scope=ui.querySelector('.folio-scope');
  for(const pulse of scope?.getAnimations?.({subtree:true})||[])
   if(pulse.animationName==='folio-note')pulse.currentTime=0;
 }
 sound('folio-reader',{interval:folioInterval,pairOnly,delay});
}
function folioReader(tape){
 const pins=folioMarks.map(([id,x,y,shape,note])=>
  `<span style="left:${x/8}%;top:${y/4.5}%">${button('','evac:'+id,'folio-pin '+id,tape?note:shape)}</span>`).join('');
 const mode=tape?'tape':'print',still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const hint=!tape?'Senet found the square from the print.':still?'Senet marked the double rim.':'Senet tracked the answering light.';
 return `<div class="folio-scope ${mode}" style="--interval:${folioInterval}s"><div>${pins}</div></div>
  <span class="folio-hint" role="status">${hint}</span>`+
  button('Take Senet’s bearing','evac:next','act primary')+(tape?button('Replay the notes','evac:listen','act'):'');
}
// Slate's count is the watch BEFORE Quill lands. Don't add the lighter
// to his four, or turn an empty place into a confirmed casualty.
function ferryWatchBoard(key){
 const posted=['alpha','purpose','deckWait','deckPromise','ask','answer','ready'].includes(key);
 const assigned=['answer','ready'].includes(key);
 const roster=`<div class="ferry-roll">
   <div><b>04</b> Transports <b>24</b> Fighters</div>
   <div class="waiting-lamps" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
   <strong>6 places open</strong><small>Leave lit for Ward’s last pairs</small>
 </div>`;
 const crews=posted?`<div class="ferry-crews">
  <div><b>01</b> Rook <em>Lead</em></div>
  <div><b>02</b> Orrel <em>Second</em></div>
  <div><b>03</b> Kade <em>Third</em></div>
  <div class="reserve"><b>04</b> Bombers <em>Hold</em></div>
  <small>${assigned?'✓  O. von Kessel  /  signed on':key==='ask'?'O. von Kessel  /  awaiting reply':'Release on Rook’s call'}</small>
 </div>`:'';
 const selector=posted?button('Deck count','evac:flip','ferry-selector'):'';
 return `<aside class="ferry-board${posted?' assigned':''}" aria-label="Flight deck board">
  <header><span>NF &nbsp; / &nbsp; 04</span>${selector}</header>
  <section aria-live="polite"><div class="ferry-inbound"><h2>Slate · inbound watch</h2>${roster}</div>
   ${posted?'<div class="ferry-outbound"><h2>Home gate · launch order</h2>'+crews+'</div>':''}
  </section></aside>`;
}
function evacuationButton(room){
 if(room==='offer'&&['map','benchTape','benchPhoto','pin','bearing','walk'].includes(evacuationLine(room)))return 'Check Quill’s map';
 return evacuationRooms[room].button;
}
function evacuationBrief(room){
 const place=evacuationRooms[room];
 if(p.evacVisit!==room)return place.place.split(' · ')[0]+' → Concourse → '+evacuationButton(room)+'.';
 const key=evacuationLine(room);
 if(key==='benchTape')return 'Take Senet’s bearing from the two notes on the tape.';
 if(key==='benchPhoto')return 'Take Senet’s bearing from the field print.';
 if(key==='walk')return 'Take the bearing to the stores counter.';
 if(['counter','secondLook','glass','wing'].includes(key))return 'Review the flight requisition at the stores counter with Orrel.';
 if(key==='sign')return 'Check the engine and seal on the requisition before taking it to the runway.';
 if(['padWind','pump','alarm','leave','key','launch'].includes(key))return 'Stay on the runway for Kade’s launch orders.';
 if(key==='hull')return 'Accept the flight or visit the dealer before signing.';
 if(key==='docket')return 'Take your clearance to the runway.';
 if(key==='confirm')return p.ridgePass?.cleared?'Let Senet fit the core for this ship.':'Secure the core.';
 if(key==='schoolPage'||key==='schoolTrace'){
  const taps=p.schoolCall?.taps||0;
  if(taps===3)return 'Three taps sent. Take the call to connect the school line.';
  return taps?'Send '+(3-taps)+' more '+(taps===2?'tap.':'taps.'):'Let Kade signal the school or send three taps yourself.';
 }
 if(key==='schoolLine')return 'Choose where to connect the school line.';
 if(key==='schoolDesk'||key==='schoolPocket'||key==='schoolStairs')return 'Stay with Ward and Kade to reach Mina’s transport.';
 if(key==='schoolBunk'||key==='schoolClass')return 'Join the briefing after the teacher finishes her call.';
 if(key==='deckSeat'&&schoolCallLines().length)return 'Join Ward and Kade at the mess phone.';
 if(key==='deckSeat')return 'Follow Kade from the mess to the flight briefing.';
 if(key==='board'||key==='deckRoll')return 'Check the deck count with Orrel. Six places are still open.';
 if(key==='alpha'||key==='purpose'||key==='deckWait'||key==='deckPromise')return 'Review the launch order. Lead Alpha through the gate. The bombers will wait for your signal.';
 if(key==='ask'||key==='answer')return 'Finish speaking with Otto before returning to the flight line.';
 if(room==='home'){
  if(key==='bulletin')return 'Hearth · Listen to the ceasefire bulletin on Meridian Wire.';
  if(key==='pardon')return 'Join Kade and Ward at the arrivals bar.';
  if(key==='glance')return 'Meet Orrel in the last booth.';
  if(key==='coat'||key==='recovery')return 'Listen to Orrel’s report from the recovery wards.';
  if(key==='terms')return 'Decide whether to keep Orrel’s private number.';
  if(['keep','later','replyKeep','replyLater'].includes(key))return 'Finish speaking with Orrel in the last booth.';
  if(key==='envoy'||key==='introduction')return 'Meet Petra Ilan from the border delegation.';
 }
 if(key===evacuationLines(room).at(-1))return room==='home'?'Step out onto the concourse.':'Return to the flight line.';
 return place.place+' · '+place.title;
}
// Instrument choices, departures and signatures wait for the pilot even
// after the recording ends. The other replies follow their installed takes.
const evacDurations={
 map:8,benchPhoto:10.08,benchTape:10.32,pin:6.8,bearing:9.2,walk:9.28,
 counter:7.921,secondLook:6.72,glass:8.24,wing:5.92,hull:10.16,sign:5.281,docket:9.92,
 padWind:7.84,pump:6.24,alarm:8.24,leave:8.32,key:9.28,launch:5.04,
 socket:9.2,print:5.68,tape:5.84,confirm:6.4,fasten:4.48,manifest:9.44,count:6.72,
 apronRamp:5.04,apronCase:9.04,apronSeat:9.76,breakoff:6.96,ridgeReceipt:4.081,
 ridgePad:6.56,run:5.44,ridgeFirst:4.321,liftFinal:7.84,liftGate:5.44,received:5.44,
 deckSeat:5.12,schoolDesk:9.04,schoolPocket:6.08,schoolStairs:6.72,schoolTrace:7.6,schoolPage:7.68,
 schoolLine:7.12,schoolBunk:5.52,schoolClass:6.32,board:8.48,deckRoll:10.16,alpha:10.64,purpose:10.4,
 deckWait:8.56,deckPromise:7.76,ask:6,answer:8.72,ready:4.88
};
const evacHolds=new Set(['benchPhoto','benchTape','walk','secondLook','hull','docket','launch','confirm','apronCase','count',
 'schoolTrace','schoolPage','schoolLine','schoolClass','schoolBunk','alpha','ready']);
function startEvacSpeech(room,key){
 if(!evacDurations[key]){delete p.evacCue;return 0}
 if(p.evacCue?.key!==key||p.evacCue.room!==room)p.evacCue={room,key,age:0};
 return p.evacCue.age>=evacDurations[key]?null:p.evacCue.age;
}
function sampleEvacSpeech(dt=0){
 const cue=p?.evacCue;
 if(!cue||lastPortTab!=='evac'||cue.room!==evacuationRoom()||cue.key!==evacuationLine(cue.room)||!evacDurations[cue.key])return;
 const [actor,line]=evacuationTalk[cue.key],at=AudioDeck.recordedTime?.(VoiceBank.key(line,actor));
 cue.age=Number.isFinite(at)?at:cue.age+dt;
 return cue;
}
function updateEvacDialogue(dt){
 const cue=sampleEvacSpeech(dt);
 if(!cue||evacHolds.has(cue.key))return;
 if(cue.age>=evacDurations[cue.key]+.45&&!AudioDeck.isSpeaking())evacuationAction('next');
}
const runwayShots={
 padWind:['kite','The wind on the ridge','Rook and Kade look down at a small blue glider tied beside the fuel cart.'],
 pump:['kite','The wind on the ridge','The braided line runs from the glider’s nose to a ring in the wet concrete.'],
 alarm:['tower','Above the ice','From the control tower, three ships cross the glacier. The warning scope picks up their tracks.'],
 leave:['tower','Clear the labs','Warning lights shine across the control desk and the runway.'],
 key:['crate','One more seat','Quill holds the gate while Senet leaves her instruments beside the boarding ramp.'],
 launch:['scramble','Under my wing','Kade calls from the steps of her fighter, the canopy open behind her.']
};
function runwayScene(key){
 const keys=evacuationLines('offer'),[art,title,alt]=runwayShots[key],next=runwayShots[keys[keys.indexOf(key)+1]];
 if(next&&next[0]!==art)Art.cache('art/juniper-'+next[0]+'.webp');
 return {place:'Juniper Beacon · mountain runway',title,alt,art:'juniper-'+art,
  layout:'story-illustration cedar-gallery juniper-reading',unshaded:true};
}
const homecomingShots={
 'scene-manhattan':'Hearth’s towers rise beyond an open hangar.',
 'hearth-commendation':'President Ivers stands between Rook and Kade, each wearing a Solitary Star.',
 'hearth-afterwatch':'Rook, Kade and Ward share the counter beside a rain-streaked window.',
 'hearth-last-booth':'Rook sits across from Orrel in a booth overlooking the landing lights.',
 'hearth-private-number':'A brass contact card lies beside a glass on the table.',
 'hearth-border-envoy':'Kade introduces Rook to Petra Ilan at the bar.'
};
// Rook, Kade and Ward at the window booth after the last flight, and then
// Orrel with his private number at the last one, and then Petra Ilan.
let reunionStage=null;
function clearReunionPainting(){
 setBackdrop('');overlay.style.display='none';ui.className='hearth-meeting ashby-meeting';reunionStage.live=true;
}
function renderReunion(dt){
 const {scene}=reunionStage;
 if(!reunionStage.live){if(!scene.ready())return;clearReunionPainting()}
 scene.render(reunionStage,dt);
}
function showEvacuationRoom(){
 const room=evacuationRoom();if(!room)return;
 const conversation=reunionStage;reunionStage=null;
 p.evacVisit=room;
 const keys=evacuationLines(room),key=evacuationLine(room);
 if(room==='home'){
  const news=['bulletin','pardon'].includes(key),booth=['coat','recovery','terms','keep','later','replyKeep','replyLater'].includes(key);
  const scene={...evacuationRooms.home};
  if(news)Object.assign(scene,{title:'Two weeks later',place:'Hearth cityscape · Meridian Wire',art:key==='pardon'?'hearth-commendation':'scene-manhattan'});
  else if(booth)Object.assign(scene,{title:'The last booth',art:['terms','keep','later'].includes(key)?'hearth-private-number':'hearth-last-booth'});
  else if(['envoy','introduction','free'].includes(key))Object.assign(scene,{title:'The border delegation',art:'hearth-border-envoy'});
  // Keep the medals and faces clear of the title, with room for both
  // answers to Orrel even on the shortest landscape screens.
  Object.assign(scene,{alt:homecomingShots[scene.art],unshaded:true,layout:'story-illustration cedar-gallery juniper-reading'});
  const choices=key==='terms'?button('Keep the number','evac:keep','act primary')+button('Leave it for tomorrow','evac:later','act'):button(key==='free'?'Step out onto the concourse':key==='pardon'?'Join Kade at the arrivals bar':'Continue','evac:next','act primary');
  showPortDialogue('evac',scene,sphereTalk[key],choices);
  windowBooth.preload(true,'reunion');
  if(key==='glance'||booth)lastBooth.preload();
  if(['replyKeep','replyLater'].includes(key)||scene.art==='hearth-border-envoy')barDelegation.preload();
  if(booth||['hearth-afterwatch','hearth-border-envoy'].includes(scene.art)){
   const [speaker,line]=sphereTalk[key];
   reunionStage=booth?lastBooth.open(speaker,line,conversation):scene.art==='hearth-border-envoy'?barDelegation.open(speaker,line,conversation):windowBooth.open(speaker,line,[],conversation,true);
   // Keep the painting up until the whole table can be drawn.
   if(reunionStage.scene.ready())clearReunionPainting();
  }
  return;
 }
 const closing=room==='pad'&&key==='fasten'&&portMotion?.drawRoom===drawJuniperApron&&!portMotion.still&&
  (portMotion.closedAt==null||portMotion.awaitLock);
 if(closing){
  portMotion.awaitLock=true;delete p.evacCue;AudioDeck.stopVoice();
  return showPortDialogue('evac',evacuationRooms.pad,['Service hatch','Closing the latch…'],'',null);
 }
 const offset=startEvacSpeech(room,key);
 const labels={launch:'Return to the flight line',map:'Read the bearing',walk:'Go to the stores counter',docket:'Take the clearance to the runway'};
 const fitting=room==='pad'&&key==='confirm'&&p.ridgePass?.cleared;
 const actions=fitting?button('Let Senet fit the core','evac:secure','act primary')+button('Live engine','evac:engine','act','Link the live engine')+button('Cradle copy','evac:cradle','act','Load the cradle copy'):
 key==='hull'?button('Fly the '+ship().name,'evac:sign','act primary')+button('Visit the dealer','evac:later','act'):
 ['benchPhoto','benchTape'].includes(key)?folioReader(key==='benchTape'):
 button(labels[key]||(key==='confirm'?'Secure the core':key===keys.at(-1)?'Return to the flight line':'Continue'),'evac:'+(key==='confirm'?'secure':'next'),'act primary');
 let scene=evacuationRooms[room];
 if(room==='offer'&&['map','benchPhoto','benchTape','pin','bearing','walk'].includes(key))
  scene={...scene,title:'Quill’s map',alt:juniperShots['folio-network'],unshaded:true,layout:'story-illustration cedar-gallery juniper-reading'};
 if(room==='briefing'&&(key==='deckSeat'||schoolCallLines().includes(key))){
  scene={...scene,title:'The school line',place:'Night Ferry · crew mess',art:'night-ferry-switchboard',
   alt:'Ward holds up a patch cord beside the coffee pot. Kade leans over the teacher by the telephone.'};
  if(key==='deckSeat')scene.title='Late for the briefing';
  else{
   if(key==='schoolLine'){
    Art.cache('art/night-ferry-listener.webp');Art.cache('art/night-ferry-roll.webp');
   }
   if(key==='schoolClass')Object.assign(scene,{art:'night-ferry-roll',alt:'The teacher calls the roll at the microphone. Kade listens for the children.'});
   if(key==='schoolBunk')Object.assign(scene,{art:'night-ferry-listener',alt:'The teacher closes her eyes and listens to Mina over the handset.'});
   const {plate,buttons}=schoolPhone(key);
   return showPortDialogue('evac',{...scene,paper:plate},evacuationTalk[key],buttons,offset);
  }
 }else if(room==='briefing'&&!p.mission.evacRecalled?.includes(key)){
  if(['ask','answer','ready'].includes(key))scene={...scene,art:'night-ferry-volunteer',
   alt:'Otto holds his ledger close as he speaks to Rook. Kade waits by the rail.'};
  scene={...scene,paper:ferryWatchBoard(key)};
 }
 if(key==='pin'&&p.folioFix)scene={...scene,title:p.folioFix==='guided'?'Senet’s bearing':p.folioFix==='echo'?'The answering light':'The corner of the print'};
 if(room==='offer'&&['counter','secondLook','glass','wing','hull','sign','docket'].includes(key))
  scene={...scene,place:'Juniper Beacon · stores counter',title:'Flight requisition',art:'juniper-requisition'};
 if(room==='offer'&&['counter','glass','wing'].includes(key))
  scene={...scene,unshaded:true,layout:'story-illustration cedar-gallery juniper-reading',alt:'Orrel and Ivers at the stores counter beside an open hangar.'};
 if(room==='offer'&&['glass','wing'].includes(key))
  scene={...scene,art:'juniper-governor',alt:'At the counter, Senet shows Kade the windings of a governor and a punched paper strip.'};
 if(room==='offer'&&['secondLook','hull','sign','docket'].includes(key)){
  if(key==='sign'||key==='docket')signRidgePass();
  scene={...scene,paper:ridgeSlip(key)};
 }
 if(fitting)scene={...scene,paper:ridgeSlip(key)};
 if(room==='offer'&&runwayShots[key])scene=runwayScene(key);
 if(room==='offer'&&key==='docket')Art.cache('art/juniper-kite.webp');
 if(room==='pad'&&key==='apronCase'&&p.juniperLeaf)scene={...scene,paper:juniperLeaf(true)};
 if(room==='pad'&&key==='apronSeat')Art.cache('art/juniper-ramp.webp');
 if(room==='pad'&&key==='count')scene={...scene,title:'One more at the stairs',art:'juniper-ramp',
  alt:'Senet looks up from the manifest. A teacher carrying a small case climbs the ramp.',
  unshaded:true,layout:'story-illustration cedar-gallery juniper-reading'};
 if(room!=='offer'&&p.mission?.evacRecalled?.includes(key))
  return showApproachRecording('evac',scene,evacuationTalk[key],keys.indexOf(key),p.mission.evacRecalled.length,offset);
 if((key==='map'||key==='socket')&&p.lairReading==='tape')AudioDeck.prepareFolio?.();
 showPortDialogue('evac',scene,evacuationTalk[key],actions,offset);
 if(scene.art==='folio-network')backdrop.querySelector?.('.folio-light')?.refit?.();
}
// The camera occupies the artwork pane. The interactive pins stay in the UI
// for keyboard navigation and follow the camera in viewport coordinates.
function lightFolioNetwork(camera){
 const plate=document.createElement('canvas'),ctx=plate.getContext('2d');
 if(!ctx||!camera.isConnected)return;
 plate.className='folio-light';plate.setAttribute('aria-hidden','true');camera.appendChild(plate);
 const arcs=[
  [[393,309],[369,247],[351,234]],[[351,234],[417,166],[506,118]],
  [[506,118],[556,174],[647,145]],[[647,145],[789,38],[690,42]],
  [[393,309],[357,139],[255,128]],[[255,128],[210,68],[164,136]],
  [[393,309],[406,223],[394,158]],[[394,158],[334,128],[292,18]]];
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;let start;
 // The score belongs to this particular image, never to a saved pilot.
 // One clock drives both the light envelope and the Web Audio cue offsets.
 let score;
 plate.strike=(pairOnly,delay)=>{
  const now=performance.now();
  if(score&&now<score.end)return false;
  const at=now+delay*1000;
  score={at,end:at+1000*(pairOnly?2:4)*folioInterval,pairOnly};
  if(still)requestAnimationFrame(draw);
  return true;
 };
 let scale=1;
 plate.refit=()=>{
  const box=camera.getBoundingClientRect(),scope=ui.querySelector('.folio-scope');
  scale=folioScale(box.width,box.height);
  camera.style.backgroundSize=800*scale+'px '+450*scale+'px';
  if(scope){
   Object.assign(scope.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
   scope.firstElementChild.style.width=800*scale+'px';
   fitFolioTargets(scope,scale);
  }
  if(still&&!score)requestAnimationFrame(draw);
 };
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(()=>{
   if(!plate.isConnected){observer.disconnect();return}
   plate.refit();
  });
  observer.observe(camera);
 }else requestAnimationFrame(()=>{if(plate.isConnected)plate.refit()});
 function draw(now){
  if(!plate.isConnected)return;start??=now;
  if(score&&now>=score.end)score=null;
  const w=camera.clientWidth,h=camera.clientHeight;
  if(w&&h){
   const dpr=Math.min(devicePixelRatio||1,1.5),t=still?3.2:(now-start)*.001;
   if(plate.width!==Math.round(w*dpr)||plate.height!==Math.round(h*dpr)){plate.width=Math.round(w*dpr);plate.height=Math.round(h*dpr)}
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.translate((w-800*scale)/2,(h-450*scale)/2);ctx.scale(scale,scale);
   const locked=lastPortTab==='evac'&&['pin','bearing','walk'].includes(evacuationLine('offer'));
   const selection=p.folioFix==='guided'?(p.lairReading==='tape'?'echo':'lamp'):p.folioFix;
   const fix=locked&&folioMarks.find(([id])=>id===selection);
   for(const [i,[a,b,c]] of arcs.entries()){
    const u=(t*.42+i*.33)%1,v=1-u,x=v*v*a[0]+2*u*v*b[0]+u*u*c[0],y=v*v*a[1]+2*u*v*b[1]+u*u*c[1];
    ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(...b,...c);
    ctx.lineWidth=locked&&i<4?.85:.5;ctx.strokeStyle=locked&&i<4?'#ffc783a6':'#ceadfa57';ctx.stroke();
    const g=ctx.createRadialGradient(x,y,0,x,y,4.5);g.addColorStop(0,'#fff3d8');g.addColorStop(.26,'#efbcfaad');g.addColorStop(1,'#ce9df500');
    ctx.fillStyle=g;ctx.fillRect(x-4.5,y-4.5,9,9);
   }
   if(score){
    const elapsed=(now-score.at)*.001;
    for(const [index,point] of [folioMarks[0],folioMarks[2],['cell',393,309]].entries()){
     const cell=index===2,age=elapsed-index*folioInterval;
     if(age<0||cell&&score.pairOnly)continue;
     const energy=Math.max(0,1-age/(cell?1.65:.78))**2;
     if(!energy)continue;
     const [,x,y]=point,r=cell?46:30;
     const glow=ctx.createRadialGradient(x,y,0,x,y,r);
     glow.addColorStop(0,'#fff');glow.addColorStop(.23,cell?'#bbfaff':'#ffda80');glow.addColorStop(1,'#cb8dff00');
     ctx.save();ctx.globalAlpha=energy;ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r);
     ctx.strokeStyle=cell?'#dbffff':'#fff9cb';ctx.lineWidth=1.4;
     ctx.beginPath();ctx.arc(x,y,still?10:5+age*21,0,2*Math.PI);ctx.stroke();ctx.restore();
    }
   }
   if(locked){
    if(fix){
     const [,sx,sy]=fix;
     ctx.strokeStyle='#ffd49fad';ctx.lineWidth=.9;
     ctx.beginPath();ctx.moveTo(393,309);ctx.quadraticCurveTo(sx,sy+30,sx,sy);
     ctx.quadraticCurveTo(sx+28,sy-42,506,118);ctx.stroke();
     ctx.beginPath();ctx.arc(sx,sy,6,0,Math.PI*2);ctx.stroke();
    }
    const [x,y]=arcs[3][2];ctx.strokeStyle='#ffd49f';ctx.lineWidth=.8;
    ctx.beginPath();ctx.arc(x,y,3.5+(still?0:Math.sin(t*2)*.6),0,Math.PI*2);ctx.stroke();
   }
  }
  if(!still||score)requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
function evacuationAction(action){
 const room=evacuationRoom();if(!room||mode!=='station'||lastPortTab!=='evac')return;
 const key=evacuationLine(room),m=p.mission;
 if(key==='fasten'&&portMotion?.awaitLock)return;
 if(room==='briefing'&&schoolCallLines().includes(key)){
  if(key==='schoolPage'||key==='schoolTrace'){
   if(action==='key')action='knock';
   if(!['knock','next'].includes(action))return;
   const call=p.schoolCall??={taps:0};
   if(action==='knock'){
    if(call.taps>=3)return;
    sound('pipe-knock',{pan:-.25,kind:++call.taps===3?'long':'short'});
    if(call.taps===3)sound('school-answer');
    // Keep the instructor's recording and the keyboard focus through
    // each stroke. Only change the controls when the far end answers.
    const panel=ui.querySelector('.school-phone');
    if(panel){
     panel.querySelector('i:not(.sent)').classList.add('sent');
     panel.querySelector('[role="status"]').textContent=call.taps===3?'Answer · 3 taps':call.taps+' sent';
     if(call.taps===3){
      panel.querySelector('.school-relay').disabled=true;
      panel.classList.add('answering');
      ui.querySelector('.hearth-dialogue .actions').innerHTML=schoolPhone(key).buttons;
      ensurePadFocus();
     }
    }
    save();return;
   }
   if(call.taps<3){
    sound('school-answer',{finish:3-call.taps});
    call.taps=3;call.assisted=true;
   }
  }else if(key==='schoolLine'){
   if(action==='jack-bunk')action='next';
   if(action==='jack-class')action='class';
   if(!['next','class'].includes(action)||p.schoolCall?.taps!==3)return;
   p.schoolCall.line=action==='class'?'class':'bunk';
   log('Night Ferry · '+schoolCallNote());sound('lamp-switch');action='next';
  }
 }
 if(action==='flip'){
  const board=ui.querySelector('.ferry-board.assigned');
  if(room==='briefing'&&board){
   const inbound=board.classList.toggle('inbound');
   board.querySelector('.ferry-selector').textContent=inbound?'Launch order':'Deck count';
  }
  return;
 }
 if(room==='offer'&&['benchTape','benchPhoto'].includes(key)){
  const tape=key==='benchTape';
  if(tape&&action==='listen'){playFolioIntervals(true);return}
  if(action!=='next'&&!folioMarks.some(([id])=>id===action))return;
  if(action!=='next'&&action!==(tape?'echo':'lamp')){
   const hint=ui.querySelector('.folio-hint');
   if(hint)hint.textContent=tape?'The answering light is on the right.':'Find the four straight edges above the cell.';
   sound('scan');return;
  }
  p.folioFix=action==='next'?'guided':action;
  action='next';
 }
 if(key==='hull'){
  if(action==='sign')startMission('story',12,{signed:true});
  if(action==='later'){
   delete p.evacCue;p.evacDeferred=true;p.evacBookmark='secondLook';counter.selected.ship=U.ships.findIndex(h=>h.registry==='Anubis');counter.stock='dealer';
   AudioDeck.stopVoice();stationPage('ships');save();
  }
  return;
 }
 if(room==='home'&&key==='terms'){
  if(!['keep','later'].includes(action))return;
  p.orderContact=action==='keep';m.evacLine=action;showEvacuationRoom();return;
 }
 if(room==='pad'&&key==='confirm'&&p.ridgePass?.cleared){
  const direct=p.cradleEngine?.id===juniperEngine().id;
  if(!['engine','cradle','secure'].includes(action))return;
  if(action==='engine'&&!direct){
   const hint=ui.querySelector('.ridge-slip em');
   if(hint){
    hint.textContent='No match. Use the cradle copy.';
    hint.closest?.('.ridge-slip')?.classList.add('rejected');
   }
   if(portMotion?.drawRoom===drawJuniperApron)portMotion.rejectedAt=portMotion.t;
   sound('scan');return;
  }
  p.ridgePass.direct=direct&&action!=='cradle';
  p.ridgePass.guided=action==='secure';
  action='secure';
 }
 if(action!==(key==='confirm'?'secure':'next'))return;
 if(room==='pad'&&key==='apronCase'&&p.juniperLeaf&&!p.juniperRegister){
  p.juniperRegister=true;
  log('Juniper Beacon · The wingtip on the school register matched Otto’s page. Mina and her father made the first lift.');
 }
 if(room==='home'&&key!=='bulletin')enterHearthReunion();
 if(room==='home'&&key==='wardBar')p.wardRollRead=true;
 if(room==='home'&&key==='free')log(p.orderContact?'Orrel left his private number with Rook on Hearth.':'Orrel left an open invitation at the Hearth arrivals bar.');
 if(room==='offer'&&key==='walk'){delete p.evacCue;p.evacBookmark='counter';AudioDeck.stopVoice();stationPage('market');return}
 if(room==='offer'&&key==='docket'){
  signRidgePass();p.ridgePass.cleared=true;
  setCampaignStandings([['The Order',60],['Liberty Security Force',60],['Liberty Navy',60]],'Juniper flight clearance');
 }
 if(key==='confirm'){
  if(p.ridgePass?.cleared){
   const pass=p.ridgePass;
   pass.coupled=juniperEngine();
   log(pass.number+' · '+(pass.direct?'Governor linked':'Cradle recording loaded')+' · core secured.');
  }
  p.cellCustody='Rook';p.folioMounted=true;
  sound('folio-latch',{pan:.31,travel:apronJawTime,lock:apronLockTime});
 }
 const keys=evacuationLines(room),next=keys[keys.indexOf(key)+1];
 if(next){
  if(m)m.evacLine=next;else p.evacBookmark=next;
  showEvacuationRoom();
  if(next==='benchTape')playFolioIntervals(true);
  if(room==='pad'&&next==='tape'&&portMotion?.drawRoom===drawJuniperApron)
   portMotion.listenAt=portMotion.t;
  return;
 }
 if(room==='briefing'&&p.juniperFerryChart)m.sortieChart=1;
 if(room==='pad'){m.liftChart=1;p.juniperSurvey=1;p.juniperFerryChart=1;evacuationSector()}
 delete p.evacVisit;delete p.evacCue;delete m.evacLine;delete m.evacRecalled;AudioDeck.stopVoice();progressStage();if(room!=='home')stationPage('concourse');save();
}

const evacuationFerry=[-18600,2100,-20900],evacuationGate=[-9000,670,-38500];
function evacOrbit(offset=[0,0,0]){return V.add(cellColony,V.add([-3200,850,-7200],offset))}
function evacuationSector(){
 if(p.system==='Omicron Minor'||p.system==='Omicron Major'){
  const other=p.system==='Omicron Minor'?'Omicron Major':'Omicron Minor';
  const passage=expeditionPortal('gate',other);
  if(passage&&(p.juniperFerryChart||p.slot==='free'||p.chapter>=13)){
   Object.assign(passage,{choirGate:true,scale:84,r:258});
   if(p.system==='Omicron Minor'){passage.pos=juniperFix(46983,0,-10694);passage.yaw=Math.PI/2}
  }
 }
 if(p.system!=='Omicron Minor'||!p.mission?.evacRevision&&!p.evacFerryMoored&&!p.juniperFerryChart)return;
 const surface=laneRoutePort('Toledo');surface.pos=cellColony.slice();surface.texture='ice';
 const ferry=laneRoutePort(ferryName)||(lairCarrierSystem()===p.system&&campaignDockTarget({targetName:ferryName,carrier:true}));
 if(ferry){
  if(p.juniperFerryChart){const bearing=tidehavenBearing([.75,0,.6,0]);ferry.pos=juniperPass.center.slice();ferry.yaw=bearing.yaw;ferry.pitch=bearing.pitch}
  else if(p.mission?.orbitChart)world=world.filter(e=>e!==ferry);
  else{ferry.pos=evacuationFerry.slice();ferry.yaw=1.12;ferry.pitch=0}
 }
 if(!p.mission?.evacRevision&&!p.juniperFerryChart)return;
 const gate=expeditionPortal('gate','Omicron Major')||expeditionPortal('hole','Omicron Major');
 if(gate){gate.pos=p.juniperFerryChart?juniperFix(46983,0,-10694):evacuationGate.slice();if(p.juniperFerryChart)gate.yaw=Math.PI/2}
 if(!chartedJuniper()&&!hazardZones.some(z=>z.name==='Lantern cloud'))hazardZones.push({name:'Lantern cloud',kind:'mist',pos:evacuationFerry.slice(),r:10800});
}
function evacGate(){return expeditionPortal('gate','Omicron Major')||expeditionPortal('hole','Omicron Major')}
function evacBerth(){
 const s=expeditionState();if(s.phase!=='berth')return null;
 return laneRoutePort(s.leg==='juniperLift'?ferryName:'Toledo');
}
function evacHeavy(role,name,pos,options={}){
 return rescueActor(role,name,39,pos,3900,true,{r:105,scale:44,evacHeavy:true,capital:true,rescueCapital:true,blockadeFoe:true,faction:'Nomads',gunIndex:reliefGunIndex(true),...options});
}
function evacWing(prefix,count,pos){rescueWing(prefix,'Choir interceptor',count,pos,38,{hull:230,faction:'Nomads',gunIndex:U.guns.findIndex(g=>g.kind==='nomad')})}
function buildEvacuationFlight(){
 const s=expeditionState(),phase=s.phase,defense=s.leg==='juniperDefense',escort=s.leg==='juniperLift',origin=s.origin??=flight.pos.slice();
 if(s.gateSortie)return buildGateSortie(s);
 if(s.liftRun)return buildJuniperLift(s);
 if(s.ridgeFlight)return buildRidgeDefense(s);
 rescueActor('kade','Nami Kade',6,V.add(origin,[120,40,140]),990);
 rescueActor('ward','Ellis Ward',5,V.add(origin,[-120,35,110]),1000);
 if(defense){
  for(let i=0;i<4;i++)rescueActor('amber'+i,'Amber flight '+(i+1),16,evacOrbit([(i-1)*180,40,130+i*65]),650);
  evacWing('screen',8,evacOrbit([200,80,300]));
  if(['capital','mop','reinforcement','berth'].includes(phase))evacHeavy('flagship','Choir launch vessel',evacOrbit([780,100,790]));
  if(['mop','reinforcement','berth'].includes(phase))evacWing('reserve',4,evacOrbit([-610,90,500]));
  if(['reinforcement','berth'].includes(phase))evacHeavy('secondHeavy','Choir reinforcement',evacOrbit([-610,240,-940]));
 }else if(escort){
  if(!s.lightDocked)rescueActor('lighter','Survey lighter · Quill and Senet',30,V.add(origin,[-85,45,145]),950,false,{r:19,scale:8,evacTransport:true});
  if(s.sortie)evacWing('tail',3,s.sortie);
  evacHeavy('diversion','Choir siege ship',evacOrbit([-650,140,-700]));
  for(let i=0;i<3;i++)rescueActor('amber'+i,'Amber rear guard '+(i+1),16,evacOrbit([-520+i*100,140,-790]),900);
 }else{
  rescueActor('orrel','Orrel · Beta flight',16,V.add(origin,[-170,50,-20]),1000);
  rescueActor('otto','Otto von Kessel',15,V.add(origin,[165,65,30]),1000);
  for(let i=0;i<3;i++)rescueActor('bomber'+i,'Reserve bomber '+(i+1),32,V.add(origin,[(i-1)*120,-50,-185]),1250,false,{r:13,scale:5});
  if(['guard','open'].includes(phase))evacWing('guard',5,V.add(evacGate()?.pos||evacuationGate,[190,60,-100]));
 }
 return evacuationObjective();
}
function evacuationObjective(){
 const s=expeditionState(),phase=s.phase;
 if(s.gateSortie)return sortieObjective(s);
 if(s.liftRun)return liftObjective(s);
 if(s.ridgeFlight)return ridgeObjective(s);
 if(phase==='berth')return evacBerth();
 if(s.leg==='juniperDefense'){
  if(phase==='start')return expeditionMark('Amber orbital line',evacOrbit());
  if(phase==='capital')return expeditionShip('flagship')||expeditionShip('ward');
  if(phase==='reinforcement')return expeditionShip('secondHeavy')||expeditionShip('ward');
  return expeditionHostiles()[0]||expeditionShip('ward');
 }
 if(s.leg==='juniperLift')return expeditionShip('lighter')||laneRoutePort(ferryName);
 if(phase==='start')return expeditionShip('orrel');
 if(phase==='guard')return expeditionHostiles()[0]||evacGate();
 return phase==='open'?evacGate():expeditionMark('Home gate · outer bearing',V.add(evacGate()?.pos||evacuationGate,[290,100,1150]));
}
function evacuationHelmControl(){
 const s=p.mission?.expeditionState,e=obj();
 if(!s||!step()?.evac||s.leg!==step().expedition||p.port||mode!=='flight'||p.mission.system!==p.system||
    transit||warp||flight.sequence||flight.dockingWait||!e||e.dead||e.docked)return;
 let key='F2',label;
 if(s.ridgeFlight){
  if(s.phase==='berth'&&e===laneRoutePort('Toledo')){key='F3';label='Land at Juniper Beacon'}
  else if(e.expeditionFoe&&e.cloak<.85&&isHostile(e))label=e.expeditionRole==='secondHeavy'?'Approach reinforcement':e.evacHeavy?'Approach launch vessel':'Pursue interceptor';
  else return;
 }else if(s.liftRun){
  if(s.phase==='berth'&&e===laneRoutePort(ferryName)){key='F3';label='Land on Night Ferry'}
  else if(s.lightDocked&&!s.liftRun.arrival&&e===laneRoutePort(ferryName))label='Approach Night Ferry';
  else if(e===expeditionShip('lighter')&&!s.liftRun.arrival){
   if(flight.auto===e.id&&flight.autoMode==='formation')return;
   key='F4';label=s.phase==='start'?'Meet survey lighter':'Join lighter formation';
  }
  else return;
 }else if(s.gateSortie){
  if(s.phase==='open'&&e===evacGate()){key='F3';label='Lead Alpha through'}
  else if(s.phase==='guard'&&s.gateSortie.marked&&e===expeditionShip('gateCapital'))label='Close on battleship';
  else if(leadingAlpha(e)){
   if(flight.auto===e.id&&flight.autoMode==='formation')return;
   key='F4';label=s.phase==='start'?'Meet Orrel':'Form up with Orrel';
  }
  else return;
 }else return;
 if(target()!==e){key='KeyN';label='Select '+DisplayNames.text(e.name)}
 else if(key==='F3'&&flight.auto===e.id&&flight.autoMode==='dock')return;
 else if(key==='F2'){
  if(flight.auto===e.id)return;
  if(e.expeditionFoe&&dist(e.pos,flight.pos)<=gun().range){
   if(!canTrackContact(e))return;
   if(e.evacHeavy)label=s.gateSortie?'Track battleship':s.phase==='reinforcement'?'Track reinforcement':'Track launch vessel';
  }
 }
 return {label,action:'evachelm:'+key+'/'+s.leg+'/'+s.phase+'/'+e.id};
}
function evacuationLaunchOrder(){
 const leg=step()?.expedition;
 if(leg==='choirIngress'&&p.port===ferryName)
  return ['Clear the home gate','Join Orrel within 320 m. Follow him to the gate and attack the battleship he marks.'];
 if(p.port!=='Toledo')return;
 if(leg==='juniperDefense')return ['Defend Juniper Beacon','Join Amber flight above the runway. Intercept the attackers before they reach the evacuation ships.'];
 if(leg==='juniperLift')return ['Cover the scientists','Rendezvous with the lighter and protect it all the way to Night Ferry.'];
}
function evacuationOrders(){
 const s=expeditionState(),phase=s.phase,leg=s.leg;
 if(s.ridgeFlight){
  const orders={start:'Join Amber flight above Juniper Beacon.',screen:'Cover the runway with Amber flight.',capital:'Concentrate fire on the Choir launch vessel.',
   reinforcement:'Hold the line until Orrel calls you back.',berth:'Break off. Dock at Juniper Beacon for Senet.'};
  const e=ridgeObjective(s),name=DisplayNames.text(e?.name||'');
  const contact=e?.expeditionFoe&&e.cloak<.85?name+' · '+num(Math.round(dist(e.pos,flight.pos)))+' m'+
   (e.evacHeavy?' · '+Math.ceil(100*e.health/e.maxHealth)+'% hull':''):name;
  return [orders[phase]||step().text,contact];
 }
 if(s.gateSortie){
  const orders={start:'Form up within 320 m of Orrel.',approach:'Follow Orrel to the gate beyond the bank.',guard:s.gateSortie.marked?'Destroy the Choir battleship guarding the gate.':'Wait for Orrel to mark the battleship.',open:'Lead the four flights through the alien gate.'};
  const echo=gateEchoReading(s.gateSortie);
  const contact=sortieObjective(s);
  if(echo)return [echo.clear?'Stay clear and fire on the battleship.':'Strafe out of the echo. Hold A or D, or use Helm.',echo.text];
  if(phase==='guard'&&s.gateSortie.marked&&contact?.evacHeavy){
   return [orders[phase],displayDistance(dist(contact.pos,flight.pos))+' · '+Math.ceil(100*contact.health/contact.maxHealth)+'% hull'];
  }
  if(contact&&leadingAlpha(contact)){
   const gap=displayDistance(dist(contact.pos,flight.pos));
   return [orders[phase],'Orrel '+gap+(phase==='approach'?' · '+displayDistance(dist(evacGate().pos,flight.pos))+' to gate':'')];
  }
  return [orders[phase],contact?.name||''];
 }
 if(s.liftRun){
  const lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
  if(phase==='berth')return ['The scientists are aboard. Land on Night Ferry.',''];
  if(s.lightDocked)return ['The lighter is aboard. Close to within 1 km of Night Ferry.',''];
  const order=s.liftRun.arrival?'Hold outside the stern until the lighter clears the bay.':
   phase==='start'?'Rendezvous within 300 m of the survey lighter.':
   s.liftRun.waitForEscort?'Close within 350 m so the lighter can use cruise.':'Stay within 800 m of Quill and Senet’s lighter.';
  return [order,lighter?'Lighter '+displayDistance(dist(lighter.pos,flight.pos))+' · hull '+Math.ceil(100*lighter.health/lighter.maxHealth)+'% · '+displayDistance(dist(lighter.pos,ferry.pos))+' to carrier':''];
 }
 const text=leg==='juniperDefense'?{start:'Join Amber flight above Juniper Beacon.',screen:'Hold the orbital line with Amber flight.',capital:'Concentrate fire on the Choir launch vessel.',mop:'Drive the remaining fighters away from the runway.',reinforcement:'A second heavy has decloaked. Listen for orders.',berth:'Break off and return to Juniper Beacon.'}:leg==='juniperLift'?{start:'Rendezvous with the scientists’ lighter.',run:'Cover the lighter to Night Ferry.',berth:'The lighter is aboard. Land on Night Ferry.'}:{start:'Form up with Orrel outside the carrier.',approach:'Lead the flights out of the cloud.',guard:'Clear the home gate for the bomber flight.',open:'Take Alpha through the home gate.'};
 const lighter=expeditionShip('lighter');return [text[phase],phase==='run'&&lighter?'Lighter hull '+Math.ceil(100*lighter.health/lighter.maxHealth)+'% · '+num(dist(lighter.pos,evacuationFerry)/1000)+' km to carrier':evacuationObjective()?.name||''];
}
function evacPhase(phase,...calls){
 rescuePhase(phase,...calls);const s=expeditionState();snapshotExpedition();
 s.protected={phase,point:flight.pos.slice(),lost:s.lost.slice(),ships:JSON.parse(JSON.stringify(s.ships)),sortie:s.sortie?.slice()};save();
}
function updateEvacuationFlight(dt){
 const s=expeditionState(),phase=s.phase;s.age+=dt;if(s.gateSortie){updateGateSortie(s,dt);return}if(s.liftRun){updateJuniperLift(s,dt);return}if(s.ridgeFlight){updateRidgeDefense(s,dt);return}speakExpedition();
 if(s.leg==='juniperDefense'){
  if(phase==='start'){queueExpedition('orbit');if(dist(flight.pos,evacOrbit())<1100)evacPhase('screen','amber')}
  if(phase==='screen'&&s.age>=39)evacPhase('capital','shadow','split');
  if(phase==='capital'){
   const heavy=expeditionShip('flagship');if(heavy&&heavy.health<heavy.maxHealth*.48)queueExpedition('wound');
   if(!heavy)evacPhase('mop','sunk');
  }
  if(phase==='mop'&&(s.age>=38||s.age>=15&&!expeditionHostiles().length))evacPhase('reinforcement','second');
  if(phase==='reinforcement'&&s.age>=10)evacPhase('berth','breakoff','run');
 }else if(s.leg==='juniperLift'){
  const lighter=expeditionShip('lighter');
  if(phase==='start'&&lighter&&dist(flight.pos,lighter.pos)<700)evacPhase('run','climb','screen','flank');
  if(phase==='run'&&lighter){
   const d=dist(lighter.pos,evacuationFerry);
   if(!s.sortie&&d<41000){s.sortie=V.add(lighter.pos,[210,80,-460]);evacWing('tail',3,s.sortie);save()}
   if(d<24000)queueExpedition('quiet','reply');if(d<3300)queueExpedition('carrier');
  }
  if(phase==='run'&&s.lightDocked)evacPhase('berth','received');
 }else{
  if(phase==='start'&&dist(flight.pos,expeditionShip('orrel').pos)<850)evacPhase('approach','form');
  if(phase==='approach'&&dist(flight.pos,evacGate()?.pos||evacuationGate)<2200)evacPhase('guard','contact');
  if(phase==='guard'&&!expeditionHostiles().length)evacPhase('open','through');
 }
}
function evacuationVictim(e){
 const s=expeditionState();if(s.gateSortie)return sortieVictim(e,s);if(s.liftRun)return liftVictim(e);if(s.ridgeFlight)return ridgeVictim(e,s);if(e.evacTransport)return null;
 if(e.expeditionRole==='ward'&&s.leg==='juniperLift'&&s.phase!=='berth')return expeditionShip('diversion');
 if(e.expeditionRole.startsWith('tail'))return expeditionShip('lighter');
 return rescueVictim(e);
}
function moveEvacuationShip(e,dt){
 const s=expeditionState(),role=e.expeditionRole;
 if(s.gateSortie)return moveSortieShip(e,s,dt);
 if(s.liftRun)return moveLiftShip(e,s,dt);
 if(s.ridgeFlight)return moveRidgeShip(e,s,dt);
 if(e.evacTransport){
  if(s.phase!=='run')return true;
  const ferry=laneRoutePort(ferryName),axis=V.basis(ferry.yaw,0)[2];
  const bay=V.add(ferry.pos,[0,10,0]),outer=V.sub(bay,V.mul(axis,ferry.r+225));
  const point=s.finalApproach?bay:outer,near=dist(e.pos,point);
  const speed=s.finalApproach?Math.min(58,12+near*.48):near<600?Math.min(170,32+near*.4):dist(flight.pos,e.pos)>1200?92:460;
  if(steerPatrol(e,point,speed,dt)){
   if(!s.finalApproach){s.finalApproach=true;save();return true}
   e.dead=true;s.lightDocked=true;delete s.ships[role];save();
  }
  return true;
 }
 if(e.rescueCapital){
  if((role==='flagship'&&s.phase==='capital'||role==='secondHeavy'&&s.phase==='reinforcement')&&s.age<5){e.cloak=1-s.age/5;return true}
  e.cloak=0;const victim=evacuationVictim(e);if(victim||dist(e.pos,flight.pos)<1250)updateDefenseBattery(e,victim||flight,dt);return true;
 }
 if(e.expeditionFoe)return false;
 const victim=evacuationVictim(e);if(victim&&dist(victim.pos,e.pos)<1200)return false;
 if(role.startsWith('amber')||role==='ward'&&s.leg==='juniperLift'){
  const marker=evacOrbit([(e.id%4-2)*130,70,260]);steerPatrol(e,marker,200,dt);return true;
 }
 if(role.startsWith('bomber')&&s.phase==='guard'){steerPatrol(e,V.add(evacGate()?.pos||evacuationGate,[600,150,1400+(e.id%3)*90]),310,dt);return true}
 const slot=role==='kade'?[88,35,110]:role==='ward'?[-90,30,84]:role==='otto'?[170,60,-70]:role==='orrel'?[-170,45,-70]:[(Number(role.slice(-1))-1)*115,-55,-200];
 followWingSlot(e,dt,slot);return true;
}
// M13 Act_AdjHealth adds three quarters of maximum hull to each surviving allied mission ship.
function repairEvacuationWing(){
 for(const ally of expeditionShips())if(!ally.expeditionFoe){
  ally.health=Math.min(ally.maxHealth,ally.health+.75*ally.maxHealth);
 }
}
function evacuationCasualty(e){
 const s=expeditionState(),role=e.expeditionRole;
 if(s.gateSortie||s.outerFlight||s.innerFlight){
  if(s.lost.includes(role))return true;
  // The approach watches begin on entry. Inside, the breakout transmission
  // arms a fresh set two seconds after entry. A reserve bomber has no call.
  if(s.outerFlight||s.innerFlight?.intro){
   const wing=[null,'Kiln','Lantern','Amber'][e.outerPair??e.innerGroup];
   if(wing&&expeditionShip('kade'))queueFlightOrders(s.outerFlight||s.innerFlight,'lost'+wing+(e.passSlot?'Two':'Lead'));
  }
  s.lost.push(role);delete s.ships[role];save();return true;
 }
 if(s.liftRun){
  if(e.evacTransport&&s.liftCheckpoint){retryExpeditionFlight('liftCheckpoint');notify('The survey lighter was lost · flight recorder restored');return true}
  s.lost.push(role);delete s.ships[role];save();return true;
 }
 if(s.ridgeFlight&&e.ridgeAlly!=null){
  s.lost.push(role);delete s.ships[role];queueFlightOrders(s.ridgeFlight,e.ridgeAlly?'ridgeLostKiln':'ridgeLostAmber');save();return true;
 }
 if(role.startsWith('amber')){s.lost.push(role);delete s.ships[role];save();return true}
 const c=s.protected;world=world.filter(q=>!q.expeditionRole&&!q.expeditionMark);bolts=[];flight.auto=null;flight.charge=0;flight.cruise=false;flight.vel=[0,0,0];flight.pos=(c?.point||s.origin).slice();
 delete s.finalApproach;s.ships=JSON.parse(JSON.stringify(c?.ships||{}));s.lost=(c?.lost||[]).slice();s.phase=c?.phase||'start';s.age=0;s.sortie=c?.sortie?.slice();s.lightDocked=s.phase==='berth'&&s.leg==='juniperLift';
 p.mission.expeditionCalls=[];buildExpedition();selectExpedition();say(evacuationTalk.lost[1],evacuationTalk.lost[0],2);notify(e.name+' lost · flight checkpoint restored');save();return true;
}
function holdEvacuation(e){
 if(!['gate','hole','station','planet','lane'].includes(e.kind)||e===evacBerth()||expeditionCrossing(e))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;notify(evacuationOrders()[0]);return true;
}
function migrateEvacuation(){
 const m=p.mission,old=m.step;m.evacRevision=1;m.legacyReward=30000;
 m.step=old===0?1:old===1?3:old+4;m.system=step().system;
 if(old>=1){p.folioMounted=true;p.cellCustody='Rook'}
 if(old<2){p.system=m.system;p.port=null;m.n=0;p.loc={pos:old===0?evacOrbit():V.mix(V.add(cellColony,[0,300,-1750]),evacuationFerry,clamp((m.escortState?.progress||0)/16,0,1))};const s=expeditionState();s.phase=old===0?'capital':'run';s.origin=p.loc.pos.slice();if(old===1&&Number.isFinite(m.escortState?.health))m.expeditionHull={lighter:Math.max(1,950*m.escortState.health/150)}}
 p.evacFerryMoored=true;stationFerry('Omicron Minor');learnMissionRoutes();
}

function choirDefenseSurface(e,contact){
 if(e.plasmaBattery)return visitSphereHardware(e,contact);
 const b=V.basis(e.yaw,e.pitch||0,e.roll||0);
 let best=contact(vesselHullMesh(e),e.pos,b,e.scale);
 for(let i=0;i<2;i++){
  const gun=defenseBatteryPose(e,i);
  for(const hit of [contact(Landmarks.choirGunSocket(),gun.anchor,b,gun.size),
   contact(Landmarks.choirGunEmitter(),gun.breech,gun.aim,gun.size)]){
   if(hit&&(!best||hit.distance<best.distance))best=hit;
  }
 }
 return best;
}
function evacHeavyContact(e,from,axis,limit=Infinity){
 const reach=raySphere(from,axis,e.pos,e.scale*4);
 if(reach===null||reach>limit)return null;
 return choirDefenseSurface(e,(mesh,pos,basis,scale)=>orientedMeshContact(mesh,pos,basis,scale,from,axis,limit));
}
function landEvacuationFlight(){
 const m=p.mission,r=m.expeditionState?.ridgeFlight||m.expeditionState?.liftRun;
 const ridge=!!m.expeditionState?.ridgeFlight;
 const arrival=ridge?['breakoff','ridgeReceipt','ridgePad','run','ridgeFirst']:['liftFinal','liftGate','received'];
 const recalled=(m.expeditionCalls||[]).filter(key=>evacuationTalk[key]);
 // Keep combat reports in the recorder. Only replay the outstanding
 // approach calls at the hatch, starting where the pilot lost the channel.
 if(r)for(const key of r.calls){
  const [speaker,line]=evacuationTalk[key];
  recordTransmission(line,speaker);
  if(!arrival.includes(key))continue;
  if(radio?.orderBook===r&&radio.flightOrder===key){
   if(radio.orderVoiced?!AudioDeck.isSpeaking():radio.time<=0)continue;
   rememberFlightOrderRecording();
   const rec=r.orderRecording,seconds=(ridge?ridgeCallSeconds:liftCallSeconds)[key];
   if(rec?.key===key){
    const age=rec.time??Math.max(0,seconds+.35-rec.remaining);
    // The caption timer includes a silent tail. A fully displayed
    // caption needs no fraction-of-a-word replay on the next deck.
    if(!radio.orderVoiced&&age>=evacDurations[key]-.1)continue;
    if(Number.isFinite(age))p.evacCue={key,age,room:ridge?'pad':'briefing'};
   }
   recalled.unshift(key);
  }else recalled.push(key);
 }
 if(evacuationTalk[m.evacOnAir]&&evacuationTalk[m.evacOnAir][1]===radio?.line&&AudioDeck.isSpeaking())recalled.unshift(m.evacOnAir);
 m.evacRecalled=[...new Set(recalled)];
 m.expeditionCalls=[];finishExpeditionLeg();
}
