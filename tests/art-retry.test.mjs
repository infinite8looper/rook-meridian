import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const setup=`globalThis.waits=[];setTimeout=(job,ms)=>waits.push({job,ms});
 globalThis.asked=0;
 Image=class{complete=false;naturalWidth=0;set src(v){this.url=v;this.complete=false;asked++}};
 const fail=()=>{const im=Art.images.get('art/test.webp');im.complete=true;im.onerror()};`;

test('a picture whose download drops is asked for again and then drawn',()=>{
 const {run}=game({startFree:false});
 assert.ok(run(`(()=>{${setup}
  Art.cache('art/test.webp');fail();
  if(Art.image('art/test.webp')||Art.faults.has('art/test.webp')||asked!==1)return false;
  waits.pop().job();
  const im=Art.images.get('art/test.webp');im.complete=true;im.naturalWidth=8;im.onload();
  return asked===2&&Art.image('art/test.webp')===im;
 })()`));
});

test('a missing picture stops asking, until the connection returns',()=>{
 const {run}=game({startFree:false});
 assert.equal(run(`(()=>{${setup}
  Art.cache('art/test.webp');const delays=[];
  for(let i=0;i<9&&!Art.faults.has('art/test.webp');i++){fail();const w=waits.pop();if(w){delays.push(w.ms);w.job()}}
  const given=asked;Art.cache('art/test.webp');
  const quiet=asked===given;Art.reconnect();Art.cache('art/test.webp');
  return JSON.stringify([delays,given,quiet,asked-given]);
 })()`),'[[1000,3000,9000,27000],5,true,1]');
});
