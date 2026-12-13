import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {scenes,recipes} from '../scripts/previews/scenes.mjs';

const setup=readFileSync(new URL('../scripts/previews/setup.js',import.meta.url),'utf8');
function workshopPreview(){
 const run=game();
 run(setup);
 run(`
  Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
  Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
  const submitted=new Set(),clicked=[],submit=renderer.mesh;
  const draw=renderer.mesh=(...args)=>{submitted.add(p.mission.shopVisit.key);submit(...args)};
  const findControl=ui.querySelector.bind(ui);
  ui.querySelector=selector=>{
   const button=findControl(selector),match=selector.match(/data-action="expedition:([^"]+)"/);
   if(match)button.click=()=>{clicked.push(match[1]);expeditionRoomAction(match[1])};
   return button;
  };
 `);
 return run;
}

test('the signature capture signs the rack before submitting its visible room',async()=>{
 const run=workshopPreview();
 await run('preparePreview('+JSON.stringify(scenes['tobin-senet-signature'])+')');
 assert.equal(run('p.senetPanels'),'delivered');
 assert.equal(run('p.mission.shopVisit.key'),'notes');
 assert.equal(run('p.mission.shopVisit.age'),1.2);
 assert.deepEqual(Array.from(run('clicked')),Array(11).fill('next').concat('receipt'));
 assert.deepEqual(Array.from(run('submitted')),['notes']);
 assert.equal(run('renderer.mesh===draw'),true);
});

test('an interrupted signature setup restores the renderer',async()=>{
 const run=workshopPreview();
 run("expeditionRoomAction=()=>{throw Error('interrupted dialogue')}");
 await assert.rejects(run('preparePreview('+JSON.stringify(scenes['tobin-senet-signature'])+')'),/interrupted dialogue/);
 assert.equal(run('renderer.mesh===draw'),true);
});

test('the doorway study continues to draw its lead-in cues',async()=>{
 const run=workshopPreview();
 await run('preparePreview('+JSON.stringify(recipes['study-senet-door'])+')');
 assert.equal(run("submitted.has('shopWait')&&submitted.has('shopClear')"),true);
});

test('the room camera sees all four actors through the same dialogue and turn',async()=>{
 const run=workshopPreview();
 run(`const roomEyes=[],roles=new Set(),beginRoom=renderer.begin;
 renderer.begin=function(cam,...args){
   if(cam.enclosedWorkroom)roomEyes.push(cam.eye.join(','));
   return beginRoom.call(this,cam,...args);
 };`);
 await run('preparePreview('+JSON.stringify(recipes['study-senet-listeners'])+')');
 run(`roomEyes.length=0;
 renderer.mesh=(key,...rest)=>{
   if(key.startsWith('arrival head '))roles.add(key.slice(13));
   return draw(key,...rest);
 };
 updateTobinHome(.2);updateTobinHome(2.2);`);
 assert.equal(run("p.mission.shopVisit.key"),'shopClear');
 assert.equal(run('p.mission.shopVisit.doorCamera'),1);
 assert.deepEqual(Array.from(run('roles')).sort(),['kade','rook','senet','tobin']);
 assert.deepEqual(Array.from(run('roomEyes')),Array(2).fill('-1.64,1.36,2.14'));
});

for(const name of ['tobin-back-door','tobin-back-door-phone'])test(name+' reaches the same camera and submits its visible pose',async()=>{
 const run=workshopPreview();
 await run('preparePreview('+JSON.stringify(scenes[name])+')');
 assert.deepEqual(Array.from(run('clicked')),Array(5).fill('next'));
 assert.deepEqual(Array.from(run('submitted')),['shopClear']);
 assert.equal(run('p.mission.shopVisit.doorCamera'),1);
 assert.equal(run('p.mission.shopVisit.age'),2.4);
 assert.equal(run('renderer.mesh===draw'),true);
});
