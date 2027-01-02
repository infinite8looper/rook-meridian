// The number row and every key cue, with real key events in Chrome.
//   node scripts/play-driver.mjs --scenario scripts/play/key-cues.mjs --output <dir> --max-seconds 600
// First flies a free pilot: go to, dock, formation, view, hardpoints, pause, remap.
// Then opens every tenth saved order of the story (ROOK_KEY_STEP changes the stride)
// and fails if anything in the document or drawn on a canvas names a function key.
import {phases} from './task-phases.mjs';
import {functionKeys} from './function-key-text.mjs';

export const name='key-cues';
// Everything a player can read or hear read out: text, tooltips, labels, CSS keycaps and canvas type.
const sweep=`(()=>{
 const out=[],walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walk.nextNode())if(!walk.currentNode.parentElement?.closest('script,style'))out.push(walk.currentNode.textContent);
 for(const e of document.querySelectorAll('[title],[aria-label],[aria-keyshortcuts],[data-key],[placeholder]'))
  for(const a of ['title','aria-label','aria-keyshortcuts','data-key','placeholder'])if(e.hasAttribute(a))out.push(e.getAttribute(a));
 for(const t of window.__drawn.splice(0))out.push(t);
 return out.filter(t=>t.trim());
})()`;
export default async function keyCues(play){
 const fail=[],check=(ok,what)=>{play.note((ok?'ok ':'FAILED ')+what);if(!ok)fail.push(what)};
 const is=async(expr,what)=>{try{await play.waitFor(expr,4000);check(true,what)}catch{check(false,what+' · '+await play.evaluate("JSON.stringify({mode,page,auto:flight?.autoMode,view:flight?.view,standby:p?.weaponStandby,toast:document.querySelector('#toast')?.textContent})"))}};
 let texts=0;
 const read=async where=>{
  await play.wait(120);
  const rows=await play.evaluate(sweep);texts+=rows.length;
  for(const row of rows)for(const hit of functionKeys(row)){const line=where+' names '+hit;if(!fail.includes(line)){fail.push(line);play.note('FAILED '+line)}}
  return rows;
 };
 await play.evaluate(`window.__drawn=[];for(const kind of ['fillText','strokeText']){const draw=CanvasRenderingContext2D.prototype[kind];
  CanvasRenderingContext2D.prototype[kind]=function(text){if(window.__drawn.length<4000)window.__drawn.push(String(text));return draw.apply(this,arguments)}}`);
 await play.freeFlight();
 await play.evaluate("p.turretMounts=[U.guns.findIndex(g=>g.turret)];{const n=U.ships.findIndex(s=>s.mounts>=2&&s.turrets>=1);if(n>=0)p.ship=n;p.mounts=[0,0];p.hull=maxHull();p.shield=maxShield()}updateWeaponHUD()");
 await read('free flight');

 // Helm orders from the number row.
 await play.evaluate("manualFlight();focusId=world.find(e=>e.kind==='station'&&dockingAllowed(e)).id");
 await play.wait(300);await play.shot('port-selected');
 await play.tap('Digit1');await is("flight.autoMode==='goto'",'1 sets Go To');await play.shot('go-to');
 await play.tap('Escape');await is("!flight.auto&&mode==='flight'",'Esc returns to manual flight');
 await play.tap('Escape');await is("page==='pause'&&mode==='menu'",'Esc again pauses');await read('pause');await play.shot('pause');
 await play.tap('Escape');await is("mode==='flight'",'Esc resumes');
 await play.tap('F2');await is("flight.autoMode==='goto'",'F2 still sets Go To');await play.tap('Escape');
 await play.waitFor('!flight.auto');await play.wait(500);
 await play.tap('Enter');await is("flight.auto!=null||flight.berthQueued||flight.dockingWait!=null",'Enter carries out the order plate');
 await play.evaluate('flight.sequence=null');await play.tap('Escape');await play.wait(500);if(await play.evaluate("mode==='menu'"))await play.tap('Escape');
 await play.evaluate("focusId=world.find(e=>e.kind==='station'&&dockingAllowed(e)).id");
 await play.tap('Digit2');await is("flight.autoMode==='dock'||flight.berthQueued||flight.dockingWait!=null||!!flight.sequence",'2 asks for the berth');
 await play.evaluate("flight.sequence=null");await play.tap('Escape');await play.wait(200);
 if(await play.evaluate("mode==='menu'"))await play.tap('Escape');
 await play.evaluate(`manualFlight();{const e=world.find(e=>e.kind==='traffic'&&!isHostile(e)&&!e.dead);if(e){e.pos=V.add(flight.pos,[60,0,400]);focusId=e.id}}`);
 await play.tap('Digit3');await is("flight.autoMode==='formation'",'3 joins formation');await play.shot('formation');
 await play.tap('Digit4');await is("flight.view==='chase'",'4 changes to the chase view');await read('chase view');await play.shot('chase');
 await play.tap('Digit4');await is("flight.view==='cockpit'",'4 returns to the cockpit');
 await play.tap('Escape');await play.waitFor('!flight.auto');

 // Hardpoints, and releasing the chord in either order.
 await play.chord(['ShiftLeft','Digit1']);await is("p.weaponStandby?.['0']===true&&!flight.auto",'Shift+1 stands gun 1 by and gives no order');
 const turret=await play.evaluate('ship().mounts+1');
 await play.chord(['ShiftLeft','Digit'+turret]);await is("p.weaponStandby?.t0===true",'Shift+'+turret+' stands turret 1 by');
 await play.evaluate('flight.weaponPanel=true;updateWeaponHUD()');await read('weapon list');await play.shot('weapons');
 await play.chord(['ShiftLeft','Digit1']);await play.chord(['ShiftLeft','Digit'+turret]);await is("!p.weaponStandby['0']&&!p.weaponStandby.t0",'the same chords arm them');
 await play.keyDown('ShiftLeft');await play.keyDown('Digit1');await play.keyUp('ShiftLeft');await play.wait(300);await play.keyUp('Digit1');
 await is("!keys.size&&!flight.auto&&p.weaponStandby['0']",'Shift released first leaves no key held and no order');
 await play.chord(['ShiftLeft','Digit1']);
 await play.evaluate("flight.energy=100;bolts.length=0;focusId=null");
 await play.keyDown('Backquote');await play.keyDown('Digit1');await play.wait(80);
 check(await play.evaluate("!flight.auto&&Object.keys(flight.mountFired||{}).length+bolts.length>0"),'backquote and 1 fire one hardpoint and give no order');
 await play.keyUp('Backquote');await play.wait(300);await play.keyUp('Digit1');
 await is('!keys.size&&!flight.auto','backquote released first leaves no key held and no order');

 // Move Go To to O, put it back, then restore the defaults.
 await play.evaluate("openPage('bindings')");await read('flight keys');await play.shot('flight-keys');
 await play.clickSelector('[data-action="bind:F2"]');await play.tap('Digit9');
 await is("/letter, 1–4, Tab or Space/.test(document.querySelector('#toast').textContent)",'9 is refused with the real choices');await play.shot('refused-key');
 await play.tap('KeyO');await is("prefs.flightKeys?.F2==='KeyO'&&prefs.flightKeys.KeyO==='F2'",'Go To and Scan swap');await play.shot('swapped-keys');
 await play.clickSelector('[data-action="bind:F3"]');await play.tap('Digit3');await is("pilotKey('F3')==='3'&&pilotKey('F4')==='2'",'the page takes a number key');
 await play.tap('Escape');await is("mode==='flight'",'back in flight');
 await play.evaluate("focusId=world.find(e=>e.kind==='station'&&dockingAllowed(e)).id");
 await play.tap('KeyO');await is("flight.autoMode==='goto'",'O now sets Go To');await play.tap('Escape');
 await play.evaluate("openPage('bindings')");await play.clickSelector('[data-action="defaultkeys"]');
 await is("!prefs.flightKeys&&pilotKey('F2')==='1'",'Restore default keys brings 1 back');

 // The story, order by order.
 const stride=Number(process.env.ROOK_KEY_STEP||10),rows=phases().filter((_,i)=>i%stride===0);let n=0;
 for(const row of rows){
  const where=row.ch+'/'+row.step+' '+row.text;
  await play.evaluate("localStorage.setItem(slotKey('classic'),"+JSON.stringify(row.save)+");startPilot('classic')");
  await play.wait(700);await read(where);
  if(n++%6===0)await play.shot('order-'+String(row.ch).padStart(2,'0')+'-'+row.step);
  if(await play.evaluate("mode==='flight'")){
   await play.evaluate('changeView()');await read(where+' outside');
   for(const page of ['pause','map','contacts','log'])if(n%4===0){await play.evaluate(`openPage('${page}')`);await read(where+' '+page)}
  }
 }
 play.note(rows.length+' orders, '+texts+' texts read');
 play.assertNoErrors();
 if(fail.length)throw Error(fail.length+' failures\n'+fail.join('\n'));
}
