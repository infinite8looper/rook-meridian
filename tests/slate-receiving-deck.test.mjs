import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function receivingDeck(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
  p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,
    ashbyRevision:9,advancePaid:1000,prisoner:true};
  spawnLocal();enterFlight();
  const painted=[],parts=[],voices=[];
  AudioDeck.speak=(line,speaker)=>voices.push([line,speaker]);
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'));
  renderer.storyFrame=SpaceRenderer.prototype.storyFrame;
  renderer.begin=function(camera,file){this.cam=camera;if(camera.surfacePan!=null)painted.push(file)};
  renderer.mesh=(key,build,pos,scale,basis,mode)=>parts.push({key,build,pos,scale,basis,mode});
  renderDeckCrew=()=>{throw Error('Legacy crew reached live Slate')};
  dockAt(receivingShip());
  const showAt=t=>{
    painted.length=parts.length=0;cinema.deckAge=t;renderCustodyDeck();
    return painted.length?painted.join():parts.map(m=>m.key).join();
  };`);
 return run;
}

test('Slate holds the authored receiving deck on either side of the pressure cut, including unloaded artwork',()=>{
 const run=receivingDeck();
 assert.ok(run(`cinema.frames.findLast(f=>f.shot==='deck').holdDeckUntil===19.25
  && voices[0][0]===cinema.frames[0].line && ui.innerHTML.includes('Skip scene') && ui.innerHTML.includes('Next')`));
 for(const t of [0,8,11.1,16.2,19.25,31]){
  assert.equal(run(`showAt(${t})`),'art/slate-receiving-deck.webp');
  assert.equal(run('parts.length'),0);
 }
 assert.equal(run('voices.length'),1);
 assert.ok(run(`advanceScene();cinema.index===1&&voices[1][0]===cinema.frames[1].line`));
 assert.ok(run(`advanceScene(true);mode==='station'&&p.chapter===2&&!p.mission`));
});

test('the live pressure insert tracks the trolley, with no unaided wheel or hull print over the gauge',()=>{
 const run=receivingDeck();
 const frames=run(`Array.from({length:305},(_,i)=>{
   const t=11.1+(i+1)/60,names=showAt(t),[,meter,needle]=parts,cam=renderer.cam;
   const axis=needle.basis[0],angle=Math.atan2(V.dot(axis,meter.basis[1]),V.dot(axis,meter.basis[0]));
   const relative=V.sub(meter.pos,cam.eye);
   const depth=V.dot(cam.basis[2],relative),h=2*Math.tan(cam.fov/2)*depth;
   return {names,angle,depth,x:V.dot(cam.basis[0],relative)/h,y:.5-V.dot(cam.basis[1],relative)/h,
    enamel:meter.mode===4&&needle.mode===4,offset:V.dot(V.sub(meter.pos,needle.pos),meter.basis[2])};
 })`);
 for(const [i,f] of frames.entries()){
  assert.equal(f.names,'rescue-pod,custody-meter,custody-needle');
  assert.ok(f.enamel && Math.abs(f.offset-.004)<1e-8);
  assert.ok(f.depth>.6 && f.y>.40 && f.y<.54 && Math.abs(f.x-frames[0].x)<1e-8);
  if(i)assert.ok(f.angle>=frames[i-1].angle-1e-8);
 }
 assert.ok(Math.abs(frames[0].angle-.32)<1e-8 && Math.abs(frames.at(-1).angle-2.74)<1e-8);
 assert.ok(run(`showAt(13.5);const angleBefore=parts[2].basis.flat().join();saveCustodyDeck();
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
   parts.length=0;renderCustodyDeck();cinema.deckAge===13.5 && parts[2].basis.flat().join()===angleBefore`));
});
