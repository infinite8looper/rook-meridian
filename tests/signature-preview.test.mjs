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

test('the portrait doorway keeps the top of the yard in the surveyed image',async()=>{
 const run=workshopPreview();
 run(`let doorView;
 const beginScene=renderer.begin;
 renderer.begin=function(cam,...args){
  if(cam.enclosedWorkroom)doorView=cam;
  return beginScene.call(this,cam,...args);
 };`);
 await run('preparePreview('+JSON.stringify(scenes['tobin-back-door-phone'])+')');
 run(`function yardMargin(width,height,depth){
  Object.assign(renderer.canvas,{clientWidth:width,clientHeight:height});
  renderTobinHome(0);
  const [right,up,ahead]=doorView.basis,survey=tobinYardSurvey.basis;
  const half=Math.tan(doorView.fov/2);
  // Reproject both top corners onto the far wall at the survey depth.
  return Math.min(...[-1,1].map(side=>{
   const ray=V.add(ahead,V.add(V.mul(up,half),V.mul(right,side*half*width/height)));
   const eye=V.sub(doorView.eye,tobinYardSurvey.eye);
   const point=V.add(eye,V.mul(ray,(depth-V.dot(eye,survey[2]))/V.dot(ray,survey[2])));
   return 1-V.dot(point,survey[1])/(depth*Math.tan(tobinYardSurvey.fov/2));
  }));
 }`);
 for(const [w,h] of [[390,844],[430,932],[768,1024],[1024,1024],[1672,941]]){
  const margin=Math.min(...[5,82].map(z=>run('yardMargin('+w+','+h+','+z+')')));
  assert.ok(margin>=-1e-6,w+' × '+h+' leaves the top of the atlas by '+(-margin));
 }
 assert.ok(run("dist(doorView.eye,tobinYardSurvey.eye)<1e-6&&Math.abs(doorView.fov-tobinYardSurvey.fov)<1e-6"));
});
