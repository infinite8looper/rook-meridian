// Use --forge-yard's pod-Palm.json from a run where Palm is within reach
// and another pod is out of range (Ink217). Find a recorded tow separately.
import {readFile,readdir} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import assert from 'node:assert/strict';

export default async function pressRescue(play){
 const file=process.env.AMBER_PILOT;
 const save=JSON.parse(await readFile(file,'utf8'));
 const records=await readdir(dirname(file));
 let earlier,towed;
 for(const name of records.filter(n=>/^(tow|pod)-.*\.json$/.test(n)).sort().reverse()){
  earlier=JSON.parse(await readFile(join(dirname(file),name),'utf8'));
  towed=earlier.pilot.mission.yardPatients?.find(w=>w.pull&&w.state==='adrift');
  if(towed)break;
 }
 assert.ok(towed,'The flight needs a checkpoint with an active tractor beam');
 const patient=save.pilot.mission.yardPatients.find(w=>w.name==='Palm');
 assert.ok(patient.state==='adrift');
 const read=play.evaluate;
 const safe="p.mission.yardPatients.some(w=>w.name==='Palm'&&w.state==='aboard')";
 const open=async()=>{
  await play.tap('Escape');
  await play.waitFor("page==='pause'");
  await play.clickSelector('[data-action="log"]');
  await play.waitFor("page==='log'&&!!ui.querySelector('.veil-pilot')");
  const data=await read(`(()=>{
   const list=ui.querySelector('.veil-pilot').parentElement;
   list.scrollIntoView({block:'center'});
   return {rows:list.querySelectorAll('.veil-pilot').length,text:list.innerText,overflow:list.scrollWidth-list.clientWidth};
  })()`);
  play.note(JSON.stringify(data));
  assert.equal(data.rows,5);
  assert.equal(data.overflow,0);
  assert.match(data.text,/All five checked in/);
  await play.wait(200);
 };
 await play.loadSave(earlier);
 await play.waitFor("p.mission.yardPatients.some(w=>w.name==="+JSON.stringify(towed.name)+"&&w.state==='aboard')");
 await play.shot('resumed');
 await play.loadSave(save);
 await open();await play.shot('watch');
 const lock='.veil-pilot [data-action^="lock:"]';
 const id=await read(`Number(ui.querySelector('${lock}').dataset.action.slice(5))`);
 await play.clickSelector(lock);
 assert.ok(await read("mode==='flight'&&target()?.yardTow&&target().id==="+id));
 const selected=await read("target().yardPatient");
 await play.shot('target');
 await play.tap('F2');await play.waitFor("getE(flight.auto)?.yardTow");
 await play.tap('F1');await play.waitFor("page==='pause'");
 await play.clickSelector('[data-action="home"]');
 await play.clickSelector('[data-action="campaigns"]');
 await play.clickSelector('[data-action="slot:classic"]');
 await play.waitFor("mode==='flight'");
 assert.deepEqual(await read('[target()?.yardPatient,getE(flight.auto)?.yardPatient,flight.autoMode]'),[selected,selected,'goto']);
 await play.shot('course');
 delete patient.pull;
 await play.loadSave(save);
 await open();await play.shot('recover');
 const button='.veil-pilot [data-action^="presstow:"]';
 await read(`ui.querySelector('${button}').scrollIntoView({block:'center'})`);
 await play.clickSelector(button);
 await play.waitFor("mode==='flight'&&world.some(e=>e.yardPatient==='Palm'&&e.tractor)");
 await play.shot('tow');
 await play.waitFor(safe);
 await play.shot('safe');play.assertNoErrors();
}
