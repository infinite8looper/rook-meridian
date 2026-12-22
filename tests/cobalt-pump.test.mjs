import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the pawl clears before ignition and the flywheel stays in phase with the motor under load',()=>{
 const {run}=game();
 const read=t=>run('outerPumpMotion('+t+')');
 for(const [t,teeth] of [[0,0],[.42,2],[1.25,4],[2.18,4]])assert.equal(24*read(t).turns,teeth);
 assert.equal(read(1.9).lift,1);
 assert.equal(read(4.4).speed,4);
 assert.ok(Math.abs(read(6.6).speed-3.8)<1e-8);
 const gap=run(`(()=>{
  const {dog}=outerPumpMotion(2),m=Landmarks.outerPump('dog'),b=V.basis(0,0,-dog);
  let distance=Infinity;
  for(let k=0;k<m.p.length;k+=3){
   const [x,y]=mountToWorld(m.p.slice(k,k+3),[-246,4,0],b,1);
   distance=Math.min(distance,Math.hypot(x,y));
  }
  return distance;
 })()`);
 assert.ok(gap>187,gap);
 for(const t of [2.18,2.33,3,4.4,5,6,6.3,6.6,7.88,9.7]){
  const {speed,pressure,needle}=read(t);
  assert.ok(Math.abs((read(t+.00001).turns-read(t-.00001).turns)/.00002-speed)<.00001);
  assert.ok(pressure>=0&&pressure<=288);
  assert.ok(Math.abs(needle-(-130+260*pressure/320)*Math.PI/180)<1e-8);
 }
});

test('the pay sheet, mat and clip have distinct surfaces and the twelve fitters have unique brass numbers',()=>{
 const {run}=game();
 assert.equal(run("pumpWages[0].join(' ')"),'047 Voss');
 assert.equal(run("new Set(pumpWages.map(q=>q[0])).size"),12);
 for(const part of ['sheet','pad','clip','wheel','dog','pivot','needle']){
  const m=run("Landmarks."+(['sheet','pad','clip'].includes(part)?'pumpWages':'outerPump')+"('"+part+"')");
  assert.ok(m.p.length&&m.p.length===m.n.length&&m.p.every(Number.isFinite)&&m.n.every(Number.isFinite),part);
  if(part==='sheet'||part==='pad'){
   assert.equal(m.uv.length,m.p.length*2/3);
   assert.ok(m.uv.every((q,i)=>q>=0&&q<=1&&(i%2||(part==='sheet'?q<.5:q>.5))));
  }
 }
});

test('disconnecting clears only the feed and lets the pilot try again without filing or earning another fee',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};showHome();p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:pumpPort,rank:10,chapter:5,senetSheltered:true,credits:55523});
 beginStoryInterval();spawnLocal();
 const receipt=p.pumpReceipt={units:3,fee:2850,port:pumpPort,system:p.system};
 stationPage('dispatch');pumpDeskAction('listen');
 const first=pumpMonitor;disconnectPump(first);pumpDeskAction('listen');disconnectPump(first);`);
 assert.ok(run("first&&pumpMonitor&&first!==pumpMonitor&&pumpMonitor.receipt===receipt&&!receipt.heard&&!receipt.filed"));
 run("disconnectPump(pumpMonitor);pumpDeskAction('file');pumpDeskAction('listen')");
 assert.ok(run("receipt.filed&&!pumpMonitor&&p.credits===55523"));
 run("p.shiftSettled=true;stationPage('concourse')");
 assert.match(run('ui.innerHTML'),/cobalt-desk/);
 assert.equal(run(`ui.innerHTML.match(/>Visit dispatch</g)?.length`),1);
 run("p.rank=11;p.credits=90000;stationPage('concourse')");
 assert.doesNotMatch(run('ui.innerHTML'),/cobalt-desk/);
});
