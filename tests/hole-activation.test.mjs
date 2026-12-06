import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fixture(){
 const {run}=game();
 run(`const activeHole={kind:'hole',name:'Two Sisters',pos:[900,30,-510],scale:25,yaw:.7,pitch:.26,roll:-.4};
 const source=[883,32,-567];
 function activeCards(t,hole=activeHole,socket=source,gl=false){
  const f={pos:socket,holeActivationAge:t},list=[];
  const sink={gl,cam:{eye:[0,0,-2700],basis:V.basis(0,0,0)},
   card(path,pos,width,angle,flip,alpha,add){if(add)list.push({tile:path.split('/')[1],pos,width,alpha})}};
  renderHoleActivation(sink,hole,f);return gl?sink.holeActivationQuads||[]:list;
 }`);
 return run;
}

test('the one-time opening flash expands at the hardpoint and expires at 0.199 seconds',()=>{
 const run=fixture();
 assert.equal(run('activeCards(undefined).length+activeCards(-.01).length'),0);
 assert.ok(run(`const fresh=activeCards(0);fresh.length===2&&fresh.every(q=>
  q.tile==='flash'&&q.width===2&&q.pos===source&&q.alpha===.699251)`));
 assert.ok(run(`const half=activeCards(.199004/2).filter(q=>q.tile==='flash');
  half.length===2&&half.every(q=>Math.abs(q.width-605.66455)<1e-6&&Math.abs(q.alpha-.699251/2)<1e-6)`));
 assert.equal(run("activeCards(.199004).filter(q=>q.tile==='flash').length"),0);
});

test('both continuous emitters maintain their rates, palette and positive radial travel after the first flash',()=>{
 const run=fixture();
 assert.ok(run(`const early=activeCards(.5);
  early.filter(q=>q.tile==='ring').length===27&&early.filter(q=>q.tile.startsWith('dyson-')).length===45`));
 assert.ok(run(`const mature=activeCards(10),yellow=mature.filter(q=>q.tile==='ring'),blue=mature.filter(q=>q.tile!=='ring');
  yellow.length===221&&blue.length===218&&new Set(blue.map(q=>q.tile)).size===9&&
  yellow.every(q=>dist(q.pos,source)>59&&dist(q.pos,source)<101)&&
  blue.every(q=>dist(q.pos,source)>59&&dist(q.pos,source)<85)&&
  mature.every(q=>q.alpha>0&&q.alpha<=1&&q.width>6&&q.width<21)`));
 assert.ok(run(`const birth=activeCards(1/55).find(q=>q.tile==='ring');
  const later=activeCards(.1).find(q=>q.tile==='ring');
  Math.abs((dist(later.pos,source)-dist(birth.pos,source))-(.1-1/55)*10)<1e-8`));
});

test('resuming or reorienting an active solar preserves both renderers’ physical particle placements',()=>{
 const run=fixture();
 assert.ok(run(`const original=activeCards(14.375),reload=activeCards(14.375,{...activeHole}),gpu=activeCards(14.375,activeHole,source,true);
  JSON.stringify(original)===JSON.stringify(reload)&&original.length===gpu.length&&
  original.every((a,i)=>a.tile===gpu[i].tile&&a.alpha===gpu[i].alpha&&dist(a.pos,gpu[i].pos)===0)`));
 assert.ok(run(`const moved=[130,220,-290],adjusted=activeCards(14.375,{...activeHole,yaw:activeHole.yaw+1},moved);
  adjusted.every((q,i)=>Math.abs(dist(q.pos,moved)-dist(original[i].pos,source))<1e-8)&&
  dist(V.sub(adjusted[0].pos,moved),V.sub(original[0].pos,source))>1`));
});

test('the original 400 m sphere crosses the distant performance bubble on each detail setting',()=>{
 const run=fixture();
 assert.ok(run(`prefs.quality='native';
  const at=z=>activeCards(1,activeHole,[0,0,z-2700]).length;
  const full=at(4399)>0&&at(4401)===0;
  prefs.quality=.6;full&&at(3399)>0&&at(3401)===0`));
});
