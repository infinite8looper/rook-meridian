import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';
import {barFilm} from '../scripts/previews/haven.mjs';

async function visit(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};lastRender=1;
   Object.assign(renderer,{presentingStory:true,storyFrame:SpaceRenderer.prototype.storyFrame});
   Art.image=()=>({naturalWidth:1672,naturalHeight:941});
   prepareAtmosphere=base=>({base});
   p=newPilot('classic');spawnLocal();beginHearthRecruitment()`);
 run(readFileSync(new URL('../scripts/previews/bar-visit.js',import.meta.url),'utf8'));
 run(`ui.querySelector=selector=>{
   const action=selector.match(/data-action="([^"]+)"/)?.[1];
   if(action&&ui.innerHTML.includes('data-action="'+action+'"'))return {click:()=>doAction(action)};
   return null;
 }`);
 return {run,film:await barFilm(run)};
}

test('the Pages recorder follows the live counter, booth and admissions window cues',async()=>{
 const {run,film}=await visit();
 assert.ok(film.radio.every(line=>line.path));
 assert.deepEqual(Array.from(film.radio,line=>line.at),[2,20,28]);
 for(let i=0;i<684;i++){
   if(i)run('gameLoop(lastRender+1000/18)');
   await film.frame(i);
 }
 assert.match(await film.finish(),/three timed voices/);
 run('barRecording.frames--');
 await assert.rejects(film.finish(),/Incomplete bar/);
 assert.throws(()=>run("renderer.mesh('arrival head rook booth')"),/Legacy Hearth/);
});

test('a stale shot, a missing image and a missing ward view cannot pass as valid footage',async()=>{
 const {run,film}=await visit();
 run("barRecording.file='art/hearth-listen.webp'");
 await assert.rejects(film.frame(0),/Incomplete bar/);
 run("barRecording.file='art/bar.webp'");
 await film.frame(0);
 assert.throws(()=>run('Art.image=()=>null;renderHearthBar(0)'),/Missing rendered/);
 const ward=await visit();
 ward.run(`for(let i=0;i<4;i++)hearthAction('next');
   barRecording.frames=34*18;renderer.mesh=()=>{}`);
 await assert.rejects(ward.film.frame(34*18),/Incomplete bar/);
});
