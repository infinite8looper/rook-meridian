import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {game} from '../scripts/game-vm.mjs';
import {installPreview} from '../scripts/play/motor-pool-preview.mjs';

test('the local motion desk plays all seven angles from a disposable pilot',async t=>{
 const root=mkdtempSync(join(tmpdir(),'rook-motion-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const index=join(root,'index.html'),template='<head></head><body><script src="src/rook-meridian.js?v=build"></script></body>';
 writeFileSync(index,template);
 assert.throws(()=>installPreview(root),/compiled/);
 mkdirSync(join(root,'assets/cast'),{recursive:true});
 writeFileSync(join(root,'assets/cast/rook-17.bin'),'');
 installPreview(root);
 assert.equal(readFileSync(index,'utf8'),template);
 const run=game(),page=readFileSync(join(root,'motor-pool.html'),'utf8');
 const source=page.match(/<script>(const pilotMemory=[\s\S]*?)<\/script>/)[1];
 const buttons=Array.from(page.matchAll(/<button value="(\w+)"/g),m=>({value:m[1],setAttribute(){}}));
 assert.equal(buttons.length,7);
 const view=run(`(fetcher,buttons,URLSearchParams)=>{
  globalThis.fetch=fetcher;
  const frames=[],actors=[];
  globalThis.requestAnimationFrame=f=>frames.push(f);
  const get=e=>document.getElementById('take-'+e);
  get('buttons').querySelectorAll=()=>buttons;get('speed').value=1;
  renderer.mesh=key=>{if(typeof key==='string'&&key.startsWith('cast '))actors.push(key.split(' ')[1])};
  let start;
  const window={location:{search:'?view=tag&t=3.23'},addEventListener:(k,f)=>{if(k==='DOMContentLoaded')start=f}};
  ${source}
  start();return {get,frames,actors};
 }`)(async file=>{
  const bytes=readFileSync(file);
  return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};
 },buttons,URLSearchParams);
 await new Promise(resolve=>setImmediate(resolve));
 const {get,frames,actors}=view;
 assert.match(get('state').textContent,/Rook 17/);
 frames.shift()(0);
 assert.equal(get('clock').textContent,'3.23 s');
 assert.equal(get('play').textContent,'Play');
 assert.equal(run('p.recruitment.bayView'),'tag');
 get('forward').onclick();frames.shift()(10);
 assert.equal(get('clock').textContent,'3.25 s');
 get('back').onclick();frames.shift()(20);
 assert.equal(get('clock').textContent,'3.23 s');
 for(const [i,b] of buttons.entries()){
  b.onclick();actors.length=0;frames.shift()(100+i*32);
  assert.ok(get('state').textContent.endsWith(b.value==='clerk'?'Rook 17 · Clerk 08 · Fitter 08':'Rook 17 · Kade 19 · Fitter 08'));
  assert.equal(actors.join(','),'rook,fitter,'+(b.value==='clerk'?'clerk':'kade'));
 }
 get('time').value='2.35';get('time').oninput();frames.shift()(450);
 assert.equal(get('clock').textContent,'2.35 s');
 get('restart').onclick();frames.shift()(475);
 assert.equal(get('play').textContent,'Pause');
 assert.ok(Number(get('time').value)<.1);
 for(let n=1;n<=25;n++)frames.shift()(475+n*20);
 assert.equal(get('rate').textContent,'50 fps');
 frames.shift()(1075);
 assert.equal(get('gap').textContent,'100 ms at 0.50 s');
 buttons[1].onclick();
 get('time').value='5.99';get('time').oninput();
 get('play').onclick();frames.shift()(1100);frames.shift()(1150);
 assert.equal(get('clock').textContent,'6.00 s');
 assert.equal(get('play').textContent,'Play');
 get('forward').onclick();frames.shift()(1200);
 assert.equal(get('clock').textContent,'6.00 s');
 get('play').onclick();frames.shift()(1300);
 assert.equal(get('clock').textContent,'0.00 s');
});
