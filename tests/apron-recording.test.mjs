import assert from 'node:assert/strict';
import test from 'node:test';
import {captureParts} from '../scripts/previews/parts.mjs';
import {apronRange,captureWorkers,checkApronJoin,checkApronFrames} from '../scripts/previews/apron.mjs';
import {hearthFilm,verifyApron} from '../scripts/previews/haven.mjs';
import {game} from '../scripts/play/seed-chapter.mjs';
import {scenes} from '../scripts/previews/scenes.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

test('Hearth workers cover every game frame, with one shared exposure per join',()=>{
 const plan=captureWorkers(),workers=plan.filter(n=>n.startsWith('apron-'));
 const scene='hearth-east-apron',owner=Object.keys(captureParts).find(p=>captureParts[p].scenes?.includes(scene));
 assert.deepEqual(plan.filter(n=>!workers.includes(n)),Object.keys(captureParts).filter(n=>n!==owner));
 assert.equal(workers.length,3);
 const counts=Array(scenes[scene].motion.frames).fill(0);
 let end=1;
 for(const part of workers){
  const range=apronRange(part);
  assert.equal(range.start,end-1);
  assert.ok(range.end-range.start<=Math.ceil(counts.length/3)+1);
  for(let i=range.start;i<range.end;i++)counts[i]++;
  end=range.end;
 }
 assert.equal(end,counts.length);
 assert.equal(counts.filter(n=>n===2).length,2);
 assert.ok(counts.every(n=>n===1||n===2));
 assert.throws(()=>apronRange('apron-4'),/Unknown/);
});

test('Hearth checks the named video frame count even when ffprobe emits side data',()=>{
 const n=scenes['hearth-east-apron'].motion.frames;
 checkApronFrames({streams:[{nb_frames:String(n),side_data_list:[{}]}]});
 for(const value of [n-1,n+1,'N/A',undefined,n+',',n+' extra']){
  assert.throws(()=>checkApronFrames({streams:[{nb_frames:value}]}),/Hearth movie/);
 }
 assert.throws(()=>checkApronFrames({streams:[]}),/unknown frames/);
});

test('a changed picture or a large displaced edge fails the overlap check',()=>{
 const dark=Buffer.alloc(1000,10);
 checkApronJoin(dark,Buffer.alloc(1000,11));
 assert.throws(()=>checkApronJoin(dark,Buffer.alloc(1000,13)),/does not match/);
 assert.throws(()=>checkApronJoin(dark,Buffer.from(dark).fill(24,0,12)),/does not match/);
 assert.throws(()=>checkApronJoin(dark,dark.subarray(1)),/Incompatible/);
});

async function record(start,end){
 const {run}=game({startFree:false});
 // The hall plays live with its real people.
 for(const role of ['rook','porter'])run('motorCast').install(role,new Uint8Array(readFileSync(run('motorCast').path(role))));
 for(const role of ['lonner','kez','doctor'])run('storyCast').install(role,new Uint8Array(gunzipSync(readFileSync(run('storyCast').path(role)))));
 run(`Object.assign(renderer,{presentingStory:true,castRig:true,storyFrame:SpaceRenderer.prototype.storyFrame});
   Art.image=()=>({naturalWidth:1672,naturalHeight:941});
   lastRender=1;p=newPilot('classic');spawnLocal();beginHearthArrival();
   for(let i=0;i<${start};i++)updateHearthArrival(1/18,false);`);
 const film=await hearthFilm(run);
 assert.equal(film.radio.length,12);
 assert.ok(film.radio.every(line=>line.path));
 run(`for(let i=${start+1};i<${end};i++)gameLoop(lastRender+1000/18)`);
 return {run,film};
}

test('Hearth requires decoded artwork and twelve timed calls across the three overlapping takes',async()=>{
 const takes=[];
 for(const worker of ['apron-1','apron-2','apron-3']){
   const {start,end}=apronRange(worker);
   const {film}=await record(start,end);
   takes.push(await film.observe());
 }
 assert.match(verifyApron(takes),/twelve/);
 assert.throws(()=>verifyApron(takes.slice(1)),/Incomplete/);
 assert.throws(()=>verifyApron(takes.toReversed()),/Incomplete/);
 for(const damage of [
   o=>o.shots[0][1]='art/hearth-admissions.webp',
   o=>o.shots[1][0]+=5,
   o=>o.voices[1][2]='Kade',
   o=>o.voices.splice(1,1)
 ]){
   const broken=structuredClone(takes);
   damage(broken[1]);
   assert.throws(()=>verifyApron(broken),/Incomplete/);
 }
});

test('the apron cannot count an unloaded plate, a missed exposure or a retired head',async()=>{
 const {run,film}=await record(0,2142);
 assert.match(await film.finish(),/three live stages/);
 assert.throws(()=>run("renderer.mesh('arrival head patient')"),/Legacy Hearth/);
 assert.throws(()=>run('updateHearthArrival(0)'),/capture gap/);
 assert.throws(()=>run('Art.image=()=>null;updateHearthArrival(0)'),/Missing rendered/);
});
