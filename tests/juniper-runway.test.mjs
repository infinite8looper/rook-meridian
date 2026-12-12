import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the glider flexes at both tips without sliding, reaching Kade or clipping the cart',()=>{
 const {run}=game();
 const poses=JSON.parse(run(`JSON.stringify(Array.from({length:300},(_,i)=>{
  const {point,wing}=windSurveyWing(i/30);
  return {skid:point(0,0,0),root:wing(0,.5),tips:[-12,12].flatMap(x=>[wing(x,0),wing(x,1)])};
 }))`));
 for(const {skid,root,tips} of poses){
  assert.deepEqual(skid,[589,350]);assert.deepEqual(root,poses[0].root);
  for(const [x,y] of tips)assert.ok(x>530&&x<650&&y>315&&y<350);
 }
 for(const i of [0,2]){
  const heights=poses.map(p=>p.tips[i][1]);
  assert.ok(Math.max(...heights)-Math.min(...heights)>1);
 }
});

test('the glider, broken reflection and bowser share a crop, including a still frame with reduced motion',()=>{
 const {run}=game();
 run(`const paintCalls=[],children=[];
 const canvas=()=>{
  const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(...a)=>paintCalls.push(a.length)},{
   get:(o,k)=>o[k]||(()=>{})
  });
  return {style:{},getContext:()=>g};
 };
 document.createElement=canvas;
 const scene={camera:{clientWidth:390,clientHeight:844},el:{style:{},appendChild:c=>children.push(c)},frame:-1,t:0,still:true};
 lastPortTab='lair';drawJuniperRunway(scene,0);const count=paintCalls.length;
 scene.camera.clientWidth=1440;scene.camera.clientHeight=900;drawJuniperRunway(scene,1);`);
 assert.ok(run('children.length===2&&count>60&&count===paintCalls.length&&scene.t===0&&parseFloat(scene.el.style.width)>1440'));
 run(`scene.still=false;evacuationLine=()=>'alarm';lastPortTab='evac';
 let blooms=0;scene.ice.getContext().createRadialGradient=()=>{blooms++;return {addColorStop(){}}};
 drawJuniperRunway(scene,.05);drawJuniperRunway(scene,.2);drawJuniperRunway(scene,4.1);
 drawJuniperRunway(scene,.1)`);
 assert.ok(run('scene.cooled&&blooms===4&&paintCalls.length>count&&scene.alarm===.05'));
});
