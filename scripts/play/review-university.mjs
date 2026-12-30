// Build a temporary menu only from private pilots earned in Chrome or the game runtime.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {reviewStarts} from './review-starts.mjs';

const [site,flight,paper,pilot,yards,landing,give,keep,evac,other,dark,held,escape,relay,home,crew,shift,pay,otherPay,cover,relief,approach,grid,lap,outer,miss,mine,crewDeck,survey,proof,convoy,detour,tugs,lock,roof,ice,dial,refuge,pilotLight,harbour,patrol,slate,rankCall,counter,passRead,serpent,heron,spire,hold,onda,table,arch,cedar,gallery,directions,returnWing,debrief,sunday,veil,scales,marta,terrace,amber,shop,sortie,tidal,sail,reunion,fence,ward,breakout,letter]=process.argv.slice(2);
if(!pilot)throw Error('Supply a private build, crossing, paper and pilot interview folders.');
assert.notEqual(resolve(site),process.cwd());
const root=await mkdtemp(join(tmpdir(),'rook-voss-')),starts=[];
async function add(folder,id,name,title,note,check,action=null,chapter=4){
 const pilot=JSON.parse(await readFile(join(folder,name+'.json'),'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.chapter===chapter&&pilot.rank>=9,id);
 assert.ok(check(pilot,pilot.mission),id);
 const file=join(root,id+'.json');
 await writeFile(file,JSON.stringify({pilot}));
 starts.push({file,id,title,note,action});
}
const bar=(p,m)=>p.port==='Cambridge'&&m?.step===0;
try{
 await add(flight,'crossing','greyhaven-1200','Crownwell crossing','Check Orders during the automatic approach. Watch the ship line up with the gate.',p=>!p.port&&p.system==='Leeds'&&p.quillCourse);
 await add(flight,'gate','crownwell-1200','Scholar’s Reach gate','Watch the turn from the lane to the gate, then check your heading after the jump.',p=>!p.port&&p.system==='New London'&&p.quillCourse);
 await add(flight,'ring','scholars-1200','University landing','Follow the ring clearance, then choose Join Kade at the table on the Concourse.',p=>!p.port&&p.system==='Cambridge'&&p.quillCourse);
 await add(flight,'offer','offer','A seat at the table','Hear Kade’s offer. Join the interview or come back later.',(p,m)=>bar(p,m)&&m.quillLine===5);
 await add(flight,'voss','empty','An empty seat','Ask Voss about the burnt docket or about flying with Senet.',(p,m)=>bar(p,m)&&m.quillLine===10&&!p.vossQuestion);
 await add(paper,'docket','destination','The blue copy','Read the field number, turn the docket over and check who signed in.',(p,m)=>bar(p,m)&&m.quillLine===15&&p.vossQuestion==='paper'&&!m.docketBack);
 await add(pilot,'stamps','back','Two visitor stamps','Turn the sheet back over. Compare the field number with Voss’s account.',(p,m)=>bar(p,m)&&m.quillLine===15&&p.vossQuestion==='pilot'&&m.docketBack);
 await add(paper,'departure','depart','Bound for the yards','Check Orders and supplies before launching with Kade.',(p,m)=>p.port==='Cambridge'&&m.step===1&&p.vossQuestion==='paper');
 if(yards){
  await add(yards,'rift','yards-2-start-orders','Out to Rift-3','Open Orders and take the gate. Watch for Kade on the other side.',(p,m)=>!p.port&&m.step===1&&m.expeditionState.route===2);
  await add(yards,'hold','field-1-clearance','Glass Anchor hold','Watch the amber brackets as Kade asks why the freighters are waiting. Keep the channel open for landing instructions.',(p,m)=>!p.port&&m.step===2&&m.expeditionState.phase==='clearance');
  await add(yards,'approach','field-1-approach-orders','The landing shelf','Use Orders to approach Golden Anchor. Keep watching the ring as Kade calls down.',(p,m)=>!p.port&&m.step===2&&m.expeditionState.phase==='approach');
  await add(yards,'fight','fight-4','Four wakes','Select a hostile with R. Aim at the lead circle and hold J to fire. G spends a repair bot. This pilot has no missiles or decoys.',(p,m)=>!p.port&&!p.cm&&!p.missiles&&m.step===2&&m.expeditionState.phase==='fight');
 }
 if(landing)await add(landing,'cut','arrival','The western cut','Hear Rook’s report as the two ships enter the cut. Then look for Senet.',(p,m)=>p.port==='Sprague'&&p.quillSigned&&m.step===3);
 if(give){
  // Older earned runs predate the close-up and receiver checkpoints.
  if(existsSync(join(give,'beacon.json')))await add(give,'beacon','beacon','Two lights','Follow the lower light to descend or ask Kade to check the ridge and hail Nell.',(p,m)=>m.goldenVisit.room==='canyon'&&m.quillLine===3);
  if(existsSync(join(give,'fieldFootsteps.json')))await add(give,'bench','fieldFootsteps','The field table','Check the kettle, paper log and core tags. Follow Kade to the trench.',(p,m)=>m.goldenVisit.room==='canyon'&&m.quillLine===8&&m.goldenVisit.travel>=895);
  await add(give,'senet','dig','The western trench','Senet asks about the field number. Hand over the copy or let Kade answer.',(p,m)=>p.port==='Sprague'&&m.goldenVisit.room==='trench'&&m.quillLine===0);
  await add(give,'worklight','panelCut','The third crescent','Lower the light and compare the two panels. Look just above the last crescent on the notched slab.',(p,m)=>p.docketCustody==='senet'&&m.goldenVisit.room==='trench'&&!m.goldenVisit.rakingLight);
  await add(give,'tally','rackRelease','Nell’s count','Look below the stamps on the blue copy. Choose Launch with Senet to check the evacuation report.',p=>p.docketCustody==='tally'&&p.goldenLampReply==='aboard');
 }
 if(keep)await add(keep,'evacuate','receipt','Launch orders','Kade vouched for Rook. Review who is aboard each ship and launch with the panels.',(p,m)=>p.docketCustody==='rook'&&p.senetPanels==='aboard'&&m.goldenVisit.briefing);
 if(evac){
  await add(evac,'escape','receipt','Eight aboard','Continue to launch. Watch the approach lights go out around the collar or take the helm with Return to flight.',(p,m)=>p.port==='Sprague'&&p.docketCustody==='tally'&&m.goldenVisit.briefing);
  await add(evac,'fracture','break','The survey relay','Watch the four joints separate. The cockpit returns when the link closes.',(p,m)=>!p.port&&m.step===4&&p.digRingLost&&p.digFractureAge<1);
  await add(evac,'pocket','run','Lose the pursuit','Use Go To in Orders to head for the quiet pocket. Let Kade call the turn.',(p,m)=>!p.port&&m.step===4&&m.expeditionState.escapeCollar.route&&m.expeditionState.phase==='start');
  await add(evac,'ice','formation','Into the ice','Stay in formation. Watch for the station signal as Senet talks you through the ice.',(p,m)=>!p.port&&m.step===4&&m.expeditionState.phase==='listen'&&m.expeditionState.escapeCollar.formation);
  await add(evac,'wick','berth','Wick Sound approach','Choose Dock in Orders. Check the automated reply and watch the station entrance.',(p,m)=>!p.port&&m.step===5&&m.expeditionState.escapeCollar.heard.includes('collarBerth'));
  await add(evac,'darkroom','arrival','Senet’s darkroom','The panels are safe. Follow Senet inside with Nell’s tally on the blue copy.',(p,m)=>p.port==='Wick Sound Survey Station'&&m.step===5&&p.docketCustody==='tally');
 }
 if(other)await add(other,'kept','arrival','Rook’s copy','Compare the arrival after Rook kept the paper and Kade vouched for the crew.',(p,m)=>p.port==='Wick Sound Survey Station'&&m.step===5&&p.docketCustody==='rook');
 if(dark){
  await add(dark,'compare','map','The missing chip','Choose Compare Kez’s stone. Turn the specimen and check where the stripe hits the broken edge in each view.',(p,m)=>m.quillLine===4&&!m.wickVisit.compare&&p.docketCustody==='tally');
  await add(dark,'pressure','receiver','Perimeter receiver','Hear the incoming warning. Stay with Senet until she hands you the print.',(p,m)=>m.quillLine===7&&!m.wickVisit.alarm);
  await add(dark,'deck','depart','Wick launch deck','Launch from the service bay. The perimeter feed follows the station as the gunboats open fire.',(p,m)=>p.port==='Wick Sound Survey Station'&&m.step===6&&m.wickPrint);
 }
 if(held)await add(held,'sample','stone','The second specimen','Turn the stone in its cradle. Put it away to follow Senet to the window.',(p,m)=>m.wickVisit.compare&&p.docketCustody==='rook');
 if(escape){
  await add(escape,'rupture','fuse-1.5','Moorings under fire','Watch the dish and the receiving wing separate. Fight the gunboats or take the next start to skip the battle.',(p,m)=>!p.port&&m.step===6&&m.expeditionState.wickAssault);
  await add(escape,'passage','breakout-hole-orders','The survey hole','Dock with the survey hole when Kade gives the word. Check supplies before the next engagement.',(p,m)=>!p.port&&m.step===6&&p.wickDestroyed&&m.expeditionState.phase==='hole');
  await add(escape,'hail','defectors-hail','An unexpected hail','Listen to Voll. See who can vouch for her and follow the new Orders.',(p,m)=>m.step===7&&m.expeditionState.phase==='hail');
  await add(escape,'intercept','defectors-intercept','The Margravine','Watch the wing cloak and the picket stand guard. Return to flight gives the helm back immediately.',(p,m)=>m.step===7&&m.expeditionState.phase==='intercept');
 }
 if(relay){
  await add(relay,'broadside','defectors-attack','Voll’s torpedo run','Watch for the first impact under the bridge. Hold fire to see the remote feed return after a hit.',(p,m)=>m.step===7&&m.expeditionState.phase==='attack');
  await add(relay,'homeward','homeward','The final relay','Follow Senet to Greyhaven. Join the planet-bound lane when Orders clears the way.',(p,m)=>p.system==='Leeds'&&m.step===8&&!p.port);
 }
 if(home){
  await add(home,'introductions','intro','Visitors at the counter','Rook introduces Kade and Senet. Continue to the panel rack.',(p,m)=>p.port==='Leeds'&&m.shopVisit.key==='intro');
  await add(home,'rack','shopRack','Nell’s count at Greyhaven','Compare the tally on the blue copy. Close the notebook to sign the panels over to Senet.',(p,m)=>p.docketCustody==='tally'&&m.shopVisit.key==='shopRack');
 }
 if(crew){
  await add(crew,'othercopy','shopRack','Rook’s copy at Greyhaven','Compare the missing tally and Kade’s account of the evacuation.',(p,m)=>p.docketCustody==='rook'&&m.shopVisit.key==='shopRack');
  await add(crew,'coat','shopCoat','The burned sleeve','See what Tobin kept for Rook. Finish the conversation to open the next job lead.',(p,m)=>p.senetPanels==='delivered'&&m.shopVisit.key==='shopCoat');
 }
 if(shift){
  const job=(...args)=>add(shift,...args,null,5);
  await job('work','next','While the prints develop','Open Dispatch to see how much net worth you need and the invitation to Cobalt Crossing. The pump job is optional.',(p,m)=>p.senetSheltered&&p.port==='Leeds'&&!m);
  await job('consignment','pump-dispatch','The missing bearings','Read Lost consignment in Dispatch. Take the job to search for Low Water.',(p,m)=>p.senetSheltered&&p.port==='Stokes Mining Station'&&!m&&!p.shiftDelivered);
  await job('freight','freight-log','Low Water','Use Orders to plot the course and scan the freight log. Look for the pilot who took the cargo.',(p,m)=>!p.port&&m.recovery.phase==='log');
  await job('return','freight-return','Three sealed cases','Follow Orders back to Cobalt Crossing. Deliver the bearings at Dispatch.',(p,m)=>!p.port&&m.recovery.phase==='return');
  await job('recording','payment','The pump room','Visit Dispatch to hear the line that Receiving left open for Voss.',(p,m)=>!m&&p.shiftDelivered&&p.pumpReceipt&&!p.pumpReceipt.filed);
 }
 const cobalt=(folder,id,name,title,note,check,action)=>add(folder,id,name,title,note,check,action,5);
 if(shift)await cobalt(shift,'pump','payment','Outer pump · live line','Watch the pawl lift, then follow the needle and the bleed pipe. Back disconnects the call.',p=>p.pumpReceipt&&!p.pumpReceipt.filed,['dock:dispatch','recoveryhandoff:listen']);
 if(pay){
  await cobalt(pay,'custody','ready','Bring them back','The Yellowjacket is loaded. Choose Bring them back at Dispatch to look for Voss’s number.',(p,m)=>!m&&p.pumpReceipt.filed&&p.missiles>0,'dock:dispatch');
  await cobalt(pay,'contact','contact','The payroll courier','Open Orders and follow the courier. Fire one disruptor on amber. When the timer turns mint, accept the surrender.',(p,m)=>m.arrest.phase==='contact'&&!p.port);
  await cobalt(pay,'pod','pod','Rescue the witness','Tractor the live capsule before oxygen runs out. The signed original is inside.',(p,m)=>m.arrest.phase==='pod'&&m.arrest.paySheet);
  const original=(p,m)=>p.port==='Stokes Mining Station'&&m.prisoner&&m.arrest.brass&&m.arrest.paySheet;
  await cobalt(pay,'wages','register','Six hours for Voss','Inspect token 047 and the twelve signatures. Return to Dispatch and decide where the original goes.',original,['dock:dispatch','payledger']);
  if(otherPay)await cobalt(otherPay,'company','register','Who gets the evidence?','Try the other decision. Check Cobalt Crossing in the notebook afterwards.',original,'dock:dispatch');
  await cobalt(pay,'paid','settled','After the hearing','Check how far you are from rank 11. Pick up paid work at Dispatch or trade on your own.',(p,m)=>!m&&p.shiftSettled&&p.rank===10);
 }
 if(relief)await cobalt(relief,'battery','guns-east','The second battery','Select the remaining battery in Orders. Use Face when it is behind you. Protect the shift launch.',(p,m)=>!!m.strike.ships.west.down&&!m.strike.ships.east.down);
 if(cover)await cobalt(cover,'invited','invited','Follow Kade’s lead','Kade has a name. Follow Orders through the relays to the Wager.',(p,m)=>!m&&p.rank>=11&&p.wagerPath.at(-1)==='Dublin');
 if(approach){
  await cobalt(approach,'terminal','Dublin-route','The Greenwater relay','Ride the relay past Ivory Crossing Command. The Wager is farther on.',p=>p.system==='Dublin'&&!p.port&&p.wagerCourse);
  await cobalt(approach,'watch','lounge-door','Hollis on the observation deck','Ask about the watch or offer the fare. Neither choice commits you to the race.',(p,m)=>p.port==='Battleship Wager'&&m.wagerLine===4);
  await cobalt(approach,'circuit','accepted','Choose the circuit','Launch on the Founders’ circuit or switch to the long course before launch.',(p,m)=>p.port==='Battleship Wager'&&m.wagerTrack==='founders'&&m.wagerRace.phase==='grid');
 }
 if(grid)await cobalt(grid,'race','grid','On the starting line','Read the rules. The clock waits until you acknowledge. Follow the first illuminated gate.',(p,m)=>!p.port&&m.wagerRace.phase==='clearance'&&m.wagerTrack==='founders'&&p.hull>90);
 if(grid)await cobalt(grid,'starting','hold','Watch the starting grid','Watch both ships and the gate lights. Wait for the pilot briefing.',(p,m)=>m.wagerRace.phase==='countdown');
 if(miss){
  await cobalt(miss,'miss','diamond','Outside the first gate','Follow Orders to the purple diamond and turn back through the gold frame.',(p,m)=>m.wagerRace.missed===0);
  await cobalt(miss,'rematch','rematch','A second chance','Watch the rematch countdown. Take the first two gates high.',(p,m)=>m.wagerRace.phase==='countdown'&&m.wagerRace.attempt>0);
 }
 const chart=route=>(p,m)=>p.port==='Battleship Wager'&&m.step===3&&p.oreApproach===route;
 if(lap){
  await cobalt(lap,'lastbend','gate-21','Two gates to go','The clock is running. Use Boost if a disruptor takes out cruise.',(p,m)=>m.wagerRace.phase==='lap'&&m.wagerRace.passed===20);
  await cobalt(lap,'flag','payout','Past the last clock','Wait for the range wing to clear you. Dock at the Wager.',(p,m)=>m.wagerRace.phase==='won'&&m.wagerRace.passed===22);
  await cobalt(lap,'winner','landing','Collect Hollis’s chart','Meet Hollis beside his ship. Check the four fixes and decide how to reach Quill.',(p,m)=>p.port==='Battleship Wager'&&m.step===2&&m.wagerRace.phase==='won');
  await cobalt(lap,'survey','route','The surveyed approach','Launch for Bellwether. Follow the survey marks to the mine.',chart('survey'));
 }
 if(outer)await cobalt(outer,'outer','route','The five-ring ore lane','Hollis has marked the outer approach. Check the chart and launch.',chart('outer'));
 if(mine){
  await cobalt(mine,'distress','hail-mayday','Mayday from Bellwether','Approach the pressure doors and listen to Pike. The Directorate wants Quill.',(p,m)=>!p.port&&m.bellFlight.phase==='challenge');
  await cobalt(mine,'gunboat','hostiles-5','Defend the mine','Use Combat → Track and hold Fire bank. Check the shield and nanobots between passes.',(p,m)=>!p.port&&m.bellFlight.phase==='battle'&&m.bellFlight.weaponsFree);
  await cobalt(mine,'pressure-doors','orders-F3','After the gunboat','Select the mine and request docking. Check Pike’s shift roll in the notebook.',(p,m)=>!p.port&&m.step===4&&p.bellMineFriend);
  await cobalt(mine,'quill-apron','apron','The loading apron','Quill expects an examiner. Explain what Senet found on the stone and arrange the escort.',(p,m)=>p.port==='Bellwether Mine'&&m.step===4);
 }
 if(crewDeck)await cobalt(crewDeck,'long-measure','convoy','Quill’s escort','Read the shift roll. Check supplies before launch or try the backup HUD and form up with Quill.',(p,m)=>p.port==='Bellwether Mine'&&p.quillAgreed&&m.step===5);
 if(survey)await cobalt(survey,'survey-glass','approach-0','Bellwether on the glass','Look left for the pressure doors. Follow the survey fixes past the ore coils.',(p,m)=>p.oreApproach==='survey'&&!p.port&&m.bellFlight.leg==='station');
 if(proof)await cobalt(proof,'brake-log','brake-reload','The second paper','Show Quill both papers. Listen for the detail that proves who carried the ticket.',(p,m)=>p.port==='Bellwether Mine'&&m.step===4);
 if(convoy){
  const receipt=p=>p.oreApproach==='survey'&&p.quillProof==='receipt';
  await cobalt(convoy,'sphere','serviced','Light the holosphere','Launch. Watch the charge rise from the console, followed by the names and wireframes. The escort is waiting for you.',(p,m)=>receipt(p)&&p.port==='Bellwether Mine'&&m.step===5&&p.projectorIntegrity===1);
  await cobalt(convoy,'rendezvous','continued','Rendezvous on the glass','Follow the amber range cue. Re-engage Go To from Orders and form up with Quill.',(p,m)=>receipt(p)&&!p.port&&m.bellFlight.phase==='run');
  await cobalt(convoy,'ambush','ambush-hostiles-6','Protect the Long Measure','Open Combat, Track and hold Fire bank. Keep an eye on the transport and the three escort pilots.',(p,m)=>receipt(p)&&m.bellFlight.phase==='ambush');
  await cobalt(convoy,'survey-home','greyhaven','One empty seat','A pilot died covering Quill. Follow Orders to the equipment shop and hear what she brought home.',(p,m)=>receipt(p)&&p.port==='Leeds'&&m.step===7&&m.lostWatch.length===1);
 }
 if(detour){
  await cobalt(detour,'outer-screen','screen-hostiles-3','The last screen','Stay close to Quill at the hole. One escort is already missing.',(p,m)=>p.oreApproach==='outer'&&m.bellFlight.phase==='screen'&&m.lostWatch.length===1);
  await cobalt(detour,'outer-home','greyhaven','Two empty seats','The outer approach cost two pilots. Check the shift roll, then go to the equipment shop.',(p,m)=>p.oreApproach==='outer'&&p.port==='Leeds'&&m.step===7&&m.lostWatch.length===2);
 }
 if(tugs){
  await add(tugs,'key','key','Tobin’s keys','Ask Tobin to close up or call the tug crews. Your decision follows you into the blockade.',(p,m)=>p.port==='Leeds'&&m.step===0&&m.krellLine===4,'dock:krell',6);
  await add(tugs,'sunday','continuation','The Sunday crew','Launch with Kade. Follow her out of Greyhaven and listen for news from the tugs.',(p,m)=>p.port==='Leeds'&&m.step===1&&p.tobinPromise==='call',null,6);
 }
 if(lock)await add(lock,'shutters','continuation','Close the shop','You asked Tobin to lock the door. Check supplies, then launch with Kade.',(p,m)=>p.port==='Leeds'&&m.step===1&&p.tobinPromise==='lock',null,6);
 if(roof)await add(roof,'roof','hail-roof','Above Greyhaven','Follow Kade out of the cloud layer. Check the heading and spacing while she banks.',(p,m)=>!p.port&&p.system==='Leeds'&&m.step===1,null,6);
 if(ice){
  await add(ice,'cobalt-run','greyRun-firstLane-orders-F3','Cobalt Crossing','Use the Dock order. Watch the ship align with the relay, then check its exit heading.',(p,m)=>!p.port&&m.expeditionState?.phase==='firstLane',null,6);
  await add(ice,'drift-passage','greyRun-blockade-orders-F3','Drift passage','Queue the jump from Orders. Check which way the ship faces after the tugs pass through.',(p,m)=>!p.port&&m.expeditionState?.phase==='blockade',null,6);
  await add(ice,'juniper-approach','relayRun-start-orders-F3','Juniper approach','Request docking. Watch the transports and the queue outside the relay.',(p,m)=>!p.port&&p.system==='Tau-29'&&m.step===3,null,6);
  await add(ice,'receiving','hail-hollowFirst','Juniper receiving gallery','Look for the two water tanks and the gallery lights while Quill goes in first.',(p,m)=>!p.port&&p.system==='Tau-29'&&m.step===3&&m.expeditionState?.hollowFlight?.waiting,null,6);
  await add(ice,'juniper-relay','arrival','The relay counter','Find Ingrid on the concourse. Check the record left at the counter.',(p,m)=>p.port==='Shinkaku Station'&&m.step===4,null,6);
 }
 if(dial){
  const atFleet=(p,m)=>!p.port&&p.system==='Tau-29'&&m.step===5&&m.expeditionState?.phase==='fleet';
  await add(dial,'sundial','fieldShadow','The Sundial','Listen to Quill as the ship comes into view. Watch for movement behind the windows.',(p,m)=>!p.port&&m.step===5&&m.expeditionState?.phase==='start',null,6);
  await add(dial,'shear','fleet23','Shear flight','Watch the four boats take up their attack positions.',atFleet,null,6);
  await add(dial,'salvo','fleet65','The torpedo run','Follow the round from Shear Two’s rail to the damage above the gallery.',(p,m)=>atFleet(p,m)&&!m.expeditionState.fieldDeparture.firing,null,6);
  await add(dial,'impact','fleet88','Contact','Watch the gallery lights as the torpedoes arrive.',(p,m)=>atFleet(p,m)&&m.expeditionState.fieldDeparture.hitAt==null,null,6);
  await add(dial,'breach','shearBreach','Split plate','Check the two vents, exposed frames and emergency lights above the gallery.',(p,m)=>atFleet(p,m)&&m.expeditionState.fieldDeparture.hitAt!=null,null,6);
  await add(dial,'sundial-fight','battle','Protect the transports','Take the controls. Track the next hostile from Orders and cover both transports.',(p,m)=>atFleet(p,m)&&m.expeditionState.fieldDeparture.battle,null,6);
 }
 if(refuge){
  await add(refuge,'drift-jump','fleetRun-open-orders-F3','Through the oxygen ice','Queue the jump from Orders. Wait for both scientists and for clearance from Shear.',(p,m)=>!p.port&&m.step===5&&m.expeditionState?.phase==='open',null,6);
  await add(refuge,'verdant-approach','refugeRun-start-orders-F3','Verdant Gate approach','Request docking and follow the clearance into Verdant Gate.',(p,m)=>!p.port&&p.system==='Tau-23'&&m.step===6,null,6);
  if(existsSync(join(refuge,'verdant-clear.json')))await add(refuge,'gallery-queue','verdant-clear','Follow Long Measure','Let Quill land, then watch the shutters open for Rook.',(p,m)=>!p.port&&p.system==='Tau-23'&&m.step===6&&m.expeditionState?.verdantApproach?.waiting,null,6);
  await add(refuge,'refuge','arrival','Behind the yellow line','Listen to Kade on the landing deck. Continue to the chart room.',(p,m)=>p.port==='Cali Base'&&m.step===7,'dock:krell',6);
 }
 if(pilotLight){
  // A chart-room capture can accompany the crossing or be absent from older runs.
  const archive=(p,m)=>p.port==='Cali Base'&&m?.step===8;
  for(const [id,name,title,note,line] of [
   ['keys','room','Two keys','Check the keys as Krell offers to keep the stone safe.',1],
   ['choice','choice','Ask Krell','Ask about the missing people or the pilots who helped.',4],
   ['list','list','Three missing dates','Look for three empty circles in the register.',6],
   ['book','book','A museum across water','Follow the conversation to the photograph of the arch.',7]
  ])if(existsSync(join(pilotLight,name+'.json'))){
   await add(pilotLight,id,name,title,note,(p,m)=>archive(p,m)&&m.krellLine===line&&(id!=='list'||p.krellQuestion==='names'),'dock:krell',6);
  }
  if(existsSync(join(pilotLight,'depart.json')))await add(pilotLight,'depart','depart','A bearing from Shear','Launch and request Dock as soon as the course appears.',(p,m)=>p.port==='Cali Base'&&m?.step===9,null,6);
  await add(pilotLight,'pilot-light','hail-coastTurn','The pilot light','Look for the double flash beside the opening. Take the passage after the guide turns away.',(p,m)=>!p.port&&m.step===9&&m.expeditionState?.leg==='coastRun',null,6);
  await add(pilotLight,'coast','coastLane-0','Willow Landing','Use Orders to take both lanes. Watch the HUD mark the exit ahead.',(p,m)=>!p.port&&m.step===10&&m.expeditionState?.leg==='coastLane',null,6);
 }
 if(harbour){
  await add(harbour,'island','hail-azureHorizon','The island under the cloud','Watch the landing ring as Kade remembers the ferry. Return to flight and request landing once.',(p,m)=>!p.port&&m.step===10&&m.expeditionState?.azureFlight?.harbour,null,6);
  if(existsSync(join(harbour,'pier.json')))await add(harbour,'pier','pier','The ferry pier','Stay at the controls through the cloud. Watch the boat and the tower on final approach.',(p,m)=>!p.port&&p.system==='Kyushu'&&m?.step===11&&p.cobaltClearance?.kind==='dock'&&p.cobaltClearance.sequence?.surfaceAge>0,null,6);
  await add(harbour,'hasumi','arrival','The ferry bar','Check the ferry ticket and the seal as Hasumi explains the missing case.',(p,m)=>p.port==='Kyushu'&&m.step===11,'dock:krell',6);
  await add(harbour,'climb','continued','Lift off from the pier','Watch the projector start as you climb toward the orbital ring.',(p,m)=>p.port==='Kyushu'&&!m&&p.metHasumi,'launch',7);
  await add(harbour,'folio','continued','Waiting for Hasumi','Check the Mission desk above the optional letter, then visit Dispatch.',(p,m)=>p.port==='Kyushu'&&!m&&p.metHasumi,null,7);
 }
 if(patrol)await add(patrol,'tin-roof','hostile-1','Tin Roof patrol','Press N to select the marked fighter, F2 to Track and hold J to fire. Strafe and watch the shield. Tin Roof is on your side.',(p,m)=>!p.port&&p.system==='Kyushu'&&m?.def?.title==='Tin Roof patrol',null,7);
 if(slate)await add(slate,'slate-ride','inside','Slate Landing approach','Check the forward relay marker through release. Select the station with N and dock with F3.',p=>!p.port&&p.system==='New Tokyo'&&p.yardTravel?.crossing?.entry?.index===3,null,7);
 if(rankCall)await add(rankCall,'yard-call','continued','Kade’s call','Rank 14. Take the first lane from Willow Landing. Watch the marker after release.',(p,m)=>!m&&p.yardCalled&&p.yardCourse&&p.system==='Kyushu',null,7);
 if(counter)await add(counter,'night-shift','arrival','The night shift','Meet Onda over noodles. Ask about the pass before committing to the operation.',(p,m)=>!m&&p.port==='Shinagawa Station','dock:yard',7);
 if(passRead)await add(passRead,'onda-pass','stamp','The missing punch','Turn the pass and check the spacing of the pencil marks. Choose a promise or come back later.',(p,m)=>!m&&p.port==='Shinagawa Station'&&p.yardBookmark===5,'dock:yard',7);
 if(serpent){
  await add(serpent,'serpents','50-assemblysideReplySerpentassemblypointfalse','Serpent assembly','Let Go To finish. Check the stop as the patrol calls in. Use N and F2 if you cancelled the approach.',(p,m)=>p.system==='New Tokyo'&&m?.step===1,null,7);
  await add(serpent,'watch-clock','231-watchyardClockNightwatchtimeclockfalse','Count the night shift','Press N to target the clock. Use O within 650 m and check for missing workers.',(p,m)=>p.yardPromise==='roll'&&m?.expeditionState?.phase==='watch',null,7);
  await add(serpent,'north-radiator','232-watchyardClockNorthradiatorfalse','A bunk behind the radiator','Follow the extra reading with N. Use O at the north radiator to complete the roll.',(p,m)=>m?.expeditionState?.heartwaterFlight?.shortRoll,null,7);
  await add(serpent,'yard-guard','233-assaultyardClockStarboardyardbatteryfalse','The pressure bridge','Silence the batteries while the workers cross. Use N and F2 to track, then hold J and strafe.',(p,m)=>p.yardWatchResult==='roll'&&m?.expeditionState?.phase==='assault',null,7);
 }
 if(heron)for(const [id,name,title,note,phase] of [
 ['heron','heron206','Fly with Glass Heron','Use N then F4 to take your place. Check the turn out of the yard and the heading once alongside.','start'],
 ['heron-intercept','pursuit206','Four pursuers','Break away and use N and F2 to track each pursuer. Hold J to fire.','intercept'],
 ['heron-rejoin','rejoin206','Return to Glass Heron','Press N then F4 to rejoin after the fight. Watch the bank and spacing.','run']
 ])await add(process.env.out,id,name,title,note,(p,m)=>m.expeditionState.phase===phase,null,7);
 if(spire){
  await add(spire,'spire-cross','permission','Through the aperture','Press N then F3. Look for three pulses on the port side of Glass Heron after arrival.',(p,m)=>m?.step===3&&m.expeditionState.phase==='open',null,7);
  await add(spire,'spire-inbound','inbound','Follow the freight lights','Press N then F4 to join Heron. Check your heading and distance as she turns.',(p,m)=>m?.step===4&&m.expeditionState.phase==='inbound',null,7);
  await add(spire,'spire-berth','permit','The Brass Spire berth','Use N then F3 to dock after the escort releases you.',(p,m)=>m?.step===4&&m.expeditionState.phase==='berth',null,7);
  await add(spire,'spire-hold','arrived','The museum shipment','Follow the opening of the case. Watch for a mark in the lining.',(p,m)=>p.port==='Kyoto Base'&&m?.step===5,'dock:yard',7);
 }
 if(hold){
  await add(hold,'spire-slip','slip','The red triangle','Turn the ticket over and compare the marks with the case.',(p,m)=>m?.step===5&&m.yardLine===5,'dock:yard',7);
  await add(hold,'spire-choice','choiceEnd','Who keeps the ticket?','Decide what to send to Hasumi. Check your notebook after the choice.',(p,m)=>m?.step===5&&m.yardLine===10,'dock:yard',7);
  await add(hold,'spire-bench','secured','Coat pegs','Listen to Sumi after saving both workers and keeping the original.',(p,m)=>p.port==='Kyoto Base'&&!m&&p.yardSlip==='copy'&&p.yardRescued.length===2,'dock:yardVisit',8);
 }
 if(onda){
  await add(onda,'onda-call','paid-4','Onda’s return call','Rank 16. Follow the invitation back to Brass Spire.',(p,m)=>!p.port&&!m&&p.rank===16,null,8);
  for(const slip of ['copy','lend']){
   const name=slip==='copy'?'The anonymous code':'The original ticket';
   await add(slip==='copy'?onda:join(onda,'lend'),slip==='copy'?'onda-code':'onda-original','land-4',name,
    'Hear what Hasumi learned. Continue to the offer to fly with Onda.',(p,m)=>p.port==='Kyoto Base'&&!m&&p.yardSlip===slip,'dock:arch',8);
  }
 }
 if(table){
  await add(join(table,'lend'),'onda-return','returnChart','Supper is over','Onda has taken the chart to the bar. Ask who is at the retreat.',(p,m)=>p.archDeferred&&!m,'dock:arch',8);
  await add(join(table,'copy'),'onda-chart','chart','The eastern channel','Compare Tower and Passage. Copy the bearing to file it in the notebook.',(p,m)=>m?.ondaSheet&&!m.ondaCopied,null,8);
  await add(join(table,'lend'),'onda-filed','filed','Filed under Brass Spire','Return to port. Check the station entry in Rook’s notebook or buy shield batteries before launch.',(p,m)=>m?.ondaSheet&&m.ondaCopied,null,8);
 }
 if(arch)for(const [id,name,title,note,phase] of [
  ['arch-compass','0','Onda’s bearing','Check the fixed mark on the compass against the moving aperture marker.','start'],
  ['arch-wait','70','Clearance queued','Watch the crossing after Onda finishes calling the wing.','start'],
  ['silver-count','80','Silver flight','Check the count, then press N and F2 once Onda calls the ore lift.','start'],
  ['silver-lift','139','Under the ore lift','Watch the pilots cross above the machinery as the helm approaches Silver Spire.','refuge'],
  ['silver-join','190','Two relief flights','Check both flights as they join from the lift.','approach'],
  ['silver-screen','screen','The advance patrol','Stay close to Onda. Use N and F2 to track a fighter and hold J to fire.','patrol']
 ])await add(arch,id,name,title,note,(p,m)=>!p.port&&m?.ondaCopied&&m.expeditionState.phase===phase,null,8);
 if(cedar){
  for(const [name,id,phase,title,note] of [
   ['unbroken-bank-ridge','cedar-wing','ridge','Across the ridge','Select Onda and use Formation. Check the turn around the ridge and your separation from the wing.'],
   ['unbroken-bank-siege','cedar-feeds','siege','Four generators','Use N to find an exposed generator. Climb above the ridge to bring the others into view.'],
   ['unbroken-remaining0','cedar-lock','berth','The receiving lock','Use N then F3 and watch the final approach to the service shaft.']
  ])await add(cedar,id,name,title,note,(p,m)=>!p.port&&m?.step===2&&m.expeditionState.phase===phase,null,8);
  await add(cedar,'cedar-case','unbroken-gallery','The receiving deck','Look at the valve to the left of Onda. Decide what to bring home to Sumi.',(p,m)=>m?.step===3&&m.cedarVisit.location==='corridor','dock:arch',8);
 }
 if(gallery){
  for(const [key,id,line,title,note] of [
   ['cedarMark','cedar-tag',3,'The test mark','Choose between the photograph and directions. Look for the result in the station notebook.'],
   ['waking','cedar-chair',8,'The governor’s gallery','Follow the book and watch the upper gallery.'],
   ['take','cedar-door',17,'The pressure handle','Take custody of the Folio. Watch the gauge through the door.'],
   ['cedarRestraint','cedar-deck',25,'Leave the receiving lock','Check the ship, latch the Folio and launch.']
  ])await add(gallery,id,key,title,note,(p,m)=>m?.step===3&&m.archLine===line,'dock:arch',8);
  for(const [folder,choice,id,title] of [[gallery,'photograph','cedar-print','The photograph'],[directions,'remember','cedar-memory','The directions']]){
   if(folder)await add(folder,id,'away',title,'Check Rook’s notebook for Cedar Spire, then return to the wing.',(p,m)=>!p.port&&m?.step===4&&p.folioCustody==='Rook'&&p.cedarTagChoice===choice,null,8);
  }
 }
 if(returnWing){
  for(const [id,name,phase,title,note] of [
   ['cedar-call','archEscape-contact-25','contact','An open microphone','Check that the western passage drops out as the objective. Listen for Kade and look for the steady landing light.'],
   ['cedar-rendezvous','archEscape-rendezvous-68','rendezvous','The steady light','Press N then F2 to close on Kade. Mei has the flickering lamp.'],
   ['cedar-rescue','archEscape-rescue-83','rescue','Two gunboats','Use N to select a pursuer, F2 to track and J to fire in range. Clear the six ships threatening Kade.'],
   ['cedar-west','archEscape-regroup-162','regroup','The western passage','Hear Kade call on the old frequency. Request the passage with N then F3.'],
   ['cedar-return','archReturn-start-246','start','The receiving mast','Request landing at Brass Spire. The wing circles the mast while the desk clears the lock.']
  ])await add(returnWing,id,name,title,note,(p,m)=>!p.port&&p.folioCustody==='Rook'&&m?.expeditionState.phase===phase,null,8);
  await add(returnWing,'empty-chair','land','Onda’s place','Finish any missed radio calls. Hear what Kade remembers about supper.',(p,m)=>p.port==='Kyoto Base'&&m?.step===6,'dock:arch',8);
 }
 if(debrief){
  await add(join(debrief,'photograph'),'chair-choice','choose','The morning roll','Tell Sumi which part of Onda’s last day the shift should hear.',(p,m)=>m?.step===6&&!p.ondaAccount,'dock:arch',8);
  for(const [choice,cue,id,title] of [['photograph','cedarPrint','chair-photo','For his daughter'],['remember','cedarDirections','chair-valve','Where to find the mark']]){
   await add(join(debrief,choice),id,cue,title,'Follow Sumi’s answer, then decide when to hand the Folio over to Kade.',(p,m)=>m?.step===6&&p.cedarTagChoice===choice,'dock:arch',8);
  }
  await add(join(debrief,'photograph'),'chair-filed','filed','The next name','Check the pilot log for the Folio and review Hasumi’s lead.',p=>p.folioCustody==='Kade'&&p.rank>=17,null,9);
 }
 if(sunday){
  const direct=join(sunday,'photograph'),copy=join(sunday,'remember');
  await add(direct,'sunday-cup','saucer','Three rings on Sunday','Put the cup down. Listen to Hasumi before deciding whether to take the address.',(p,m)=>!m&&p.port==='Kyoto Base','dock:kessel',9);
  await add(direct,'sunday-dressing','pins','The dressing tin','Look for the pin, the cut hand and Kade’s grip as she checks his fingers.',p=>p.kesselBookmark==='pins','dock:kessel',9);
  await add(copy,'sunday-copy','copiesReady','While you were out','Kade made a second copy. Ask for time again or take it with you.',p=>p.kesselConversation==='return','dock:kessel',9);
  await add(direct,'sunday-address','address','Number six','Turn Hasumi’s address over. The night desk counted the rings.',(p,m)=>m?.kesselLine==='address'&&p.kesselAddress==='original','dock:kessel',9);
  await add(copy,'sunday-back','back','The night desk','Turn Kade’s blue copy back over. Put it in your pocket and say goodbye.',(p,m)=>m?.addressBack&&p.kesselAddress==='copy','dock:kessel',9);
  await add(copy,'sunday-collar','collar','Before you go','Check the strap and collar, then launch from Brass Spire.',(p,m)=>m?.kesselLine==='collar','dock:kessel',9);
 }
 if(veil){
  const start=join(veil,'photograph');
  await add(start,'veil-join','confirmed-kesselDepart-start-0','Form on Hasumi','Select Hasumi and press F4 once. Watch the wing clear the rock field and the scout break away.',(p,m)=>m?.step===1&&!p.port,null,9);
  await add(start,'veil-cross','confirmed-kesselDepart-open-68','Scout clear','Select the passage with N and cross with F3. Watch where the ship points after release.',(p,m)=>m?.step===1&&m.expeditionState.phase==='open',null,9);
  await add(start,'veil-screen','confirmed-kesselVeil-screen-101','The interceptors','Keep your guns on a fighter with Track. Check your fire when a friendly ship passes.',(p,m)=>m?.step===2&&m.expeditionState.phase==='screen',null,9);
  await add(join(veil,'taper','photograph'),'veil-withdraw','kesselVeil-withdraw-171','Between the warships','Request the crossing with Orders. Watch the turn past Winter Chain and Switchback.',(p,m)=>m?.step===2&&m.expeditionState.phase==='withdraw',null,9);
  await add(start,'eisenmark-market','confirmed-land','Above the scales','Visit the weighmaster’s stall with the address still in your pocket.',(p,m)=>m?.step===4&&p.kesselAddress==='original',null,9);
 }
 if(scales){
  const direct=join(scales,'photograph'),copy=join(scales,'remember');
  await add(direct,'emil-chair','frost','The other side of the scales','Turn toward Emil and ask about the missing house.',(p,m)=>m?.kesselLine==='frost','dock:kessel',9);
  await add(copy,'emil-reading','read','The red handle','Ask about the memory or take your hand back. Either way Emil answers in chalk.',(p,m)=>m?.kesselLine==='read'&&!p.kesselReading,'dock:kessel',9);
  await add(direct,'emil-slate','slate','A name left out','Read the slate with the brass uncovered. Leave the name out of the book.',(p,m)=>m?.kesselLine==='slate'&&p.kesselReading==='yes','dock:kessel',9);
  await add(copy,'emil-cover','slate','The brass cover','Check that Emil respected your answer. Continue with Greta for directions.',(p,m)=>m?.kesselLine==='slate'&&p.kesselReading==='stop','dock:kessel',9);
  await add(copy,'emil-stairs','terrace','The green stairs','Listen to Greta. Look for Marta above the landing ring after launch.',(p,m)=>m?.kesselLine==='terrace'&&p.vahlSlateRead,'dock:kessel',9);
 }
 if(marta){
  const direct=join(marta,'photograph'),copy=join(marta,'remember');
  await add(direct,'marta-relay','fixed-kesselPapers-lane-0-fly-12','Tin Kettle','Take relay 40 with Marta. Watch her move into line ahead of you.',(p,m)=>m?.step===5&&m.expeditionState.phase==='lane',null,9);
  await add(direct,'marta-inspection','fixed-kesselPapers-inspect-0-fly-45','Salt Wren','Hold for customs clearance. Listen to the freight channel.',(p,m)=>m?.step===5&&m.expeditionState.phase==='inspect',null,9);
  await add(copy,'marta-water','fixed-kesselWater-start-0-fly-84','The waterworks run','Follow Marta through two freight lanes toward Juniper Rest.',(p,m)=>m?.step===6&&!p.port,null,9);
  await add(copy,'marta-landing','fixed-juniper','Above the west terraces','Climb the green stairs at Juniper Rest. Ask about the house.',(p,m)=>m?.step===7&&p.port==='Holstein',null,9);
 }
 if(terrace){
  const direct=join(terrace,'photograph','terrace'),copy=join(terrace,'remember','terrace');
  await add(copy,'otto-coat','coat','The empty stool','Find the coat on the pump. Ask Otto about the Vahls.',(p,m)=>m?.step===7&&p.port==='Holstein','dock:kessel',9);
  await add(direct,'otto-wire','wire','The first courier','Listen to what happened to Otto’s nephew.',(p,m)=>m?.kesselLine==='wire','dock:kessel',9);
  await add(direct,'otto-water','wet','Over the spillway','Watch the water at the bearing while Rook talks about Tidehaven.',(p,m)=>m?.kesselLine==='wet','dock:kessel',9);
  await add(copy,'otto-stairs','leave','The lower terrace','Follow Otto down the stairs. Launch to continue.',(p,m)=>m?.kesselLine==='leave','dock:kessel',9);
 }
 if(amber){
  const direct=join(amber,'photograph'),copy=join(amber,'remember');
  const relief=(p,m)=>m?.step===8&&!p.port;
  await add(direct,'amber-start','final-kesselRelief-start-0','The iron mine','Stay within 6 km of Otto. Use N and F2 to fly to Amber Rest.',relief,null,9);
  await add(direct,'amber-attack','final-kesselRelief-attack-25','Defend the harbour','Select the nearest hostile with N. F2 tracks it. Fire when in range.',relief,null,9);
  await add(direct,'amber-reserve','final-kesselRelief-reinforce-52','The reserve flight','Clear the second flight with the harbour patrol.',relief,null,9);
  await add(direct,'amber-berth','final-kesselRelief-berth-108','Room for the interceptors','Follow the docking approach. Look for returning fighters on the other side.',relief,null,9);
  await add(copy,'amber-five','final-kesselRelief-berth-125','Five returning','Compare the approach with a full patrol. N and F3 request a berth.',relief,null,9);
 }
 if(shop){
  const direct=join(shop,'photograph'),copy=join(shop,'remember');
  const room=line=>(p,m)=>m?.step===9&&(m.kesselLine??'grease')===line;
  await add(direct,'amber-cuff','grease','Grease on the cuff','Meet Anja at the press.',room('grease'),'dock:kessel',9);
  await add(direct,'amber-search','manifest','One blank space','Find the missing number. Print a second copy or pass the search order.',(p,m)=>room('manifest')(p,m)&&m.kesselLost.includes('press3'),'dock:kessel',9);
  await add(copy,'amber-lift','manifest','Five pencil marks','Compare the patrol with the crew flying to the yard. Send the tug back to the lift.',(p,m)=>room('manifest')(p,m)&&!m.kesselLost?.some(x=>x.startsWith('press')),'dock:kessel',9);
  await add(direct,'amber-ink','pressProof','Wednesday in the chase','Meet Rika and Jens at the proof.',room('pressProof'),'dock:kessel',9);
  await add(copy,'amber-tin','pressLift','The lift boy','Look for the tin and the worn gloves.',room('pressLift'),'dock:kessel',9);
  await add(direct,'amber-key','pressKey','The morning shift','Watch who takes Niko’s key.',room('pressKey'),'dock:kessel',9);
  await add(direct,'amber-cost','cost','A plate on the stairs','Hear why Otto remembers the dock.',room('cost'),'dock:kessel',9);
  await add(copy,'amber-copy','carbon','Two copies','Take the signed plans with you.',room('carbon'),'dock:kessel',9);
  await add(direct,'amber-yard','departure','Shipyard sortie','Launch with Anja. Keep the tractor ready for ejected pilots.',(p,m)=>m?.step===10&&p.kesselPlans==='Rook',null,9);
 }
 if(sortie){
  const direct=join(sortie,'photograph'),copy=join(sortie,'remember');
  const inYard=phase=>(p,m)=>m?.step===10&&m.expeditionState?.phase===phase;
  await add(copy,'forge-rally','final-kesselYard-survey-24','Along the coast','Stay with Otto. Watch for the first turn at the survey light.',inYard('survey'),null,9);
  await add(copy,'forge-lamps','final-kesselYard-inbound-72','Eleven lamps','Follow the bend between the fourth and fifth lights in formation.',inYard('inbound'),null,9);
  await add(direct,'forge-four','final-kesselYard-attack-12','Slip four','Let Track finish the approach, then hold J to fire.',inYard('attack'),null,9);
  await add(direct,'forge-voigt','final-kesselYard-attack-35','Ira’s canopy','Use B or Tractor all to pick up Ira. She has 90 seconds of air from ejection.',(p,m)=>m?.yardPatients?.[0].state==='adrift',null,9);
  await add(direct,'forge-brand','final-kesselYard-attack-44','A detour for Lea','Fly to Brand or select her with Shift+N and approach with F2. Use B inside 1.5 km. N returns to the attack.',(p,m)=>m?.yardPatients?.some(q=>q.name==='Brand'&&q.state==='adrift'),null,9);
  await add(direct,'forge-ribs','final-kesselYard-attack-108','The damaged hull','All five aboard. Hold J to finish the strike. Watch the marked plate, then the tower feet.',(p,m)=>m?.yardPatients?.filter(q=>q.state==='aboard').length===5,null,9);
  await add(direct,'forge-run','final-kesselYard-outbound-141','Riveter’s run','Follow the first escape light and listen for Anja’s last call.',inYard('outbound'),null,9);
  await add(copy,'forge-exit','final-kesselYard-outbound-263','The second channel','Keep taking the escape lights with N then F2.',inYard('outbound'),null,9);
  await add(direct,'forge-hole','final-kesselYard-open-212','Clear of the crossing','Use N then F3. Check Otto’s position beside the jump hole.',inYard('open'),null,9);
  await add(direct,'forge-all','final-result','Five across','Check the pilot log at Tidehaven. Listen for the reply to Otto.',(p,m)=>m?.step===11&&p.amberWatches?.aboard?.length===5,null,9);
  await add(copy,'forge-three','final-result','Three across','Compare the crew listed in the log. The harbour report has a different outcome too.',(p,m)=>m?.step===11&&p.amberWatches?.aboard?.length===3,null,9);
 }
 if(tidal){
  const direct=join(tidal,'photograph'),copy=join(tidal,'remember');
  const onDeck=key=>(p,m)=>m?.step===12&&m.tidalBoarded&&m.kesselLine===key;
  await add(direct,'tidal-reveal','fixed-kesselFerry-reveal-12','Under the guns','Watch the two ships above the crossing. Stay close to Otto.',(p,m)=>m?.expeditionState?.phase==='reveal',null,9);
  await add(copy,'tidal-otto','fixed-kesselFerry-berth-33','The first landing slot','N then F3. Watch Otto take the centreline. Keep the autopilot on.',(p,m)=>m?.expeditionState?.phase==='berth',null,9);
  await add(copy,'tidal-berth','fixed-kesselFerry-berth-42','Below the rail','Leave the helm alone. When Otto lands, Rook should follow him through the same door.',(p,m)=>m?.expeditionState?.tidalFlight?.waiting,null,9);
  await add(direct,'tidal-flight-deck','fixed-arrival','The pressure test','Meet the flight deck crew. Check the register before you turn over the plans.',(p,m)=>m?.step===12,'dock:kessel',9);
  await add(direct,'tidal-five','deck-copies','Five on the register','Check the five names against the harbour report.',onDeck('copies'),'dock:kessel',9);
  await add(copy,'tidal-three','deck-copies','Two spaces left open','Compare the receiving copy after the shorter rescue.',onDeck('copies'),'dock:kessel',9);
  await add(direct,'tidal-key','deck-missing','The day shift','Decide how to return Niko’s key.',onDeck('missing'),'dock:kessel',9);
  await add(copy,'tidal-order','deck-was','The order to fire','Ask Orrel about the people at the windows.',onDeck('was'),'dock:kessel',9);
  await add(copy,'tidal-letter','across','A sealed deck','Listen to the new dispatch after the crossing.',p=>p.ferryCrossed&&p.amberKey==='mail',null,10);
 }
 if(sail){
  const direct=join(sail,'photograph'),copy=join(sail,'remember');
  await add(direct,'wing-proof','final-brief-proof','The other half','Listen for how the message reached the ship.',p=>p.rescueBookmark==='proof',null,10);
  await add(copy,'wing-offer','final-brief-offer','A berth on the flight','Accept the assignment or ask for more time.',p=>p.rescueBookmark==='offer',null,10);
  await add(direct,'wing-launch','final-departure','Off the flight deck','Launch, wait for Kade, then take the hole with N and F3.',(p,m)=>p.port&&m?.step===1,null,10);
  await add(direct,'wing-hold','final-rescueDeparture-open-71','On the bearing','Let the approach run. Watch the escorts on either side of Rook.',(p,m)=>m?.expeditionState?.phase==='open',null,10);
  await add(copy,'wing-cross','final-rescueDeparture-open-79','Through the aperture','Watch the wing cross, then pick up the border patrol on the far side.',(p,m)=>m?.expeditionState?.phase==='open',null,10);
  await add(direct,'wing-clear','final-out','The Badlands exit','Kade is on the left. Ward is on the right. Stay close and engage the picket.',(p,m)=>m?.expeditionState?.phase==='ambush',null,10);
  await add(direct,'wing-picket','sliding-rescueAmbush-ambush-15','The border picket','Track the next fighter with N and F2. With aiming assistance enabled, hold J once in range.',(p,m)=>m?.expeditionState?.phase==='ambush',null,10);
  await add(copy,'wing-mend','sliding-rescueAmbush-regroup-52','Repair call','Listen for the signal to regroup, then request the repair berth with N and F3.',(p,m)=>m?.expeditionState?.phase==='regroup',null,10);
  await add(direct,'wing-shop','sliding-rescueAmbush-approach-90','The lower berth','Wait for Selvedge Two to release the approach.',(p,m)=>m?.expeditionState?.vigilAmbush?.near,null,10);
  await add(copy,'wing-bunk','sliding-arrival','Inside the repair berth','Let the approach recording finish before you answer.',(p,m)=>p.port==='Buffalo Base'&&m?.step===3,null,10);
 }
 if(reunion){
  const direct=join(reunion,'photograph'),copy=join(reunion,'remember');
  const cue=key=>(p,m)=>m?.step===3&&m.rescueLine===key;
  const phase=key=>(p,m)=>m?.expeditionState?.phase===key;
  await add(direct,'bunk-kade','reunion-chair','A seat at the bench','Let Kade finish. Look for the hook above bunk 47.',cue('chair'),null,10);
  await add(copy,'bunk-choice','reunion-choose','Five minutes with Strider','Read the note from Hearth and choose which question to ask.',cue('choose'),null,10);
  await add(direct,'bunk-wall','reunion-wall','The unsent letters','Listen to the end of the story about the piano.',cue('wall'),null,10);
  await add(copy,'bunk-ticket','reunion-ticket','Two halves of a ticket','See what became of the laundry ticket from Night Ferry.',cue('ticket'),null,10);
  await add(copy,'bunk-launch','departure','Back to the flight deck','Launch and listen for Kade’s signal before selecting the inner fold.',(p,m)=>p.port==='Buffalo Base'&&m?.step===4,null,10);
  await add(direct,'bunk-split','rescueShortcut-start-21','The flight splits','Watch Selvedge fall in behind Strider. Use N and F3 for the inner fold.',phase('start'),null,10);
  await add(copy,'bunk-cross','rescueShortcut-course-58','Through the inner fold','Watch for Kade to port and Ward to starboard on exit.',phase('course'),null,10);
  await add(direct,'bunk-exit','across','Below the fold','Wait for Kade to find the receiver, then approach the gas collector with N and F2.',phase('start'),null,10);
  await add(copy,'bunk-dish','rescueFence-dish-13','The listening station','Use N and F2 to close with the collector. Wait for weapons clearance.',phase('dish'),null,10);
  await add(direct,'bunk-fight','rescueFence-scramble-41','Six interceptors','Fire on the receiver and track targets with N and F2. Hold J in range with aim assist on.',phase('scramble'),null,10);
  await add(copy,'bunk-muster','rescueFence-muster-136','Return to Greyfin','Rejoin Strider at the cruisers. Use N and F2 if the approach breaks off.',phase('muster'),null,10);
  await add(direct,'bunk-fence','array','The mine passage','Use N and F2 to follow the cleared route toward the gate.',phase('fence'),null,10);
 }
 if(fence){
  const phase=key=>(p,m)=>m?.expeditionState?.phase===key;
  await add(fence,'ice-sentries','photograph-rescueFence-prototypes-40','Gate watch','Wait for Kade to give the order. Use N and F2 to track an attacker.',phase('prototypes'),null,10);
  await add(fence,'ice-trials','photograph-rescueFence-prototypes-80','Over the gate platforms','Hold J with aim assist on while in range. Watch for the platforms beside the gate.',phase('prototypes'),null,10);
  await add(fence,'ice-codes','remember-rescueFence-codes-96','Cover Kade','Keep the reinforcements away from Greyfin while Kade works on the lock.',phase('codes'),null,10);
  await add(fence,'ice-hold','photograph-rescueFence-open-153','The gate is clear','Use N and F3 to cross. Kade and Ward wait facing the gate.',phase('open'),null,10);
  await add(fence,'ice-cross','remember-rescueFence-open-165','In the gate','Let the autopilot finish the crossing. Look for both escorts coming out beside you.',phase('open'),null,10);
  await add(fence,'ice-exit','photograph-rescuePrison-start-171','Greyfin’s frequency','Wait for the radio order before setting course through the ice.',phase('start'),null,10);
  await add(fence,'ice-approach','remember-rescuePrison-approach-200','Prison approach','Follow the beacons and wait for Kade to call the visitors’ entrance.',phase('approach'),null,10);
  await add(fence,'ice-queue','photograph-rescuePrison-landing-243','Second in line','Kade lands first. Leave the request queued and watch the shutter.',phase('landing'),null,10);
  await add(fence,'ice-ward','remember-result','Visitors’ entrance','Open the infirmary from the concourse.',(p,m)=>p.port==='Prison Station Mitchell'&&m?.step===7,null,10);
 }
 if(ward){
  const cue=key=>(p,m)=>p.port==='Prison Station Mitchell'&&m?.step===7&&m.wardCue?.key===key;
  await add(ward,'ward-rail','photograph-wardLanding','An empty corridor','Listen to the deck report. The voices lead to the bedside automatically.',cue('wardLanding'),null,10);
  await add(ward,'ward-pairs','remember-wardConsent','The lieutenant','Listen to Ivers question the officer at the bedside.',cue('wardConsent'),null,10);
  await add(ward,'ward-radio','photograph-wardWatch','The fallen radio','Follow the voices on both sides of the glass.',cue('wardWatch'),null,10);
  await add(ward,'ward-vey','remember-wardFace','Behind the glass','Watch the reflection and the blue thread.',cue('wardFace'),null,10);
  await add(ward,'ward-alarm','photograph-alarm','The visitors’ shutter','Close the shutter when Kade calls. Wait for the latch and Rook’s answer.',cue('alarm'),null,10);
  await add(ward,'ward-latch','remember-curtain','The green light','The shutter stays down on Continue. Listen for the order about the duty book.',cue('curtain'),null,10);
  await add(ward,'ward-ledger','photograph-dutybook','Six occupied beds','Listen for what to bring back from the ward.',cue('dutybook'),null,10);
  await add(ward,'ward-launch','remember-launch','The infirmary hangar','Check Repair & resupply in the hangar. The shield batteries are empty.',(p,m)=>p.iversAboard&&m?.step===8&&p.port==='Prison Station Mitchell',null,10);
 }
 if(breakout){
  const phase=key=>(p,m)=>m?.expeditionState?.leg==='rescueEscape'&&m.expeditionState.phase===key;
  await add(breakout,'bail-launch','remember-before-launch','Ready to launch','The ship has been serviced. Launch and follow the beacons when Ward gives the order.',(p,m)=>p.iversAboard&&p.port&&p.bats>0&&m?.step===8,null,10);
  await add(breakout,'bail-pursuit','photograph-rescueEscape-run-40','Return through the ice','Stay with Greyfin. Keep shield batteries ready with F.',phase('run'),null,10);
  await add(breakout,'bail-tender','remember-rescueEscape-blockade-80','Find Downriver','Use N and F2 to close the gap. Switch to R and F2 to track a fighter when you arrive.',phase('blockade'),null,10);
  await add(breakout,'bail-may','remember-rescueEscape-blockade-120','Little May','Watch Orders. Use B when the boat calls for a tow. Stay within 1,500 m.',phase('blockade'),null,10);
  await add(breakout,'bail-boats','photograph-rescueEscape-evacuate-130','The gate opening','Keep attackers off the boats until they reach the gate.',phase('evacuate'),null,10);
  await add(breakout,'bail-bridge','remember-rescueEscape-sacrifice-200','Greyfin’s bridge','Stay clear of the bow and follow Strider’s last run.',phase('sacrifice'),null,10);
  await add(breakout,'bail-gate','remember-rescueEscape-open-245','The way home','The autopilot is taking you to Meridian. Watch Kade and Ward line up with the aperture.',phase('open'),null,10);
  await add(breakout,'bail-cross','photograph-rescueEscape-open-262','Return crossing','Look for both escorts emerging on your heading.',phase('open'),null,10);
  await add(breakout,'bail-home','remember-result','Across the gate','Listen for the first call in Meridian.',(p,m)=>p.system==='New York'&&m?.step===9,null,10);
  const homePhase=key=>(p,m)=>m?.expeditionState?.leg==='rescueHome'&&m.expeditionState.phase===key;
  await add(breakout,'bail-mouth','remember-home-rescueHome-challenge-40','At the passage mouth','Hold while the fleet challenges Kade. Fire on approaching fighters when she asks for cover.',homePhase('challenge'),null,10);
  await add(breakout,'bail-carrier','photograph-home-rescueHome-reveal-65','Night Ferry arrives','Protect Kade. Stay clear of the carrier guns when the ship reveals itself.',homePhase('reveal'),null,10);
  await add(breakout,'bail-dock','remember-home-rescueHome-berth-92','Last to land','Let the queued approach finish behind Kade. Use N then F3 if you cancel it.',homePhase('berth'),null,10);
  await add(breakout,'bail-report','photograph-home-result','The open envelope','Choose Meet the president on the concourse.',(p,m)=>p.port==='Battleship Night Ferry'&&m?.step===10,null,10);
 }
 if(letter){
  const cue=key=>(p,m)=>p.port==='Battleship Night Ferry'&&m?.step===10&&m.reportCue?.key===key;
  await add(letter,'post-steps','remember-hand','Ten steps','Stay with Ivers as Ward brings her through the hatch.',cue('hand'),null,10);
  await add(letter,'post-ward','photograph-report','The ward recorder','Listen to Kade’s report and Orrel’s introduction.',cue('report'),null,10);
  await add(letter,'post-plate','photograph-letters','On her piano','Slip Strider’s plate into the open envelope.',cue('letters'),null,10);
  await add(letter,'post-linen','remember-linen','Two halves of a ticket','Address the reply to the nurse who sent the laundry ticket.',cue('linen'),null,10);
  await add(letter,'post-saucer','photograph-homeQuestion','An empty saucer','Stay with Kade for a minute.',cue('homeQuestion'),null,10);
  await add(letter,'post-signature','remember-homeDispatch','The fourth signature','Follow the orders to Quill and Senet.',cue('homeDispatch'),null,10);
  await add(letter,'post-bunk','photograph-home','A light over the bunk','Listen for Ward’s parting words, then check the mission desk.',cue('home'),null,10);
  await add(letter,'post-next','remember-filed','Back on the carrier','Visit the mess for Ward’s work order.',(p,m)=>!m&&p.port==='Battleship Night Ferry'&&p.wardRecorder==='Vigil',null,11);
 }
 await reviewStarts(resolve(site),starts);
}finally{
 await rm(root,{recursive:true,force:true});
}
