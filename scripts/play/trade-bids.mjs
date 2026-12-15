// A staged Free Flight pilot has surveyed Hoshin and Heartwater. From the
// counter onwards, fly both legs through the live controls, including on touch.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';
import {game} from './seed-chapter.mjs';

function start(){
 const {run}=game();
 return JSON.parse(run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');arrive('Honshu');arrive('New Tokyo');
  p.port='Shinagawa Station';p.credits=12000;p.visited=[p.system,'Honshu'];
  spawnLocal();stationPage('market');save();localStorage.getItem(slotKey('free'))`));
}

export default async function review(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT||start());
 await play.waitFor("mode==='station'&&p.port==='Shinagawa Station'");
 const pick='pickware:'+await read("U.goods.findIndex(g=>g.name==='Optical Chips')");
 await press('dock:market');await press(pick);
 for(let i=1;i<6;i++)await press('lot:1');
 await press('tradebid:compare');
 await play.waitFor("page==='tradeBids'");
 assert.ok(await read("document.querySelector('.trade-bids li').innerText.includes('+192 cr')"));
 await play.shot('compare');
 await press('tradebid:near');
 assert.ok(await read("document.querySelector('.trade-bids li').innerText.includes('km')"));
 await press('tradebid:pin'+encodeURIComponent(JSON.stringify(['Honshu','Honshu'])));
 assert.ok(await read('counter.qty===6&&p.tradeLead?.price===112'));
 await press('transact');
 assert.equal(await read('p.credits'),11520);
 await press('launch');
 await play.waitFor("mode==='flight'",30000);
 for(const gate of [true,false]){
  if(!await read('!!flight.consolePage'))await press('console:Helm');
  await press('console:Ship');await press('flightcmd:log');await press('tradebid:locate');
  await play.waitFor("page==='map'");
  assert.equal(await read(gate?'getE(chart.selected).destination':'getE(chart.selected).name'),'Honshu');
  await play.shot(gate?'depart':'arrive');
  await press('lanedock:'+await read('chart.selected'));
  await play.waitFor(gate?"p.system==='Honshu'&&mode==='flight'&&!transit||mode==='dead'":"mode==='station'||mode==='dead'",420000);
  assert.notEqual(await read('mode'),'dead');
 }
 assert.equal(await read('p.port'),'Honshu');
 await press('dock:market');await press('stock:hold');await press(pick);
 await press('lot:max');await press('transact');
 assert.ok(await read('p.credits===12192&&p.tradeLead.receipts===672&&p.tradeLead.sold===6'));
 await play.shot('delivered');
}
