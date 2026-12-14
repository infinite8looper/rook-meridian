// Sail from Hearth after filing the bearing. Let the next real clearance
// deliver the search return. Reload the ship's own save to check the record.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {paperControl} from './kez-ticket.mjs';

export default async function linnetPost(play){
 const press=paperControl(play),read=play.evaluate;
 await play.loadSave(process.env.AMBER_PILOT);
 assert.ok(await read("nightListHome()&&p.downriverDesk.dispatch&&!p.downriverDesk.answer&&!p.mission"));
 await press('launch');
 await play.waitFor("mode==='flight'&&!flight.sequence",22000);
 await play.wait(800);await play.tap('KeyM');await play.waitFor("page==='map'");
 if(!await read("!!document.querySelector('[data-action=\"navfilter:ports\"]')"))await press('navlevel:local');
 await press('navfilter:ports');
 if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
 const ports=await read(`world.filter(e=>['station','planet'].includes(e.kind)&&e.name!=='Manhattan'&&chartContactVisible(e)&&dockingAllowed(e))
  .map(e=>[e.id,e.name,Math.round(dist(e.pos,flight.pos))]).sort((a,b)=>a[2]-b[2])`);
 play.note(JSON.stringify(ports));
 assert.ok(ports.length);
 const [id,name]=ports[0];
 await press('navcontact:'+id);await play.shot('course');await press('localcourse:'+id);
 await play.waitFor("mode==='flight'&&!transit&&!flight.auto&&target()?.id==="+id,230000,400);
 await play.tap('F3');
 await play.waitFor("mode==='station'&&p.port==="+JSON.stringify(name),240000,400);
 await play.shot('landed');
 const pilot=await read("JSON.parse(localStorage.getItem(slotKey(p.slot)))");
 assert.equal(pilot.downriverDesk.answer,name);
 await writeFile(join(play.output,'received.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 await play.loadSave(pilot);
 await press('log');await play.clickSelector('#night-list summary');
 const reply=await read("document.querySelector('#night-list p:last-child').scrollIntoView({block:'end',behavior:'instant'});document.querySelector('#night-list').innerText");
 assert.match(reply,/Silver Harbor clinic/);assert.match(reply,/bakehouse key/);assert.match(reply,/bubbles/);
 await play.shot('reply');
 if(pilot.downriverDesk.ropeRoom?.sent){
  const room=pilot.downriverDesk.ropeRoom;
  assert.equal(room.reply,name);
  assert.match(reply,room.sent==='captain'?/whole class/:/one hand in a pocket/);
  assert.match(reply,/Boat lost · Search open/);
  await press('ropereply');
  await play.waitFor("AudioDeck.recordedTime(VoiceBank.key(ropeRoomLines[p.downriverDesk.ropeRoom.sent],'Ellis Ward'))>.05",3500);
  await play.shot('rope-room');
 }
 play.assertNoErrors();
}
