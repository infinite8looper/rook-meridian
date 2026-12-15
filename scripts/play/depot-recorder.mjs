// Load an earned fight-4--3.json and stay in formation, or start at
// recorder.json from the first run. Never synthesize a loss or a tape.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
export default async function depotRecorder(play){
 const read=play.evaluate,press=paperControl(play),cover=process.env.RESERVE||'lead';
 await play.loadSave(process.env.AMBER_PILOT);
 if(await read("mode==='flight'")){
  assert.ok(await read("p.mission.passage.phase==='fight'&&flight.autoMode==='formation'"));
  const signal="p.mission.passage.critical";
  await play.waitFor("mode==='dead'||"+signal,155000);
  if(await read("mode==='flight'")){
   const at=await read('p.mission.passage.age');
   await play.waitFor("mode==='dead'||radio?.line===barreraRadio.critical[1]",20000);
   if(await read("mode==='flight'")){
    const heard=await read("p.mission.passage.age");
    play.note('Alder critical at '+at.toFixed(2)+' s, call at '+heard.toFixed(2)+' s');
    await play.wait(270);await play.shot('distress');
   }
  }
  await play.waitFor("mode==='dead'",155000);
 }
 await play.waitFor("mode==='dead'&&!!document.querySelector('#depotTimebar')");
 await play.shot('loss');
 const loss=await read('p.mission.passage.depotLoss');
 const saved=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
 assert.deepEqual(saved.mission.passage.depotLoss,loss);
 await writeFile(play.output+'/recorder.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}));
 const {frames,role}=loss;
 assert.ok(frames.length>2&&frames.length<=61);
 assert.equal(frames.at(-1)[role],0);
 play.note(JSON.stringify({role,first:frames[0],last:frames.at(-1)}));
 const count=f=>f.leadRuns+f.wingRuns;
 const peak=frames.reduce((best,f)=>count(f)>count(best)?f:best);
 if(count(peak)){
  await press('depotpeak');
  assert.equal(await read("Number(document.querySelector('#depotTimebar').value)"),frames.indexOf(peak));
  await play.shot('peak');
 }
 await play.clickSelector('#depotTimebar');
 await play.tap('ArrowLeft');
 const at=await read("Number(document.querySelector('#depotTimebar').value)");
 assert.ok(at>0&&at<frames.length-1);
 assert.ok(await read("document.querySelector('#depotReadings').textContent.includes('Alder "+frames[at].lead+"%')"));
 await play.shot('review');
 if(!process.env.IN_PLACE){
  await play.loadSave(saved);
  await play.waitFor("mode==='dead'&&!!document.querySelector('#depotTimebar')");
  await play.shot('reloaded');
 }
 await press(cover==='split'?'respawn':'depotretry:'+cover);
 await play.waitFor("mode==='flight'&&p.mission.passage.age>1");
 assert.equal(await read("p.mission.passage.cover||'split'"),cover);
 assert.ok(await read("!p.mission.passage.depotLoss&&flight.autoMode==='formation'&&getE(flight.auto)===passageShip('lead')"));
 assert.ok(await read("p.hull===p.mission.passage.restartStores.hull&&p.missiles===p.mission.passage.restartStores.missiles"));
 await play.shot('second-run');
 if(process.env.BRIDGE){
  const role=process.env.BRIDGE;
  await play.waitFor("!!document.querySelector('.deck-bridges button')?.offsetWidth",16000);
  const buttons=await read("Array.from(document.querySelectorAll('.deck-bridges button'),b=>[b.textContent,b.offsetWidth>=b.scrollWidth])");
  play.note(JSON.stringify(buttons));
  assert.ok(buttons.length===2&&buttons.every(([,fits])=>fits));
  assert.deepEqual(buttons.map(([text])=>text.startsWith('◆')),['lead','wing'].map(role=>role===cover));
  await press('flightcmd:bridge/'+role);
  assert.equal(await read('target()?.passageRole'),role);
  await play.shot('bridge');
  if(role!==cover)await press('flightcmd:cover','.flight-console');
  assert.equal(await read('p.mission.passage.cover'),role);
  await press('flightcmd:report','.flight-console');
  assert.ok(await read("target()?.passageFoe&&passageOpponent(target())===passageShip('"+role+"')&&flight.auto===passageShip('lead').id&&!flight.consolePage"));
  await play.shot('attacker');
 }
 play.assertNoErrors();
}
