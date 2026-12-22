import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('all three Beckford receivers retain their open sectors, screen wires and lit axis after breakup',()=>{
 const {run}=game();
 const arms=run(`[0,1,2].map(k=>{
  const m=Landmarks.collectionStation(k),a=.4+k*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a);
  const ray=(r,t)=>{
   const z=r*Math.sin(t),start=[1.43*c-z*s,.25+r*Math.cos(t),1.43*s+z*c];
   return meshContact(m,start,[-c,0,-s],.28);
  };
  const tip=ray(0,0);
  const ring=Array.from({length:40},(_,j)=>!!ray(.28,(j+.5)*Math.PI/20));
  const fans=Array.from({length:20},(_,j)=>!!ray(.175,(j+.5)*Math.PI/10));
  return {triangles:m.p.length/9,tip:tip?.distance,ring:ring.every(Boolean),screens:fans.filter(Boolean).length,
   hot:m.e.some((e,i)=>e>.5&&m.p[i*3]*c+m.p[i*3+2]*s>1.34)};
 })`);
 for(const arm of arms){
  assert.ok(arm.triangles<=2500,'keep the three receivers affordable on Canvas');
  assert.ok(arm.ring&&arm.hot&&Math.abs(arm.tip-.076)<.001);
  assert.equal(arm.screens,5);
 }
});

test('the flight assembly contains the exact collector fragments used by the lab and the wreck',()=>{
 const {run}=game();
 const same=run(`(()=>{
  const station=Landmarks.collectionStation(),parts=[-1,0,1,2].map(i=>Landmarks.collectionStation(i));
  for(const key of ['p','n','c','e']){
   let start=0;
   for(const part of parts){
    if(!part[key].every((value,i)=>Number.isFinite(value)&&station[key][start+i]===value))return false;
    start+=part[key].length;
   }
   if(start!==station[key].length)return false;
  }
  const settings=['materialScale','canvasTileScale','canvasDepth','canvasAssembly','canvasLitHull'];
  return parts.every(part=>settings.every(key=>station[key]&&part[key]===station[key]));
 })()`);
 assert.ok(same);
});
