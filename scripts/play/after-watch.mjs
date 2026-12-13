// Use with play-driver.mjs, WATCH_PILOT=<completed classic save> and
// WATCH_ROUTE=civil|service|free. No simulated arrivals or clock advances.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export const name='after-watch';
export default async function afterWatch(play){
 const route=process.env.WATCH_ROUTE||'civil';
 const lanes=process.env.WATCH_LANES==='1';
 assert.ok(['civil','service','free'].includes(route));
 const {pilot}=JSON.parse(await readFile(process.env.WATCH_PILOT,'utf8'));
 assert.ok(pilot.slot==='classic'&&pilot.chapter===13&&pilot.pardonGranted&&!pilot.mission);
 assert.ok(pilot.port==='Manhattan'&&pilot.system==='New York'&&!pilot.secondCopy,
  'Start at Hearth after the reunion, before answering the letter');
 const read=play.evaluate;
 const click=async action=>{
  const selector='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')',4000);
  await play.clickSelector(selector);await play.wait(420);
 };
 await play.loadSave(pilot);
 assert.ok(await read("mode==='station'&&secondCopyEligible()"));
 assert.deepEqual(await read('[p.credits,p.orderContact,p.rank,p.ferryWatch]'),
  [pilot.credits,pilot.orderContact,pilot.rank,pilot.ferryWatch]);
 await click('log');
 const summary=await read("[...ui.querySelectorAll('summary')].findIndex(s=>s.textContent.includes('After the watch'))");
 assert.ok(summary>=0);
 const point=await read('(()=>{const el=ui.querySelectorAll("summary")['+summary+'];el.scrollIntoView();const box=el.getBoundingClientRect();return [box.x+25,box.y+10]})()');
 await play.click(...point);await play.wait(450);
 assert.ok(await read('ui.querySelectorAll("summary")['+summary+'].parentElement.open'));
 await play.shot('watch-log');
 await play.tap('Escape');await play.waitFor("mode==='station'");
 const sail=async port=>{
  for(let leg=0;leg<3;leg++){
   await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",35000);
   const [system,goal,gate,arrival]=await read('[p.system,target()?.name,target()?.destination,copyStops[secondCopyPage().stop][0]]');
   assert.equal(system===arrival?goal:gate,system===arrival?port:arrival,'Unexpected course to '+goal);
   play.note('Requesting clearance for '+goal);
   if(lanes){
    const id=await read('target().id');
    await play.tap('KeyM');await play.waitFor("page==='map'");
    await click('navlevel:local');
    if(!await read(`!!ui.querySelector('[data-action="lanedock:${id}"]')`)){
     if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
     await click('navcontact:'+id);
    }
    await play.shot(port+'-chart-'+leg);
    await click('lanedock:'+id);
    await play.waitFor("mode==='flight'");
   }else await play.tap('F3');
   await play.wait(650);
   await play.shot(port+'-departure-'+leg);
   if(port==='Willard Research Station'&&!leg){
    await click('console:Helm');await click('console:Nav');await click('console:Larch');
    await click('larch:check');await play.shot('torn-edge');
    assert.equal(await read('p.secondCopy.missed'),true);
    const slide=route==='service'?'larch:left':'larch:right';
    await click(slide);await click(slide);await click('larch:check');
    await play.shot('matched');
    assert.ok(await read("p.secondCopy.matched&&flight.autoMode==='dock'"));
    await click('console:close');
   }
   for(let tick=0;tick<45;tick++){
    const status=await read('[mode,p.system,p.port,Math.round(p.hull),flight.autoMode,target()?.name,target()?Math.round(dist(flight.pos,target().pos)):null]');
    play.note(JSON.stringify(status));
    if(status[0]==='station'){
     assert.equal(status[2],port);await play.wait(900);await play.shot(port+'-arrival');return;
    }
    if(status[1]!==system)break;
    assert.ok(['flight','approach'].includes(status[0]),'Flight interrupted '+status);
    if(tick===2)await play.shot(port+'-outbound-'+leg);
    await play.wait(10000);
   }
   assert.notEqual(await read('p.system'),system,'No arrival at '+port);
  }
  assert.fail('Too many crossings to '+port);
 };
 if(route==='free'){
  await click('pause');await click('home');await play.freeFlight();
  assert.ok(await read("p.slot==='free'&&!secondCopyEligible()&&!p.pardonGranted"));
  await play.tap('KeyM');await play.waitFor("page==='map'");
  await click('navlevel:local');
  if(!await read("document.querySelector('#chartDirectory').open")){
   await play.clickSelector('#chartDirectory summary');await play.wait(300);
  }
  const station=await read("world.find(e=>e.name==='Fort Bush').id");
  await click('navcontact:'+station);
  if(await read("document.querySelector('#chartDirectory').open")){
   await play.clickSelector('#chartDirectory summary');await play.wait(300);
  }
  await play.shot('free-local-chart');
  await click('contactdock:'+station);
  await play.waitFor("mode==='flight'&&flight.autoMode==='dock'&&flight.cruise",15000);
  await play.tap('F1');await click('home');await click('slot:free');
  await play.waitFor("mode==='flight'");
  assert.ok(await read("flight.autoMode==='dock'&&getE(flight.auto)?.name==='Fort Bush'&&flight.cruise"));
  await play.wait(900);await play.shot('free-resumed');
  await play.waitFor("mode==='station'",285000);
  assert.equal(await read("p.port"),'Fort Bush');
  await play.wait(1400);await play.shot('free-port');
  await click('pause');await click('home');await click('campaigns');await click('slot:classic');
  await play.waitFor("mode==='station'");
  assert.deepEqual(await read('[p.slot,p.port,p.credits,p.orderContact,p.chapter,p.rank,p.ship,p.ferryWatch]'),
   ['classic',pilot.port,pilot.credits,pilot.orderContact,13,pilot.rank,pilot.ship,pilot.ferryWatch]);
  await play.shot('returned-pilot');
 }else{
  await click('dock:bar');
  for(let n=0;n<26;n++){
   const [step,stop,here,far,yard,verified]=await read("(()=>{const a=secondCopyPage(),r=p.secondCopy||{};return [r.step||'letter',a&&copyStops[a.stop][1],!!a&&secondCopyHere(a),!!r.far,r.yard!==false,!!r.verified]})()");
   play.note(step+' · '+stop);await play.shot(n+'-'+step);
   if(step==='done')break;
   if(step==='drawer')assert.ok(await read("ui.innerText.includes('print from my cockpit')"));
   if(!here){
    await click('copycourse');assert.ok(await read('p.launchTarget'));
    await click('launch');await sail(stop);await click('dock:bar');continue;
   }
   const action=({letter:route==='civil'?'civil':pilot.orderContact?'call':'envelope',
    envelope:'call',signal:'permit',register:'permit',plates:'oldplate',oldplate:'newplate',
    drawer:'short',short:'bond',bond:'crew',crew:'carry',yard:route==='civil'?'seal':'file',
    file:'test',seal:'test',test:'near',near:'yard',
    control:!far?'far':!yard||!verified?'yard':'finish'})[step];
   assert.ok(action,'No action at '+step);await click('copydesk:'+action);
  }
  assert.deepEqual(await read('[p.secondCopy.step,p.secondCopy.channel,p.secondCopy.filed,p.secondCopy.verified]'),
   ['done',route,route==='service',true]);
  assert.deepEqual(await read('[p.credits,p.orderContact,p.secondCopy.matched,availablePortReports().some(r=>r.id==="green-copy")]'),
   [pilot.credits,pilot.orderContact,true,route==='service']);
 }
 play.assertNoErrors();
}
