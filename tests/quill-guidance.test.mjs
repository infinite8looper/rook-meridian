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
 const helmButton=()=>{refreshOrders();return $('#pump-helm')};`);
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
 for(let i=0;i<440&&mode==='flight';i++){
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
 if(mode==='approach')finishApproach();`);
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
 assert.match(run('brief()'),/Lower the work light/);
 run("expeditionRoomAction('light');resume()");
 assert.match(run('brief()'),/Trace the shallow correction/);
 run("expeditionRoomAction('trace');reach('rackCall')");
 assert.match(run('brief()'),/service rails/);
 run("expeditionRoomAction('stow');reach('rackRelease');expeditionRoomAction('board');resume()");
 assert.match(run('brief()'),/Eight workers.*panels.*Continue to launch/);
 assert.equal(run('p.docketCustody'),'tally');
});
