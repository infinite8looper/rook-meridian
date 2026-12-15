// Use home-safe.json after following the bicycle lead in chapter five.
// No teleports or automatic course edits. Each leg starts in the pilot log.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
async function bells(play,press){
 const read=play.evaluate;
 await press('bicycle:inspect');
 await play.waitFor("page==='notebook'&&counter.view?.key===cycleStudy");
 await play.wait(300);
 await play.shot('bells');
 const passed=await read(`(()=>{
  const {mesh}=counter.view;
  let x0=1,x1=0,y0=1,y1=0;
  for(let i=0;i<mesh.p.length;i+=3){
   const {x,y}=modelRenderer.project(mesh.p.slice(i,i+3));
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  return [x0,x1,y0,y1];
 })()`);
 play.note('Bell bounds '+JSON.stringify(passed));
 const [l,r,t,b]=passed;
 assert.ok(l>0&&r<1&&t>0&&b<1&&r-l>.45);
 assert.ok(await read(`(()=>{
  const [left,right]=Landmarks.bicycleBells().pivots.map(v=>modelRenderer.project(v));
  return left.x<right.x&&Array.from(ui.querySelectorAll('.cycle-keys button')).every(b=>{
   const r=b.getBoundingClientRect();
   return r.height>=44&&[r.top+1,r.bottom-1].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,y)));
  });
 })()`),'Notebook controls are visible and brass is on the left');
 if(await read('prefs.voice')){
  await press('bicycle:lesson');
  if(process.env.ROOK_PHONE){
   const clock='AudioDeck.recordedTime(counter.view.demo.key)';
   await play.waitFor(clock+'>1');
   await play.phoneScreen(play.height,play.width);
   await play.waitFor('turningPhone');
   await play.wait(100);
   const paused=await read(clock);
   await play.wait(700);
   assert.ok(paused>0&&Math.abs(await read(clock)-paused)<.025);
   await play.phoneScreen(play.width,play.height,true);
   await play.waitFor('!turningPhone');
  }
  await play.waitFor("counter.view.demo.next===1",8000);
  assert.ok(await read("!Number.isFinite(counter.view.strikes[1])"));
  await play.waitFor("Number.isFinite(counter.view.strikes[1])",4500);
  assert.equal(await read('counter.view.strikes[1]-counter.view.strikes[0]'),54);
  await play.wait(950);
 }
 const previous=await read("counter.view.strikes[1]");
 await press('bicycle:left');
 assert.ok(await read('counter.view.strikes[0]>counter.view.strikes[1]'));
 assert.equal(await read('counter.view.strikes[1]'),previous);
 await play.wait(350);
 await press('bicycle:both');
 assert.equal(await read('counter.view.strikes[1]-counter.view.strikes[0]'),54);
 await play.shot('together');
}
export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 const stop=async name=>{
  const file=await play.shot(name),pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(file.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 await play.loadSave(process.env.AMBER_PILOT);
 if(process.env.BELLS_ONLY){
  await press('log');
  await bells(play,press);play.assertNoErrors();return;
 }
 assert.ok(await read("p.bicycle?.started&&!p.bicycle.ending&&!p.mission&&p.chapter>4"));
 const sent=await read('!!p.bicycle.sent');
 if(await read("p.port&&p.port!=='Cambridge'"))await press('launch');
 for(let i=0;i<10&&!await read("p.port==='Cambridge'");i++){
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",50000);
  const [system,id,destination]=await read('[p.system,bicycleDestination()?.id,bicycleDestination()?.destination]');
  assert.ok(id,'Missing chart action in '+system);
  if(!await read('!!flight.consolePage'))await press('console:Helm');
  await press('console:Ship');await press('flightcmd:log');
  await play.waitFor("page==='log'");
  await read('ui.querySelector(".bicycle-log").scrollIntoView({block:"center",behavior:"instant"});true');
  await play.shot('note-'+i);
  await press('bicycle:locate');await play.waitFor("page==='map'");
  assert.equal(await read('chart.selected'),id);
  await play.shot('chart-'+i);await press('lanedock:'+id);
  for(let j=0;j<150;j++){
   const state=await read('[mode,p.system,p.port,Math.round(p.hull),flight.auto,flight.autoMode,Math.round(simTime),transit?.age,flight.sequence?.t,flight.localCourse?.nextLane,Math.round(V.len(flight.vel))]');
   if(j%5===0)play.note(system+' '+JSON.stringify(state));
   if(state[0]==='station'||state[1]!==system){
    if(destination)assert.equal(state[1],destination);
    else assert.equal(state[2],'Cambridge');
    break;
   }
   assert.ok(['approach','flight'].includes(state[0]));
   assert.ok(j<149,'Did not reach '+(destination||'university'));
   await play.wait(3000);
  }
 }
 assert.equal(await read('p.port'),'Cambridge');
 await stop('arrivals');
 await press('dock:bar');await press('talkresident:denby');
 await press('bicycle:return');
 assert.equal(await read('p.bicycle.ending'),sent?'home':'missed');
 await stop('answer');
 await press('pause');await press('home');await press('campaigns');await press('slot:classic');
 await play.waitFor("residentVisit()?.selected==='denby'");
 assert.ok(await read("ui.querySelector('.bicycle-case').textContent.includes(cycleTutor[p.bicycle.ending])"));
 assert.ok(await read("!p.mission&&pilotAddresses().people.some(e=>e.person.id==='denby'&&e.note.includes(bicycleNote()))"));
 await press('log');
 await read('ui.querySelector(".bicycle-log details").scrollIntoView({block:"center",behavior:"instant"});true');
 await play.clickSelector('.bicycle-log summary');
 await play.wait(200);
 assert.ok(await read("ui.querySelector('.bicycle-log').textContent.includes(cycleTutor[p.bicycle.ending])&&!bicycleDestination()"));
 if(await read('prefs.voice')){
  await press('bicycle:listen');await play.wait(460);
  assert.ok(await read("AudioDeck.isSpeaking()"));await press('bicycle:stop');
 }
 await stop('record');
 await bells(play,press);
 play.assertNoErrors();
}
