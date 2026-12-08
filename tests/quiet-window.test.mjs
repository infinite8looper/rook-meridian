import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Quiet Hollow shuttle holds, clears the dock, and approaches from behind the bar frame',()=>{
 const {run}=game(),at=t=>run('quietWindowShuttle('+t+')');
 assert.equal(at(2.99),0);assert.equal(at(3),0);
 assert.ok(at(3.01)<.01&&at(10)>150&&at(16.99)>395.9);
 assert.equal(at(17),null);assert.equal(at(29.99),null);
 assert.equal(at(30),-406);assert.ok(at(44.99)>-.001);assert.equal(at(45),0);
 const extent=Array.from(run('quietShuttleHull.map(p=>p[0])'));
 assert.ok(Math.min(...extent)+at(16.99)>741);assert.ok(Math.max(...extent)+at(30)<210);
});

test('the registered crop preserves the background alignment on different screen shapes',()=>{
 const {run}=game();
 run(`const el={style:{},width:531,height:122};
 const scene={pane:{clientWidth:758,clientHeight:214},el,t:0,offset:0};
 drawQuietWindow(scene,0);const large=[el.style.left,el.style.top].map(parseFloat);
 scene.pane.clientWidth=351;scene.pane.clientHeight=135;drawQuietWindow(scene,0);
 const phone=[el.style.left,el.style.top].map(parseFloat);`);
 for(const [w,h,name] of [[758,214,'large'],[351,135,'phone']]){
  const s=Math.max(w/1920,h/1080),[x,y]=Array.from(run(name));
  assert.ok(Math.abs(x-(1170*s+(w-1920*s)*.64))<1e-8);
  assert.ok(Math.abs(y-(175*s+(h-1080*s)*.22))<1e-8);
 }
});
