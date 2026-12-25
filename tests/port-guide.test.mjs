import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The order screen in the station header, from real missions and rooms.
test('a port names the current mission and the way to carry on with it',()=>{
 const {run}=game({startFree:false});
 const order=tab=>JSON.parse(run(`(()=>{lastPortTab='${tab}';const t=portTask(null);return JSON.stringify([t.goal,t.label,t.press])})()`));
 run("p=newPilot('free');p.port='Manhattan';mode='station'");
 assert.deepEqual(order('concourse'),['No current mission','See the work on offer at Dispatch','dock:dispatch']);
 assert.equal(order('dispatch')[2],null);
 // The next story step is flown somewhere else, so the way on is out.
 run("p.mission={source:'story',index:0,step:0,n:0,system:'California'};p.system='New York'");
 assert.equal(order('concourse')[2],'launch');
 // It is in this port, but not in this room.
 run("p=newPilot('classic');{const s=allStory()[2].steps[0],system=s.system||allStory()[2].system;Object.assign(p,{chapter:2,system,port:s.targetName,mission:{source:'story',index:2,step:0,n:0,system}})}");
 assert.ok(run('step().targetName'));
 assert.equal(order('news')[2],'dock:concourse');
});

test('the page button carries the order, but a shop counter never does',()=>{
 const {run}=game({startFree:false});
 run("p=newPilot('free');p.port='Manhattan';mode='station';const next={textContent:'Accept assignment',dataset:{action:'accept:0'}}");
 const order=tab=>JSON.parse(run(`(()=>{lastPortTab='${tab}';const t=portTask(next);return JSON.stringify([t.label,t.press,!!t.marked])})()`));
 assert.deepEqual(order('dispatch'),['Accept assignment','accept:0',true]);
 assert.equal(order('market')[2],false);
});

test('scene keys follow the input in use, and a phone shows none',()=>{
 const {run}=game({startFree:false});
 run(`const sceneKeys=()=>{const next={dataset:{}},skip={dataset:{}},was=ui.querySelectorAll;mode='cine';
   ui.querySelectorAll=s=>s.includes('next')?[next]:s.includes('skip')?[skip]:[];
   try{markSceneKeys()}finally{ui.querySelectorAll=was}return [next.dataset.key||'',skip.dataset.key||''].join('/')}`);
 const shown=input=>run(`(()=>{taskInput=()=>'${input}';return sceneKeys()})()`);
 assert.equal(shown('keyboard'),'Enter/Esc');
 assert.equal(shown('pad'),'A/B');
 assert.equal(shown('touch'),'/');
});
