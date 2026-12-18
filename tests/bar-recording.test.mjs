import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';
import {barFilm} from '../scripts/previews/haven.mjs';

test('the Pages recorder follows the actual fitted heads through the whole bar visit',async()=>{
 const {run}=game({startFree:false});
 run("mountViewer=()=>{};renderPortVista=()=>{};lastRender=1;p=newPilot('classic');spawnLocal();beginHearthRecruitment()");
 run(readFileSync(new URL('../scripts/previews/bar-visit.js',import.meta.url),'utf8'));
 run(`ui.querySelector=selector=>{
   const action=selector.match(/data-action="([^"]+)"/)?.[1];
   if(action&&ui.innerHTML.includes('data-action="'+action+'"'))return {click:()=>doAction(action)};
   return null;
 }`);
 const film=await barFilm(run);
 assert.ok(film.radio.every(line=>line.path));
 // Run every production cue and inspect the submitted meshes. The
 // browser worker separately verifies encoded pixels and audio.
 for(let frame=0;frame<684;frame++){
  await film.frame(frame);
  run('renderHearthBar(1/18)');
 }
 assert.match(await film.finish(),/six patrons/);
 run('barRecording.rook.length=0');
 await assert.rejects(film.finish(),/Missing bar motion samples for Rook/);
});
