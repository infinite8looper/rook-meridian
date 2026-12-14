// Start from a real depot loss. TAP=1 uses touch throughout the retry.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function review(play){
 const read=play.evaluate,press=paperControl(play),panel='.flight-console';
 await play.loadSave(process.env.AMBER_PILOT);
 await press('depotretry:lead');
 await play.wait(800);
 await press('console:Helm');
 await press('console:Combat');
 await play.waitFor('p.mission.passage.age>7.4',15000);
 await press('flightcmd:KeyN',panel);
 const mark=await read('target()?.id');
 assert.ok(await read('target()?.passageFoe'));
 await press('flightcmd:track',panel);
 assert.equal(await read("flight.autoMode==='track'&&flight.auto"),mark);
 const button=`document.querySelector('.flight-console [data-action="flightcmd:track"]')`;
 assert.equal(await read(button+'.textContent'),'Release');
 const [x,y]=await read(`(()=>{
  const b=document.querySelector('.flight-console [data-action="flighthold:KeyJ"]');
  const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  return b.contains(document.elementFromPoint(x,y))?[x,y]:[];
 })()`);
 assert.ok(x&&y,'Fire bank must be reachable');
 if(process.env.TAP)await play.touchDown(x,y);
 else{await play.mouseMove(x,y);await play.mouseDown()}
 try{
  await play.waitFor("consoleHeld('KeyJ')&&flight.bankPulse>0",12000);
  const pulse=await read('flight.bankPulse');
  await play.shot('tracking');
  await play.waitFor("flight.bankPulse>"+pulse+"&&p.mission.passage.age>16",18000);
  assert.equal(await read("flight.autoMode==='track'&&flight.auto"),mark);
  assert.match(await read("ui.querySelector('.track-scope').textContent"),/Tracking|Aft|Turning/);
  await play.shot('close-pass');
 }finally{
  if(process.env.TAP)await play.touchUp();else await play.mouseUp();
 }
 assert.ok(await read("!consoleHeld('KeyJ')"));
 await press('flightcmd:track',panel);
 assert.equal(await read("currentManeuver()"),'manual');
 assert.equal(await read(button+'.textContent'),'Track');
 await play.shot('released');
 play.assertNoErrors();
}
