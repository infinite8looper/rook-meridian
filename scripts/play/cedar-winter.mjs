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
 if(await read('p.port&&winterOrder().scans!==7')){
  await click('launch');await play.waitFor("mode==='flight'",25000);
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
 await capture(use);await click('winter:inspect');await play.wait(600);
 assert.ok(await read("page==='notebook'&&ui.innerText.includes('Cedar test ring')"));
 await play.shot('ring-'+use);play.assertNoErrors();
}
