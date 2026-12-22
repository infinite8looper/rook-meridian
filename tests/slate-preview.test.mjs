import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {scenes} from '../scripts/previews/scenes.mjs';
import {game} from './helpers/legacy-game.mjs';

// Run the observer alone so the capture CLI does not start Chrome.
const source=readFileSync(new URL('../scripts/render-previews.mjs',import.meta.url),'utf8');
const valveFilm=runInNewContext(source.match(/^async function valveFilm\([^]*?^}/m)[0]+'\nvalveFilm');

async function record(name,change=''){
 const scene=scenes[name],{frames,hz}=scene.motion,run=game();
 run(`mode='cine';cinema={frames:[{shot:'deck'}],index:0,deckAge:${scene.startTime}};
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'));
  renderer.storyFrame=SpaceRenderer.prototype.storyFrame;
  renderDeckCrew=()=>{throw Error('Unexpected old receiving crew')};`);
 const film=await valveFilm(run,scene);
 run(change);
 for(let i=0;i<frames;i++){
  run('cinema.deckAge+=1/'+hz+';renderCustodyDeck()');
  await film.frame(i);
 }
 return film.finish();
}

test('both Slate edits show the receiving deck before and after a real needle sweep',async()=>{
 for(const name of ['slate-receiving-walk','slate-valve-check'])
  assert.match(await record(name),/opening deck frames, \d+ distinct needle angles, \d+ closing deck frames/);
});

test('a moving scene clock cannot pass a missing deck shot, missing meter or frozen pointer',async()=>{
 const film='slate-valve-check';
 await assert.rejects(record(film,"renderer.storyFrame=()=>renderer.begin({},'art/other.webp')"),/Missing Slate receiving deck artwork/);
 await assert.rejects(record(film,`const draw=renderer.mesh;renderer.mesh=(key,...args)=>{
  if(key!=='custody-meter')draw(key,...args);
 }`),/Missing Slate pressure insert/);
 await assert.rejects(record(film,`const draw=renderer.mesh;let stuck;
  renderer.mesh=(key,build,pos,scale,basis,...args)=>{
   if(key==='custody-needle')basis=stuck??=basis;
   draw(key,build,pos,scale,basis,...args);
  }`),/full gauge sweep/);
});
