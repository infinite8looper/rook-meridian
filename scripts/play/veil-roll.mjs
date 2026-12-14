// Use a real veil-screen or eisenmark-inbound checkpoint from --veil-fleet.
import assert from 'node:assert/strict';

export default async function veilRollReview(play){
 const read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("mode==='flight'&&!transit");
 const live=await read('!!p.mission?.expeditionState?.veilFleet');
 if(live){
  await read("maneuver('formation',expeditionShip('serpent1'))");
  assert.ok(await read("getE(flight.auto)?.expeditionRole==='serpent1'"));
 }
 await read("doAction('pause')");
 await play.clickSelector('[data-action="log"]');
 await play.waitFor("page==='log'");
 const card=`[...ui.querySelectorAll('h2,summary')].find(el=>el.textContent==='Veil-13 · Strike flight')?.parentElement`;
 async function review(name){
  const data=await read(`(()=>{
    const panel=${card};
    if(!panel)return null;
    if(panel.tagName==='DETAILS')panel.open=true;
    panel.scrollIntoView({block:'center'});
    return {rows:panel.querySelectorAll('.equiprow').length,overflow:panel.scrollWidth-panel.clientWidth};
  })()`);
  assert.deepEqual(data,{rows:5,overflow:0});
  await play.wait(300);
  await play.shot(name);
 }
 if(live){
  await review('flight');
  await play.clickSelector('[data-action="veilreturn:serpent1"]');
  await play.waitFor("p.mission.expeditionState.veilFleet.returning?.serpent1==='rook'");
  await review('order');
  assert.equal(await read("!!ui.querySelector('[data-action=\"veilreturn:serpent1\"]')"),false);
  const saved=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  assert.equal(saved.mission.expeditionState.veilFleet.returning.serpent1,'rook');
  assert.ok(!saved.mission.expeditionState.veilFleet.helm?.role);
  await play.loadSave(saved);
  await play.waitFor("mode==='flight'&&!!expeditionShip('serpent1')");
  assert.ok(await read("!flight.auto"));
  const distance="dist(expeditionShip('serpent1').pos,laneRoutePort('hole:Chugoku').pos)";
  const start=await read(distance);
  await play.waitFor(distance+'<'+(start-300));
 }else{
  await review('last-signal');
  assert.equal(await read("!!ui.querySelector('[data-action^=\"veilreturn:\"]')"),false);
 }
 play.assertNoErrors();
}
