import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('Willow Reach reads the shared stamp first and exposes the time on Ada’s last line only',()=>{
 const run=game(),type=[];
 const ctx=new Proxy({
  createRadialGradient(){return {addColorStop(){}}},
  fillText(text,x,y){type.push({text,x,y})}
 },{get:(obj,name)=>obj[name]??(()=>{})});
 run.context.document.createElement=()=>({getContext(){return ctx}});
 const sheet=run("Art.image('paper/witness-reader')");
 assert.equal(sheet,run("Art.image('paper/witness-reader')"));
 const shots=[];
 run.context.viewer={gl:true,glow(){},mesh(key,build){
  if(key!=='witness-reader-signals'&&key!=='witness-reader-sale')return;
  const screen=build();
  assert.equal(screen.surfaceAtlas,'paper/witness-reader');
  assert.equal(screen.uv.length,screen.p.length*2/3);
  const v=screen.uv.filter((_,i)=>i%2);
  const lines=type.filter(({y})=>y>Math.min(...v)*sheet.height&&y<Math.max(...v)*sheet.height);
  shots.push(lines.map(({text})=>text));
 }};
 run('for(const i of [0,1,2,0])drawWitnessReader(viewer,1.2,i)');
 const sealed=['WITNESS READER','CROWNWELL','28 SHIPS    ONE LOT'];
 assert.deepEqual(shots,[sealed,sealed,[...sealed,'SOLD  6 H BEFORE DEPARTURE'],sealed]);
});

test('the recovered skids, two seals and contact faces fit within the reader wells',()=>{
 const run=game(),cells=[],lamps=[];
 run.context.spy={gl:false,mesh(key,make,pos,scale,basis){
  const shape=make();
  assert.equal(shape.n.length,shape.p.length);
  assert.ok(shape.p.length>0&&shape.p.every(Number.isFinite)&&shape.n.every(Number.isFinite));
  if(key.startsWith('claim-buoy-')){
   assert.equal(shape,run("Landmarks.claimBuoy('"+key.slice(11)+"')"));
   const {p}=shape;
   const coords=[[],[],[]];
   for(let i=0;i<p.length;i+=3){
    for(let j=0;j<3;j++)coords[j].push(pos[j]+scale*(basis[0][j]*p[i]+basis[1][j]*p[i+1]+basis[2][j]*p[i+2]));
   }
   const [x,y,z]=coords.map(axis=>[Math.min(...axis),Math.max(...axis)]);
   assert.ok(x[0]>pos[0]-1.029&&x[1]<pos[0]+1.029);
   assert.ok(y[0]>.21&&y[0]<.217);
   assert.ok(z[0]>-2.287&&z[1]<-1.028);
   cells.push([key,pos[0]]);
  }
 },glow(pos,color,size){if(color==='#ff990d')lamps.push(size)}};
 run('drawWitnessReader(spy,.24,0);drawWitnessReader(spy,.24,2)');
 const pair=[['claim-buoy-stamp',-1.54],['claim-buoy-clock',1.54]];
 assert.deepEqual(cells,[...pair,...pair]);
 assert.notEqual(lamps[0],lamps[1]);
 assert.equal(lamps[2],lamps[3]);
});
