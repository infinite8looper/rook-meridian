import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function interview(){
 const {run,updateFlightHud,context}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();Math.random=seeded("university flight");
 p=newPilot('classic');Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:'Cambridge',storyWork:{chapter:4,earned:true},havenStone:{evidence:'ticket',witness:'Kez Marr'}});
 spawnLocal();stationPage('bar');
 const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
 let question='paper';const nextVoss=()=>expeditionRoomAction(cue()==='offer'?'join':cue()==='empty'?question:'next');
 const followVoss=to=>{for(let i=0;i<24&&expeditionRoom()==='pub'&&cue()!==to;i++)nextVoss()};
 const brief=()=>assignmentText(),resume=()=>{save();startPilot('classic')};
 const helmButton=()=>{refreshOrders();return offeredOrder()};`);
 return run;
}

for(const question of ['paper','pilot'])test('Voss’s '+question+' answer connects the grant, number and next departure after Continue',()=>{
 const run=interview();
 run("question='"+question+"';followVoss('offer')");
 assert.match(run('brief()'),/unpaid/);
 assert.doesNotMatch(run('brief()'),/GA 4716|museum/);
 run("followVoss('empty')");
 assert.match(run('brief()'),/burnt docket.*flying with Senet/);
 run("nextVoss()");
 assert.match(run('brief()'),question==='paper'?/blue copy/:/trusts Mara/);
 run("followVoss('destination')");
 assert.match(run('brief()'),/GA 4716.*Turn the docket/);
 run("expeditionRoomAction('turn');resume()");
 assert.match(run('brief()'),/Two visitor stamps.*Read the field number/);
 run("followVoss('leave')");
 assert.match(run('brief()'),/landing pad/);
 run("nextVoss();resume()");
 assert.match(run('brief()'),/Launch with Kade/);
 assert.match(run("p.log.join(' ')"),question==='paper'?/rescued the docket/:/licence hearing/);
});

test('Orders selects a ring before engaging it and rejects stale taps',()=>{
 const run=interview();
 run(`followVoss(null);launch();finishApproach();
 const orderTap=()=>{const tap=helmButton();return tap.hidden?undefined:tap.dataset.action};
 const advance=()=>{for(let i=0;i<120;i++){updateRadio(.5);updateExpedition(.5)}};`);
 assert.equal(run('orderTap()'),undefined);
 assert.match(run('brief()'),/Wait for Kade/);
 run(`advance();const first=expeditionEntrance();focusId=expeditionShip('kade').id;
 const select=orderTap();doAction(select);doAction(select);`);
 assert.ok(run("select.includes('KeyN')&&target()===first&&!flight.auto"));
 run("const dock=orderTap();doAction(dock);doAction(dock)");
 assert.ok(run("flight.auto===first.id&&flight.autoMode==='dock'&&!orderTap()"));
 run("manualFlight();boardExpeditionLane(first);advance();exitExpeditionLane(first);doAction(dock)");
 assert.ok(run("!orderTap()&&!flight.auto"));
 assert.match(run('brief()'),/battleship/);
 run("advance();doAction(dock)");
 assert.ok(run("!flight.auto&&orderTap()!==dock&&obj()===expeditionEntrance()"));
});

test('a flight on the Orders controls reaches the dig, with the four combat outcomes supplied',()=>{
 const run=interview();
 run(`followVoss(null);launch();finishApproach();
 const controls=[],reports=new Set();let cleared=0;
 // Preserve the pilot and flight clock across bounded VM evaluations.
 const flySegment=()=>{
 for(let i=0;i<22&&mode==='flight';i++){
  const tap=helmButton();
  reports.add($('#objectivebox').innerHTML);
  if(!tap.hidden){
   controls.push(tap.textContent);
   const action=tap.dataset.action;doAction(action);doAction(action);
  }
  for(let j=0;j<20&&mode==='flight';j++)updateFlight(.05);
  if(p.mission?.expeditionState?.phase==='fight'){
   for(const e of expeditionHostiles()){hurt(e,1e6,1e6,'pulse',false);cleared++}
  }
 }
 };`);
 for(let i=0;i<20;i++)run('flySegment()');
 run(` if(mode==='approach')finishApproach();`);
 assert.equal(run('cleared'),4);
 assert.ok(run("['Commercial traffic is grounded.','Wait for Kade to rejoin you.'].every(text=>[...reports].some(html=>html.includes(text)))"));
 assert.equal(run("controls.filter(s=>s!=='Select objective').join('|')"),
  'Dock with first lane|Dock with second lane|Dock with Rift gate|Dock with Glass lane|Go To landing ring|Dock at Golden Anchor');
 assert.ok(run("mode==='station'&&expeditionRoom()==='dig'&&broughtBlueCopy()"));
 run(`const reach=key=>{for(let i=0;i<45&&goldenCue()!==key;i++)
  expeditionRoomAction(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp'})[goldenCue()]||'next')};
 reach('beacon');expeditionRoomAction('ridge')`);
 assert.match(run('brief()'),/reflection.*Track the light/);
 run("reach('dig')");
 assert.match(run('brief()'),/Hand Senet.*let Kade/);
 run("expeditionRoomAction('give-docket');reach('panelCut')");
 assert.match(run('brief()'),/Ask Senet to read the cut.*Lower the work light/);
 run("expeditionRoomAction('light');resume()");
 assert.match(run('brief()'),/Trace the shallow correction/);
 run("expeditionRoomAction('trace');reach('rackCall')");
 assert.match(run('brief()'),/service rails/);
 run("expeditionRoomAction('stow');reach('rackRelease');expeditionRoomAction('board');resume()");
 assert.match(run('brief()'),/Eight workers.*panels.*Continue to launch/);
 assert.equal(run('p.docketCustody'),'tally');
});

// Use the same loadout and route as a fresh pilot here. Supply no damage,
// destination changes or combat outcomes during the pursuit.
test('the ice escape and darkroom keep the print, ticket and crew straight through Continue',()=>{
 const run=interview();
 run(`Math.random=seeded("ice cloud");p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,senetPanels:'aboard',port:'Sprague',riftSurvey:1,havenStone:{evidence:'ticket',witness:'Kez Marr'}});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='ice'),n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();
 const taps=[],reports=new Set();
 // Preserve the pilot and flight clock across bounded VM evaluations.
 const flySegment=()=>{
 for(let i=0;i<22&&mode==='flight';i++){
  const tap=helmButton();reports.add(brief());
  if(!tap.hidden){
   taps.push(tap.textContent);
   doAction(tap.dataset.action);
  }
  for(let j=0;j<20&&mode==='flight';j++)updateFlight(.05);
 }
 };`);
 for(let i=0;i<10;i++)run('flySegment()');
 run(` if(mode==='approach')finishApproach();`);
 assert.equal(run("taps.filter(x=>x!=='Select objective').join('|')"),'Go To Quiet pocket|Dock at Wick Sound');
 for(const state of ['Evade','Hold in the Quiet pocket','Formation engaged','confirm the berth'])
  assert.ok(run("[...reports].some(t=>t.includes('"+state+"'))"),state);
 assert.ok(run("mode==='station'&&expeditionRoom()==='darkroom'&&p.hull>0"));
 assert.match(run("brief()"),/light table/);
 run("for(const a of ['print','next','next','next'])expeditionRoomAction(a)");
 assert.match(run("brief()"),/Compare Kez’s stone.*observation window/);
 run("expeditionRoomAction('compare');resume()");
 assert.match(run("brief()"),/nick against the stripe/);
 run("ticketAction('open');resume()");
 assert.match(run("brief()"),/Put the ticket away/);
 run("ticketAction('close');expeditionRoomAction('window');expeditionRoomAction('next');expeditionRoomAction('next')");
 assert.match(run("brief()"),/perimeter receiver/);
 run("expeditionRoomAction('receive');resume()");
 assert.match(run("brief()"),/Pressure alarm/);
 run("expeditionRoomAction('next')");
 assert.match(run("brief()"),/Carry the print/);
 run("expeditionRoomAction('deck');resume()");
 assert.match(run("brief()"),/You have Senet’s print.*Launch/);
 assert.ok(run("p.log.some(t=>t.includes('I took Senet’s field print'))&&lastPortTab==='wickDeck'"));
});

test('Orders waits for Kade, identifies Voll from testimony and leads the freighter through both crossings',()=>{
 const run=interview();
 run(`Math.random=seeded('wick return');p=newPilot('classic');
 Object.assign(p,{system:'Omega-3',chapter:4,rank:9,senetPanels:'aboard',port:'Wick Sound Survey Station',riftSurvey:1,greyhavenSurvey:1,docketCustody:'tally'});
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(st=>st.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();launch();finishApproach();
 const taps=[],reports=new Set();
 let early=false,spoiler=false,disarmed=false;
 function approachHome(){
  for(let i=0;i<29&&mode==='flight'&&expeditionLeg()!=='homeward';i++){
   const s=expeditionState(),tap=helmButton(),report=brief();
   reports.add(report);
   if(s.wickReturn&&!s.wickReturn.heard.includes('vollWitness')&&report.includes('Senet recognized'))spoiler=true;
   if(!tap.hidden){
    if(s.wickAssault&&!s.wickAssault.heard.includes('wickFirst')&&tap.textContent==='Dock with survey hole')early=true;
    taps.push(tap.textContent);doAction(tap.dataset.action);
   }
   for(let j=0;j<20&&mode==='flight';j++){
    // Supply combat losses only when the pilot has the helm. Voll strips
    // the shield, but the five guns now require the player's fire.
    if(s.leg==='defectors'&&s.phase==='attack'&&!disarmed){
     const flag=expeditionShip('flag');
     if(gunDeckStage(flag)?.order.includes('Shoot out')){
      disarmed=deckGunMounts(flag).length===5;
      hurt(flag,1e6,1e6,'laser');
     }
    }
    if(p.wickDestroyed&&s.leg==='breakout'&&s.phase==='start'||s.leg==='defectors'&&s.phase==='battle')
     for(const foe of expeditionHostiles())hurt(foe,1e6,1e6,'pulse',false);
    updateFlight(.05);
   }
  }
 }`);
 // Keep all 580 simulated seconds in the same pilot. Each evaluation
 // stays under the VM watchdog on shared CI runners.
 for(let batch=0;batch<20;batch++)run("approachHome()");
 assert.ok(run('!early&&!spoiler'));
 assert.ok(run('disarmed'),'Voll handed the five guns to the player');
 assert.equal(run("taps.filter(t=>t!=='Select objective').join('|')"),'Dock with survey hole|Go To relay|Go To passage|Dock with passage');
 for(const text of ['Hold at the survey hole','Two pilots say','Senet recognized','Wait for Voll’s pass'])
  assert.ok(run("[...reports].some(t=>t.includes('"+text+"'))"),text);
 assert.equal(run('expeditionLeg()'),'homeward');
 assert.ok(run("p.system==='Leeds'&&p.senetPanels==='aboard'&&!!wickRecordings()"));
 run(`const homeTaps=[];
 for(let i=0;i<220&&mode==='flight';i++){
  const tap=helmButton();
  if(!tap.hidden){homeTaps.push(tap.textContent);doAction(tap.dataset.action)}
  for(let j=0;j<20&&mode==='flight';j++)updateFlight(.05);
 }
 if(mode==='approach')finishApproach();`);
 assert.match(run("homeTaps.join('|')"),/Dock with relay.*Dock at Greyhaven/);
 assert.match(run("brief()"),/Concourse.*Visit Tobin’s equipment shop/);
 run(`recordObservation('artifact',blueDocket.id,blueDocket.name,'At the university');
 doAction('dock:expedition');
 for(let i=0;i<20&&p.mission.shopVisit.key!=='shopRack';i++)expeditionRoomAction('next')`);
 assert.match(run("brief()"),/GA 4716.*Sign the panels/);
 run("expeditionRoomAction('copy');resume()");
 assert.match(run("brief()"),/Back to the rack/);
 run("expeditionRoomAction('receipt');resume()");
 assert.match(run("brief()"),/signed for both/);
 run("for(let i=0;i<20&&p.mission.shopVisit.key!=='shopLast';i++)expeditionRoomAction('next')");
 assert.match(run("brief()"),/Return to the concourse.*paying work/);
 run("expeditionRoomAction('next')");
 assert.ok(run("p.chapter===5&&p.senetSheltered&&p.senetPanels==='delivered'"));
});

test('paying work after the receipt leads to the Wager dispatch and distinguishes a postponed meeting',()=>{
 const run=interview();
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,senetSheltered:true,senetPanels:'delivered',system:'Leeds',port:'Leeds'});
 spawnLocal();beginStoryInterval();stationPage('concourse')`);
 assert.match(run("independentBrief()"),/16,000 cr.*rank 11.*tracing Quill/);
 run("p.credits+=7500;pilotRank();resume()");
 assert.match(run("independentBrief()"),/8,500 cr/);
 run("p.credits+=8500;pilotRank();stationPage('concourse')");
 assert.match(run("independentBrief()"),/Dispatch.*Plot a course to the Wager/);
 run("launch();finishApproach();updateWagerCall(10)");
 assert.match(run("independentBrief()"),/Wait for the call/);
 run("updateWagerCall(3);radio.time=0;updateWagerCall(.01)");
 assert.match(run("independentBrief()"),/Objective .*Dock/);
 run("p.system='Dublin';p.port='Battleship Wager';p.hollisBookmark=0");
 assert.match(run("independentBrief()"),/Return to Hollis.*Visit the lounge bar/);
});
