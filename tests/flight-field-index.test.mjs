import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function field(){
 const {run}=game();
 run(`world=[];
 for(let i=0;i<150;i++){
  if(i%22===0)world.push({id:'traffic'+i,kind:'traffic',pos:[3000,0,0]});
  world.push({id:i,kind:'rock',r:30,scale:30,fieldRock:true,outerRockCell:'belt',pos:[40*i,i%3*70,0]});
 }
 world.push({kind:'rock',walkerDrifter:true},{kind:'hazard',outerRockCell:'gas'});
 const actors=flightActors();`);
 return run;
}
test('the field index keeps contacts in order and never discards a rock in reach',()=>{
 const run=field();
 assert.ok(run(`actors.length===9&&actors.at(-2).walkerDrifter&&actors.at(-1).kind==='hazard'`));
 assert.ok(run(`world.every((e,i)=>{
  if(!e.outerRockCell||!e.fieldRock)return true;
  const centre=V.add(e.pos,[170,0,0]),found=nearbyFlightScene(centre,50);
  return found.includes(e)&&found.length<world.length&&actors.every(a=>found.includes(a))&&
   found.every((q,j)=>!j||world.indexOf(q)>world.indexOf(found[j-1]));
 })`));
 assert.ok(run('nearbyFlightScene([0,0,0],9000).every((e,i)=>e===world[i])'));
 assert.ok(run('const arrival={kind:"traffic"};world.push(arrival);flightActors().at(-1)===arrival'));
 assert.ok(run('world=world.filter(e=>e!==arrival);!flightActors().includes(arrival)'));
 assert.ok(run('world=[arrival];flightActors()===world&&!flightIndex'));
});

test('busy free flight catches up without losing elapsed time or coarsening mission updates',()=>{
 const run=field();
 run(`mode='flight';p.mission=null;renderer={gl:{}};
 let elapsed=0,longest=0,n=0;lastRender=100;
 updateFlight=dt=>{elapsed+=dt;longest=Math.max(longest,dt);n++};
 renderFlightFrame=updateHUD=tickSoundtrack=()=>{};
 gameLoop(200);`);
 assert.ok(run('n===3&&Math.abs(elapsed-.1)<1e-8&&longest<=1/30'));
 assert.ok(run('flightStepCount(1/60)===1&&flightStepCount(1/120)===1'));
 assert.equal(run('p.mission={};flightStepCount(.1)'),12);
 assert.equal(run('p.mission=null;world=[];flightStepCount(.1)'),12);
});

test('a cold station window reveals the sky and live traffic together, with a bounded fallback',()=>{
 const {run}=game();
 run(`mode='station';renderer={images:new Map()};
 const opening=()=>({windowSky:'sky',elapsed:0,frame:{style:{}}}),first=opening(),slow=opening();
 exposeGallery(first);exposeGallery(slow);`);
 assert.ok(run("first.frame.style.backgroundColor==='#060d14'"));
 assert.ok(run("slow.elapsed=.31;exposeGallery(slow);!slow.windowSky&&slow.frame.style.backgroundColor==='transparent'"));
 assert.ok(run("renderer.images.set('sky',{});exposeGallery(first);!first.windowSky&&first.frame.style.transition.includes('180ms')"));
 assert.ok(run('const warm=opening();exposeGallery(warm);!warm.frame.style.backgroundColor&&!warm.windowSky'));
});
