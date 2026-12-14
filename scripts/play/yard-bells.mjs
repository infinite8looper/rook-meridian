// Start with a landed pilot at Silver Harbor. Exercise the physical flight
// and bar controls. Save the return separately for the other ending.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function yardBells(play){
 const read=play.evaluate,ending=process.env.BELL_END||'home';
 const press=paperControl(play);
 const keep=async label=>{
  const pilot=await read('(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))})()');
  await writeFile(join(play.output,label+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  await play.shot(label);
 };
 const approach=async dock=>{
  await play.tap('KeyN');
  const mark=await read('[target()?.name, target()?.id, yardBellTarget()?.id]');
  play.note(JSON.stringify(mark));assert.ok(mark[1]);assert.equal(mark[1],mark[2]);
  await play.tap(dock?'F3':'F2');
  for(let j=0;j<36;j++){
   const info=await read('[mode,flight.auto,Math.round(dist(flight.pos,getE('+mark[1]+').pos)),flight.pos.map(Math.round),Math.round(p.hull)]');
   if(j%3===0)play.note(JSON.stringify(info));
   if(dock?info[0]!=='flight':info[2]<=370)break;
   await play.wait(1300);
  }
  if(dock)await play.waitFor("mode==='station'&&p.port===laundryYard",20000);
  else await play.waitFor('dist(target().pos,flight.pos)<=380',2000);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 if(!await read('!!p.yardBells')){
  if(process.env.BELL_REPAIR&&await read('!projectorOnline()')){
   await press('service');await press('supply:repair');
   assert.ok(await read('projectorOnline()'));
  }
  await press('dock:bar');await play.shot('crew');await press('talkresident:arlen');
  await play.shot('offer');await press('yardbell:start');
  await play.waitFor("yardBellStage()==='out'");
  await keep('list');await press('launch');await play.waitFor("mode==='flight'",50000);
  for(let i=0;i<3;i++){
   await approach(false);
   await play.shot('approach-'+i);await play.tap('KeyO');
   await play.wait(1740);await play.shot('pickup-'+i);
   await play.waitFor('p.yardBells.samples['+i+']');await play.wait(450);
   await play.shot('recorded-'+i);
  }
  await approach(true);await play.wait(850);
  await keep('returned');
 }
 await press('dock:bar');await press('talkresident:arlen');await play.shot('clock');
 assert.equal(await read('yardBellStage()'),'ready');
 const order=await read('p.yardBells.order');
 for(const i of [0,1,2])await press('yardbell:pin'+i);
 await press('yardbell:test');assert.equal(await read('yardBellStage()'),'wrong');
 await play.shot('miss');for(let i=0;i<3;i++)await press('yardbell:lift');
 for(const i of order)await press('yardbell:pin'+i);
 await press('yardbell:test');await play.waitFor("yardBellStage()==='right'");
 await play.shot('choice');await press('yardbell:'+ending);
 assert.equal(await read('p.yardBells.ending'),ending);
 await press('yardbell:play');await play.wait(1600);await keep(ending);
 await play.loadSave(join(play.output,ending+'.json'));
 await press('dock:bar');
 if(!await read("residentVisit()?.selected==='arlen'"))await press('talkresident:arlen');
 assert.equal(await read('yardBellStage()'),ending);
 await play.shot('again');
 if(process.env.BELL_BOOK){
  await press('log');await press('yardbell:copy');await play.shot('copy');
  await press('notebook');await press('bookgroup:installation');
  const at=await read('notebookRows.findIndex(([,e])=>yardBellRecord(e)?.slot===1)');
  assert.ok(at>=0);
  await press('bookentry:'+at);await press('yardbell:beam');await play.wait(450);
  await play.shot('notebook');await play.tap('Escape');
  if(await read("page==='log'"))await play.tap('Escape');
  await play.waitFor("mode==='station'");
 }
 if(process.env.BELL_RETURN){
  await press('launch');await play.waitFor("mode==='flight'",60000);
  const id=await read('laneRoutePort(laundryYard).id');
  await play.tap('KeyM');await play.waitFor("page==='map'");
  await press('navlevel:local');
  if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
  await press('navcontact:'+id);await press('lanedock:'+id);
  await play.waitFor("mode==='station'&&p.port===laundryYard",60000);
  await press('dock:bar');await press('talkresident:arlen');
  assert.ok(await read('!yardBellJustSet()&&yardBellSpeech(yardBellRoom.people[0]).includes(yardBellLines[p.yardBells.ending])'));
  await keep('answer');
 }
 play.assertNoErrors();
}
