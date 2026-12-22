import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {game} from '../scripts/game-vm.mjs';

test('the lookout loads without moving the desk, hiding a return lamp or losing the writing hand',()=>{
 const run=game(),cast=run('motorCast'),{sub,dot}=run('V');
 const frame=run(`(t=>{
   p=newPilot('classic');p.system='Magellan';spawnLocal();p.port='Mactan Base';
   p.mission={seatPress:{line:2,atDesk:true,clock:t,age:t,deskApproach:1}};
   lanternWorkshopVisit={speaker:'',spoken:''};outlawRoom=()=>'lantern';
   const lamps=[],hands=[];
   Object.assign(renderer,{presentingStory:true,castRig:true,mesh(key,build,pos){
     if(String(key).startsWith('Lantern crew lamp'))lamps.push(pos);
     if(key==='Lantern tally pencil'||key==='lookout 08 ledger palm'||key==='lookout 08 pencil grip')hands.push(pos);
   }});
   renderLanternWorkshop(0);
   return {cam:renderer.cam,lamps,hands};
 })`);
 const sizes=[[568,320],[844,390],[720,540],[1024,768],[1440,810]];
 const pending=sizes.map(([innerWidth,innerHeight])=>{
   Object.assign(run.context,{innerWidth,innerHeight});
   const {cam,hands}=frame(0);
   assert.equal(hands.length,0);
   return cam;
 });
 cast.install('lookout',readFileSync(cast.path('lookout')));
 for(const [i,[innerWidth,innerHeight]] of sizes.entries()){
   Object.assign(run.context,{innerWidth,innerHeight});
   for(const t of [0,3.4,7.81,9.2]){
     const {cam,lamps,hands}=frame(t);
     assert.deepEqual(cam,pending[i]);
     assert.equal(lamps.length,6);assert.equal(hands.length,3);
     const scale=1/(2*Math.tan(cam.fov/2));
     for(const point of [...lamps,...hands]){
       const [right,up,depth]=cam.basis.map(axis=>dot(sub(point,cam.eye),axis));
       const x=.5+right*scale*innerHeight/(depth*innerWidth),y=.5-up*scale/depth;
       // On short screens the inquiry can fill the full left column.
       const left=innerHeight<=580||hands.includes(point)?.44:.025;
       assert.ok(depth>0&&x>left&&x<.97&&y>.04&&y<.965,`${innerWidth}×${innerHeight} at ${t}s → ${x}, ${y}`);
     }
   }
 }
});
