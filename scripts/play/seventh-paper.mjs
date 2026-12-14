// Continue from a plate receipt, any university stop, or the hospital deck.
// Use separate pilot copies to review the two decisions.
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';
export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const choice=process.env.PAPER_ROUTE||'air',home='Cambridge',hospital='Battleship Broadland';
 assert.ok(['air','bag'].includes(choice));
 await play.loadSave(process.env.AMBER_PILOT);
 const checkpoint=async label=>{
  const file=await play.shot(label);
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const go=async(to,key,label)=>{
  if(process.env.PAPER_STOPS){
   // Revisit the stops from a completed flight for touch layout checks.
   // Only a run without PAPER_STOPS tests the actual journey.
   await play.loadSave(process.env.PAPER_STOPS+'/'+label+'.json');
   assert.equal(await read("p.port"),to);return;
  }
  if(await read("mode==='station'"))await press('launch');
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
  const id=await read('world.find(e=>e.name==='+JSON.stringify(to)+')?.id');assert.ok(id);
  if(!await read('!!flight.consolePage'))await press('console:Helm');
  await press('console:Ship');await press('flightcmd:log');
  await press(key+':locate');await play.waitFor("page==='map'");
  assert.equal(await read('chart.selected'),id);await play.shot(label+'-course');
  await press('lanedock:'+id);
  for(let i=0;i<140;i++){
   const state=await read('[mode,p.port,Math.round(p.hull),flight.auto,flight.autoMode,Math.round(simTime)]');
   if(i%4===0)play.note(label+' '+JSON.stringify(state));
   if(state[0]==='station'){
    assert.equal(state[1],to);await checkpoint(label);return;
   }
   assert.ok(['approach','flight'].includes(state[0]));
   await play.wait(3000);
  }
  assert.fail('No arrival at '+to);
 };
 const ask=key=>press('paper:'+key);
 const ruth=async()=>{
  if(!await read("lastPortTab==='bar'"))await press('dock:bar');
  if(!await read("residentVisit()?.selected==='denby'"))await press('talkresident:denby');
 };
 const panel=async()=>{
  await read("ui.querySelector('.paper-case').scrollIntoView({block:'center',behavior:'instant'});true");
  await play.wait(140);
  if(process.env.TAP&&process.env.PAPER_STOPS){
   const clipped=await read(`[...ui.querySelectorAll('.paper-case button')].filter(b=>{
    const r=b.getBoundingClientRect(),x=r.x+r.width/2;
    return r.height<44||r.width<44||[r.top+2,r.bottom-2].some(y=>!b.contains(document.elementFromPoint(x,y)));
   }).map(b=>b.dataset.action)`);
   assert.deepEqual(clipped,[],'Clipped phone buttons '+clipped);
  }
 };
 if(!await read('!!paperClass()?.paper?.route')){
  if(await read("p.port!=='Cambridge'"))await go(home,'classplate','university');
  await ruth();await play.waitFor("!!paperClass()");
  if(!await read('!!paperClass().paper'))await ask('start');
  await panel();await checkpoint('question');
  for(const group of ['watch','freight','ward']){
   if(await read("paperClass().paper.heard.some(id=>paperWitnesses[id][0]==='"+group+"')"))continue;
   const id=await read("quietOccupants().find(e=>paperWitnesses[e.id]?.[0]==='"+group+"'&&quietCanTalk(scholarRoom.byId.get(e.id)))?.id");
   assert.ok(id,group);
   await press('talkresident:'+id,'.paper-case');
   await ask('ask-'+id);await panel();await checkpoint(group);
   await press('talkresident:denby','.paper-case');
  }
  await panel();await checkpoint('choice');
  await ask(choice);await checkpoint('booked');
 }
 assert.equal(await read('paperClass().paper.route'),choice);
 if(!await read('paperClass().paper.delivered')){
  if(await read('p.port!=='+JSON.stringify(hospital)))await go(hospital,'paper','deck');
  await panel();await play.shot('duty');
  // Read the visible timetable, independently of the game solution.
  const grid=await read("[...ui.querySelectorAll('.paper-case tbody tr')].map(row=>[...row.querySelectorAll('td')].map(c=>c.innerText==='Free'))");
  const counts=grid[0].map((_,i)=>grid.filter(row=>row[i]).length);
  assert.equal(counts.filter(n=>n===3).length,1);
  if(choice==='air'){
   await ask('time'+counts.indexOf(1));assert.ok(await read('paperClass().paper.retry'));
   await play.shot('retry');await ask('time'+counts.indexOf(3));
  }else{
   const route=grid.map((row,j)=>[row.findIndex((b,i)=>b&&counts[i]===1),j]).sort(([a],[b])=>a-b);
   if(!await read('paperClass().paper.stamps.length')){
    await ask('bag'+route[2][1]);assert.ok(await read('paperClass().paper.retry'));
    await play.shot('retry');await ask('bag'+route[0][1]);await checkpoint('stamp');
    await play.loadSave(play.output+'/stamp.json');
    assert.deepEqual(await read('paperClass().paper.stamps'),[route[0][1]]);
   }
   for(const [,j] of route.slice(await read('paperClass().paper.stamps.length')))await ask('bag'+j);
  }
  assert.ok(await read('paperClass().paper.delivered'));
  assert.match(await read("ui.querySelector('.paper-case h2').innerText"),choice==='air'?/Radio booked/:/Bag sealed/);
  await checkpoint('posted');
 }
 if(await read("p.port!=='Cambridge'"))await go(home,'paper','back');
 await ruth();await ask('finish');await panel();await checkpoint('ending');
 assert.equal(await read('paperClass().paper.finish'),choice==='air'?'live':'chain');
 await play.loadSave(play.output+'/ending.json');await ruth();await ask('repeat-denby');await panel();
 await play.shot('replay');play.assertNoErrors();
}
