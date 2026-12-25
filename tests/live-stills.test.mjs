import test from 'node:test';
import assert from 'node:assert/strict';
import {scenes} from '../scripts/previews/scenes.mjs';
import {prepareScene} from '../scripts/previews/preflight.mjs';

// Every still of an acted room, with the call that says it can be drawn. Only
// sunward-broadcast is left out. It measures the page first, which needs a
// browser, and then paints with the same step as copper-escort-offer.
const live={
 'ashby-briefing':'windowBooth','hearth-afterwatch':'windowBooth','hearth-window-table':'windowBooth','orrel-number':'lastBooth',
 'lonner-manifest':'stairsTalk','kez-marr':'stairsTalk','kez-at-the-ladder':'stairsTalk',
 'hearth-working-counter':'counterTalk',
 'hearth-ambulance-team':'arrivalTalk','hearth-ward-admission':'arrivalTalk','hearth-ward-departure':'arrivalTalk',
 'strider-offer':'captainTalk','strider-haven':'captainTalk','copper-rendezvous-chart':'captainTalk',
 'copper-escort-offer':'copperTalk'
};

// The room loads as usual and is then taken away, as if a painting or a person
// had gone missing. The paint step itself must refuse the frame.
for(const [name,room] of Object.entries(live)){
 test(name+' is refused when its live room is not ready',async()=>{
  const lose='{const load=previewRoom;previewRoom=async(...args)=>{await load(...args);'+room+'.ready=()=>false}}';
  await assert.rejects(prepareScene(scenes[name],lose),/is not ready to draw|is still a painting/);
 });
}

test('a live room with nobody in it is refused, and the cast is left as it was',async()=>{
 const run=await prepareScene(scenes['strider-offer']);
 assert.ok(run('globalThis.castDraw=motorCast.draw,true'));
 assert.throws(()=>run('livePreview("Empty room",()=>true,()=>{})()'),/Empty room drew nobody/);
 assert.ok(run('motorCast.draw===castDraw'));
});
