// Exercise the combat console on the starter hull, then deploy nanobots from the keyboard.
import assert from 'node:assert/strict';
export const name='emergency-repairs';
export default async function(play){
 await play.freeFlight();
 await play.stage(()=>{
  p.hull=1;p.shield=0;p.shieldCharge=0;p.shieldRecovery=12;p.bats=3;p.bots=3;
 });
 await play.clickSelector('[data-action="console:Helm"]');
 await play.waitFor("flight.consolePage==='Helm' && flight.consoleLean>.995");
 await play.clickSelector('[data-action="console:Combat"]');
 const battery='[data-action="flightcmd:KeyF"]';
 await play.waitFor("document.querySelector('[data-action=\"flightcmd:KeyF\"]')?.dataset.discharge==='2'");
 await play.shot('damaged');
 await play.clickSelector(battery);
 await play.waitFor('p.shield===maxShield() && p.bats===1');
 await play.waitFor("document.querySelector('[data-action=\"flightcmd:KeyF\"]').disabled");
 await play.tap('KeyG');await play.waitFor('p.hull===maxHull() && p.bots===1');
 await play.tap('KeyG');assert.equal(await play.evaluate('p.bots'),1);
 await play.shot('restored');play.note('Shield and hull refilled using two units each. The second hull repair left the reserve intact.');
 play.assertNoErrors();
}
