import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('scout rockers send selected and area orders through physical salvage and the hold',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark Surveyor');
  world=[];const deck={stage:document.createElement('div')},fit=cockpitFit(ship());
  const refresh=()=>updateScoutTractor(deck,fit,false,1440,900);
  const crate=(name,x)=>add('salvage',name,V.add(tractorOrigin(),[x,0,260]),{good:'Water',amount:1,r:3});
  const one=crate('Shore stores',0),two=crate('Water reserve',80),far=crate('Distant receiver',2000);
  p.cargo={};focusId=one.id;refresh();
  const press=i=>doAction(deck.tractorBank.keys[i].dataset.action);
  press(0);const single=flight.tractorTargets.size===1&&!!one.tractor&&!two.tractor;
  simTime+=.1;press(1);const both=flight.tractorTargets.size===2&&!far.tractor;
  updateSalvageTractor(2);refresh();`);
 assert.ok(run("single&&both&&flight.tractorSwitchTime[0]<flight.tractorSwitchTime[1]"));
 assert.ok(run("p.cargo.Water===2&&!far.dead&&flight.tractorTargets.size===0"));
 assert.ok(run("transit={};refresh();deck.tractorBank.keys.every(k=>k.disabled)"));
 assert.ok(run("updateScoutTractor(deck,{frame:'fighter'},false,1440,900);deck.tractorBank.hidden"));
});
test('scout thumb controls are individually reachable and share feedback with both keyboard orders',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark Surveyor');const fit=cockpitFit(ship());
 const compact=scoutTractorCompact(390,844,fit),[x,y,w,h]=scoutTractorBox(true,1180,910);
 simTime=3;keyFlight('KeyB',{shiftKey:false});simTime=4;keyFlight('KeyB',{shiftKey:true});`);
 assert.ok(run("compact&&!scoutTractorCompact(1440,900,fit)&&w/2*1180/700>=44&&h*910/394>=44"));
 assert.ok(run("flight.tractorSwitchTime[0]===4&&flight.tractorSwitchTime[1]===3"));
});
test('the normal sensor console exposes the two tractor commands on the Loot filter for every hull',()=>{
 const {run}=game();
 run(`flight.sensorBand='Ships';const ships=consoleMarkup('Returns');
  flight.sensorBand='Loot';const salvage=consoleMarkup('Returns');
  const crate=add('salvage','Water canister',V.add(tractorOrigin(),[45,12,300]),{good:'Water',amount:2,r:3});
  const folded=compactTargetTools(crate);
  const farWreck=add('wreck','Quiet wreck',V.add(flight.pos,[0,0,800]),{r:5,entry:'quiet'});
  const closeWreck=add('wreck','Old tender',V.add(flight.pos,[8,0,0]),{r:18,entry:'tender'});`);
 assert.ok(run("salvage.includes('flightcmd:tractorone')&&salvage.includes('flightcmd:KeyB')&&!ships.includes('flightcmd:tractorone')"));
 assert.ok(run("folded.includes('tractortarget')&&folded.includes('Collect loot')&&!folded.includes('>Hail<')"));
 assert.ok(run("areaTractorCargo(crate)&&!areaTractorWreck(farWreck)&&areaTractorWreck(closeWreck)"));
 assert.ok(run("closeWreck.dead=true;!areaTractorWreck(closeWreck)"));
 assert.ok(run("crate.dallasTow={slot:2};focusId=crate.id;collect(true);collect(false);!areaTractorCargo(crate)&&!crate.tractor"));
});
test('scout scan wheel keeps a separate seat from throttle and shares the contact scanner with O',()=>{
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Waylark Surveyor');
  const deck={stage:document.createElement('div')},fit=cockpitFit(ship());
  const subject=world.find(e=>e.kind==='traffic'&&hasShipManifest(e)&&npcWeaponMounts(e).length>=2);
  flight.pos=V.add(subject.pos,[0,0,-160]);focusId=subject.id;flight.throttle=.53;
  const refresh=()=>updateScoutTractor(deck,fit,'portrait',1180,910);
  const [sx,sy,sw,sh]=scoutScanBox('portrait',1180,910);
  refresh();simTime=2;doAction(deck.scanKey.dataset.action);`);
 assert.ok(run("subject.scanReport.weapons.length>=2&&flight.scanSwitchTime===2&&flight.throttle===.53"));
 assert.ok(run("sx+sw<350&&scoutTractorBox('portrait',1180,910)[0]>350&&sw*1180/700>=44&&sh*910/394>=44"));
 assert.ok(run("scoutScanPlate[0]+scoutScanPlate[2]<flightDecks.scout.lever[0]*700-12"));
 assert.ok(run("simTime=3;keyFlight('KeyO',{});flight.scanSwitchTime===3"));
 assert.ok(run("transit={};refresh();deck.scanKey.disabled"));
 assert.ok(run("updateScoutTractor(deck,{frame:'fighter'},false,1440,900);deck.scanKey.hidden&&deck.tractorBank.hidden"));
});
