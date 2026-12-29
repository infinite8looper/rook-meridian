import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/play/seed-chapter.mjs';
import {barFilm} from '../scripts/previews/haven.mjs';

async function visit(){
 const {run}=game({startFree:false});
 // Every room in the bar plays live with their real people.
 const file=path=>new Uint8Array(readFileSync(path));
 for(const role of ['rook','kade','clerk','fitter'])run('motorCast').install(role,file(run('motorCast').path(role)));
 run('storyCast').install('marr',new Uint8Array(gunzipSync(file(run('storyCast').path('marr')))));
 run('hearthSeated').install(gunzipSync(file(run('hearthSeated').path)),b=>new TextDecoder().decode(b));
 run(`mountViewer=()=>{};renderPortVista=()=>{};lastRender=1;
   Object.assign(renderer,{presentingStory:true,castRig:true,storyFrame:SpaceRenderer.prototype.storyFrame});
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
 assert.deepEqual(Array.from(film.radio,line=>line.at),[10,28,36]);
 for(let i=0;i<828;i++){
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
 run("barRecording.file='art/hearth-entrance.webp'");
 await film.frame(0);
 assert.throws(()=>run('Art.image=()=>null;renderHearthBar(0)'),/Missing rendered/);
 const ward=await visit();
 ward.run(`for(let i=0;i<4;i++)hearthAction('next');
   barRecording.frames=42*18;renderer.mesh=()=>{}`);
 await assert.rejects(ward.film.frame(42*18),/Incomplete bar/);
});

test('the window resolves the ward marker and both closed doors at inspection detail',async()=>{
 const {run}=await visit();
 run(`for(let i=0;i<3;i++)hearthAction('next');
   // The live booth draws these doors as well. Count the window's own frame.
   barRecording.doors=0;
   hearthAction('window')`);
 assert.ok(run('barRecording.glass&&barRecording.doors===2&&renderer.cam.closeupDetail&&renderer.cam.surfaceZoom===1'));
 assert.ok(run(`(()=>{
   const {eye,basis:[right,up,forward],fov}=renderer.cam;
   const hall=Landmarks.hearthArrivalHall(),bar=Landmarks.hearthBarRoom();
   const visible=q=>{
     const d=V.sub(q,eye),axis=V.unit(d),limit=dist(q,eye)-.02;
     return !meshContact(hall,eye,axis,limit)&&!meshContact(bar,V.sub(eye,hearthBarOrigin),axis,limit);
   };
   if(![-1.19,1.19].every(x=>visible([x,1.48,21.80])))return false;
   const letters=[];
   for(let j=0;j<hall.e.length;j++){
     const point=hall.p.slice(3*j,3*j+3);
     if(hall.e[j]<1.3||point[0]<-3.5||point[0]>-3.3||point[2]<19||point[2]>22)continue;
     const d=V.sub(point,eye),scale=.5/(V.dot(d,forward)*Math.tan(fov*.5));
     letters.push([.5+V.dot(d,right)*scale/1.6,.5-V.dot(d,up)*scale]);
   }
   // Between the upper left objective and the bottom dialogue at 16:10.
   return letters.length>80&&letters.every(([x,y])=>x>.28&&x<.56&&y>.23&&y<.45);
 })()`));
});
