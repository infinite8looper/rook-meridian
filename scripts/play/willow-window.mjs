// Both pilots have flown the school ferry route. Use the checkpoint on
// Azure Coast or the one saved on returning to Willow with both strips.
import assert from 'node:assert/strict';
import {paperControl} from './kez-ticket.mjs';

export default async function willowWindow(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 const port=await read('p.port');
 assert.equal(await read('p.system'),'Kyushu');
 const visit=async tab=>{
  await press('dock:'+tab);await play.wait(260);
 };
 await visit('bar');
 if(port==='Kyushu'||process.env.WILLOW_BEFORE){
  assert.equal(await read("!!document.querySelector('.willow-saloon')"),false);
  assert.equal(await read("!!document.querySelector('.willow-look')"),false);
  await play.shot(port==='Kyushu'?'ferry':'original');return play.assertNoErrors();
 }
 assert.equal(port,'Tsushima Depot');
 const pane=await read(`(()=>{
  const box=s=>document.querySelector(s).getBoundingClientRect();
  const a=box('.willow-saloon'),b=box('.willow-pane');
  return [a.width/a.height,(b.left-a.left)*1672/a.width,(b.top-a.top)*941/a.height,b.width*1672/a.width,b.height*941/a.height];
 })()`);
 play.note('Pane '+pane);
 assert.ok(Math.abs(pane[0]-1672/941)<.002);
 assert.deepEqual(pane.slice(1).map(Math.round),[881,87,672,318]);
 await play.shot('desk');
 const keys=await read('p.thirdLamp.keys');
 await press('lamplog:key0');
 await play.waitFor('p.thirdLamp.keys!=='+JSON.stringify(keys));
 await press('apron');
 assert.ok(await read("document.querySelector('.panel').inert&&!document.querySelector('.panel').offsetWidth"));
 const pass='willowFlight(gameClock+3)';
 await play.waitFor(pass+'?.pos[0]>-42&&'+pass+'?.pos[0]<12',29000);
 await play.shot('outbound');
 const start=await read(pass+'.pos[0]');
 await play.wait(1400);
 assert.ok(Math.abs(await read(pass+'.pos[0]')-start)>8);
 await play.shot('across');
 if(process.env.TAP){
  const [x,y]=await read("(()=>{const b=document.querySelector('.apron-return').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()");
  await play.touch(x,y);await play.wait(200);
 }else await play.clickSelector('.apron-return');
 assert.ok(await read("document.activeElement.matches('.willow-look')&&!document.querySelector('.panel').inert"));
 await press('apron');
 await play.tap('Escape');await play.waitFor("document.querySelector('.willow-look')?.offsetWidth");
 assert.notEqual(await read('p.thirdLamp.keys'),keys);
 await press('lamplog:key0');
 await play.waitFor('p.thirdLamp.keys==='+JSON.stringify(keys));
 await visit('concourse');
 assert.ok(await read("!document.querySelector('.willow-saloon')&&!!document.querySelector('#backdrop>.apron-craft')&&!!dockVista"));
 await play.shot('hangar');
 await visit('bar');
 assert.equal(await read("document.querySelectorAll('.willow-pane .apron-craft').length"),1);
 await play.shot('return');
 play.assertNoErrors();
}
