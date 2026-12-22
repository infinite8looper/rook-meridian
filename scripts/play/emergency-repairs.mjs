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
 // Check the real grid including its generated counter lines. The keys
 // previously crossed into adjacent controls even with an empty hold.
 const failures=await play.stage(()=>{
  const keys=['ship','bots','bats','missiles','mines','cm'],initial=keys.map(k=>p[k]);
  const rack=Math.max(...U.ships.map(ship=>ship.repairCapacity)),errors=[];
  const grid=document.querySelector('.flight-console .console-grid');
  try{
   for(const stock of [0,1,rack]){
    // The largest rack also gives the wounded hull a two-digit discharge.
    if(stock===rack)p.ship=U.ships.findIndex(ship=>ship.repairCapacity===rack);
    p.bots=p.bats=stock;p.missiles=p.mines=p.cm=Math.min(stock,roundLimit);
    updateFlightConsole();
    const counters=grid.querySelectorAll('button[data-stock]');
    if(counters.length!==5)errors.push('Missing ammunition or repair key');
    for(const el of [grid,...grid.children]){
     const name=el===grid?'Combat':el.textContent;
     if(el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight)
      errors.push(name+' overflows at '+stock);
    }
    for(const el of counters){
     const {stock:n,discharge}=el.dataset,line=discharge==null?'×'+n:discharge+' of '+n;
     const style=getComputedStyle(el,'::after');
     if(style.display!=='block'||!style.content.includes(line))errors.push(el.textContent+' missing '+line);
    }
   }
  }finally{keys.forEach((k,i)=>{p[k]=initial[i]});updateFlightConsole()}
  return errors;
 });
 assert.deepEqual(failures,[]);
 await play.shot('damaged');
 await play.clickSelector(battery);
 await play.waitFor('p.shield===maxShield() && p.bats===1');
 await play.waitFor("document.querySelector('[data-action=\"flightcmd:KeyF\"]').disabled");
 await play.tap('KeyG');await play.waitFor('p.hull===maxHull() && p.bots===1');
 await play.tap('KeyG');assert.equal(await play.evaluate('p.bots'),1);
 await play.shot('restored');play.note('Shield and hull refilled using two units each. The second hull repair left the reserve intact.');
 play.assertNoErrors();
}
