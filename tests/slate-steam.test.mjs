import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('steam rises from the photographed lips, widens into the leftward draft and dissipates',()=>{
 const {run}=game();
 for(const key of [0,1]){
  const sampled=JSON.parse(run(`JSON.stringify((()=>{
   const bowl=watchMugs[${key}];
   const sample=h=>Array.from({length:120},(_,i)=>slateSteamColumns(bowl,h,i/10)).flat();
   const mean=(xs,f)=>xs.reduce((sum,x)=>sum+f(x),0)/xs.length;
   const low=sample(6),high=sample(bowl.height*.9);
   return {spread:mean(high,c=>c.width)/mean(low,c=>c.width),drift:mean(high,c=>c.x)-mean(low,c=>c.x),
    empty:[...sample(0),...sample(bowl.height)].every(c=>c.density===0),
    range:Math.max(...low.map(c=>c.density))-Math.min(...low.map(c=>c.density))};
  })())`));
  assert(sampled.spread>2);assert(sampled.drift< -7);assert(sampled.empty);assert(sampled.range>.18);
 }
});

test('Onda’s gate pass turns without restarting the story or adding steam over a still',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};renderPortVista=()=>{};showHome();p=newPilot('classic');
 Object.assign(p,{chapter:7,rank:14,metHasumi:true,system:'New Tokyo',port:'Shinagawa Station'});
 spawnLocal(true);stationPage('concourse');doAction('dock:yard');
 const line=()=>yardLines('offer')[p.yardBookmark||0],nextYardLine=()=>doAction('yard:next')`);
 const cue=(key,art)=>{
  assert.equal(run('line()'),key);
  assert.equal(run('storyBackdrop'),art);
  assert(!run('portMotion?.drawRoom'));
 };
 for(const key of ['bowl','brass','law','glove','name']){
  cue(key,['glove','name'].includes(key)?'slate-night-pass':'slate-noodle-counter');
  run('nextYardLine()');
 }
 cue('fired','slate-night-pass');
 assert(!run('p.yardPassBack||p.ondaMarks'));
 for(const back of [true,false]){
  run("doAction('yard:turn')");
  cue('fired','slate-night-pass');
  assert.equal(run('p.yardPassBack'),back);
  assert.equal(run('p.ondaMarks'),true);
 }
 run('nextYardLine()');cue('ask','slate-night-watch');
 assert.equal(run('p.yardPassBack'),undefined);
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
