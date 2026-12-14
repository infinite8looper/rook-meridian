import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the tape makes two pairs of notes in the socket and the clamp silences them',()=>{
 const {run}=game();
 run(`const hits=[],apron={listenAt:1,closedAt:null};
  sound=(key,d)=>hits.push([key,d.answer]);
  const energy=time=>{apron.t=time;return apronIntervals(apron)}`);
 assert.ok(run('energy(.97)===0&&energy(1)===1&&energy(1.2)<1&&energy(1.86)>.9'));
 assert.equal(run('energy(2.77)'),0);
 assert.ok(run('energy(3.56)>.9&&energy(4.41)>.9&&energy(5.4)===0'));
 assert.equal(run('JSON.stringify(hits)'),JSON.stringify([false,true,false,true].map(answer=>['folio-hull',answer])));
 assert.equal(run('apron.listenAt=6;apron.closedAt=6;energy(6)'),0);
 assert.equal(run('hits.length'),4);
});

test('the apron jaws close before the lamp changes and the smoke clears the roof and crew',()=>{
 const {run}=game();
 assert.ok(run(`apronLatch(0).travel===0&&apronLatch(.5).travel>0&&apronLatch(.5).cam===0&&
  apronLatch(.8).travel===1&&apronLatch(.8).cam>0&&!apronLatch(1.07).sealed&&apronLatch(1.08).sealed`));
 assert.ok(run(`Array.from({length:35},(_,i)=>i).every(i=>{
  for(let j=0;j<170;j++){
   const {x,y,radius:r,opacity:a}=apronPlume(i,j/30);
   if(!(x-r>=656&&x+r<=766&&y-r>=104&&y+r<=212&&a>=0&&a<=.21))return false;
  }
  return true;
 })`));
});

test('the latch updates once with reduced motion and follows the viewport crop even with a shorter camera',()=>{
 const {run}=game();
 run(`const lamps=[],parts=[],gradient=()=>({addColorStop(){}});
 document.createElement=()=>{
  const g=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
    fill(){if(['#ffb344','#98ffe7','#ff7159'].includes(this.fillStyle))lamps.push(this.fillStyle)}},
    {get:(o,k)=>o[k]||(()=>{})});
  return {style:{},getContext:()=>g};
 };
 let portrait=true;globalThis.matchMedia=()=>({matches:portrait});
 const scene={camera:{clientWidth:760,clientHeight:640},el:{style:{},appendChild:c=>parts.push(c)},frame:-1,t:0,still:true};
 p.folioMounted=false;drawJuniperApron(scene,0);drawJuniperApron(scene,.1);`);
 assert.equal(run('scene.el.style.left'),'72%');
 assert.equal(run('lamps.join()'),'#ffb344');
 run('scene.rejectedAt=scene.t;drawJuniperApron(scene,.1);drawJuniperApron(scene,.1)');
 assert.equal(run('lamps.join()'),'#ffb344,#ff7159');
 assert.equal(run('scene.closedAt'),null);
 run('portrait=false;p.folioMounted=true;drawJuniperApron(scene,.1);drawJuniperApron(scene,.1)');
 assert.equal(run('scene.el.style.left'),'50%');
 assert.equal(run('lamps.join()'),'#ffb344,#ff7159,#98ffe7');
 assert.equal(run('parts.length'),9);
});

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
