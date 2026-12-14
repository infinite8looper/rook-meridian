// Run on the filed Greyhaven post or on the new letter after a later landing.
// The follow-on export is the exact pilot the game wrote to its own slot.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export default async function review(play){
 const read=play.evaluate;
 const press=async action=>{
  const css='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(css)+')?.offsetWidth',4000);
  await play.clickSelector(css);
  await play.wait(270);
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const snapshot=()=>read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
 if(await read("!!p.lastCar?.reply")){
  await play.shot('letter');
  await press('lastcar:answer');
  const file=(await snapshot()).lastCar;
  assert.ok(file.read&&file.answered);
  await play.shot('reply');
  await press('back');await press('dock:news');
  await press('readnews:fourth-lift');
  const article=await read("document.querySelector('.port-news article').innerText");
  assert.match(article,file.sent==='family'?/father and daughter/:/withdraw that account/);
  await play.shot('register-news');
  await press('clipnews:fourth-lift');
  assert.equal((await snapshot()).newsClips.filter(id=>id==='fourth-lift').length,1);
  play.assertNoErrors();return;
 }
 if(await read("!!p.lastCar?.sent")){
  // Take a copy of the Cobalt pilot to Greyhaven. Route and dock via
  // the chart, letting the game generate the reply on actual clearance.
  assert.ok(await read("!p.mission&&p.port===pumpPort"));
  await press('launch');
  await play.waitFor("mode==='flight'",18000);
  await play.wait(1000);await play.tap('KeyM');await play.waitFor("page==='map'");
  if(!await read("!!document.querySelector('[data-action=\"navfilter:ports\"]')"))await press('navlevel:local');
  await press('navfilter:ports');
  if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
  const home=await read("world.find(e=>e.name==='Leeds'&&e.kind==='planet').id");
  await press('navcontact:'+home);await press('lanedock:'+home);
  await play.waitFor("mode==='flight'&&!!(flight.localCourse||flight.auto)",5000);
  await play.shot('course');
  await play.waitFor("mode==='station'&&p.port==='Leeds'",150000);
  const saved=await snapshot();
  assert.ok(saved.lastCar.reply&&!saved.lastCar.read);
  await writeFile(join(play.output,'received.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot:saved}));
  await play.shot('letter');await press('lastcar:file');
  assert.ok((await snapshot()).lastCar.read);
  play.assertNoErrors();return;
 }
 const ticket=await read("carriesKezTicket()");
 const recipient=process.env.FAMILY?'family':'crew';
 await press('lastcar:open');
 await play.waitFor("page==='notebook'&&!!document.querySelector('#last-car')");
 await play.shot('account');
 if(ticket){
  if(!await read("p.havenStone.readStamp"))assert.ok(await read("document.querySelector('[data-action=\"lastcar:1\"]').disabled"));
  await press('ticket:turn');
  await play.waitFor("!counter.view.turn&&p.havenStone.readStamp");
  await play.shot('transfer');
 }
 await press('lastcar:0');
 assert.ok((await snapshot()).lastCar.rejected.includes(0));
 await play.shot('waybills');
 await press('lastcar:1');
 assert.ok((await snapshot()).lastCar.matched);
 await play.shot('thumbprint');
 await press('lastcar:turn');await play.waitFor('!counter.view.turn');
 await play.shot('register');
 await press('lastcar:'+recipient);
 const pilot=await snapshot();
 assert.equal(pilot.lastCar.sent,recipient);
 await play.shot('sent');
 await writeFile(join(play.output,'sent.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 await press('back');
 assert.ok(await read("mode==='station'&&!document.querySelector('[data-action=\"lastcar:open\"]')"));
 play.assertNoErrors();
}
