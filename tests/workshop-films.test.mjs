import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {scenes} from '../scripts/previews/scenes.mjs';
import {workshopFilm} from '../scripts/previews/workshop-films.mjs';

const visits=readFileSync('scripts/previews/workshop-visit.js','utf8');
const art={lantern:'lantern-workshop',beckford:'beckford-lab',tobin:'tobin-workshop'};

// The VM has no HTML layout or media decoder. Route only controls emitted
// by the game, and use the actual preview clock, room code and cast binary.
function studio(room,{loaded=true,painted=true}={}){
 const run=game();
 run(visits);
 if(room==='lantern'&&loaded){
  const cast=run('motorCast');
  cast.install('lookout',readFileSync(cast.path('lookout')));
 }
 const file='art/'+art[room]+'.webp';
 assert.ok(statSync('assets/'+file).size>0);
 run(`AudioDeck.tick=()=>{};
  renderer.storyFrame=SpaceRenderer.prototype.storyFrame;
  renderer.castRig=true;
  Object.defineProperty(renderer,'presentingStory',Object.getOwnPropertyDescriptor(SpaceRenderer.prototype,'presentingStory'));
  if(${painted})Art.images.set('${file}',{complete:true,naturalWidth:1672});
  const buttons=new Map(),actions={innerHTML:''},originalQuery=ui.querySelector.bind(ui);
  ui.querySelector=q=>{
    if(q==='.hearth-dialogue .actions')return actions;
    if(!q.startsWith('[data-action="'))return originalQuery(q);
    const name=q.slice(14,-2),[area,key]=name.split(':');
    if(!(ui.innerHTML+actions.innerHTML).includes('data-action="'+name+'"'))return null;
    if(!buttons.has(name))buttons.set(name,{click:()=>area==='beckford'?beckfordAction(key):outlawRoomAction(key)});
    return buttons.get(name);
  };
  workshopVisitBegin('${room}');`);
 return run;
}

for(const scene of Object.values(scenes).filter(s=>s.kind==='workshopFilm')){
 const {visit:room,motion:{frames,hz}}=scene;
 test('film verifies all '+frames+' live '+room+' frames and three recorded cues',async()=>{
  const run=studio(room);
  const film=await workshopFilm(run,room,hz);
  assert.equal(film.radio.length,3);
  for(const {path} of film.radio)assert.ok(statSync(path).size>0);
  for(let i=0;i<frames;i++){
   if(i)run(`gameLoop(lastRender+1000/${hz})`);
   await film.frame(i);
  }
  assert.match(await film.finish(),/three/);
  assert.equal(run('workshopRecording.painted.size'),3);
  if(room==='lantern')assert.ok(run('workshopRecording.lookoutFrames')>=5*hz);
 });
}

test('a missing painting or lookout cannot pass as a completed preview',async()=>{
 await assert.rejects(workshopFilm(studio('beckford',{painted:false}),'beckford',18),/unloaded workshop artwork/);
 await assert.rejects(workshopFilm(studio('lantern',{loaded:false}),'lantern',18),/Missing current Lantern lookout/);
});

test('each frame requires a fresh draw and each spoken line needs a recording',async()=>{
 const run=studio('tobin'),film=await workshopFilm(run,'tobin',18);
 await film.frame(0);
 await assert.rejects(film.frame(1),/Expected dialogue at frame 1/);
 const silent=studio('beckford');
 silent("const spokenLines=workshopVisitLines;workshopVisitLines=room=>[['Van Esch','Unrecorded line'],...spokenLines(room).slice(1)]");
 await assert.rejects(workshopFilm(silent,'beckford',18),/Missing workshop voice cue/);
});

test('retired cast, orphan hands and an unattended desk pencil fail the film',async()=>{
 const run=studio('lantern');
 await workshopFilm(run,'lantern',18);
 for(const key of ['arrival head mair','arrival uniform rook','ledger writing hand 1','resting hand -1']){
  assert.throws(()=>run(`renderer.mesh('${key}')`),/Retired workshop geometry/);
 }
 assert.throws(()=>run("renderer.mesh('Lantern tally pencil');renderer.finish(true)"),/Incomplete lookout/);
});
