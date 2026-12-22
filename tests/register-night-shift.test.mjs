import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the public return declares pumps, 28 ships and no names; the pencil roll anticipates Juneau',()=>{
 const run=game(),printed=[],grain=new Uint8ClampedArray(400).fill(181);
 const ctx=new Proxy({
  createLinearGradient(){return {addColorStop(){}}},
  fillText(word){printed.push(word)},
  getImageData(){return {data:grain}}
 },{get:(api,key)=>api[key]??(()=>{})});
 run.context.document.createElement=()=>({getContext(){return ctx}});
 const atlas=run(`
  const written=[],marks=[],traceLedger=nightShiftHand,pressLedger=nightShiftPrint;
  nightShiftHand=(g,word,...args)=>{written.push(word);traceLedger(g,word,...args)};
  nightShiftPrint=(g,x,y,r,rnd)=>{marks.push({x,y,r});pressLedger(g,x,y,r,rnd)};
  Art.image('paper/night-shift');
 `);
 assert.equal(atlas,run("Art.image('paper/night-shift')"));
 assert.deepEqual([atlas.width,atlas.height],[2048,2048]);
 assert.ok(new Set(grain).size>10);
 for(const word of ['PUBLIC FREIGHT','28','PUMP ASSEMBLIES','HALF FARE','PUBLIC REGISTER','PASSENGER NAME'])
  assert.ok(printed.includes(word),word);
 assert.ok(printed.includes(run("DisplayNames.text('Leeds')")+' / Spur 6'));
 assert.equal(printed.filter(word=>word==='—').length,7);
 assert.equal(run('marks.length'),9);
 assert.ok(run('marks.every(({x,y,r},i)=>x>456&&Math.abs(y-(154+i*60))<2&&r<30)'));
 assert.ok(run('written.includes("Night Shift")'));
 const lastPage=printed.length;
 run('arrivalRegisterTexture()');
 for(const [i,name] of run('nightShiftNames').entries()){
  assert.equal(printed.slice(0,lastPage).some(s=>s.includes(name)),false);
  assert.ok(run(`written.includes('${name}')&&written.includes('Fam. ${610+i}')`));
  assert.ok(printed.slice(lastPage).some(s=>s.startsWith(name+',')));
 }
});

test('each document occupies a separate atlas quadrant with positive face normals',()=>{
 const run=game();
 for(const [id,part] of ['freight','public','pencil'].entries()){
  const leaf=run(`Landmarks.nightShift('${part}')`);
  assert.equal(leaf.surfaceAtlas,'paper/night-shift');
  assert.equal(leaf.p.length*2,leaf.uv.length*3);
  assert.ok(leaf.n.every((n,i)=>Number.isFinite(n)&&(i%3!==1||n>0)));
  assert.ok(leaf.uv.every((v,i)=>{
   const local=2*v-(i%2?Math.floor(id/2):id%2);
   return local>.01&&local<.99;
  }));
 }
});

test('the hinged public sheet only lifts for Vale and closes on re-entry',()=>{
 const run=game();
 run(`
  function pose(gl,age,speaker){
   const parts={};
   drawNightShift({gl,glow(){},mesh(key,make,p,s,b){
    parts[key.slice('night-shift-'.length)]={shape:make(),p,s,b};
   }},age,speaker);
   return parts;
  }
  function worldPoint(face,at){
   return mountToWorld(at,face.p,face.b,face.s);
  }
  const pin=[5.53,.615,3.795],corner=[6.04,.63,-3.5];
 `);
 for(const gl of [true,false]){
  let previous=0;
  for(let i=0;i<=20;i++){
   const parts=run(`pose(${gl},${i/10},2)`);
   assert.ok(parts.pencil);
   assert.ok(parts.freight);
   assert.deepEqual(parts.clips.b,parts.return.b);
   assert.deepEqual(parts.clips.p,parts.return.p);
   if(parts.public)assert.deepEqual(parts.public.b,parts.return.b);
   run.context.carriage=parts.return;
   assert.ok(run('dist(pin,worldPoint(carriage,pin))<1e-7'));
   assert.ok(run('Math.abs(dist(pin,worldPoint(carriage,corner))-dist(pin,corner))<1e-7'));
   const angle=Math.atan2(parts.return.b[1][2],parts.return.b[1][1]);
   assert.ok(angle>=previous&&angle-previous<.29);
   previous=angle;
  }
  assert.ok(previous>2.6);
  for(const i of [1,0,1]){
   const closed=run(`pose(${gl},40,${i})`);
   assert.ok(closed.public&&!closed.pencil);
   assert.equal(closed.return.b[1][1],1);
   assert.ok(Object.values(closed).every(({shape})=>shape.p.every(Number.isFinite)));
  }
 }
});
