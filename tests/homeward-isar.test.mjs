import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function recorder(){
 const run=game();
 run(`
 const live=()=>JSON.stringify([p,world,flight,eventsFX,radio,worldClock]),before=live();
 let meshes,vents,shots;
 renderer.begin=function(camera){this.cam=camera;meshes=[];vents=[];shots=[]};
 renderer.mesh=function(key,build,pos,scale,axes){
  if(!this.cache.has(key))this.cache.set(key,{m:build()});
  meshes.push({key,pos,scale,axes});
 };
 renderer.card=(name,pos)=>{if(name.startsWith('vent-smoke/'))vents.push(pos)};
 renderer.beam=(a,b)=>shots.push([a,b]);
 const frame=t=>renderHomewardIsar({id:10,age:t,elapsed:t});
 const signature=()=>JSON.stringify([renderer.cam,meshes,vents,shots]);
 const hulls=()=>meshes.filter(m=>m.key.startsWith('isar-evidence-')||m.key==='h35');
 const missiles=()=>meshes.filter(m=>m.key==='flying-missile-torpedo');
 const plates=()=>meshes.filter(m=>m.key==='blast-plate');`);
 return run;
}

test('the Isar recording replays five converging tracks, a lit rupture and drifting debris without touching the live pilot',()=>{
 const run=recorder();
 run('frame(1);const salvo=missiles().map(m=>m.pos),cruiser=hulls()[0]');
 assert.ok(run("cruiser.key==='h35'&&cruiser.scale===22&&salvo.length===5&&!renderer.cam.blastLight"));
 run('frame(1.8)');
 assert.ok(run('missiles().every((m,i)=>V.len(m.pos)<V.len(salvo[i]))'));
 run('frame(2.3);const early=plates()[0].pos');
 assert.ok(run('!missiles().length&&renderer.cam.blastLight.reach>0&&hulls().length===2&&plates().length>0'));
 run('frame(4.2);const image=signature(),gap=dist(...hulls().map(m=>m.pos))');
 assert.ok(run('dist(early,plates()[0].pos)>1&&vents.length>2'));
 run('frame(8.8)');
 assert.ok(run('dist(...hulls().map(m=>m.pos))>gap'));
 run('frame(4.2)');
 assert.equal(run('signature()'),run('image'));
 assert.ok(run('before===live()'));
});

test('the rupture keeps the plated hull material, cuts both decks and leaves the intact ship mesh reusable',()=>{
 const run=recorder();
 run(`const original=Models.ship(35),intact=JSON.stringify(original);
 const sections=[-1,1].map(homewardIsarSection)`);
 assert.ok(run(`sections.every(m=>m.surfaceTexture===original.surfaceTexture&&m.materialScale===original.materialScale&&
   m.p.length>1000&&m.p.length%9===0&&m.n.length===m.p.length&&m.c.length===m.p.length&&
   m.e.length*3===m.p.length&&[m.n,m.p,m.c,m.e].every(a=>a.every(Number.isFinite)))`));
 assert.ok(run('sections.every((m,i)=>m.p.every((v,k)=>k%3!==2||(i?v:-v)>-.07))'));
 assert.ok(run('JSON.stringify(Models.ship(35))===intact'));
});

test('the tracking camera holds both sections in frame on desktop and landscape phone',()=>{
 const run=recorder();
 run(`
 const framed=m=>{
  const {basis,fov,eye}=renderer.cam,vertical=Math.tan(fov/2),horizontal=vertical*renderer.canvas.width/renderer.canvas.height;
  const points=renderer.cache.get(m.key).m.p;
  for(let i=0;i<points.length;i+=9){
   const p=mountToWorld(points.slice(i,i+3),m.pos,m.axes,m.scale);
   const [x,y,z]=basis.map(axis=>V.dot(V.sub(p,eye),axis));
   if(!(z>0&&Math.abs(y)<vertical*z&&Math.abs(x)<horizontal*z))return false;
  }
  return true;
 };`);
 for(const [width,height] of [[1280,720],[844,390],[1024,768]]){
  run(`renderer.canvas={width:${width},height:${height}}`);
  for(const t of [0,1.8,2.2,5,9]){
   assert.ok(run(`frame(${t});hulls().every(framed)`),`${width}×${height} at ${t}s`);
  }
 }
});

test('the bridge leaves the cruiser from its original mount as a rigid piece',()=>{
 const run=recorder();
 run(`const bridge=()=>meshes.find(m=>m.key==='isar-bridge');
 frame(2.149);const hull=hulls()[0];frame(2.15);
 const intact=bridge(),part=renderer.cache.get(intact.key).m;
 const vertex=(m,i)=>mountToWorld(part.p.slice(i,i+3),m.pos,m.axes,m.scale);
 frame(5.7);const detached=bridge();`);
 assert.ok(run('part.p.length>99&&dist(vertex(hull,0),vertex(intact,0))<.01'));
 assert.ok(run('dist(vertex(intact,0),vertex(detached,0))>5'));
 assert.ok(run('Math.abs(dist(vertex(intact,0),vertex(intact,99))-dist(vertex(detached,0),vertex(detached,99)))<1e-6'));
});
