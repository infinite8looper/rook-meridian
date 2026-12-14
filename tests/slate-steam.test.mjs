import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('steam rises from the photographed lips, widens into the leftward draft and dissipates',()=>{
 const {run}=game();
 for(const key of ['onda','returned']){
  const sampled=JSON.parse(run(`JSON.stringify((()=>{
   const bowl=slateBowls.${key};
   const sample=h=>Array.from({length:120},(_,i)=>slateSteamColumns(bowl,h,i/10)).flat();
   const mean=(xs,f)=>xs.reduce((sum,x)=>sum+f(x),0)/xs.length;
   const low=sample(6),high=sample(bowl.height*.9);
   return {spread:mean(high,c=>c.width)/mean(low,c=>c.width),drift:mean(high,c=>c.x)-mean(low,c=>c.x),
    empty:[...sample(0),...sample(bowl.height)].every(c=>c.density===0),
    range:Math.max(...low.map(c=>c.density))-Math.min(...low.map(c=>c.density))};
  })())`));
  assert(sampled.spread>2);assert(sampled.drift< -9);assert(sampled.empty);assert(sampled.range>.3);
 }
});

test('only Onda’s bowl emits on the first visit and only the returned bowl remains in the narrow center crop',()=>{
 const {run}=game();
 run(`Art.image=()=>({});const paints=[];
 slateSteamPatch=b=>({bowl:b,el:{},left:b.x-50,width:84});
 paintSlateSteam=(patch,t)=>paints.push(patch.bowl.x);
 const scene=(w,h)=>({art:'slate-noodle-counter',camera:{clientWidth:w,clientHeight:h,style:{getPropertyValue:()=>''}},el:{style:{},appendChild(){}},t:0,frame:-1});
 p=newPilot('classic');let room=scene(1366,850);drawSlateSteam(room,.05);`);
 assert.deepEqual(Array.from(run('paints.splice(0)')),[771]);
 run('p.yardDeferred=true;room=scene(1366,850);drawSlateSteam(room,.05);drawSlateSteam(room,.001)');
 assert.deepEqual(Array.from(run('paints.splice(0)')),[771,374]);
 run('room.camera.clientWidth=390;room.camera.clientHeight=844;drawSlateSteam(room,.1)');
 assert.deepEqual(Array.from(run('paints.splice(0)')),[374]);
 run("globalThis.matchMedia=()=>({matches:true});openPaintedRoomMotion({isConnected:true},'slate-noodle-counter','',drawSlateSteam)");
});

test('the mess follows Ward, Kade and Rook without moving either cup relative to the painting',()=>{
 const {run}=game();
 run(`Art.image=()=>({});p=newPilot('classic');p.yardDeferred=true;
 slateSteamPatch=b=>({bowl:b,el:{},left:b.x-50,width:84});
 paintSlateSteam=()=>{};
 const values={},camera={clientWidth:390,clientHeight:844,style:{
  getPropertyValue:k=>values[k],setProperty:(k,v)=>values[k]=v
 }};
 backdrop.querySelector=()=>camera;
 const mess={art:'night-ferry-mess',camera,el:{style:{},appendChild(){}},t:0,frame:-1};
 function turn(actor){
  frameStorySpeaker(mess.art,actor);drawSlateSteam(mess,.1);
  return [mess.focus,mess.el.style.left,mess.visible.map(p=>p.bowl.x)];
 }`);
 assert.equal(run("JSON.stringify(turn('Ward'))"),'[0.11,"11%",[309]]');
 assert.equal(run("JSON.stringify(turn('Kade'))"),'[0.96,"96%",[]]');
 assert.equal(run("JSON.stringify(turn('Rook'))"),'[0.52,"52%",[608]]');
 for(const name of ['Nami Kade','Ellis Ward','Elias Rook'])
  assert.equal(run(`JSON.stringify(turn('${name}'))`),run(`JSON.stringify(turn('${name.split(' ')[1]}'))`));
 assert.equal(run("camera.clientWidth=1400;JSON.stringify(turn('Kade'))"),'[0.5,"50%",[309,608]]');
});
