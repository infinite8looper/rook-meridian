import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('a depth-tested hull keeps the flight projection and clears its cropped image between draws',()=>{
 const run=game();
 const result=run(`(()=>{
  const calls=[],sky={canvas:{width:160,height:120},lens:[1,.75],ctx:{drawImage(_, ...args){calls.push(args)}}};
  const r=Object.assign(Object.create(DeckRaster.prototype),{
   width:80,height:60,frame:{data:new Uint8ClampedArray(80*60*4)},depth:new Float32Array(80*60),
   ctx:{putImageData(){},save(){},restore(){},fillRect(){calls.push(this.globalCompositeOperation)}},
   mesh(obj,cam,light){
    if(this.sx!==40||this.sy!==40||!light)throw Error('changed projection or key');
    const at=30*80+21;
    if(this.depth[at]||this.frame.data[at*4+3])throw Error('stale hull');
    this.depth[at]=.1;this.frame.data[at*4+3]=255;
   }
  });
  for(const x of [-5,-4.5,90])r.drawSolid(sky,{},[1,0,0],'#223344',12,[x,0,10]);
  r.drawSolid(sky,{},[1,0,0],null,Infinity,[0,0,0]);
  return JSON.stringify(calls);
 })()`);
 assert.deepEqual(JSON.parse(result),[
  'source-atop',[13,23,14,14,26,46,28,28],
  'source-atop',[15,23,14,14,30,46,28,28],
  [0,0,80,60,0,0,160,120]
 ]);
});

test('early actor coverage preserves slivers, shared edges and nearer samples',()=>{
 const run=game();
 const result=run(`(()=>{
  const r=Object.assign(Object.create(DeckRaster.prototype),{width:12,height:12,sx:6,sy:6,
   frame:{data:new Uint8ClampedArray(576)},depth:new Float32Array(144)});
  let seed=6,skipped=0,drawn=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vertex=(x,y,z=1)=>[(x-6)*z/6,(6-y)*z/6,z,0,0,1];
  const check=(a,b,c,z)=>{
   r.depth.fill(z);r.frame.data.fill(0);
   const visible=deckSpanVisible(r,a,b,c);
   r.triangle(a,b,c,[1,1,1],0,null);
   if(!visible)skipped++;
   if(r.frame.data.some(Boolean)){
    if(!visible)throw Error('culled a painted sample');
    drawn++;
   }
  };
  check(vertex(.5,.5),vertex(.50001,10),vertex(.49999,10),0);
  check(vertex(-1,2.5),vertex(8,2.5),vertex(4,11.5),0);
  for(let i=0;i<1200;i++){
   const x=random()*16-2,y=random()*16-2;
   const point=()=>vertex(x+random()*4,y+random()*4,.18+random()*3);
   check(point(),point(),point(),i%2?random()*3:0);
  }
  return {skipped,drawn};
 })()`);
 assert.ok(result.skipped>300&&result.drawn>100);
});

test('a fixed room restores both color and depth before moving actors and glass',()=>{
 const run=game();
 run(`
  const raster=Object.assign(Object.create(DeckRaster.prototype),{
   width:2,height:1,frame:{data:new Uint8ClampedArray(8)},depth:new Float32Array(2),
   ctx:{putImageData(){}},mesh(f){
    visits.push(f.mode);
    if(f.mode===25){this.frame.data[0]++;return}
    const i=f.sample,z=1/f.proj.z;
    if(z>this.depth[i]){this.depth[i]=z;this.frame.data[4*i]=f.ink}
   }
  });
  const visits=[],draw=(mode,z,ink)=>({mode,proj:{z},ink,sample:0,obj:{m:{}},basis:V.basis(),scale:[1,1,1],pos:[0,0,z]});
  const wall=draw(27,2,22),actor=draw(24,1,44),glass=draw(25,.4,0);
  wall.deckLight={revision:1};wall.obj.m.uv=[0,0];wall.obj.m.surfaceAtlas='map';
  let atlas=null; Art.image=()=>atlas;
  const cam={fixedRoomCount:1,eye:[0,0,0],basis:V.basis(),workLamps:[[0,1,0,1]]};
  const view={cam,canvas:{},ctx:{drawImage(){}},lens:[1,1]};
  function repaint(){
   visits.length=0;
   raster.draw({...view,faces:[wall,actor,glass]});
   return [visits.join(','),raster.frame.data[0],raster.frame.data[4],...raster.depth].join('/');
  }
 `);
 assert.equal(run('repaint()'),'27,24,25/45/0/1/0');
 assert.equal(run('actor.sample=1;repaint()'),'24,25/23/44/0.5/1');
 assert.equal(run('actor.sample=0;actor.proj.z=4;repaint()'),'24,25/23/0/0.5/0');
 for(const change of ['atlas={}','wall.deckLight.revision++','cam.workLamps[0][3]=0','wall.basis=V.basis(.2)',
  'wall.obj.m={}','cam.eye[0]=1','view.lens[1]=.5','wall.pos[0]=7']){
  assert.equal(run(change+';repaint()'),'27,24,25/23/0/0.5/0',change);
  assert.equal(run('repaint()'),'24,25/23/0/0.5/0');
 }
 assert.equal(run('delete cam.fixedRoomCount;repaint();raster.roomFrame'),null);
 assert.equal(run('cam.fixedRoomCount=1;repaint()'),'27,24,25/23/0/0.5/0');
});
