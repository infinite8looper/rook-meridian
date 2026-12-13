// Use the post-pardon arrival at Cedar (Watch487) or any subsequent
// checkpoint. Travel is in real time. Allow 1000 seconds for the round trip.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

export default async function winter(play){
 const read=play.evaluate;
 async function click(key){
  const selector='[data-action="'+key+'"]';
  await read("document.querySelector('"+selector+"').scrollIntoView({block:'center'})");
  await play.wait(200);await play.clickSelector(selector);await play.wait(300);
 }
 async function capture(name){
  const path=await play.shot(name),pilot=await read("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
  await writeFile(path.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  play.note(JSON.stringify([name,pilot.port,pilot.cedarWinter,pilot.hull,pilot.credits]));
 }
 const openLog=async()=>{await play.tap('Escape');await play.wait(300);await click('log')};
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("breakfastPilot()&&p.system==='Kepler'"));
 if(!await read('winterOrder()')){
  await click('dock:bar');await click('talkresident:orla');
  await play.waitFor("AudioDeck.recordedTime(VoiceBank.key(winterLines.orla.offer,'Orla Pesk'))>.08",23000);
  await capture('commission');await click('winter:take');await capture('accepted');
  if(process.env.WINTER_STOP==='accepted'){play.assertNoErrors();return}
 }
 // Refit at the actual Cedar counter. Discarding stores in the pilot
 // file would skip both the dealer's transfer limit and the sale price.
 if(process.env.WINTER_HULL==='waylark'&&!await read("ship().name==='Waylark Surveyor'")){
  assert.ok(await read('p.port&&winterOrder().scans===0'));
  const [index,capacity,bots,price,credits,cost,oldMax]=await read(`(()=>{
   const i=dealerStock('ship').find(i=>U.ships[i].name==='Waylark Surveyor');
   return [i,U.ships[i].repairCapacity,p.bots,repairSupplyPrice.bots,p.credits,shipCost(i),maxHull()];
  })()`);
  await click('dock:outfit');await click('armtab:upgrades');
  for(let n=bots;n>capacity;n--)await click('sellsupply:bots');
  await click('dock:ships');await click('pickware:'+index);
  await click('transact');await capture('transfer');
  await click('exchangecomplete');
  assert.deepEqual(await read('[p.ship,p.bots,p.credits]'),
   [index,Math.min(bots,capacity),credits+Math.max(0,bots-capacity)*price-cost]);
  assert.ok(await read('maxHull()')<oldMax);
  await capture('waylark');
 }
 if(await read('p.port&&winterOrder().scans!==7')){
  await click('launch');
  await play.waitFor("mode==='approach'&&flight.sequence?.kind==='launch'&&projectorIgnition()?.minor>0",16000);
  assert.ok(await read("flight.view==='cockpit'&&projectorIgnition().labels===0"));
  await play.shot('grid');
  await play.waitFor("mode==='flight'",25000);
  assert.ok(await read("flight.view==='cockpit'&&!lookingBack()&&!projectorIgnition()"));
  await play.shot('release');
  if(process.env.WINTER_STOP==='release'){play.assertNoErrors();return}
 }
 for(const n of [8,7,6]){
  if(await read('winterScanned(winterTests['+(n-6)+'])'))continue;
  await openLog();
  const id=await read('world.find(e=>winterRelay(e)?.n==='+n+').id');
  await capture('route-'+n);await click('goto:'+id);
  assert.equal(await read('target()?.id'),id);
  for(let i=0;i<82;i++){
   const info=await read('[mode,flight.auto,Math.round(dist(flight.pos,target().pos)),Math.round(V.len(flight.vel)),p.hull,flight.miningDetour,flight.charge]');
   play.note(JSON.stringify(info));
   if(info[2]<600&&info[3]<40)break;
   assert.equal(info[0],'flight');await play.wait(4000);
  }
  assert.ok(await read('winterScanReady(target())'));
  await play.tap('KeyO');await play.wait(1360);await play.shot('sample-'+n);
  await play.waitFor('winterScanned(winterTests['+(n-6)+'])',5500);
  await capture('read-'+n);
  if(process.env.WINTER_STOP==='read-'+n){play.assertNoErrors();return}
 }
 if(!await read('p.port')){
  await openLog();await capture('prints');
  await click('contactdock:'+await read("laneRoutePort('Ames Research Station').id"));
  await play.waitFor("mode==='station'",360000);
  await capture('home');
 }
 if(!await read("lastPortTab==='bar'"))await click('dock:bar');
 if(!await read("residentVisit()?.selected==='uli'"))await click('talkresident:uli');
 if(!await read('winterOrder().chosen')){
  await click('winter:pick6');await capture('crack');
  await click('winter:pick7');await capture('live');
  await click('winter:pick8');await capture('bench');
 }
 const use=process.env.WINTER_USE||'school';
 await click('winter:'+use);
 assert.equal(await read('winterOrder().use'),use);
 await play.waitFor('AudioDeck.recordedTime(VoiceBank.key(winterLines.uli[winterOrder().use],"Uli Sorn"))>.06',7000);
 await capture(use);
 const kin=use==='school'&&await read('!!knockState()?.done');
 assert.equal(await read('ui.innerText.includes(winterLines.uli.kin)'),kin);
 if(kin){
  await play.waitFor('AudioDeck.recordedTime(VoiceBank.key(winterLines.uli.kin,"Uli Sorn"))>.12',16000);
  await capture('spoon-at-the-bench');
 }
 await click('winter:inspect');await play.wait(600);
 assert.ok(await read("page==='notebook'&&ui.innerText.includes('Cedar test ring')"));
 await play.shot('ring-'+use);play.assertNoErrors();
}
