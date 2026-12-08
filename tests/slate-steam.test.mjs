import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('steam rises from the photographed lips, widens into the leftward draft and dissipates',()=>{
 const {run}=game();
 for(const key of ['onda','returned']){
  const sampled=JSON.parse(run(`JSON.stringify((()=>{
   const bowl=slateBowls.${key};
   const sample=h=>Array.from({length:120},(_,i)=>slateSteamColumns(bowl,h,i/10)).flat();
   const mean=(xs,f)=>xs.reduce((sum,x)=>sum+f(x),0)/xs.length;
   const low=sample(6),high=sample(bowl.height*.9);
   return {spread:mean(high,c=>c.width)/mean(low,c=>c.width),drift:mean(high,c=>c.x)-mean(low,c=>c.x),
    empty:[...sample(0),...sample(bowl.height)].every(c=>c.density===0),
    range:Math.max(...low.map(c=>c.density))-Math.min(...low.map(c=>c.density))};
  })())`));
  assert(sampled.spread>2);assert(sampled.drift< -9);assert(sampled.empty);assert(sampled.range>.3);
 }
});

test('only Onda’s bowl emits on the first visit and only the returned bowl remains in the narrow center crop',()=>{
 const {run}=game();
 run(`Art.image=()=>({});const paints=[];
 slateSteamPatch=b=>({bowl:b,el:{},left:b.x-50,width:84});
 paintSlateSteam=(patch,t)=>paints.push(patch.bowl.x);
 const scene=(w,h)=>({camera:{clientWidth:w,clientHeight:h},el:{style:{},appendChild(){}},t:0,frame:-1});
 p=newPilot('classic');let room=scene(1366,850);drawSlateSteam(room,.05);`);
 assert.deepEqual(Array.from(run('paints.splice(0)')),[771]);
 run('p.yardDeferred=true;room=scene(1366,850);drawSlateSteam(room,.05);drawSlateSteam(room,.001)');
 assert.deepEqual(Array.from(run('paints.splice(0)')),[771,374]);
 run('room.camera.clientWidth=390;room.camera.clientHeight=844;drawSlateSteam(room,.1)');
 assert.deepEqual(Array.from(run('paints.splice(0)')),[374]);
 run("globalThis.matchMedia=()=>({matches:true});openPaintedRoomMotion({isConnected:true},'slate-noodle-counter','',drawSlateSteam)");
});
