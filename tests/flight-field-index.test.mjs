import assert from 'node:assert/strict';
import fs from 'node:fs';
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

test('the Wager tailings leave the actor list, and the ship meets the same rock as with a full scan',()=>{
 const {run}=game();
 const hits=JSON.parse(run(`(()=>{p=newPilot('classic');spawnLocal();enterFlight();
 const rocks=[];for(let i=0;i<140;i++)rocks.push(add('rock','Wager mine tailings',[9000+90*(i%14),700+90*(i/14|0),40*(i%3)],
  {fieldRock:true,wagerTailings:true,model:i%12,r:26,scale:26,ore:1}));
 const indexed=!flightActors().some(e=>e.wagerTailings),full=nearbyFlightScene,out=[];
 for(const rock of rocks.filter((e,i)=>i%9===0)){
  const fly=()=>{flight.pos=[rock.pos[0]+4,rock.pos[1]+6,rock.pos[2]];flight.vel=[0,0,-400];
   const from=[flight.pos[0],flight.pos[1],rock.pos[2]+320];sweepFlightSolids(from,flight.pos,.1);return flight.pos.map(n=>+n.toFixed(6))};
  const near=fly();nearbyFlightScene=()=>world;const all=fly();nearbyFlightScene=full;
  out.push([near,all,near[2]-rock.pos[2]]);
 }
 return JSON.stringify({indexed,out})})()`));
 assert.equal(hits.indexed,true);
 for(const [near,all,short] of hits.out){assert.deepEqual(near,all);assert.ok(short>5,'stopped '+short+' m from the centre')}
});

test('the glass at Juniper Beacon and the stones at Silver Spire leave the actor list and never move',()=>{
 for(const tag of ['juniperCell','silverCell']){
  const {run}=game();
  run(`p=newPilot('classic');spawnLocal();enterFlight();
  for(let i=0;i<140;i++)add('rock','Field stone',[6000+90*(i%14),700+90*(i/14|0),40*(i%3)],{fieldRock:true,${tag}:'cell',model:i%6,r:26,scale:26});
  const stones=()=>JSON.stringify(world.filter(e=>e.${tag}==='cell').map(e=>[e.pos,e.yaw,e.r,e.scale])),before=stones()`);
  assert.ok(run(`!flightActors().some(e=>e.${tag})&&nearbyFlightScene([6000,700,0],40).some(e=>e.${tag})`),tag);
  run(`for(let i=0;i<60;i++)updateFlight(1/60)`);
  assert.ok(run('stones()===before'),tag);
 }
});

test('shots in the two chapter 12 fights strike exactly what a full scan strikes',()=>{
 for(const fight of ['lair','colony']){
  const {run}=game({startFree:false}),{pilot}=JSON.parse(fs.readFileSync(new URL('../scripts/play/compare-fight-'+fight+'.json',import.meta.url),'utf8'));
  run(`localStorage.setItem(slotKey('classic'),${JSON.stringify(JSON.stringify(pilot))});startPilot('classic');updateFlight(1/60)`);
  assert.ok(run(`world.filter(e=>e.fieldRock).length>300&&world.every(e=>!e.fieldRock||contactTree(asteroidMesh(e)).radius<=fieldRockReach)`),fight);
  assert.ok(run(`world.filter(e=>e.plasmaCube||e.juniperCell).every(e=>!flightActors().includes(e))`),fight);
  const result=JSON.parse(run(`(()=>{
   const rand=seeded('shots'),point=()=>[rand()-.5,rand()-.5,rand()-.5],full=nearbyFlightScene;
   const marks=world.filter(e=>!e.dead&&(e.fieldRock&&dist(e.pos,flight.pos)<1400||e.expeditionRole)),guns=marks.filter(e=>e.plasmaBattery),out={shots:0,missed:0,hits:0,platforms:0,differ:0};
   const read=hit=>hit&&JSON.stringify([hit.entity?.id,hit.mount??null,hit.fraction]);
   for(let i=0;i<1200;i++){
    const e=guns.length&&i%3===0?guns[i/3%guns.length]:marks[i%marks.length],size=Math.max(e.r||0,e.scale||1),from=V.add(e.pos,V.mul(V.unit(point()),size*(.8+rand()*2)));
    const to=V.add(from,V.mul(V.unit(V.sub(V.add(e.pos,V.mul(point(),size)),from)),15+rand()*size*2)),shot={source:-1,who:'player',age:1};
    if(e.plasmaBattery)e.shield=i%2?0:e.maxShield||50;
    volleyBounds=new Map();projectileImpact(shot,to,from);const quick=read(projectileImpact(shot,from,to));volleyBounds=null;
    nearbyFlightScene=()=>world;const all=read(projectileImpact(shot,from,to));nearbyFlightScene=full;
    // No shortcut at all: the ray test against every rock and platform.
    const axis=V.unit(V.sub(to,from)),length=dist(from,to),hit=projectileImpact(shot,from,to);let near=Infinity;
    for(const q of world)if(!q.dead&&(q.fieldRock||q.plasmaBattery))near=Math.min(near,weaponRayContact(from,axis,q,length)?.distance??Infinity);
    if(near<(hit?hit.fraction*length:length)-1e-6)out.missed++;
    out.shots++;if(all)out.hits++;if(hit?.entity?.plasmaBattery)out.platforms++;if(quick!==all)out.differ++;
   }
   return JSON.stringify(out)})()`,120000));
  assert.equal(result.differ+result.missed,0,fight+' '+JSON.stringify(result));
  assert.ok(result.hits>150,fight+' '+JSON.stringify(result));
  if(fight==='lair')assert.ok(result.platforms>10,JSON.stringify(result));
 }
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
